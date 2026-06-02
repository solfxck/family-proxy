from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import HTMLResponse
from sqlalchemy.orm import Session
from typing import List

from ..database import get_db
from ..models import User, BlacklistEntry, VisitLog, UserPermission, Category, SiteCatalog
from ..schemas import ProxyRequest, ProxyResponse
from ..auth import get_current_user
from ..proxy_service import (
    normalize_url,
    check_url_against_blacklist,
    fetch_website,
    generate_blocked_page
)

router = APIRouter()


def get_user_blacklist(user: User, db: Session) -> List[str]:
    """
    Получает чёрный список для пользователя с учётом:
    1. Жёстко заблокированных сайтов (таблица blacklist)
    2. Запрещённых категорий (таблица user_permissions с is_allowed=False)
    """
    
    if user.role == "admin":
        return []
    
    patterns = []
    
    # Жёсткий ЧС (таблица blacklist)
    # берём все сайты из blacklist, которые НЕ входят в разрешённые категории
    allowed_categories = db.query(UserPermission).filter(
        UserPermission.user_id == user.id,
        UserPermission.is_allowed == True
    ).all()
    allowed_category_ids = [perm.category_id for perm in allowed_categories]
    
    blacklist_entries = db.query(BlacklistEntry).all()
    for entry in blacklist_entries:
        # если категория не разрешена (или у записи нет категории) — блокируем
        if entry.category_id is None or entry.category_id not in allowed_category_ids:
            patterns.append(entry.url_pattern)
    
    # Запрещённые категории
    # находим все категории, которые явно ЗАПРЕЩЕНЫ для пользователя
    denied_categories = db.query(UserPermission).filter(
        UserPermission.user_id == user.id,
        UserPermission.is_allowed == False
    ).all()
    denied_category_ids = [perm.category_id for perm in denied_categories]
    
    # для каждой запрещённой категории берём все сайты из каталога
    if denied_category_ids:
        from ..models import SiteCatalog
        blocked_sites = db.query(SiteCatalog).filter(
            SiteCatalog.category_id.in_(denied_category_ids),
            SiteCatalog.is_active == True
        ).all()
        
        for site in blocked_sites:
            # извлекаем домен из URL и добавляем в patterns
            domain = site.url.lower().replace('https://', '').replace('http://', '').rstrip('/')
            if domain not in patterns:  # избег дубликатов
                patterns.append(domain)
    
    return patterns


@router.post("/check", response_model=ProxyResponse)
async def check_and_proxy(
    request: ProxyRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Проверить URL и проксировать запрос (или заблокировать)"""
    
    url = normalize_url(request.url)
    
    # Получаем чёрный список для пользователя
    blacklist_patterns = get_user_blacklist(current_user, db)
    
    # проверрк URL
    is_blocked, block_reason = check_url_against_blacklist(url, blacklist_patterns)
    
    # логируем посещение
    log_entry = VisitLog(
        user_id=current_user.id,
        url=url,
        is_blocked=is_blocked,
        block_reason=block_reason if is_blocked else None
    )
    db.add(log_entry)
    db.commit()
    
    if is_blocked:
        # Возвращаем страницу блокировки
        return ProxyResponse(
            success=False,
            blocked=True,
            url=url,
            content=generate_blocked_page(url, block_reason),
            block_reason=block_reason,
            status_code=403
        )
    
    # Если не заблокировано - делаем запрос к сайту
    result = await fetch_website(url)
    
    if not result["success"]:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Не удалось загрузить сайт: {result.get('error', 'Неизвестная ошибка')}"
        )
    
    return ProxyResponse(
        success=True,
        blocked=False,
        url=url,
        content=result["content"],
        status_code=result["status_code"]
    )


@router.get("/history")
def get_browsing_history(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Получить историю посещений"""
    
    if current_user.role == "admin":
        # Админ видит всю историю
        logs = db.query(VisitLog).order_by(VisitLog.visited_at.desc()).limit(100).all()
    else:
        # Ребёнок видит только свою историю
        logs = db.query(VisitLog).filter(
            VisitLog.user_id == current_user.id
        ).order_by(VisitLog.visited_at.desc()).limit(50).all()
    
    return logs


@router.get("/statistics")
def get_statistics(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Получить статистику посещений"""
    
    if current_user.role == "admin":
        # Общая статистика
        total_visits = db.query(VisitLog).count()
        blocked_visits = db.query(VisitLog).filter(VisitLog.is_blocked == True).count()
    else:
        # Статистика текущего пользователя
        total_visits = db.query(VisitLog).filter(
            VisitLog.user_id == current_user.id
        ).count()
        blocked_visits = db.query(VisitLog).filter(
            VisitLog.user_id == current_user.id,
            VisitLog.is_blocked == True
        ).count()
    
    return {
        "total_visits": total_visits,
        "blocked_visits": blocked_visits,
        "allowed_visits": total_visits - blocked_visits
    }

@router.get("/goto")
def goto_url(
    url: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Проверить URL и разрешить/заблокировать переход.
    Фронтенд вызывает этот эндпоинт перед открытием сайта в новой вкладке.
    """
    
    # Получаем чёрный список для пользователя
    blacklist_patterns = get_user_blacklist(current_user, db)
    
    # проверяем URL
    normalized_url = normalize_url(url)
    is_blocked, block_reason = check_url_against_blacklist(normalized_url, blacklist_patterns)
    
    # логируем посещение
    log_entry = VisitLog(
        user_id=current_user.id,
        url=normalized_url,
        is_blocked=is_blocked,
        block_reason=block_reason if is_blocked else None
    )
    db.add(log_entry)
    db.commit()
    
    if is_blocked:
        return {
            "allowed": False,
            "blocked": True,
            "url": normalized_url,
            "reason": block_reason
        }
    
    return {
        "allowed": True,
        "blocked": False,
        "url": normalized_url
    }