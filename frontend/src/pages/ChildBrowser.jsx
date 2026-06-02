import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

const categoryTranslations = {
  'education': 'Образование',
  'entertainment': 'Развлечения',
  'social': 'Социальные сети',
  'news': 'Новости',
  'shopping': 'Покупки',
  'programming': 'Программирование',
  'science': 'Наука',
  'sports': 'Спорт',
  'travel': 'Путешествия',
  'finance': 'Финансы',
  'health': 'Здоровье',
  'food': 'Еда и рецепты',
  'art': 'Искусство',
  'gaming': 'Игры',
  'search': 'Поиск'
};

const getCategoryDisplayName = (categoryName) => {
  return categoryTranslations[categoryName] || categoryName;
};

const ChildBrowser = () => {
  const navigate = useNavigate();

  // Состояния данных
  const [sites, setSites] = useState([]);
  const [categories, setCategories] = useState([]);
  const [stats, setStats] = useState(null);
  const [history, setHistory] = useState([]);

  // Состояния UI 
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [customUrl, setCustomUrl] = useState('');

  // Окно блокировки
  const [blockedModal, setBlockedModal] = useState({
    show: false,
    url: '',
    reason: ''
  });

  const [loading, setLoading] = useState(false);

  // Выход из системы
  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('role');
    navigate('/login');
  };

  // Загрузка всех данных при входе
  const loadData = async () => {
    try {
      const [sitesRes, catRes, statsRes, historyRes] = await Promise.all([
        api.get('/sites/'),
        api.get('/categories/'),
        api.get('/proxy/statistics'),
        api.get('/proxy/history')
      ]);

      setSites(sitesRes.data);
      setCategories(catRes.data);
      setStats(statsRes.data);
      setHistory(historyRes.data);
    } catch (err) {
      console.error('Ошибка загрузки данных:', err);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Фильтрация сайтов по названию и категории
  const filteredSites = sites.filter(site => {
    const matchesSearch =
      site.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (site.description && site.description.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesCategory =
      selectedCategory === 'all' || site.category_id === parseInt(selectedCategory);

    return matchesSearch && matchesCategory;
  });

  // Обработка клика по плитке сайта
  const handleSiteClick = async (site) => {
    setLoading(true);
    try {
      const response = await api.get('/proxy/goto', {
        params: { url: site.url }
      });

      if (response.data.allowed) {
        window.open(site.url, '_blank');
      } else {
        setBlockedModal({
          show: true,
          url: site.url,
          reason: response.data.reason
        });
      }
    } catch (err) {
      console.error('Ошибка проверки URL:', err);
      alert('Не удалось проверить сайт. Попробуй позже.');
    } finally {
      setLoading(false);
      loadData();
    }
  };

  // Проверка произвольного URL
  const handleCustomUrlCheck = async (e) => {
    e.preventDefault();
    if (!customUrl.trim()) return;

    let urlToCheck = customUrl.trim();
    if (!urlToCheck.startsWith('http://') && !urlToCheck.startsWith('https://')) {
      urlToCheck = 'https://' + urlToCheck;
    }

    setLoading(true);
    try {
      const response = await api.get('/proxy/goto', {
        params: { url: urlToCheck }
      });

      if (response.data.allowed) {
        window.open(urlToCheck, '_blank');
        setCustomUrl('');
      } else {
        setBlockedModal({
          show: true,
          url: urlToCheck,
          reason: response.data.reason
        });
      }
    } catch (err) {
      console.error('Ошибка:', err);
      alert('Не удалось проверить сайт.');
    } finally {
      setLoading(false);
      loadData();
    }
  };

  // Закрытие модалки блокировки
  const closeBlockedModal = () => {
    setBlockedModal({ show: false, url: '', reason: '' });
  };

  // получение сайта через Google S2 
  const getFavicon = (url) => {
    try {
      const hostname = new URL(url).hostname;
      return `https://www.google.com/s2/favicons?domain=${hostname}&sz=128`;
    } catch {
      return null;
    }
  };

  return (
    <div style={{ minHeight: '100vh', background: '#f0f4f8', fontFamily: 'Arial, sans-serif' }}>

      {/* заголовок */}
      <header style={{
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        color: 'white',
        padding: '20px 30px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        boxShadow: '0 2px 10px rgba(0,0,0,0.1)'
      }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '24px' }}>🔒 Family Browser</h1>
          <p style={{ margin: '5px 0 0', opacity: 0.9, fontSize: '14px' }}>
            Безопасный интернет для детей
          </p>
        </div>
        <button
          onClick={handleLogout}
          style={{
            background: 'rgba(255,255,255,0.2)',
            border: '2px solid white',
            color: 'white',
            padding: '8px 20px',
            borderRadius: '20px',
            cursor: 'pointer',
            fontWeight: 'bold'
          }}
        >
          Выйти
        </button>
      </header>

      {/* стат */}
      {stats && (
        <div style={{
          background: 'white',
          padding: '15px 30px',
          display: 'flex',
          gap: '30px',
          borderBottom: '1px solid #e0e0e0'
        }}>
          <div>
            <div style={{ fontSize: '12px', color: '#888', textTransform: 'uppercase' }}>Всего посещений</div>
            <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#4CAF50' }}>{stats.total_visits}</div>
          </div>
          <div>
            <div style={{ fontSize: '12px', color: '#888', textTransform: 'uppercase' }}>Разрешено</div>
            <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#2196F3' }}>{stats.allowed_visits}</div>
          </div>
          <div>
            <div style={{ fontSize: '12px', color: '#888', textTransform: 'uppercase' }}>Заблокировано</div>
            <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#f44336' }}>{stats.blocked_visits}</div>
          </div>
        </div>
      )}

      <div style={{ padding: '30px', maxWidth: '1400px', margin: '0 auto' }}>

        {/* поиск */}
        <div style={{ marginBottom: '20px' }}>
          <input
            type="text"
            placeholder="🔍 Поиск сайта по названию..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              width: '100%',
              padding: '15px 20px',
              fontSize: '16px',
              border: '2px solid #e0e0e0',
              borderRadius: '12px',
              boxSizing: 'border-box',
              background: 'white'
            }}
          />
        </div>

        {/* категории с каунтами */}
        <div style={{ display: 'flex', gap: '10px', marginBottom: '30px', flexWrap: 'wrap' }}>
          <button
            onClick={() => setSelectedCategory('all')}
            style={{
              padding: '10px 20px',
              borderRadius: '20px',
              border: 'none',
              background: selectedCategory === 'all' ? '#667eea' : '#e0e0e0',
              color: selectedCategory === 'all' ? 'white' : '#333',
              cursor: 'pointer',
              fontWeight: 'bold',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}
          >
            🌐 Все
            <span style={{
              background: 'rgba(255,255,255,0.3)',
              padding: '2px 8px',
              borderRadius: '10px',
              fontSize: '12px'
            }}>
              {sites.length}
            </span>
          </button>

          {categories.map(cat => {
            const count = sites.filter(s => s.category_id === cat.id).length;
            if (count === 0) return null;

            return (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id.toString())}
                style={{
                  padding: '10px 20px',
                  borderRadius: '20px',
                  border: 'none',
                  background: selectedCategory === cat.id.toString() ? '#667eea' : '#e0e0e0',
                  color: selectedCategory === cat.id.toString() ? 'white' : '#333',
                  cursor: 'pointer',
                  fontWeight: 'bold',
                  textTransform: 'capitalize',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px'
                }}
              >
                {getCategoryDisplayName(cat.name)}
                <span style={{
                  background: 'rgba(255,255,255,0.3)',
                  padding: '2px 8px',
                  borderRadius: '10px',
                  fontSize: '12px'
                }}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* квадратики сайтов */}
        {filteredSites.length === 0 ? (
          <div style={{
            textAlign: 'center',
            padding: '60px 20px',
            color: '#888',
            background: 'white',
            borderRadius: '12px'
          }}>
            <div style={{ fontSize: '48px', marginBottom: '20px' }}>🔍</div>
            <h3>Ничего не найдено</h3>
            <p>Попробуй изменить запрос или выбрать другую категорию</p>
          </div>
        ) : (
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
            gap: '20px',
            marginBottom: '40px'
          }}>
            {filteredSites.map(site => {
              const favicon = getFavicon(site.url);
              const firstLetter = site.name.charAt(0).toUpperCase();

              return (
                <div
                  key={site.id}
                  onClick={() => !loading && handleSiteClick(site)}
                  style={{
                    background: 'white',
                    borderRadius: '16px',
                    padding: '25px 15px',
                    textAlign: 'center',
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
                    border: '2px solid transparent'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = 'translateY(-4px)';
                    e.currentTarget.style.boxShadow = '0 8px 20px rgba(0,0,0,0.15)';
                    e.currentTarget.style.borderColor = '#667eea';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.08)';
                    e.currentTarget.style.borderColor = 'transparent';
                  }}
                >
                  {favicon ? (
                    <img
                      src={favicon}
                      alt=""
                      style={{ width: '64px', height: '64px', marginBottom: '12px' }}
                      onError={(e) => {
                        e.target.style.display = 'none';
                        e.target.nextSibling.style.display = 'flex';
                      }}
                    />
                  ) : null}
                  <div style={{
                    width: '64px',
                    height: '64px',
                    borderRadius: '50%',
                    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                    color: 'white',
                    fontSize: '28px',
                    fontWeight: 'bold',
                    display: favicon ? 'none' : 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    margin: '0 auto 12px'
                  }}>
                    {firstLetter}
                  </div>
                  <div style={{ fontWeight: 'bold', color: '#333', marginBottom: '5px', fontSize: '14px' }}>
                    {site.name}
                  </div>
                  {site.description && (
                    <div style={{ fontSize: '12px', color: '#888', lineHeight: '1.3' }}>
                      {site.description}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* юрл */}
        <div style={{
          background: 'white',
          borderRadius: '16px',
          padding: '25px',
          boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
          marginBottom: '20px'
        }}>
          <h3 style={{ margin: '0 0 15px', color: '#333' }}>🌐 Ввести адрес сайта вручную</h3>
          <form onSubmit={handleCustomUrlCheck} style={{ display: 'flex', gap: '10px' }}>
            <input
              type="text"
              placeholder="example.com или https://example.com"
              value={customUrl}
              onChange={(e) => setCustomUrl(e.target.value)}
              style={{
                flex: 1,
                padding: '12px 16px',
                border: '2px solid #e0e0e0',
                borderRadius: '8px',
                fontSize: '15px'
              }}
            />
            <button
              type="submit"
              disabled={loading}
              style={{
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                color: 'white',
                border: 'none',
                padding: '12px 30px',
                borderRadius: '8px',
                fontWeight: 'bold',
                cursor: loading ? 'not-allowed' : 'pointer',
                fontSize: '15px'
              }}
            >
              {loading ? 'Проверка...' : 'Перейти'}
            </button>
          </form>
          <p style={{ margin: '10px 0 0', fontSize: '13px', color: '#888' }}>
            💡 Сайт будет проверен по чёрному списку перед открытием
          </p>
        </div>

        {/* история */}
        <div style={{
          background: 'white',
          borderRadius: '16px',
          padding: '25px',
          boxShadow: '0 2px 8px rgba(0,0,0,0.08)'
        }}>
          <h3 style={{ margin: '0 0 15px', color: '#333' }}>📜 Моя история посещений</h3>

          {history.length === 0 ? (
            <p style={{ color: '#888', textAlign: 'center', padding: '20px' }}>
              История пока пуста. Начни посещать сайты!
            </p>
          ) : (
            <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
              {history.slice(0, 20).map(log => (
                <div key={log.id} style={{
                  padding: '12px',
                  borderBottom: '1px solid #f0f0f0',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}>
                  <div>
                    <div style={{
                      fontWeight: '500',
                      color: '#333',
                      wordBreak: 'break-all',
                      fontSize: '14px'
                    }}>
                      {log.url}
                    </div>
                    <div style={{ fontSize: '12px', color: '#888', marginTop: '4px' }}>
                      {new Date(log.visited_at).toLocaleString('ru-RU')}
                    </div>
                  </div>
                  <div style={{
                    padding: '6px 12px',
                    borderRadius: '12px',
                    fontSize: '12px',
                    fontWeight: 'bold',
                    background: log.is_blocked ? '#ffebee' : '#e8f5e9',
                    color: log.is_blocked ? '#f44336' : '#4CAF50'
                  }}>
                    {log.is_blocked ? '🚫 Заблокировано' : '✅ Разрешено'}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* блокировка */}
      {blockedModal.show && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.7)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 1000,
          padding: '20px'
        }} onClick={closeBlockedModal}>
          <div style={{
            background: 'white',
            borderRadius: '20px',
            padding: '40px',
            maxWidth: '500px',
            textAlign: 'center',
            boxShadow: '0 20px 60px rgba(0,0,0,0.3)'
          }} onClick={(e) => e.stopPropagation()}>
            <div style={{ fontSize: '80px', marginBottom: '20px' }}>🚫</div>
            <h2 style={{ color: '#f44336', margin: '0 0 15px' }}>Доступ заблокирован</h2>
            <p style={{ color: '#666', fontSize: '15px', wordBreak: 'break-all', marginBottom: '10px' }}>
              {blockedModal.url}
            </p>
            <p style={{
              background: '#ffebee',
              color: '#f44336',
              padding: '15px',
              borderRadius: '10px',
              fontSize: '14px',
              marginBottom: '25px'
            }}>
              {blockedModal.reason}
            </p>
            <p style={{ color: '#888', fontSize: '14px', marginBottom: '25px' }}>
              Обратись к родителям, если считаешь, что это ошибка.
            </p>
            <button
              onClick={closeBlockedModal}
              style={{
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                color: 'white',
                border: 'none',
                padding: '12px 40px',
                borderRadius: '25px',
                fontSize: '16px',
                fontWeight: 'bold',
                cursor: 'pointer'
              }}
            >
              Понятно
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default ChildBrowser;