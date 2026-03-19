/**
 * 剪贴板复制工具函数
 * 兼容 HTTPS 和 HTTP 环境
 *
 * @param text - 要复制的文本
 * @returns Promise<boolean> - 复制是否成功
 */

// todo 后续用插件
export async function copyToClipboard(text: string): Promise<boolean> {
  // 检查是否支持 navigator.clipboard API（需要 HTTPS 或 localhost）
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (error) {
      console.warn('Clipboard API failed, falling back to execCommand:', error);
      // 降级到 execCommand
      return fallbackCopyToClipboard(text);
    }
  } else {
    // 直接使用降级方案
    return fallbackCopyToClipboard(text);
  }
}

/**
 * 降级复制方案（兼容 HTTP 环境）
 * 使用 document.execCommand('copy')
 */
function fallbackCopyToClipboard(text: string): boolean {
  try {
    // 创建一个临时的 textarea 元素
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.left = '-999999px';
    textarea.style.top = '-999999px';
    document.body.appendChild(textarea);

    // 选中文本
    textarea.focus();
    textarea.select();
    textarea.setSelectionRange(0, text.length);

    // 执行复制命令
    const successful = document.execCommand('copy');

    // 移除临时元素
    document.body.removeChild(textarea);

    return successful;
  } catch (error) {
    console.error('Fallback copy to clipboard failed:', error);
    return false;
  }
}
