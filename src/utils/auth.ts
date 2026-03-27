/**
 * 用户角色类型
 */
export type UserRole = 'admin' | 'user';

/**
 * 从环境变量或 localStorage 获取用户角色
 *
 * 开发环境：可以通过 VITE_USER_ROLE 环境变量指定
 * 生产环境：应该从真实的 auth context 或 API 获取
 */
export function getUserRole(): UserRole {
  // 1. 优先从环境变量读取（用于开发测试）
  const envRole = import.meta.env.VITE_USER_ROLE as UserRole;
  if (envRole === 'admin' || envRole === 'user') {
    return envRole;
  }

  // 2. 从 localStorage 读取（用于切换角色测试）
  const storedRole = localStorage.getItem('user_role') as UserRole;
  if (storedRole === 'admin' || storedRole === 'user') {
    return storedRole;
  }

  // 3. 默认为管理员（开发阶段）
  return 'admin';

  // TODO: 生产环境应该从真实的 auth context 获取
  // const { user } = useAuth();
  // return user?.role || 'user';
}

/**
 * 设置用户角色（仅用于开发测试）
 */
export function setUserRole(role: UserRole): void {
  localStorage.setItem('user_role', role);
  window.location.reload(); // 重新加载页面以应用新角色
}

/**
 * 清除用户角色设置
 */
export function clearUserRole(): void {
  localStorage.removeItem('user_role');
  window.location.reload();
}
