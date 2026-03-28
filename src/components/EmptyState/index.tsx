import React from 'react';
import './EmptyState.scss';

/**
 * EmptyState 组件 Props
 */
export interface EmptyStateProps {
  /** FontAwesome 图标名称（如 'inbox', 'file', 'video'） */
  icon?: string;
  /** 自定义图标样式类名 */
  iconClassName?: string;
  /** 主要提示文本（必填） */
  text: string;
  /** 次要提示文本（可选） */
  hint?: string;
  /** 操作按钮配置（可选） */
  action?: {
    text: string;
    onClick: () => void;
    icon?: string;
  };
  /** 自定义容器样式类名 */
  className?: string;
  /** 尺寸预设 */
  size?: 'small' | 'medium' | 'large';
}

/**
 * EmptyState 通用空状态组件
 *
 * 用于统一展示列表为空、搜索无结果等空状态场景
 *
 * @example
 * // 基础用法
 * <EmptyState text="暂无数据" />
 *
 * @example
 * // 自定义图标
 * <EmptyState icon="video" text="暂无视频资源" />
 *
 * @example
 * // 带提示和操作按钮
 * <EmptyState
 *   icon="folder-open"
 *   text="暂无资源库"
 *   hint="创建您的第一个资源库"
 *   action={{
 *     text: '新建资源库',
 *     icon: 'plus',
 *     onClick: handleCreate
 *   }}
 * />
 */
const EmptyState: React.FC<EmptyStateProps> = ({
  icon = 'inbox',
  iconClassName = '',
  text,
  hint,
  action,
  className = '',
  size = 'medium',
}) => {
  return (
    <div className={`empty-state size-${size} ${className}`}>
      <div className={`empty-icon ${iconClassName}`}>
        <i className={`fas fa-${icon}`}></i>
      </div>
      <p className="empty-text">{text}</p>
      {hint && <p className="empty-hint">{hint}</p>}
      {action && (
        <div className="empty-action">
          <button className="btn" onClick={action.onClick}>
            {action.icon && <i className={`fas fa-${action.icon}`}></i>}
            {action.text}
          </button>
        </div>
      )}
    </div>
  );
};

export default EmptyState;
