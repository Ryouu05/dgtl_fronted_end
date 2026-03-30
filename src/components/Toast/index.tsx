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
}: ToastProps) {
  if (!show) return null;

  return (
    <div className={`toast toast-${type}`}>
      {message}
    </div>
  );
}
