from pydantic_settings import BaseSettings
from functools import lru_cache


class Settings(BaseSettings):
    # База данных
    DATABASE_URL: str
    
    # JWT
    SECRET_KEY: str
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60
    
    # прил
    APP_NAME: str = "Family Proxy"
    APP_VERSION: str = "1.0.0"
    
    class Config:
        env_file = ".env"


@lru_cache()
def get_settings():
    return Settings()