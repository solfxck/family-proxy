import httpx
from urllib.parse import urlparse
import re
from typing import List, Tuple


def normalize_url(url: str) -> str:
    """Нормализует URL (добавляет https если нет схемы)"""
    if not url.startswith(('http://', 'https://')):
        url = 'https://' + url
    return url


def extract_domain(url: str) -> str:
    """Извлекает домен из URL"""
    parsed = urlparse(url)
    return parsed.netloc.lower().lstrip('www.')


def check_url_against_blacklist(url: str, blacklist_patterns: List[str]) -> Tuple[bool, str]:
    """
    Проверяет URL по черному списку.
    Возвращает (заблокирован ли, причина блокировки)
    """
    domain = extract_domain(url)
    
    for pattern in blacklist_patterns:
        pattern_lower = pattern.lower().lstrip('www.')
        
        # Проверяем точное совпадение домена
        if domain == pattern_lower:
            return True, f"Сайт {pattern} заблокирован"
        
        # проверяем, является ли домен поддоменом запрещенного
        if domain.endswith('.' + pattern_lower):
            return True, f"Сайт {pattern} заблокирован (поддомен)"
        
        # пр wildcard паттерны (например, *youtube*)
        if '*' in pattern_lower:
            regex_pattern = pattern_lower.replace('*', '.*')
            if re.search(regex_pattern, domain):
                return True, f"Сайт соответствует шаблону {pattern}"
    
    return False, ""


async def fetch_website(url: str) -> dict:
    """Делает запрос к целевому сайту и возвращает контент"""
    try:
        async with httpx.AsyncClient(
            follow_redirects=True,
            timeout=10.0,
            headers={
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
            }
        ) as client:
            response = await client.get(url)
            
            # Возвращаем только HTML контент
            content_type = response.headers.get("content-type", "")
            if "text/html" in content_type:
                return {
                    "success": True,
                    "status_code": response.status_code,
                    "content": response.text,
                    "content_type": content_type
                }
            else:
                return {
                    "success": True,
                    "status_code": response.status_code,
                    "content": f"Контент не является HTML (тип: {content_type})",
                    "content_type": content_type
                }
    except httpx.TimeoutException:
        return {"success": False, "error": "Превышено время ожидания"}
    except httpx.RequestError as e:
        return {"success": False, "error": str(e)}
    except Exception as e:
        return {"success": False, "error": f"Неожиданная ошибка: {str(e)}"}


def generate_blocked_page(url: str, reason: str) -> str:
    """Генерирует HTML страницу блокировки"""
    return f"""
    <!DOCTYPE html>
    <html lang="ru">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Доступ заблокирован</title>
        <style>
            body {{
                font-family: Arial, sans-serif;
                display: flex;
                justify-content: center;
                align-items: center;
                height: 100vh;
                margin: 0;
                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            }}
            .container {{
                text-align: center;
                background: white;
                padding: 40px;
                border-radius: 10px;
                box-shadow: 0 10px 25px rgba(0,0,0,0.2);
                max-width: 500px;
            }}
            .icon {{
                font-size: 64px;
                margin-bottom: 20px;
            }}
            h1 {{
                color: #e74c3c;
                margin-bottom: 10px;
            }}
            .url {{
                color: #7f8c8d;
                word-break: break-all;
                margin: 15px 0;
                padding: 10px;
                background: #f8f9fa;
                border-radius: 5px;
            }}
            .reason {{
                color: #2c3e50;
                margin: 20px 0;
                font-size: 18px;
            }}
            .footer {{
                color: #95a5a6;
                font-size: 14px;
                margin-top: 30px;
            }}
        </style>
    </head>
    <body>
        <div class="container">
            <div class="icon">🚫</div>
            <h1>Доступ заблокирован</h1>
            <div class="url">{url}</div>
            <div class="reason">{reason}</div>
            <div class="footer">Family Proxy - Родительский контроль</div>
        </div>
    </body>
    </html>
    """

def check_url_and_log(url: str, blacklist_patterns: List[str]) -> dict:
    """
    Проверяет URL по чёрному списку.
    Возвращает: {"blocked": bool, "reason": str}
    """
    normalized = normalize_url(url)
    is_blocked, reason = check_url_against_blacklist(normalized, blacklist_patterns)
    
    return {
        "blocked": is_blocked,
        "reason": reason if is_blocked else "",
        "url": normalized
    }