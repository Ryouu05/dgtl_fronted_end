const DEFAULT_API_BASE_URL = 'http://192.168.0.203:10002/api/v1';

export function getFullImageUrl(url?: string | null): string {
  if (!url) {
    return '';
  }

  const normalizedUrl = url.trim();
  if (!normalizedUrl) {
    return '';
  }

  if (/^(https?:\/\/|data:|blob:)/i.test(normalizedUrl)) {
    return normalizedUrl;
  }

  const apiBaseUrl = import.meta.env.VITE_API_URL || DEFAULT_API_BASE_URL;
  const baseUrl = apiBaseUrl.replace(/\/api\/v\d+$/, '');
  const path = normalizedUrl.startsWith('/') ? normalizedUrl : `/${normalizedUrl}`;

  return `${baseUrl}${path}`;
}
