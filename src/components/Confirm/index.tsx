
import './index.scss';

/**
 * Confirm 组件 Props
 */
export interface ConfirmProps {
  /** 是否打开弹窗 */
  open: boolean;
  /** 弹窗标题 */
  title: string;
  /** 弹窗描述 */
  description?: string;
  /** 自定义内容（React节点） */
  content?: React.ReactNode;
  /** 确认按钮文案 */
  confirmText?: string;
  /** 取消按钮文案 */
  cancelText?: string;
  /** 按钮视觉变体 */
  variant?: 'danger' | 'primary';
  /** 确认回调 */
  onConfirm: () => void;
  /** 取消回调 */
  onCancel: () => void;
}

/**
 * 通用确认弹窗组件
 */
export default function Confirm({
  open,
  title,
  description,
  content,
  confirmText = '确认',
  cancelText = '取消',
  variant = 'primary',
  onConfirm,
  onCancel,
}: ConfirmProps) {
  if (!open) return null;

  const confirmButtonClass = `btn confirm-modal__confirm ${variant === 'danger' ? 'btn-danger' : 'btn-primary'}`;

  return (
    <div
      className="modal modal-open confirm-modal-backdrop"
      role="dialog"
      aria-modal="true"
      onClick={onCancel}
    >
      <div
        className="modal-box confirm-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="confirm-modal__title-row">
          {variant === 'danger' && <i className="fas fa-exclamation-triangle warning-icon"></i>}
          <h3 className="confirm-modal__title">{title}</h3>
        </div>

        {description && <p className="confirm-modal__text">{description}</p>}

        {content && <div className="confirm-modal__content">{content}</div>}

        <div className="confirm-modal__actions">
          <button
            type="button"
            className="btn btn-ghost btn-cancel"
            onClick={onCancel}
          >
            {cancelText}
          </button>
          <button
            type="button"
            className={confirmButtonClass}
            onClick={onConfirm}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}
