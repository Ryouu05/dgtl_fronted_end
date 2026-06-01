/**
 * 文档文件图标工具
 * 使用内联 SVG data URI，无需后端提供静态文件
 */

function getExtFromURL(raw?: string): string {
  const value = (raw || '').trim();
  if (!value) return '';
  try {
    const parsed = new URL(value, 'http://localhost');
    const path = parsed.pathname || value;
    const idx = path.lastIndexOf('.');
    return idx >= 0 ? path.slice(idx + 1).toLowerCase() : '';
  } catch {
    const idx = value.lastIndexOf('.');
    return idx >= 0 ? value.slice(idx + 1).toLowerCase() : '';
  }
}

function getExtFromName(name?: string): string {
  const value = (name || '').trim();
  if (!value) return '';
  const idx = value.lastIndexOf('.');
  return idx >= 0 ? value.slice(idx + 1).toLowerCase() : '';
}

/**
 * 生成带折角效果的文档图标 SVG
 */
function makeDocSVG(
  ext: string,
  label: string,
  color: string,
  darkColor: string
): string {
  // 对 label 进行 XML 转义，避免特殊字符导致 SVG 解析失败
  const safeLabel = label.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  // 为每个扩展名生成唯一的 gradient ID
  const gradientId = `docGrad-${ext}`;
  
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 96">
  <defs>
    <linearGradient id="${gradientId}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${color}"/>
      <stop offset="100%" stop-color="${darkColor}"/>
    </linearGradient>
  </defs>
  <path d="M6 4A4 4 0 004 0h48l20 20v68a4 4 0 01-4 4H8a4 4 0 01-4-4V4z" fill="url(#${gradientId})" transform="translate(2,4)"/>
  <path d="M48 0l20 20H52a4 4 0 01-4-4V0z" fill="rgba(255,255,255,0.25)" transform="translate(2,4)"/>
  <text x="40" y="82" text-anchor="middle" fill="#fff" font-size="13" font-weight="700" font-family="system-ui,sans-serif">${safeLabel}</text>
  <path d="M52 0l20 20" stroke="rgba(255,255,255,0.15)" fill="none" stroke-width="1" transform="translate(2,4)"/>
</svg>`;
}

const iconMap: Record<string, { ext: string; label: string; color: string; dark: string }> = {
  pdf:  { ext: 'pdf',  label: 'PDF',  color: '#F04E4E', dark: '#C03030' },
  doc:  { ext: 'doc',  label: 'DOC',  color: '#4A8AF4', dark: '#2B6AD0' },
  docx: { ext: 'docx', label: 'DOCX', color: '#4A8AF4', dark: '#2B6AD0' },
  xls:  { ext: 'xls',  label: 'XLS',  color: '#2DAD5C', dark: '#1B8A42' },
  xlsx: { ext: 'xlsx', label: 'XLSX', color: '#2DAD5C', dark: '#1B8A42' },
  csv:  { ext: 'csv',  label: 'CSV',  color: '#2DAD5C', dark: '#1B8A42' },
  ppt:  { ext: 'ppt',  label: 'PPT',  color: '#E8842A', dark: '#C46A18' },
  pptx: { ext: 'pptx', label: 'PPTX', color: '#E8842A', dark: '#C46A18' },
  txt:  { ext: 'txt',  label: 'TXT',  color: '#8C8C8C', dark: '#6B6B6B' },
  zip:  { ext: 'zip',  label: 'ZIP',  color: '#A66BBE', dark: '#884E9E' },
  rar:  { ext: 'rar',  label: 'RAR',  color: '#A66BBE', dark: '#884E9E' },
  '7z': { ext: '7z',   label: '7Z',   color: '#A66BBE', dark: '#884E9E' },
};

const defaultIcon = { ext: 'file', label: 'FILE', color: '#6B7280', dark: '#4B5563' };

// 缓存已生成的 data URI，避免重复编码
const cache = new Map<string, string>();

function getIconDataURI(ext: string): string {
  if (cache.has(ext)) return cache.get(ext)!;
  const icon = iconMap[ext] || defaultIcon;
  const svg = makeDocSVG(icon.ext, icon.label, icon.color, icon.dark);
  const uri = `data:image/svg+xml,${encodeURIComponent(svg)}`;
  cache.set(ext, uri);
  return uri;
}

/**
 * 获取文档图标的路径（data URI）
 * 优先从文件名取扩展名，其次从 URL 取
 */
export function getDocFileIconPath(originalName?: string, fileUrl?: string): string {
  const ext = getExtFromName(originalName) || getExtFromURL(fileUrl);
  return getIconDataURI(ext);
}

/**
 * 获取文档图标的完整 URL（data URI）
 * 与 getDocFileIconPath 相同，保留向后兼容
 */
export function getDocFileIconUrl(originalName?: string, fileUrl?: string): string {
  return getDocFileIconPath(originalName, fileUrl);
}
