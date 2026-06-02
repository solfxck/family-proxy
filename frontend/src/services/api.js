import axios from 'axios';

// Используем переменную окружения или дефолтный localhost для разработки
const API_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api';

// Создаем экземпляр axios
const api = axios.create({
    baseURL: API_URL,
    headers: {
        'Content-Type': 'application/json',
    },
});

// ПЕРЕХВАТЧИК ЗАПРОСОВ: автоматически добавляет JWT токен из localStorage
api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('token');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// ПЕРЕХВАТЧИК ОТВЕТОВ: обработка ошибок авторизации (п. 3.d.ii методички)
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401 || error.response?.status === 403) {
            console.warn('Сессия истекла или доступ запрещен. Выполняется выход...');
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            window.location.href = '/login'; // Редирект на страницу входа
        }
        return Promise.reject(error);
    }
);

export default api;