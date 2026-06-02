import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

const Login = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    
    try {
      // запрос к нашему API
      const response = await api.post('/auth/login', { username, password });
      
      // Сохраняем токен (п. 3.b.ii методички)
      localStorage.setItem('token', response.data.access_token);
      
      // для простоты перенаправляем на /me чтобы узнать роль
      const userResponse = await api.get('/auth/me');
      const role = userResponse.data.role;
      localStorage.setItem('role', role);

      // редирект в зависимости от роли
      if (role === 'admin') {
        navigate('/admin');
      } else {
        navigate('/child');
      }
    } catch (err) {
      setError('Неверный логин или пароль');
      console.error(err);
    }
  };

  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
      <div style={{ background: 'white', padding: '2rem', borderRadius: '8px', boxShadow: '0 4px 6px rgba(0,0,0,0.1)', width: '300px' }}>
        <h2>Вход в Family Proxy</h2>
        {error && <div className="error">{error}</div>}
        <form onSubmit={handleSubmit}>
          <input
            type="text"
            placeholder="Имя пользователя"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
          />
          <input
            type="password"
            placeholder="Пароль"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <button type="submit">Войти</button>
        </form>
        <p style={{marginTop: '10px', fontSize: '14px'}}>
          Нет аккаунта? <a href="/register">Зарегистрироваться</a>
        </p>
      </div>
    </div>
  );
};

export default Login;