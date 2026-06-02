from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .database import engine, Base
from .config import get_settings

# Создаем таблицы в БД
Base.metadata.create_all(bind=engine)

# Создаем прил
settings = get_settings()
app = FastAPI(
    title=settings.APP_NAME,
    description="Мини-прокси с родительским контролем",
    version=settings.APP_VERSION
)

# Настраиваем CORS (разрешаем запросы с фронтенда)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def root():
    return {
        "message": "Family Proxy API работает!",
        "version": settings.APP_VERSION
    }


@app.get("/health")
def health_check():
    return {"status": "ok"}


from .routers import auth, blacklist, proxy, categories, permissions, users, sites

app.include_router(auth.router, prefix="/api/auth", tags=["Аутентификация"])
app.include_router(blacklist.router, prefix="/api/blacklist", tags=["Черный список"])
app.include_router(categories.router, prefix="/api/categories", tags=["Категории"])
app.include_router(permissions.router, prefix="/api/permissions", tags=["Разрешения"])
app.include_router(proxy.router, prefix="/api/proxy", tags=["Прокси"])
app.include_router(users.router, prefix="/api/users", tags=["Управление пользователями"])
app.include_router(sites.router, prefix="/api/sites", tags=["Каталог сайтов"])