from pydantic import BaseModel, EmailStr
from typing import Optional, List
from datetime import datetime


# Пользователи
class UserBase(BaseModel):
    username: str
    email: EmailStr


class UserCreate(UserBase):
    password: str
    role: str = "child"  # По умолчанию ребенок


class UserResponse(UserBase):
    id: int
    role: str
    created_at: datetime

    class Config:
        from_attributes = True


class UserLogin(BaseModel):
    username: str
    password: str


# JWT Токен
class Token(BaseModel):
    access_token: str
    token_type: str


class TokenData(BaseModel):
    user_id: Optional[int] = None
    role: Optional[str] = None

# категории
class CategoryBase(BaseModel):
    name: str
    description: Optional[str] = None


class CategoryCreate(CategoryBase):
    pass


class CategoryResponse(CategoryBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True


# черный список
class BlacklistBase(BaseModel):
    url_pattern: str
    category_id: Optional[int] = None


class BlacklistCreate(BlacklistBase):
    pass


class BlacklistResponse(BlacklistBase):
    id: int
    added_by: Optional[int] = None
    created_at: datetime

    class Config:
        from_attributes = True


# Разрешения
class PermissionBase(BaseModel):
    category_id: int
    is_allowed: bool


class PermissionCreate(PermissionBase):
    user_id: int


# В файле backend/app/schemas.py

class PermissionResponse(PermissionBase):
    id: int
    user_id: Optional[int] = None
    category_id: Optional[int] = None

    class Config:
        from_attributes = True


# Логи посещений
class VisitLogBase(BaseModel):
    url: str
    is_blocked: bool
    block_reason: Optional[str] = None


class VisitLogCreate(VisitLogBase):
    user_id: int


class VisitLogResponse(VisitLogBase):
    id: int
    user_id: Optional[int] = None
    visited_at: datetime

    class Config:
        from_attributes = True


# Прокси 
class ProxyRequest(BaseModel):
    url: str


class ProxyResponse(BaseModel):
    success: bool
    blocked: bool
    url: str
    content: Optional[str] = None
    block_reason: Optional[str] = None
    status_code: Optional[int] = None

#  Каталог сайтов 
class SiteCatalogBase(BaseModel):
    name: str
    url: str
    description: Optional[str] = None
    category_id: Optional[int] = None
    icon_url: Optional[str] = None
    is_active: bool = True


class SiteCatalogCreate(SiteCatalogBase):
    pass


class SiteCatalogResponse(SiteCatalogBase):
    id: int
    added_by: Optional[int] = None
    created_at: datetime

    class Config:
        from_attributes = True