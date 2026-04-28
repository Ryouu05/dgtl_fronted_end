import React, { useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMessages } from '@/hooks/useMessages';
import './index.scss';

// ============================================================================
// Component: MessageDropdown
// ============================================================================
/**
 * MessageDropdown - 消息下拉面板组件
 *
 * 展示顶部消息铃铛图标 + 未读数量徽标 + 点击展开下拉面板（Top10未读消息列表）
 *
 * @component
 * @example
 * ```tsx
 * <MessageDropdown />
 * ```
 */
export const MessageDropdown: React.FC = () => {
  const navigate = useNavigate();
  const {
    latestUnreadTop10,
    stats,
    goProcessAndRead,
    markAllAsRead,
  } = useMessages();

  const dropdownRef = useRef<HTMLDetailsElement>(null);

  // ============================================================================
  // Effects
  // ============================================================================

  /**
   * 点击外部自动关闭下拉面板
   */
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        dropdownRef.current.open = false;
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // ============================================================================
  // Render
  // ============================================================================

  return (
    <details
      ref={dropdownRef}
      className="message-dropdown dropdown dropdown-end"
    >
      {/* 触发按钮：消息铃铛图标 + 未读数量徽标 */}
      <summary
        className="btn btn-ghost btn-circle message-dropdown__trigger"
        role="button"
      >
        <div className="indicator">
          {/* 消息铃铛图标 */}
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-6 w-6"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
            />
          </svg>

          {/* 未读数量徽标 */}
          {stats.unread > 0 && (
            <span className="badge badge-sm badge-primary message-dropdown__badge">
              {stats.unread > 99 ? '99+' : stats.unread}
            </span>
          )}
        </div>
      </summary>

      {/* 下拉面板内容 */}
      <div className="dropdown-content menu bg-base-100 rounded-box shadow-lg w-96 p-4 message-dropdown__content">
        {/* 头部：标题 + 全部标记已读按钮 */}
        <div className="message-dropdown__header">
          <h3 className="message-dropdown__title">消息通知</h3>
          {stats.unread > 0 && (
            <button
              className="btn btn-xs btn-ghost message-dropdown__mark-all"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                markAllAsRead();
              }}
            >
              全部已读
            </button>
          )}
        </div>

        {/* 消息列表 */}
        <ul className="message-dropdown__list">
          {latestUnreadTop10.length === 0 ? (
            <li className="message-dropdown__empty">暂无未读消息</li>
          ) : (
            latestUnreadTop10.map((message) => (
              <li key={message.id}>
                <button
                  className="message-dropdown__item"
                  onClick={() => goProcessAndRead(message)}
                >
                  {/* 消息内容 */}
                  <div className="message-dropdown__item-content">
                    <div className="message-dropdown__item-title">
                      {message.title}
                    </div>
                    <div className="message-dropdown__item-text">
                      {message.content}
                    </div>
                  </div>

                  {/* 消息时间 */}
                  <div className="message-dropdown__item-time">
                    {message.time}
                  </div>
                </button>
              </li>
            ))
          )}
        </ul>

        {/* 底部：查看全部消息链接 */}
        {latestUnreadTop10.length > 0 && (
          <div className="message-dropdown__footer">
            <a
              href="/messages"
              className="btn btn-block btn-sm btn-primary message-dropdown__view-all"
              onClick={(e) => {
                e.preventDefault();
                dropdownRef.current && (dropdownRef.current.open = false);
                navigate('/message');
              }}
            >
              查看全部消息
            </a>
          </div>
        )}
      </div>
    </details>
  );
};

export default MessageDropdown;
