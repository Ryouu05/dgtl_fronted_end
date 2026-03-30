// src/utils/routeValidator.ts

/**
 * 有效的路由前缀列表
 */
const VALID_ROUTE_PREFIXES = [
  '/avatar',
  '/figure',
  '/voice',
  '/knowledge',
  '/background',
  '/home',
  '/message',
  '/dashboard',
  '/content',
  '/user',
  '/profile',
  '/resource-library',
];

function isRouteMatch(targetPath: string, prefix: string): boolean {
  return targetPath === prefix || targetPath.startsWith(`${prefix}/`);
}
export function validateRoute(targetPath: string): boolean {
  if (!targetPath || typeof targetPath !== 'string') {
    return false;
  }
  const normalizedPath = targetPath.startsWith('/') ? targetPath : `/${targetPath}`;
  return VALID_ROUTE_PREFIXES.some(prefix => isRouteMatch(normalizedPath, prefix));
}

/**
 * 验证路由并回退到安全路径
 * @param targetPath 目标路由路径
 * @returns 有效路由，如果无效则返回首页
 */
export function validateAndFallbackRoute(targetPath: string): string {
  if (validateRoute(targetPath)) {
    return targetPath;
  }

  // 回退到首页
  console.warn(`[RouteValidator] Invalid route: ${targetPath}, fallback to /`);
  return '/';
}
