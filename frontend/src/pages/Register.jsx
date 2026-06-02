import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

const Register = () => {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    
    try {
      await api.post('/auth/register', { 
        username, 
        email, 
        password
      });
      
      setSuccess('Учетная запись успешно создана! Теперь вы можете войти.');
      
      setTimeout(() => {
        navigate('/login');
      }, 2000);
      
    } catch (err) {
      const errorMsg = err.response?.data?.detail || 'Ошибка при регистрации';
      setError(Array.isArray(errorMsg) ? errorMsg[0].msg : errorMsg);
    }
  };

  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', background: '#f0f2f5' }}>
      <div style={{ background: 'white', padding: '2rem', borderRadius: '8px', boxShadow: '0 4px 6px rgba(0,0,0,0.1)', width: '400px' }}>
        <h2>Регистрация ребенка</h2>
        <p style={{color: '#666', marginBottom: '20px', fontSize: '14px'}}>
          Создайте учетную запись для доступа к интернету. Все новые пользователи получают статус "Ребенок".
        </p>
        
        {error && <div className="error" style={{background: '#ffebee', padding: '10px', borderRadius: '4px', marginBottom: '10px', color: 'red'}}>{error}</div>}
        {success && <div style={{background: '#e8f5e9', padding: '10px', borderRadius: '4px', marginBottom: '10px', color: 'green'}}>{success}</div>}
        
        <form onSubmit={handleSubmit}>
          <input
            type="text"
            placeholder="Имя пользователя"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
          />
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <input
            type="password"
            placeholder="Пароль"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          
          <button type="submit" style={{width: '100%'}}>Зарегистрироваться</button>
        </form>
        
        <p style={{marginTop: '15px', fontSize: '14px', textAlign: 'center'}}>
          Уже есть аккаунт? <a href="/login">Войти</a>
        </p>
      </div>
    </div>
  );
};

export default Register;