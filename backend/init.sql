CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL CHECK (role IN ('admin', 'child')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS categories (
    id SERIAL PRIMARY KEY,
    name VARCHAR(50) UNIQUE NOT NULL,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS blacklist (
    id SERIAL PRIMARY KEY,
    url_pattern VARCHAR(255) NOT NULL,
    category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
    added_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS user_permissions (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    category_id INTEGER REFERENCES categories(id) ON DELETE CASCADE,
    is_allowed BOOLEAN DEFAULT FALSE,
    UNIQUE(user_id, category_id)
);

CREATE TABLE IF NOT EXISTS visit_logs (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    url VARCHAR(500) NOT NULL,
    visited_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    is_blocked BOOLEAN NOT NULL DEFAULT FALSE,
    block_reason TEXT
);

CREATE TABLE IF NOT EXISTS site_catalog (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    url VARCHAR(255) NOT NULL,
    description TEXT,
    category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
    icon_url VARCHAR(255),
    is_active BOOLEAN DEFAULT TRUE,
    added_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_blacklist_url ON blacklist(url_pattern);
CREATE INDEX IF NOT EXISTS idx_visit_logs_user ON visit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_site_catalog_name ON site_catalog(name);

INSERT INTO categories (name, description) VALUES
('education', 'Образовательные сайты'),
('entertainment', 'Развлечения: видео, музыка'),
('social', 'Социальные сети и мессенджеры'),
('news', 'Новостные порталы'),
('shopping', 'Интернет-магазины'),
('programming', 'Программирование и IT'),
('science', 'Наука и технологии'),
('sports', 'Спорт и фитнес'),
('travel', 'Путешествия и карты'),
('finance', 'Финансы и банки'),
('health', 'Здоровье и медицина'),
('food', 'Еда и рецепты'),
('art', 'Искусство и культура'),
('gaming', 'Онлайн-игры'),
('search', 'Поисковые системы')
ON CONFLICT (name) DO NOTHING;

-- Примеры сайтов
INSERT INTO site_catalog (name, url, description, category_id, is_active)
SELECT v.name, v.url, v.description, c.id, TRUE
FROM categories c, (VALUES
  ('Википедия', 'https://ru.wikipedia.org', 'Свободная энциклопедия'),
  ('Учи.ру', 'https://uchi.ru', 'Интерактивные уроки'),
  ('Khan Academy', 'https://www.khanacademy.org', 'Бесплатное образование'),
  ('YouTube Kids', 'https://youtubekids.com', 'Безопасный YouTube'),
  ('Google', 'https://www.google.com', 'Поисковая система'),
  ('GitHub', 'https://github.com', 'Платформа для разработчиков')
) AS v(name, url, description)
WHERE c.name = 'education' OR c.name = 'entertainment' OR c.name = 'search' OR c.name = 'programming';

-- Создание админа (пароль: admin123)
INSERT INTO users (username, email, password_hash, role) VALUES
('superadmin', 'admin@family.local', 
 '$2b$12$LJ3m4ys3Lk0T0RqQvYq8eOGmKq8JQqZ9qZ9qZ9qZ9qZ9qZ9qZ9qZ9',
 'admin')
ON CONFLICT (username) DO NOTHING;