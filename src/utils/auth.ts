/**
 * 用户角色类型
 */
export type UserRole = 'admin' | 'user';

/**
 * 从 localStorage 获取用户角色
 *
 * localStorage 中 userRole 的值：
 * - '0': 管理员
 * - 其他值: 普通用户
 */
export function getUserRole(): UserRole {
  // 从 localStorage 读取 userRole（注意：是 userRole 不是 user_role）
  const storedRole = localStorage.getItem('userRole');

  // '0' 表示管理员
  if (storedRole === '0') {
    return 'admin';
  }

  // 其他值表示普通用户
  return 'user';
}

/**
 * 判断当前用户是否是管理员
 */
export function isAdmin(): boolean {
  return localStorage.getItem('userRole') === '0';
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
