import { Navigate } from 'react-router-dom';
import { isLoggedIn } from '@/utils/auth';

interface AuthGuardProps {
  children: React.ReactNode;
}

// 公开路由列表（不需要登录即可访问）
const PUBLIC_PATHS = ['/login', '/register', '/user-agreement', '/privacy-policy'];

export default function AuthGuard({ children }: AuthGuardProps) {
  // 检查当前路径是否为公开路径（HashRouter: #/xxx -> /xxx）
  const currentPath = (window.location.hash.replace(/^#/, '') || '/').replace(/\/+$/, '') || '/';
  const isPublicPath = PUBLIC_PATHS.some(path => currentPath === path || currentPath.startsWith(path + '/'));

  // 如果是公开路径，直接渲染子组件
  if (isPublicPath) {
    return <>{children}</>;
  }

  // 如果未登录，重定向到登录页
  if (!isLoggedIn()) {
    return <Navigate to="/login" replace />;
  }

  // 已登录，渲染子组件
  return <>{children}</>;
}
