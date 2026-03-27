import { useEffect } from 'react';

export interface ToastProps {
  /** Toast 消息内容 */
  message: string;
  /** Toast 类型 */
  type?: 'success' | 'error' | 'info' | 'warning';
  /** 是否显示 Toast */
  show: boolean;
  /** 显示时长（毫秒），0 表示不自动关闭 */
  duration?: number;
  /** 关闭回调 */
  onClose?: () => void;
}

/**
 * Toast 提示组件
 *
 * 用于显示临时通知消息
 *
 * @example
 * ```tsx
 * <Toast
 *   message="操作成功"
 *   type="success"
 *   show={true}
 *   duration={3000}
 *   onClose={() => setShowToast(false)}
 * />
 * ```
 */
export default function Toast({
  message,
  type = 'info',
  show,
  duration = 3000,
  onClose,
}: ToastProps) {
  // 使用 useEffect 管理定时器生命周期，避免重复设置
  useEffect(() => {
    if (show && duration > 0) {
      const timer = setTimeout(() => {
        onClose?.();
      }, duration);

      // 清理函数：组件卸载或依赖变化时清除定时器
      return () => clearTimeout(timer);
    }
  }, [show, duration, onClose]);

  if (!show) return null;

  return (
    <div className={`toast toast-${type}`}>
      {message}
    </div>
  );
}
