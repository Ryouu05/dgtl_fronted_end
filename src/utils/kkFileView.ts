const DEFAULT_KK_FILE_VIEW_BASE_URL = 'http://192.168.0.203:8012';

function toBase64Utf8(value: string): string {
  return btoa(
    encodeURIComponent(value).replace(/%([0-9A-F]{2})/g, (_, hex: string) =>
      String.fromCharCode(Number.parseInt(hex, 16)),
    ),
  );
}

function resolveKkFileViewBaseUrl(): string {
  const configured = import.meta.env.VITE_KK_FILE_VIEW_URL?.trim();
  if (configured) {
    return configured.replace(/\/+$/, '');
  }

  return DEFAULT_KK_FILE_VIEW_BASE_URL;
}

function appendFullFilename(url: string, filename: string): string {
  const trimmedUrl = url.trim();
  const trimmedFilename = filename.trim();
  if (!trimmedUrl || !trimmedFilename) {
    return trimmedUrl;
  }

  if (/([?&])fullfilename=/i.test(trimmedUrl)) {
    return trimmedUrl;
  }

  const separator = trimmedUrl.includes('?') ? '&' : '?';
  return `${trimmedUrl}${separator}fullfilename=${encodeURIComponent(trimmedFilename)}`;
}

export function buildKkFileViewPreviewUrl(fileUrl: string, fileName?: string): string {
  const normalizedUrl = appendFullFilename(fileUrl, fileName?.trim() || '');
  if (!normalizedUrl) {
    return '';
  }

  const encodedUrl = encodeURIComponent(toBase64Utf8(normalizedUrl));
  return `${resolveKkFileViewBaseUrl()}/onlinePreview?url=${encodedUrl}`;
}
