import { Navigate } from 'react-router-dom';

const ProtectedRoute = ({ children }) => {
  const token = localStorage.getItem('token');

  if (!token) {
    // Если токена нет — редирект на логин
    return <Navigate to="/login" replace />;
  }

  // Если токен есть — показываем защищенную страницу
  return children;
};

export default ProtectedRoute;