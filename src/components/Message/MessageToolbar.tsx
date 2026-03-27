import React from 'react';
import { useMessages } from '@/hooks/useMessages';

// ============================================================================
// Component: MessageToolbar
// ============================================================================
/**
 * MessageToolbar - 消息工具栏组件
 *
 * 提供消息列表的筛选、搜索、批量操作等功能
 *
 * @component
 * @example
 * ```tsx
 * <MessageToolbar />
 * ```
 */
export const MessageToolbar: React.FC = () => {
  const {
    filters,
    stats,
    selectedIds,
    isAllSelected,
    isSomeSelected,
    updateFilters,
    toggleSelectAll,
    clearSelection,
    markAllAsRead,
    batchMarkAsRead,
    batchDelete,
  } = useMessages();

  // ============================================================================
  // Handlers
  // ============================================================================

  /**
   * 关键词搜索
   */
  const handleKeywordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    updateFilters({ keyword: e.target.value });
  };

  /**
   * 清空搜索关键词
   */
  const handleClearKeyword = () => {
    updateFilters({ keyword: '' });
  };

  /**
   * 分类筛选
   */
  const handleCategoryChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    updateFilters({
      category: e.target.value as 'all' | 'system' | 'task',
    });
  };

  /**
   * 已读状态筛选
   */
  const handleIsReadChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    updateFilters({
      isRead: e.target.value as 'all' | 'read' | 'unread',
    });
  };

  /**
   * 优先级筛选
   */
  const handlePriorityChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    updateFilters({
      priority: e.target.value as 'all' | 'high' | 'medium' | 'low',
    });
  };

  /**
   * 排序字段切换
   */
  const handleSortFieldChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    updateFilters({
      sortField: e.target.value as 'createTime' | 'readTime',
    });
  };

  /**
   * 排序顺序切换
   */
  const handleSortOrderToggle = () => {
    updateFilters({
      sortOrder: filters.sortOrder === 'desc' ? 'asc' : 'desc',
    });
  };

  /**
   * 全选/取消全选
   */
  const handleToggleSelectAll = () => {
    toggleSelectAll();
  };

  /**
   * 批量标记已读
   */
  const handleBatchMarkAsRead = () => {
    batchMarkAsRead();
  };

  /**
   * 批量删除
   */
  const handleBatchDelete = () => {
    if (window.confirm(`确定要删除选中的 ${selectedIds.size} 条消息吗？`)) {
      batchDelete();
    }
  };

  /**
   * 全部标记已读
   */
  const handleMarkAllAsRead = () => {
    if (window.confirm('确定要将所有消息标记为已读吗？')) {
      markAllAsRead();
    }
  };

  // ============================================================================
  // Render
  // ============================================================================

  return (
    <div className="message-toolbar">
      {/* 第一行：搜索框 + 分类筛选 + 已读筛选 + 优先级筛选 */}
      <div className="message-toolbar__row message-toolbar__row--primary">
        {/* 搜索框 */}
        <div className="message-toolbar__search">
          <input
            type="text"
            placeholder="搜索消息标题或内容..."
            className="input input-bordered input-sm w-full message-toolbar__search-input"
            value={filters.keyword}
            onChange={handleKeywordChange}
          />
          {filters.keyword && (
            <button
              className="btn btn-ghost btn-xs btn-circle message-toolbar__search-clear"
              onClick={handleClearKeyword}
              aria-label="清空搜索"
            >
              ✕
            </button>
          )}
        </div>

        {/* 分类筛选 */}
        <select
          className="select select-bordered select-sm message-toolbar__select"
          value={filters.category}
          onChange={handleCategoryChange}
        >
          <option value="all">全部分类</option>
          <option value="system">系统通知</option>
          <option value="task">任务消息</option>
          <option value="audit">审核消息</option>
          <option value="update">更新消息</option>
        </select>

        {/* 已读状态筛选 */}
        <select
          className="select select-bordered select-sm message-toolbar__select"
          value={filters.isRead}
          onChange={handleIsReadChange}
        >
          <option value="all">全部状态</option>
          <option value="unread">未读</option>
          <option value="read">已读</option>
        </select>

        {/* 优先级筛选 */}
        <select
          className="select select-bordered select-sm message-toolbar__select"
          value={filters.priority}
          onChange={handlePriorityChange}
        >
          <option value="all">全部优先级</option>
          <option value="high">高优先级</option>
          <option value="medium">中优先级</option>
          <option value="low">低优先级</option>
        </select>
      </div>

      {/* 第二行：全选复选框 + 排序控制 + 批量操作按钮 + 统计信息 */}
      <div className="message-toolbar__row message-toolbar__row--secondary">
        {/* 全选复选框 */}
        <label className="label cursor-pointer gap-2 message-toolbar__checkbox">
          <input
            type="checkbox"
            className="checkbox checkbox-sm"
            checked={isAllSelected}
            ref={(ref) => {
              if (ref) {
                ref.indeterminate = isSomeSelected;
              }
            }}
            onChange={handleToggleSelectAll}
          />
          <span className="label-text">全选</span>
        </label>

        {/* 排序控制 */}
        <div className="message-toolbar__sort">
          <select
            className="select select-bordered select-xs message-toolbar__sort-select"
            value={filters.sortField}
            onChange={handleSortFieldChange}
          >
            <option value="createTime">按创建时间</option>
            <option value="readTime">按阅读时间</option>
          </select>
          <button
            className="btn btn-ghost btn-xs btn-circle message-toolbar__sort-order"
            onClick={handleSortOrderToggle}
            aria-label={`当前排序：${filters.sortOrder === 'desc' ? '降序' : '升序'}`}
          >
            {filters.sortOrder === 'desc' ? '↓' : '↑'}
          </button>
        </div>

        {/* 批量操作按钮 */}
        <div className="message-toolbar__batch-actions">
          {selectedIds.size > 0 && (
            <>
              <button
                className="btn btn-sm btn-ghost message-toolbar__batch-btn"
                onClick={handleBatchMarkAsRead}
                disabled={selectedIds.size === 0}
              >
                标记已读 ({selectedIds.size})
              </button>
              <button
                className="btn btn-sm btn-error message-toolbar__batch-btn message-toolbar__batch-btn--danger"
                onClick={handleBatchDelete}
                disabled={selectedIds.size === 0}
              >
                删除 ({selectedIds.size})
              </button>
            </>
          )}
        </div>

        {/* 全部标记已读按钮 */}
        {stats.unread > 0 && selectedIds.size === 0 && (
          <button
            className="btn btn-sm btn-primary message-toolbar__mark-all"
            onClick={handleMarkAllAsRead}
          >
            全部标记已读
          </button>
        )}

        {/* 统计信息 */}
        <div className="message-toolbar__stats">
          <span className="text-sm">
            共 {stats.total} 条消息，未读 {stats.unread} 条
          </span>
        </div>
      </div>
    </div>
  );
};

export default MessageToolbar;
