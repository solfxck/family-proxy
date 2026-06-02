from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List

from ..database import get_db
from ..models import BlacklistEntry, User
from ..schemas import BlacklistCreate, BlacklistResponse
from ..auth import get_current_admin, get_current_user

router = APIRouter()


@router.get("/", response_model=List[BlacklistResponse])
def get_blacklist(db: Session = Depends(get_db)):
    """Получить весь чёрный список"""
    entries = db.query(BlacklistEntry).all()
    return entries


@router.post("/", response_model=BlacklistResponse, status_code=status.HTTP_201_CREATED)
def add_to_blacklist(
    entry_data: BlacklistCreate,
    current_user: User = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    """Добавить сайт в чёрный список (только админ)"""
    
    # Проверяем, не существует ли уже такая запись
    existing = db.query(BlacklistEntry).filter(
        BlacklistEntry.url_pattern == entry_data.url_pattern
    ).first()
    
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Этот сайт уже в чёрном списке"
        )
    
    new_entry = BlacklistEntry(
        url_pattern=entry_data.url_pattern,
        category_id=entry_data.category_id,
        added_by=current_user.id
    )
    
    db.add(new_entry)
    db.commit()
    db.refresh(new_entry)
    
    return new_entry


@router.put("/{entry_id}", response_model=BlacklistResponse)
def update_blacklist_entry(
    entry_id: int,
    entry_data: BlacklistCreate,
    current_user: User = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    """Обновить запись в чёрном списке (только админ)"""
    
    entry = db.query(BlacklistEntry).filter(BlacklistEntry.id == entry_id).first()
    
    if not entry:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Запись не найдена"
        )
    
    # Проверяем, не дублируется ли URL
    existing = db.query(BlacklistEntry).filter(
        BlacklistEntry.url_pattern == entry_data.url_pattern,
        BlacklistEntry.id != entry_id  # Исключаем текущую запись
    ).first()
    
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Этот URL уже используется в другой записи"
        )
    
    # обновляем поля
    entry.url_pattern = entry_data.url_pattern
    entry.category_id = entry_data.category_id
    
    db.commit()
    db.refresh(entry)
    
    return entry


@router.delete("/{entry_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_from_blacklist(
    entry_id: int,
    current_user: User = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    """Удалить сайт из чёрного списка (только админ)"""
    
    entry = db.query(BlacklistEntry).filter(BlacklistEntry.id == entry_id).first()
    
    if not entry:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Запись не найдена"
        )
    
    db.delete(entry)
    db.commit()
    
    return None