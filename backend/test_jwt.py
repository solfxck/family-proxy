from jose import jwt
from app.config import get_settings

settings = get_settings()

print(f"🔑 SECRET_KEY из настроек: {settings.SECRET_KEY}")
print(f"⚙️ ALGORITHM из настроек: {settings.ALGORITHM}")

# Генерируем тестовый токен
test_token = jwt.encode({"sub": 1, "role": "admin"}, settings.SECRET_KEY, algorithm=settings.ALGORITHM)
print(f"✅ Сгенерированный токен: {test_token}")

# Пробуем его расшифровать
try:
    payload = jwt.decode(test_token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
    print(f"✅ Успешно расшифрован: {payload}")
except Exception as e:
    print(f"❌ Ошибка расшифровки: {e}")