import { useMemo, useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMessageContext } from '@/contexts/MessageContext';
import type { MessageItem, MessageFilters } from '@/types/message';

/**
 * useMessages - 消息中心自定义Hook
 *
 * 提供消息列表的核心功能和交互方法
 */
export const useMessages = () => {
  const { state, dispatch, initMessages, updateFilters, toggleSelection, clearSelection, markAsRead, markAllAsRead, deleteMessages } = useMessageContext();
  const navigate = useNavigate();

  const { messages, initializedRole, filters, selectedIds } = state;

  // ============================================================================
  // 1. Initialization
  // ============================================================================
  useEffect(() => {
    if (initializedRole) return;

    // 根据当前用户角色初始化模拟数据
    // TODO: 从API获取真实数据
    const mockMessages: MessageItem[] = [
      {
        id: '1',
        role: 'avatar',
        title: '新声音模型已发布',
        content: '新的AI声音模型"温柔女声"已发布，点击查看详情。',
        category: 'update',
        isRead: false,
        priority: 'high',
        createTime: '2025-03-26T10:30:00',
        readTime: null,
        route: '/avatar/voices',
        routeParams: {},
      },
      {
        id: '2',
        role: 'avatar',
        title: '形象审核通过',
        content: '您提交的形象"温柔护士"已通过审核。',
        category: 'audit',
        isRead: false,
        priority: 'medium',
        createTime: '2025-03-26T09:15:00',
        readTime: null,
        route: '/avatar/images',
        routeParams: {},
      },
      {
        id: '3',
        role: 'avatar',
        title: '系统维护通知',
        content: '系统将于今晚22:00-24:00进行维护，请提前保存工作。',
        category: 'system',
        isRead: true,
        priority: 'low',
        createTime: '2025-03-25T18:00:00',
        readTime: '2025-03-25T18:30:00',
        route: null,
        routeParams: {},
      },
    ];

    initMessages(mockMessages, 'avatar');
  }, [initializedRole, initMessages]);

  // ============================================================================
  // 2. Computed Values
  // ============================================================================

  /**
   * 最新未读消息Top10（用于Header下拉展示）
   */
  const latestUnreadTop10 = useMemo(() => {
    const unreadMessages = messages.filter(msg => !msg.isRead);
    const sorted = [...unreadMessages].sort(
      (a, b) => new Date(b.createTime).getTime() - new Date(a.createTime).getTime()
    );
    return sorted.slice(0, 10);
  }, [messages]);

  /**
   * 过滤和排序后的消息列表（用于页面展示）
   */
  const filteredAndSortedMessages = useMemo(() => {
    let result = [...messages];

    // 1. 关键词过滤
    if (filters.keyword) {
      const keyword = filters.keyword.toLowerCase();
      result = result.filter(
        msg =>
          msg.title.toLowerCase().includes(keyword) ||
          msg.content.toLowerCase().includes(keyword)
      );
    }

    // 2. 分类过滤
    if (filters.category !== 'all') {
      result = result.filter(msg => msg.category === filters.category);
    }

    // 3. 已读状态过滤
    if (filters.isRead === 'read') {
      result = result.filter(msg => msg.isRead);
    } else if (filters.isRead === 'unread') {
      result = result.filter(msg => !msg.isRead);
    }

    // 4. 优先级过滤
    if (filters.priority !== 'all') {
      result = result.filter(msg => msg.priority === filters.priority);
    }

    // 5. 时间范围过滤
    if (filters.startDate) {
      result = result.filter(msg => new Date(msg.createTime) >= new Date(filters.startDate!));
    }
    if (filters.endDate) {
      result = result.filter(msg => new Date(msg.createTime) <= new Date(filters.endDate!));
    }

    // 6. 排序
    result.sort((a, b) => {
      const aValue = a[filters.sortField];
      const bValue = b[filters.sortField];

      if (aValue === bValue) return 0;

      let comparison = 0;
      if (aValue < bValue) {
        comparison = -1;
      } else {
        comparison = 1;
      }

      return filters.sortOrder === 'asc' ? comparison : -comparison;
    });

    return result;
  }, [messages, filters]);

  /**
   * 统计信息
   */
  const stats = useMemo(() => {
    const total = messages.length;
    const unread = messages.filter(msg => !msg.isRead).length;
    const read = total - unread;

    const categoryCount = messages.reduce((acc, msg) => {
      acc[msg.category] = (acc[msg.category] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const priorityCount = messages.reduce((acc, msg) => {
      acc[msg.priority] = (acc[msg.priority] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return { total, unread, read, categoryCount, priorityCount };
  }, [messages]);

  /**
   * 是否全选
   */
  const isAllSelected = useMemo(() => {
    return filteredAndSortedMessages.length > 0 && selectedIds.size === filteredAndSortedMessages.length;
  }, [filteredAndSortedMessages, selectedIds]);

  /**
   * 是否部分选中
   */
  const isSomeSelected = useMemo(() => {
    return selectedIds.size > 0 && selectedIds.size < filteredAndSortedMessages.length;
  }, [selectedIds, filteredAndSortedMessages]);

  // ============================================================================
  // 3. Actions
  // ============================================================================

  /**
   * 全选/取消全选
   */
  const toggleSelectAll = useCallback(() => {
    if (isAllSelected) {
      clearSelection();
    } else {
      filteredAndSortedMessages.forEach(msg => selectedIds.add(msg.id));
      dispatch({ type: 'INIT_MESSAGES', payload: { messages, role: initializedRole || 'avatar' } });
    }
  }, [isAllSelected, clearSelection, filteredAndSortedMessages, selectedIds, messages, initializedRole, dispatch]);

  /**
   * 批量标记已读
   */
  const batchMarkAsRead = useCallback(() => {
    if (selectedIds.size === 0) return;

    selectedIds.forEach(id => {
      dispatch({ type: 'MARK_AS_READ', payload: id });
    });
  }, [selectedIds, dispatch]);

  /**
   * 批量删除
   */
  const batchDelete = useCallback(() => {
    if (selectedIds.size === 0) return;

    const idsToDelete = Array.from(selectedIds);
    deleteMessages(idsToDelete);
  }, [selectedIds, deleteMessages]);

  /**
   * 处理并查看消息
   */
  const goProcessAndRead = useCallback((message: MessageItem) => {
    // 1. 标记为已读
    if (!message.isRead) {
      markAsRead(message.id);
    }

    // 2. 如果有路由，跳转到对应页面
    if (message.route) {
      // 验证路由是否有效
      const validRoutes = ['/avatar/voices', '/avatar/images', '/avatar/backgrounds', '/avatar/knowledge'];
      if (validRoutes.includes(message.route)) {
        navigate(message.route, { state: message.routeParams });
      } else {
        console.warn(`Invalid route: ${message.route}`);
      }
    }
  }, [markAsRead, navigate]);

  // ============================================================================
  // 4. Return
  // ============================================================================
  return {
    // State
    messages,
    filteredAndSortedMessages,
    filters,
    selectedIds,
    initializedRole,

    // Computed
    latestUnreadTop10,
    stats,
    isAllSelected,
    isSomeSelected,

    // Actions
    updateFilters,
    toggleSelection,
    clearSelection,
    toggleSelectAll,
    markAsRead,
    markAllAsRead,
    batchMarkAsRead,
    deleteMessages,
    batchDelete,
    goProcessAndRead,
  };
};

/**
 * 类型导出
 */
export type UseMessagesReturn = ReturnType<typeof useMessages>;
