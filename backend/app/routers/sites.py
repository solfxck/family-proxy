from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from typing import List, Optional

from ..database import get_db
from ..models import SiteCatalog, User
from ..schemas import SiteCatalogCreate, SiteCatalogResponse
from ..auth import get_current_admin, get_current_user

router = APIRouter()


@router.get("/", response_model=List[SiteCatalogResponse])
def get_active_sites(
    category_id: Optional[int] = Query(None, description="Фильтр по категории"),
    search: Optional[str] = Query(None, description="Поиск по названию"),
    db: Session = Depends(get_db)
):
    """Получить активные сайты из каталога (для ребёнка)"""
    query = db.query(SiteCatalog).filter(SiteCatalog.is_active == True)
    
    if category_id is not None:
        query = query.filter(SiteCatalog.category_id == category_id)
    
    if search:
        query = query.filter(SiteCatalog.name.ilike(f"%{search}%"))
    
    return query.all()


@router.get("/all", response_model=List[SiteCatalogResponse])
def get_all_sites(
    current_user: User = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    """Получить все сайты каталога (только админ)"""
    return db.query(SiteCatalog).all()


@router.post("/", response_model=SiteCatalogResponse, status_code=status.HTTP_201_CREATED)
def add_site_to_catalog(
    site_data: SiteCatalogCreate,
    current_user: User = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    """Добавить сайт в каталог (только админ)"""
    
    # Проверяем, не существует ли уже такой сайт
    existing = db.query(SiteCatalog).filter(SiteCatalog.url == site_data.url).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Сайт с таким URL уже есть в каталоге"
        )
    
    new_site = SiteCatalog(
        name=site_data.name,
        url=site_data.url,
        description=site_data.description,
        category_id=site_data.category_id,
        icon_url=site_data.icon_url,
        is_active=site_data.is_active,
        added_by=current_user.id
    )
    
    db.add(new_site)
    db.commit()
    db.refresh(new_site)
    
    return new_site


@router.put("/{site_id}", response_model=SiteCatalogResponse)
def update_site(
    site_id: int,
    site_data: SiteCatalogCreate,
    current_user: User = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    """Обновить сайт в каталоге (только админ)"""
    
    site = db.query(SiteCatalog).filter(SiteCatalog.id == site_id).first()
    if not site:
        raise HTTPException(status_code=404, detail="Сайт не найден")
    
    site.name = site_data.name
    site.url = site_data.url
    site.description = site_data.description
    site.category_id = site_data.category_id
    site.icon_url = site_data.icon_url
    site.is_active = site_data.is_active
    
    db.commit()
    db.refresh(site)
    
    return site


@router.delete("/{site_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_site(
    site_id: int,
    current_user: User = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    """Удалить сайт из каталога (только админ)"""
    
    site = db.query(SiteCatalog).filter(SiteCatalog.id == site_id).first()
    if not site:
        raise HTTPException(status_code=404, detail="Сайт не найден")
    
    db.delete(site)
    db.commit()
    
    return None