/**
 * 图片 URL 处理工具函数
 */

/**
 * 获取完整的图片 URL
 * @param url 后端返回的图片路径（可能是完整URL或相对路径）
 * @returns 完整的图片 URL
 */
export function getFullImageUrl(url?: string | null): string {
  if (!url) {
    return '';
  }

  // 如果已经是完整的 http/https URL，直接返回
  if (/^https?:\/\//i.test(url)) {
    return url;
  }

  // 从环境变量获取 API 基础 URL
  // const apiBaseUrl = import.meta.env.VITE_API_URL || 'http://192.168.0.203:10002/api/v1';
  const apiBaseUrl = 'http://192.168.0.203:10002';

  // 提取基础 URL（去掉 /api/v1 后缀）
  const baseUrl = apiBaseUrl.replace(/\/api\/v\d+$/, '');

  // 确保路径以 / 开头
  const path = url.startsWith('/') ? url : `/${url}`;

  return `${baseUrl}${path}`;
}
