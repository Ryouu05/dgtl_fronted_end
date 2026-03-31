/**
 * 剪贴板复制工具函数
 * 兼容 HTTPS 和 HTTP 环境
 *
 * @param text - 要复制的文本
 * @returns Promise<boolean> - 复制是否成功
 */

export async function copyToClipboard(text: string): Promise<boolean> {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (error) {
      console.warn('Clipboard API failed, falling back to execCommand:', error);
      return fallbackCopyToClipboard(text);
    }
  }
  return fallbackCopyToClipboard(text);
}

/**
 * 降级复制方案（兼容 HTTP 环境）
 * @deprecated document.execCommand('copy') is deprecated but kept for HTTP compatibility
 */
function fallbackCopyToClipboard(text: string): boolean {
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.left = '-999999px';
    textarea.style.top = '-999999px';
    document.body.appendChild(textarea);

    textarea.focus();
    textarea.select();

    const successful = document.execCommand('copy');

    document.body.removeChild(textarea);

    return successful;
  } catch (error) {
    console.error('Fallback copy to clipboard failed:', error);
    return false;
  }
}
