/**
 * 用户角色类型
 */
export type UserRole = 'admin' | 'user';

/**
 * 从 localStorage 获取用户角色
 *
 * localStorage 中 userRole 的值：
 * - '0' 或 'admin': 管理员
 * - 其他值: 普通用户
 */
export function getUserRole(): UserRole {
  // 统一以 isAdmin() 的判断为准
  return isAdmin() ? 'admin' : 'user';
}

/**
 * 判断当前用户是否是管理员
 */
export function isAdmin(): boolean {
  const role = (localStorage.getItem('userRole') || '').toLowerCase();
  return role === '0' || role === 'admin';
}

/**
 * 设置用户角色（仅用于开发测试）
 */
export function setUserRole(role: UserRole): void {
  // 管理员设置为 '0'，普通用户设置为 '1'
  const roleValue = role === 'admin' ? '0' : '1';
  localStorage.setItem('userRole', roleValue);
  window.location.reload(); // 重新加载页面以应用新角色
}

/**
 * 清除用户角色设置
 */
export function clearUserRole(): void {
  localStorage.removeItem('userRole');
  window.location.reload();
}

/**
 * 检查用户是否已登录
 */
export function isLoggedIn(): boolean {
  return localStorage.getItem('isLoggedIn') === 'true' &&
         !!localStorage.getItem('token');
}

/**
 * 登出操作（清除登录状态）
 */
export function logout(): void {
  localStorage.removeItem('token');
  localStorage.removeItem('refreshToken');
  localStorage.removeItem('isLoggedIn');
  localStorage.removeItem('username');
  localStorage.removeItem('userRole');
  localStorage.removeItem('userId');
  window.location.href = '/#/login';
}
