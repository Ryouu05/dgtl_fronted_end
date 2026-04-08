export function withUploadSubdir(url?: string | null, subdir = 'dhlive2d'): string {
  if (!url) {
    return '';
  }

  const normalizedSubdir = subdir.replace(/^\/+|\/+$/g, '');
  if (!normalizedSubdir) {
    return url;
  }

  if (url.includes(`/upload/${normalizedSubdir}/`)) {
    return url;
  }

  if (url.startsWith('/upload/')) {
    return url.replace('/upload/', `/upload/${normalizedSubdir}/`);
  }

  if (/^https?:\/\//i.test(url)) {
    return url.replace(/(https?:\/\/[^/]+\/upload\/)(?![^/]+\/)/i, `$1${normalizedSubdir}/`);
  }

  return url;
}

export function withoutUploadSubdir(url?: string | null, subdir = 'dhlive2d'): string {
  if (!url) {
    return '';
  }

  const normalizedSubdir = subdir.replace(/^\/+|\/+$/g, '');
  if (!normalizedSubdir) {
    return url;
  }

  if (url.includes(`/upload/${normalizedSubdir}/`)) {
    return url.replace(`/upload/${normalizedSubdir}/`, '/upload/');
  }

  return url;
}
