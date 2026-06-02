import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('blacklist');

  // Состояния данных
  const [categories, setCategories] = useState([]);
  const [blacklist, setBlacklist] = useState([]);
  const [users, setUsers] = useState([]);
  const [permissions, setPermissions] = useState([]);
  const [catalogSites, setCatalogSites] = useState([]);

  // Состояния форм
  const [newCategory, setNewCategory] = useState({ name: '', description: '' });
  const [newBlacklist, setNewBlacklist] = useState({ url_pattern: '', category_id: '' });
  const [newChild, setNewChild] = useState({ username: '', email: '', password: '' });
  const [newPermission, setNewPermission] = useState({ user_id: '', category_id: '', is_allowed: false });
  const [newSite, setNewSite] = useState({ name: '', url: '', description: '', category_id: '' });
  const [selectedChild, setSelectedChild] = useState(null);

  // Стили 
  const inputStyle = {
    width: '100%',
    padding: '10px',
    border: '1px solid #ccc',
    borderRadius: '4px',
    fontSize: '14px',
    marginBottom: '10px',
    boxSizing: 'border-box'
  };

  const selectStyle = {
    width: '100%',
    padding: '10px',
    border: '1px solid #ccc',
    borderRadius: '4px',
    fontSize: '14px',
    marginBottom: '10px',
    boxSizing: 'border-box',
    background: 'white'
  };

  const buttonStyle = {
    backgroundColor: '#4CAF50',
    color: 'white',
    padding: '10px 20px',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    fontWeight: 'bold'
  };

  const tabStyle = (tab) => ({
    backgroundColor: activeTab === tab ? '#4CAF50' : '#ddd',
    color: activeTab === tab ? 'white' : 'black',
    padding: '10px 20px',
    border: 'none',
    borderRadius: '8px 8px 0 0',
    cursor: 'pointer',
    fontWeight: 'bold',
    fontSize: '14px'
  });

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('role');
    navigate('/login');
  };

  // Загрузка данных
  const loadData = async () => {
    try {
      const [catRes, blRes, usersRes, permRes, sitesRes] = await Promise.all([
        api.get('/categories/'),
        api.get('/blacklist/'),
        api.get('/users/'),
        api.get('/permissions/'),
        api.get('/sites/all')
      ]);

      setCategories(catRes.data);
      setBlacklist(blRes.data);
      setUsers(usersRes.data);
      setPermissions(permRes.data);
      setCatalogSites(sitesRes.data);
    } catch (err) {
      console.error('Ошибка загрузки данных:', err);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Чёрный список
  const handleAddBlacklist = async (e) => {
    e.preventDefault();
    try {
      await api.post('/blacklist/', {
        url_pattern: newBlacklist.url_pattern,
        category_id: newBlacklist.category_id ? parseInt(newBlacklist.category_id) : null
      });
      setNewBlacklist({ url_pattern: '', category_id: '' });
      loadData();
    } catch (err) {
      alert('Ошибка: ' + (err.response?.data?.detail || 'Не удалось добавить сайт'));
    }
  };

  const handleDeleteBlacklist = async (id) => {
    if (confirm('Удалить этот сайт из чёрного списка?')) {
      try {
        await api.delete(`/blacklist/${id}`);
        loadData();
      } catch (err) {
        alert('Ошибка при удалении');
      }
    }
  };

  // Категории 
  const handleAddCategory = async (e) => {
    e.preventDefault();
    try {
      await api.post('/categories/', newCategory);
      setNewCategory({ name: '', description: '' });
      loadData();
    } catch (err) {
      alert('Ошибка: ' + (err.response?.data?.detail || 'Не удалось создать категорию'));
    }
  };

  // Дети
  const handleCreateChild = async (e) => {
    e.preventDefault();
    try {
      await api.post('/users/create-child', newChild);
      setNewChild({ username: '', email: '', password: '' });
      alert('Ребенок успешно добавлен в систему!');
      loadData();
    } catch (err) {
      alert('Ошибка: ' + (err.response?.data?.detail || 'Не удалось создать пользователя'));
    }
  };

  const handleDeleteUser = async (id) => {
    if (confirm('Удалить этого пользователя из системы?')) {
      try {
        await api.delete(`/users/${id}`);
        loadData();
        if (selectedChild?.id === id) setSelectedChild(null);
      } catch (err) {
        alert('Ошибка при удалении');
      }
    }
  };

  // Массовое управление разрешениями
  const handleQuickAllow = async (categoryId, categoryName) => {
    if (!newPermission.user_id) {
      alert('Сначала выберите ребёнка!');
      return;
    }
    try {
      await api.post('/permissions/upsert', {
        user_id: parseInt(newPermission.user_id),
        category_id: categoryId,
        is_allowed: true
      });
      alert(`✅ Категория "${categoryName}" РАЗРЕШЕНА`);
      loadData();
    } catch (err) {
      alert('Ошибка: ' + (err.response?.data?.detail || 'Не удалось обновить разрешение'));
    }
  };

  const handleQuickDeny = async (categoryId, categoryName) => {
    if (!newPermission.user_id) {
      alert('Сначала выберите ребёнка!');
      return;
    }
    try {
      await api.post('/permissions/upsert', {
        user_id: parseInt(newPermission.user_id),
        category_id: categoryId,
        is_allowed: false
      });
      alert(`🚫 Категория "${categoryName}" ЗАПРЕЩЕНА`);
      loadData();
    } catch (err) {
      alert('Ошибка: ' + (err.response?.data?.detail || 'Не удалось обновить разрешение'));
    }
  };

  // Каталог сайтов 
  const handleAddSite = async (e) => {
    e.preventDefault();
    try {
      await api.post('/sites/', {
        name: newSite.name,
        url: newSite.url,
        description: newSite.description,
        category_id: newSite.category_id ? parseInt(newSite.category_id) : null
      });
      setNewSite({ name: '', url: '', description: '', category_id: '' });
      alert('Сайт успешно добавлен в каталог!');
      loadData();
    } catch (err) {
      alert('Ошибка: ' + (err.response?.data?.detail || 'Не удалось добавить сайт в каталог'));
    }
  };

  const handleDeleteSite = async (id) => {
    if (confirm('Удалить этот сайт из каталога?')) {
      try {
        await api.delete(`/sites/${id}`);
        loadData();
      } catch (err) {
        alert('Ошибка при удалении');
      }
    }
  };

  // Получение настроек выбранного ребёнка
  const getChildPermissions = (childId) => {
    return permissions.filter(p => p.user_id === childId);
  };

  // === Словарь переводов категорий ===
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
    'food': 'Еда',
    'art': 'Искусство',
    'gaming': 'Игры',
    'search': 'Поиск'
  };

  const getCategoryDisplayName = (category) => {
    return categoryTranslations[category.name] || category.name;
  };

  return (
    <div style={{ padding: '2rem', maxWidth: '1200px', margin: '0 auto', fontFamily: 'Arial, sans-serif' }}>
      {/* заголовок */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <h1>‍💼 Панель управления (Родитель)</h1>
        <button
          onClick={handleLogout}
          style={{ backgroundColor: '#f44336', color: 'white', padding: '10px 20px', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
        >
          Выйти
        </button>
      </div>

      {/*  навигация */}
      <div style={{ display: 'flex', gap: '10px', marginBottom: '2rem', borderBottom: '2px solid #ddd', paddingBottom: '10px', flexWrap: 'wrap' }}>
        <button onClick={() => setActiveTab('blacklist')} style={tabStyle('blacklist')}>
          🚫 Чёрный список
        </button>
        <button onClick={() => setActiveTab('categories')} style={tabStyle('categories')}>
          📂 Категории
        </button>
        <button onClick={() => setActiveTab('users')} style={tabStyle('users')}>
          👨‍👩‍👧 Дети
        </button>
        <button onClick={() => setActiveTab('permissions')} style={tabStyle('permissions')}>
          ⚖️ Запреты/Разрешения
        </button>
        <button onClick={() => setActiveTab('sites')} style={tabStyle('sites')}>
          📚 Каталог сайтов
        </button>
      </div>

      {/* 1 вкладка ЧС */}
      {activeTab === 'blacklist' && (
        <div>
          <h2>🚫 Управление чёрным списком</h2>
          <form onSubmit={handleAddBlacklist} style={{ background: '#f9f9f9', padding: '1.5rem', borderRadius: '8px', marginBottom: '2rem' }}>
            <h3 style={{ marginTop: 0 }}>Добавить сайт в чёрный список</h3>
            <input
              type="text"
              placeholder="URL сайта (например, vk.com)"
              value={newBlacklist.url_pattern}
              onChange={(e) => setNewBlacklist({ ...newBlacklist, url_pattern: e.target.value })}
              required
              style={inputStyle}
            />
            <select
              value={newBlacklist.category_id}
              onChange={(e) => setNewBlacklist({ ...newBlacklist, category_id: e.target.value })}
              style={selectStyle}
            >
              <option value="">Без категории</option>
              {categories.map(cat => (
                <option key={cat.id} value={cat.id}>{getCategoryDisplayName(cat)}</option>
              ))}
            </select>
            <button type="submit" style={buttonStyle}>Добавить</button>
          </form>

          <table style={{ width: '100%', borderCollapse: 'collapse', background: 'white', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
            <thead>
              <tr style={{ background: '#4CAF50', color: 'white' }}>
                <th style={{ padding: '10px', textAlign: 'left' }}>URL</th>
                <th style={{ padding: '10px', textAlign: 'left' }}>Категория</th>
                <th style={{ padding: '10px', textAlign: 'left' }}>Действия</th>
              </tr>
            </thead>
            <tbody>
              {blacklist.map(item => (
                <tr key={item.id} style={{ borderBottom: '1px solid #ddd' }}>
                  <td style={{ padding: '10px', fontWeight: 'bold' }}>{item.url_pattern}</td>
                  <td style={{ padding: '10px' }}>
                    {categories.find(c => c.id === item.category_id) 
                      ? getCategoryDisplayName(categories.find(c => c.id === item.category_id))
                      : '—'}
                  </td>
                  <td style={{ padding: '10px' }}>
                    <button
                      onClick={() => handleDeleteBlacklist(item.id)}
                      style={{ backgroundColor: '#f44336', color: 'white', padding: '5px 10px', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
                    >
                      Удалить
                    </button>
                  </td>
                </tr>
              ))}
              {blacklist.length === 0 && (
                <tr>
                  <td colSpan="3" style={{ padding: '20px', textAlign: 'center', color: '#888' }}>
                    Чёрный список пуст
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* 2 вклдака категории */}
      {activeTab === 'categories' && (
        <div>
          <h2>📂 Категории сайтов</h2>
          <form onSubmit={handleAddCategory} style={{ background: '#f9f9f9', padding: '1.5rem', borderRadius: '8px', marginBottom: '2rem' }}>
            <h3 style={{ marginTop: 0 }}>Добавить категорию</h3>
            <input
              type="text"
              placeholder="Название (например, образование, игры)"
              value={newCategory.name}
              onChange={(e) => setNewCategory({ ...newCategory, name: e.target.value })}
              required
              style={inputStyle}
            />
            <input
              type="text"
              placeholder="Описание (необязательно)"
              value={newCategory.description}
              onChange={(e) => setNewCategory({ ...newCategory, description: e.target.value })}
              style={inputStyle}
            />
            <button type="submit" style={buttonStyle}>Создать категорию</button>
          </form>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '15px' }}>
            {categories.map(cat => {
              const count = catalogSites.filter(s => s.category_id === cat.id).length;
              return (
                <div key={cat.id} style={{ background: 'white', padding: '1rem', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
                  <div style={{ fontWeight: 'bold', fontSize: '16px', marginBottom: '5px' }}>
                    {getCategoryDisplayName(cat)}
                  </div>
                  <div style={{ color: '#666', fontSize: '14px', marginBottom: '10px' }}>
                    {cat.description || 'Нет описания'}
                  </div>
                  <div style={{ fontSize: '12px', color: '#aaa' }}>
                    Сайтов в каталоге: <strong style={{ color: '#4CAF50' }}>{count}</strong>
                  </div>
                </div>
              );
            })}
            {categories.length === 0 && (
              <div style={{ color: '#888', textAlign: 'center', gridColumn: '1 / -1', padding: '20px' }}>
                Категории не созданы
              </div>
            )}
          </div>
        </div>
      )}

      {/* 3 владка дети с просмотр. насроек */}
      {activeTab === 'users' && (
        <div>
          <h2>👨👩‍👧 Управление детьми</h2>
          <p style={{ color: '#666', marginBottom: '20px' }}>
            Создавайте учетные записи для детей. Нажмите на ребёнка, чтобы посмотреть его настройки.
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '20px' }}>
            <div style={{ background: '#f9f9f9', padding: '1.5rem', borderRadius: '8px', height: 'fit-content' }}>
              <h3 style={{ marginTop: 0 }}>Добавить ребенка</h3>
              <form onSubmit={handleCreateChild}>
                <input
                  type="text"
                  placeholder="Имя пользователя"
                  value={newChild.username}
                  onChange={(e) => setNewChild({ ...newChild, username: e.target.value })}
                  required
                  style={inputStyle}
                />
                <input
                  type="email"
                  placeholder="Email"
                  value={newChild.email}
                  onChange={(e) => setNewChild({ ...newChild, email: e.target.value })}
                  required
                  style={inputStyle}
                />
                <input
                  type="text"
                  placeholder="Пароль"
                  value={newChild.password}
                  onChange={(e) => setNewChild({ ...newChild, password: e.target.value })}
                  required
                  style={inputStyle}
                />
                <button type="submit" style={{ ...buttonStyle, width: '100%' }}>
                  Создать учетную запись
                </button>
              </form>
            </div>

            <div>
              <h3>Пользователи в системе ({users.filter(u => u.role === 'child').length})</h3>
              <table style={{ width: '100%', borderCollapse: 'collapse', background: 'white', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
                <thead>
                  <tr style={{ background: '#4CAF50', color: 'white' }}>
                    <th style={{ padding: '10px', textAlign: 'left' }}>Логин</th>
                    <th style={{ padding: '10px', textAlign: 'left' }}>Email</th>
                    <th style={{ padding: '10px', textAlign: 'left' }}>Действия</th>
                  </tr>
                </thead>
                <tbody>
                  {users.filter(u => u.role === 'child').map(user => (
                    <tr 
                      key={user.id} 
                      style={{ 
                        borderBottom: '1px solid #ddd',
                        cursor: 'pointer',
                        background: selectedChild?.id === user.id ? '#e3f2fd' : 'transparent'
                      }}
                      onClick={() => setSelectedChild(selectedChild?.id === user.id ? null : user)}
                    >
                      <td style={{ padding: '10px', fontWeight: 'bold' }}>{user.username}</td>
                      <td style={{ padding: '10px' }}>{user.email}</td>
                      <td style={{ padding: '10px' }}>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteUser(user.id);
                          }}
                          style={{ backgroundColor: '#f44336', color: 'white', padding: '5px 10px', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '12px' }}
                        >
                          Удалить
                        </button>
                      </td>
                    </tr>
                  ))}
                  {users.filter(u => u.role === 'child').length === 0 && (
                    <tr>
                      <td colSpan="3" style={{ padding: '20px', textAlign: 'center', color: '#888' }}>
                        Детей ещё не добавлено
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>

              {/* детал. ребенка */}
              {selectedChild && (
                <div style={{
                  marginTop: '20px',
                  background: '#e3f2fd',
                  padding: '20px',
                  borderRadius: '8px',
                  border: '2px solid #2196F3'
                }}>
                  <h3 style={{ marginTop: 0, color: '#1976D2' }}>
                     Настройки ребёнка: {selectedChild.username}
                  </h3>
                  
                  {(() => {
                    const childPerms = getChildPermissions(selectedChild.id);
                    if (childPerms.length === 0) {
                      return <p style={{ color: '#666' }}>Разрешения ещё не настроены. Перейдите во вкладку "Запреты/Разрешения".</p>;
                    }

                    const allowed = childPerms.filter(p => p.is_allowed);
                    const denied = childPerms.filter(p => !p.is_allowed);

                    return (
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                        <div>
                          <h4 style={{ color: '#4CAF50', marginBottom: '10px' }}>✅ Разрешённые категории</h4>
                          {allowed.length === 0 ? (
                            <p style={{ color: '#888', fontSize: '14px' }}>Нет разрешённых категорий</p>
                          ) : (
                            <ul style={{ margin: 0, paddingLeft: '20px' }}>
                              {allowed.map(perm => {
                                const cat = categories.find(c => c.id === perm.category_id);
                                const siteCount = cat ? catalogSites.filter(s => s.category_id === cat.id).length : 0;
                                return (
                                  <li key={perm.id} style={{ marginBottom: '8px', fontSize: '14px' }}>
                                    <strong>{cat ? getCategoryDisplayName(cat) : 'Неизвестно'}</strong>
                                    <span style={{ color: '#666', fontSize: '12px' }}> ({siteCount} сайтов)</span>
                                  </li>
                                );
                              })}
                            </ul>
                          )}
                        </div>
                        <div>
                          <h4 style={{ color: '#f44336', marginBottom: '10px' }}>🚫 Запрещённые категории</h4>
                          {denied.length === 0 ? (
                            <p style={{ color: '#888', fontSize: '14px' }}>Нет запрещённых категорий</p>
                          ) : (
                            <ul style={{ margin: 0, paddingLeft: '20px' }}>
                              {denied.map(perm => {
                                const cat = categories.find(c => c.id === perm.category_id);
                                const siteCount = cat ? catalogSites.filter(s => s.category_id === cat.id).length : 0;
                                return (
                                  <li key={perm.id} style={{ marginBottom: '8px', fontSize: '14px' }}>
                                    <strong>{cat ? getCategoryDisplayName(cat) : 'Неизвестно'}</strong>
                                    <span style={{ color: '#666', fontSize: '12px' }}> ({siteCount} сайтов)</span>
                                  </li>
                                );
                              })}
                            </ul>
                          )}
                        </div>
                      </div>
                    );
                  })()}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 4 вкалдка запреты/разрешения */}
      {activeTab === 'permissions' && (
        <div>
          <h2>⚖️ Запреты и разрешения</h2>
          <p style={{ color: '#666', marginBottom: '20px' }}>
            Выберите ребёнка и управляйте доступом к категориям сайтов одним кликом
          </p>

          <div style={{
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            color: 'white',
            padding: '25px',
            borderRadius: '12px',
            marginBottom: '30px',
            boxShadow: '0 4px 12px rgba(0,0,0,0.15)'
          }}>
            <h3 style={{ marginTop: 0, color: 'white', marginBottom: '10px' }}>⚡ Быстрое управление категориями</h3>
            <p style={{ opacity: 0.95, marginBottom: '20px', marginTop: 0 }}>
              Выберите ребёнка и одним кликом разрешите или запретите ему целую категорию сайтов
            </p>

            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold', fontSize: '14px' }}>
                 Выберите ребёнка:
              </label>
              <select
                value={newPermission.user_id}
                onChange={(e) => setNewPermission({ ...newPermission, user_id: e.target.value })}
                style={{
                  width: '100%',
                  padding: '12px',
                  borderRadius: '8px',
                  border: 'none',
                  fontSize: '15px',
                  boxSizing: 'border-box'
                }}
              >
                <option value="">-- Выберите ребёнка из списка --</option>
                {users
                  .filter(u => u.role === 'child')
                  .map(user => (
                    <option key={user.id} value={user.id}>
                      {user.username}
                    </option>
                  ))}
              </select>
            </div>

            {newPermission.user_id && (
              <>
                <label style={{ display: 'block', marginBottom: '12px', fontWeight: 'bold', fontSize: '14px' }}>
                  📂 Категории (управление одним кликом):
                </label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
                  {categories.map(cat => {
                    const count = catalogSites.filter(s => s.category_id === cat.id).length;
                    if (count === 0) return null;

                    const currentPerm = permissions.find(
                      p => p.user_id === parseInt(newPermission.user_id) && p.category_id === cat.id
                    );

                    return (
                      <div
                        key={cat.id}
                        style={{
                          background: 'rgba(255,255,255,0.15)',
                          padding: '10px',
                          borderRadius: '8px',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '8px',
                          minWidth: '180px'
                        }}
                      >
                        <div style={{ fontWeight: 'bold', fontSize: '14px' }}>
                          {getCategoryDisplayName(cat)}
                        </div>
                        <div style={{ fontSize: '12px', opacity: 0.9 }}>
                          {count} {count === 1 ? 'сайт' : count < 5 ? 'сайта' : 'сайтов'}
                        </div>
                        <div style={{ fontSize: '11px', opacity: 0.8 }}>
                          Статус:{' '}
                          {currentPerm ? (
                            currentPerm.is_allowed ? '✅ Разрешено' : '🚫 Запрещено'
                          ) : (
                            '⚪ Не настроено'
                          )}
                        </div>
                        <div style={{ display: 'flex', gap: '5px', marginTop: '5px' }}>
                          <button
                            onClick={() => handleQuickAllow(cat.id, getCategoryDisplayName(cat))}
                            style={{
                              background: currentPerm?.is_allowed ? '#2E7D32' : '#4CAF50',
                              color: 'white',
                              border: 'none',
                              padding: '6px 12px',
                              borderRadius: '4px',
                              cursor: 'pointer',
                              fontSize: '12px',
                              flex: 1,
                              fontWeight: 'bold'
                            }}
                          >
                            ✅ Разрешить
                          </button>
                          <button
                            onClick={() => handleQuickDeny(cat.id, getCategoryDisplayName(cat))}
                            style={{
                              background: !currentPerm || !currentPerm.is_allowed ? '#C62828' : '#f44336',
                              color: 'white',
                              border: 'none',
                              padding: '6px 12px',
                              borderRadius: '4px',
                              cursor: 'pointer',
                              fontSize: '12px',
                              flex: 1,
                              fontWeight: 'bold'
                            }}
                          >
                            🚫 Запретить
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* 5 вкалдка каталог сайтов */}
      {activeTab === 'sites' && (
        <div>
          <h2> Каталог сайтов</h2>
          <p style={{ color: '#666', marginBottom: '20px' }}>
            Эти сайты ребёнок видит в своём браузере в виде удобных плиток.
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '20px' }}>
            <div style={{ background: '#f9f9f9', padding: '1.5rem', borderRadius: '8px', height: 'fit-content' }}>
              <h3 style={{ marginTop: 0 }}>Добавить сайт</h3>
              <form onSubmit={handleAddSite}>
                <input
                  type="text"
                  placeholder="Название (например, YouTube Kids)"
                  value={newSite.name}
                  onChange={(e) => setNewSite({ ...newSite, name: e.target.value })}
                  required
                  style={inputStyle}
                />
                <input
                  type="text"
                  placeholder="URL (например, https://youtubekids.com)"
                  value={newSite.url}
                  onChange={(e) => setNewSite({ ...newSite, url: e.target.value })}
                  required
                  style={inputStyle}
                />
                <input
                  type="text"
                  placeholder="Описание (необязательно)"
                  value={newSite.description}
                  onChange={(e) => setNewSite({ ...newSite, description: e.target.value })}
                  style={inputStyle}
                />
                <select
                  value={newSite.category_id}
                  onChange={(e) => setNewSite({ ...newSite, category_id: e.target.value })}
                  style={selectStyle}
                >
                  <option value="">Без категории</option>
                  {categories.map(cat => (
                    <option key={cat.id} value={cat.id}>{getCategoryDisplayName(cat)}</option>
                  ))}
                </select>
                <button type="submit" style={{ ...buttonStyle, width: '100%' }}>
                  Добавить в каталог
                </button>
              </form>
            </div>

            <div>
              <h3>Сайты в каталоге ({catalogSites.length})</h3>
              <div style={{ display: 'grid', gap: '10px', maxHeight: '500px', overflowY: 'auto' }}>
                {catalogSites.map(site => {
                  const category = categories.find(c => c.id === site.category_id);
                  const favicon = site.icon_url || `https://www.google.com/s2/favicons?domain=${site.url}&sz=64`;

                  return (
                    <div key={site.id} style={{
                      background: 'white',
                      padding: '15px',
                      borderRadius: '8px',
                      boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '15px'
                    }}>
                      <img
                        src={favicon}
                        alt=""
                        style={{ width: '40px', height: '40px', borderRadius: '8px' }}
                        onError={(e) => { e.target.style.display = 'none'; }}
                      />
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 'bold', fontSize: '15px', marginBottom: '3px' }}>{site.name}</div>
                        <div style={{ fontSize: '12px', color: '#666', wordBreak: 'break-all' }}>{site.url}</div>
                        {site.description && (
                          <div style={{ fontSize: '12px', color: '#888', marginTop: '5px' }}>{site.description}</div>
                        )}
                        <div style={{ fontSize: '11px', color: '#aaa', marginTop: '5px' }}>
                          📂 {category ? getCategoryDisplayName(category) : 'Без категории'}
                        </div>
                      </div>
                      <button
                        onClick={() => handleDeleteSite(site.id)}
                        style={{ backgroundColor: '#f44336', color: 'white', padding: '8px 15px', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
                      >
                        Удалить
                      </button>
                    </div>
                  );
                })}
                {catalogSites.length === 0 && (
                  <div style={{ color: '#888', textAlign: 'center', padding: '30px' }}>
                    Каталог пуст. Добавьте первый сайт!
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;