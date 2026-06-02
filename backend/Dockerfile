FROM python:3.12-slim

# Рабочая директория в контейнере
WORKDIR /app

# Копируем зависимости и устанавливаем их
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# копируем весь код приложения
COPY . .

# Открываем порт 8000 (стандартный для FastAPI)
EXPOSE 8000

# команда запуска сервера
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]