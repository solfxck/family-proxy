from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List

from ..database import get_db
from ..models import UserPermission, User, Category
from ..schemas import PermissionCreate, PermissionResponse
from ..auth import get_current_admin, get_current_user

router = APIRouter()


@router.get("/", response_model=List[PermissionResponse])
def get_permissions(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Получить все разрешения"""
    permissions = db.query(UserPermission).all()
    return permissions


@router.get("/user/{user_id}", response_model=List[PermissionResponse])
def get_user_permissions(
    user_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Получить разрешения конкретного пользователя"""
    
    # Обычный пользователь может видеть только свои разрешения
    if current_user.role != "admin" and current_user.id != user_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Доступ запрещен"
        )
    
    permissions = db.query(UserPermission).filter(
        UserPermission.user_id == user_id
    ).all()
    
    return permissions


@router.post("/", response_model=PermissionResponse, status_code=status.HTTP_201_CREATED)
def create_permission(
    permission_data: PermissionCreate,
    current_user: User = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    """Создать разрешение (только админ)"""
    
    # Проверяем существование пользователя
    user = db.query(User).filter(User.id == permission_data.user_id).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Пользователь не найден"
        )
    
    # Проверяем существование категории
    category = db.query(Category).filter(Category.id == permission_data.category_id).first()
    if not category:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Категория не найдена"
        )
    
    # Проверяем, не существует ли уже такое разрешение
    existing = db.query(UserPermission).filter(
        UserPermission.user_id == permission_data.user_id,
        UserPermission.category_id == permission_data.category_id
    ).first()
    
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Разрешение для этого пользователя и категории уже существует"
        )
    
    new_permission = UserPermission(
        user_id=permission_data.user_id,
        category_id=permission_data.category_id,
        is_allowed=permission_data.is_allowed
    )
    
    db.add(new_permission)
    db.commit()
    db.refresh(new_permission)
    
    return new_permission


@router.put("/{permission_id}", response_model=PermissionResponse)
def update_permission(
    permission_id: int,
    is_allowed: bool,
    current_user: User = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    """Обновить разрешение (только админ)"""
    
    permission = db.query(UserPermission).filter(
        UserPermission.id == permission_id
    ).first()
    
    if not permission:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Разрешение не найдено"
        )
    
    permission.is_allowed = is_allowed
    
    db.commit()
    db.refresh(permission)
    
    return permission


@router.delete("/{permission_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_permission(
    permission_id: int,
    current_user: User = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    """Удалить разрешение (только админ)"""
    
    permission = db.query(UserPermission).filter(
        UserPermission.id == permission_id
    ).first()
    
    if not permission:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Разрешение не найдено"
        )
    
    db.delete(permission)
    db.commit()
    
    return None

@router.post("/upsert", response_model=PermissionResponse)
def upsert_permission(
    permission_data: PermissionCreate,
    current_user: User = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    """
    Создать или обновить разрешение (upsert).
    Если разрешение уже существует — обновит is_allowed.
    """
    
    # Проверяем существование пользователя и категории
    user = db.query(User).filter(User.id == permission_data.user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="Пользователь не найден")
    
    category = db.query(Category).filter(Category.id == permission_data.category_id).first()
    if not category:
        raise HTTPException(status_code=404, detail="Категория не найдена")
    
    # Ищем существующее разрешение
    existing = db.query(UserPermission).filter(
        UserPermission.user_id == permission_data.user_id,
        UserPermission.category_id == permission_data.category_id
    ).first()
    
    if existing:
        # Обновляем существующее
        existing.is_allowed = permission_data.is_allowed
        db.commit()
        db.refresh(existing)
        return existing
    else:
        # Создаём новое
        new_permission = UserPermission(
            user_id=permission_data.user_id,
            category_id=permission_data.category_id,
            is_allowed=permission_data.is_allowed
        )
        db.add(new_permission)
        db.commit()
        db.refresh(new_permission)
        return new_permission