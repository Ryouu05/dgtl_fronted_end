import React from 'react';
import { useMessages } from '@/hooks/useMessages';

// ============================================================================
// Component: MessageList
// ============================================================================
/**
 * MessageList - 消息列表组件
 *
 * 展示消息列表表格，支持选择、点击查看等功能
 *
 * @component
 * @example
 * ```tsx
 * <MessageList />
 * ```
 */
export const MessageList: React.FC = () => {
  const {
    filteredAndSortedMessages,
    selectedIds,
    toggleSelection,
    goProcessAndRead,
  } = useMessages();

  // ============================================================================
  // Handlers
  // ============================================================================

  /**
   * 处理消息项点击
   */
  const handleMessageClick = (message: any) => {
    goProcessAndRead(message);
  };

  /**
   * 获取分类标签文本
   */
  const getCategoryLabel = (category: string) => {
    const categoryMap: Record<string, string> = {
      system: '系统通知',
      task: '任务消息',
      audit: '审核消息',
      update: '更新消息',
    };
    return categoryMap[category] || category;
  };

  /**
   * 获取优先级标签文本
   */
  const getPriorityLabel = (priority: string) => {
    const priorityMap: Record<string, string> = {
      high: '高',
      medium: '中',
      low: '低',
    };
    return priorityMap[priority] || priority;
  };

  /**
   * 获取优先级颜色类名
   */
  const getPriorityClass = (priority: string) => {
    const priorityClassMap: Record<string, string> = {
      high: 'badge-error',
      medium: 'badge-warning',
      low: 'badge-success',
    };
    return priorityClassMap[priority] || 'badge-neutral';
  };

  /**
   * 格式化时间
   */
  const formatTime = (timeString: string) => {
    const date = new Date(timeString);
    const now = new Date();
    const diff = now.getTime() - date.getTime();

    if (diff < 60000) return '刚刚';
    if (diff < 3600000) return `${Math.floor(diff / 60000)}分钟前`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}小时前`;
    if (diff < 604800000) return `${Math.floor(diff / 86400000)}天前`;

    return date.toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  // ============================================================================
  // Render
  // ============================================================================

  return (
    <div className="message-list">
      {filteredAndSortedMessages.length === 0 ? (
        <div className="message-list__empty">
          <div className="message-list__empty-icon">📭</div>
          <div className="message-list__empty-text">暂无消息</div>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="table table-zebra table-compact message-list__table">
            {/* 表头 */}
            <thead>
              <tr>
                <th className="w-12">选择</th>
                <th className="w-32">分类</th>
                <th>消息内容</th>
                <th className="w-24">优先级</th>
                <th className="w-40">时间</th>
                <th className="w-20">状态</th>
              </tr>
            </thead>

            {/* 表体 */}
            <tbody>
              {filteredAndSortedMessages.map((message) => (
                <tr
                  key={message.id}
                  className={`message-list__row ${!message.isRead ? 'message-list__row--unread' : ''} ${
                    selectedIds.has(message.id) ? 'message-list__row--selected' : ''
                  }`}
                >
                  {/* 选择复选框 */}
                  <td>
                    <input
                      type="checkbox"
                      className="checkbox checkbox-sm"
                      checked={selectedIds.has(message.id)}
                      onChange={() => toggleSelection(message.id)}
                      onClick={(e) => e.stopPropagation()}
                    />
                  </td>

                  {/* 分类 */}
                  <td>
                    <div className="badge badge-outline badge-sm">
                      {getCategoryLabel(message.category)}
                    </div>
                  </td>

                  {/* 消息内容 */}
                  <td>
                    <button
                      className="message-list__content-btn"
                      onClick={() => handleMessageClick(message)}
                    >
                      <div className="message-list__title">
                        {!message.isRead && (
                          <span className="message-list__unread-dot">•</span>
                        )}
                        {message.title}
                      </div>
                      <div className="message-list__text">
                        {message.content}
                      </div>
                    </button>
                  </td>

                  {/* 优先级 */}
                  <td>
                    <div className={`badge badge-sm ${getPriorityClass(message.priority)}`}>
                      {getPriorityLabel(message.priority)}
                    </div>
                  </td>

                  {/* 时间 */}
                  <td>
                    <div className="text-sm opacity-70">
                      {formatTime(message.createTime)}
                    </div>
                  </td>

                  {/* 状态 */}
                  <td>
                    {message.isRead ? (
                      <span className="text-xs opacity-60">已读</span>
                    ) : (
                      <span className="text-xs font-semibold text-primary">未读</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default MessageList;
