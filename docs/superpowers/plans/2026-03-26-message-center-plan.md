# 消息中心模块实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**目标:** 构建一个完整的消息中心模块，包括顶部通知下拉面板和独立的消息管理页面，支持用户端/管理端双角色适配，使用 React Context + useReducer 实现状态管理。

**架构:** 采用三层架构：展示层（Header下拉面板 + 消息中心页面）→ 状态层（React Context + Reducer）→ 数据层（Mock数据模板）。状态管理使用 React Context + useReducer，符合项目开发规范，无需引入额外依赖。

**技术栈:** React 18、TypeScript、React Router v6、DaisyUI、Tailwind CSS、React Context API

---

## 文件结构概览

本计划将创建以下文件：

**新增文件 (11个):**
1. `src/types/message.ts` - 消息类型定义
2. `src/utils/messageTemplate.ts` - 消息模板生成工具
3. `src/utils/routeValidator.ts` - 路由验证工具
4. `src/contexts/MessageContext.tsx` - React Context + Reducer
5. `src/hooks/useMessages.ts` - 自定义Hook封装业务逻辑
6. `src/components/Message/MessageDropdown.tsx` - 消息下拉面板组件
7. `src/components/Message/MessageList.tsx` - 消息列表组件
8. `src/components/Message/MessageToolbar.tsx` - 工具栏组件
9. `src/components/Message/index.scss` - 组件样式
10. `src/pages/Message/index.tsx` - 消息中心页面
11. `src/pages/Message/index.scss` - 页面样式

**修改文件 (4个):**
1. `src/router/index.tsx` - 添加 `/message` 路由
2. `src/components/layout/Header.tsx` - 集成通知功能
3. `src/components/layout/Header.scss` - 新增下拉面板样式
4. `src/App.tsx` - 包裹 MessageProvider

---

## 阶段一：基础设施 (1.5天)

### Task 1: 创建消息类型定义

**文件:**
- Create: `src/types/message.ts`

- [ ] **Step 1: 创建类型定义文件**

```typescript
// src/types/message.ts

/**
 * 消息实体类型
 */
export interface MessageItem {
  /** 消息唯一标识 */
  id: string;
  /** 消息主题 */
  title: string;
  /** 消息内容 */
  content: string;
  /** 消息类型：system-系统通知, task-任务消息 */
  type: 'system' | 'task';
  /** 消息状态：unread-未读, read-已读 */
  status: 'unread' | 'read';
  /** 展示时间（格式化后的字符串） */
  time: string;
  /** 排序时间戳（毫秒） */
  timestamp: number;
  /** 前往处理页面路径 */
  targetPath: string;
  /** 角色可见范围 */
  roleScope: 'user' | 'admin';
}

/**
 * 消息筛选条件
 */
export interface MessageFilters {
  /** 关键词搜索 */
  keyword: string;
  /** 状态筛选 */
  status: 'all' | 'unread' | 'read';
  /** 类型筛选 */
  type: 'all' | 'system' | 'task';
  /** 时间排序 */
  order: 'desc' | 'asc';
}

/**
 * 消息状态类型
 */
export type MessageStatus = 'unread' | 'read';

/**
 * 消息类型
 */
export type MessageType = 'system' | 'task';

/**
 * 角色类型
 */
export type MessageRole = 'user' | 'admin';
```

- [ ] **Step 2: 提交类型定义**

```bash
git add src/types/message.ts
git commit -m "feat: 添加消息类型定义"
```

---

### Task 2: 创建消息模板生成工具

**文件:**
- Create: `src/utils/messageTemplate.ts`

- [ ] **Step 1: 创建消息模板工具**

```typescript
// src/utils/messageTemplate.ts
import { MessageItem } from '@/types/message';

/**
 * 生成模拟消息数据
 * @param role 用户角色 'user' | 'admin'
 * @returns 消息列表
 */
export function generateMockMessages(role: 'user' | 'admin'): MessageItem[] {
  const templates = role === 'user' ? USER_TEMPLATES : ADMIN_TEMPLATES;

  return templates.map((template, index) => ({
    id: `msg-${role}-${Date.now()}-${index}`,
    timestamp: Date.now() - index * 3600000,
    status: index < 5 ? 'unread' : 'read',
    time: formatTime(Date.now() - index * 3600000),
    roleScope: role,
    ...template,
  }));
}

/**
 * 用户端消息模板
 */
const USER_TEMPLATES: Array<Omit<MessageItem, 'id' | 'timestamp' | 'status' | 'time' | 'roleScope'>> = [
  {
    title: '存储容量预警',
    content: '剩余存储容量不足20%，请及时清理',
    type: 'system',
    targetPath: '/',
  },
  {
    title: '禁用资源提示',
    content: '您创建的数字人"测试形象"已被管理员禁用',
    type: 'system',
    targetPath: '/avatar',
  },
  {
    title: '额度返还',
    content: '您的形象生成次数已返还',
    type: 'system',
    targetPath: '/',
  },
  {
    title: '形象生成任务提示',
    content: '您提交的形象生成任务"新形象"生成成功',
    type: 'task',
    targetPath: '/avatar',
  },
  {
    title: '声音克隆任务提示',
    content: '您提交的声音克隆任务"测试声音"生成失败',
    type: 'task',
    targetPath: '/voice',
  },
];

/**
 * 管理端消息模板
 */
const ADMIN_TEMPLATES: Array<Omit<MessageItem, 'id' | 'timestamp' | 'status' | 'time' | 'roleScope'>> = [
  {
    title: '模型服务异常',
    content: 'ASR单日调用成功率低于阈值，请及时处理',
    type: 'system',
    targetPath: '/home',
  },
  {
    title: 'Token消耗预警',
    content: 'LLM单日Token消耗超过阈值，请及时处理',
    type: 'system',
    targetPath: '/home',
  },
  {
    title: '存储容量预警',
    content: '剩余存储容量不足15%，请及时清理',
    type: 'system',
    targetPath: '/home',
  },
  {
    title: '形象生成任务提示',
    content: '您提交的形象生成任务"管理员测试"生成成功',
    type: 'task',
    targetPath: '/avatar',
  },
  {
    title: '声音克隆任务提示',
    content: '您提交的声音克隆任务"客服声音"生成成功',
    type: 'task',
    targetPath: '/voice',
  },
];

/**
 * 格式化时间戳为易读格式
 * @param timestamp 时间戳（毫秒）
 * @returns 格式化后的时间字符串
 */
function formatTime(timestamp: number): string {
  const date = new Date(timestamp);
  const now = new Date();
  const diff = now.getTime() - date.getTime();

  if (diff < 60000) return '刚刚';
  if (diff < 3600000) return `${Math.floor(diff / 60000)}分钟前`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}小时前`;
  if (diff < 604800000) return `${Math.floor(diff / 86400000)}天前`;

  return date.toLocaleDateString('zh-CN');
}
```

- [ ] **Step 2: 提交消息模板工具**

```bash
git add src/utils/messageTemplate.ts
git commit -m "feat: 添加消息模板生成工具"
```

---

### Task 3: 创建路由验证工具

**文件:**
- Create: `src/utils/routeValidator.ts`

- [ ] **Step 1: 创建路由验证工具**

```typescript
// src/utils/routeValidator.ts

/**
 * 有效的路由前缀列表
 */
const VALID_ROUTE_PREFIXES = [
  '/',
  '/avatar',
  '/voice',
  '/knowledge',
  '/figure',
  '/background',
  '/home',
  '/message',
];

/**
 * 验证路由是否有效
 * @param targetPath 目标路由路径
 * @returns 是否有效
 */
export function validateRoute(targetPath: string): boolean {
  if (!targetPath || typeof targetPath !== 'string') {
    return false;
  }
  return VALID_ROUTE_PREFIXES.some(prefix => targetPath.startsWith(prefix));
}

/**
 * 验证路由并回退到安全路径
 * @param targetPath 目标路由路径
 * @returns 有效路由，如果无效则返回首页
 */
export function validateAndFallbackRoute(targetPath: string): string {
  if (validateRoute(targetPath)) {
    return targetPath;
  }

  // 回退到首页
  console.warn(`[RouteValidator] Invalid route: ${targetPath}, fallback to /`);
  return '/';
}
```

- [ ] **Step 2: 提交路由验证工具**

```bash
git add src/utils/routeValidator.ts
git commit -m "feat: 添加路由验证工具"
```

---

### Task 4: 创建 React Context 和 Reducer

**文件:**
- Create: `src/contexts/MessageContext.tsx`

- [ ] **Step 1: 创建 MessageContext**

```typescript
// src/contexts/MessageContext.tsx
import { createContext, useReducer, useContext, ReactNode } from 'react';
import { MessageItem, MessageFilters } from '@/types/message';
import { generateMockMessages } from '@/utils/messageTemplate';

/**
 * 消息状态结构
 */
interface MessageState {
  /** 消息列表 */
  messages: MessageItem[];
  /** 已初始化的角色 */
  initializedRole: 'user' | 'admin' | null;
  /** 筛选条件 */
  filters: MessageFilters;
  /** 选中的消息ID集合 */
  selectedIds: Set<string>;
}

/**
 * Reducer 动作类型
 */
type MessageAction =
  | { type: 'INIT_MESSAGES'; payload: { role: 'user' | 'admin' } }
  | { type: 'UPDATE_FILTERS'; payload: Partial<MessageFilters> }
  | { type: 'TOGGLE_SELECTION'; payload: string }
  | { type: 'CLEAR_SELECTION' }
  | { type: 'MARK_AS_READ'; payload: string }
  | { type: 'MARK_ALL_AS_READ' }
  | { type: 'DELETE_MESSAGES'; payload: string[] };

/**
 * 消息 Reducer
 */
function messageReducer(state: MessageState, action: MessageAction): MessageState {
  switch (action.type) {
    case 'INIT_MESSAGES': {
      const generatedMessages = generateMockMessages(action.payload.role);
      // 限制最多100条消息（性能优化）
      const limitedMessages = generatedMessages.slice(0, 100);
      return {
        ...state,
        messages: limitedMessages,
        initializedRole: action.payload.role,
      };
    }

    case 'UPDATE_FILTERS':
      return {
        ...state,
        filters: { ...state.filters, ...action.payload },
      };

    case 'TOGGLE_SELECTION': {
      const newSelected = new Set(state.selectedIds);
      if (newSelected.has(action.payload)) {
        newSelected.delete(action.payload);
      } else {
        newSelected.add(action.payload);
      }
      return { ...state, selectedIds: newSelected };
    }

    case 'CLEAR_SELECTION':
      return { ...state, selectedIds: new Set() };

    case 'MARK_AS_READ':
      return {
        ...state,
        messages: state.messages.map(msg =>
          msg.id === action.payload ? { ...msg, status: 'read' } : msg
        ),
      };

    case 'MARK_ALL_AS_READ':
      return {
        ...state,
        messages: state.messages.map(msg => ({ ...msg, status: 'read' })),
      };

    case 'DELETE_MESSAGES':
      return {
        ...state,
        messages: state.messages.filter(msg => !action.payload.includes(msg.id)),
        selectedIds: new Set(
          [...state.selectedIds].filter(id => !action.payload.includes(id))
        ),
      };

    default:
      return state;
  }
}

/**
 * 初始状态
 */
const initialState: MessageState = {
  messages: [],
  initializedRole: null,
  filters: {
    keyword: '',
    status: 'all',
    type: 'all',
    order: 'desc',
  },
  selectedIds: new Set(),
};

/**
 * Context 类型定义
 */
interface MessageContextType {
  state: MessageState;
  dispatch: React.Dispatch<MessageAction>;
}

/**
 * Message Context
 */
const MessageContext = createContext<MessageContextType | null>(null);

/**
 * MessageProvider 组件
 */
export function MessageProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(messageReducer, initialState);

  return (
    <MessageContext.Provider value={{ state, dispatch }}>
      {children}
    </MessageContext.Provider>
  );
}

/**
 * useMessageContext Hook
 * @throws 如果在 MessageProvider 外部使用会抛出错误
 */
export function useMessageContext() {
  const context = useContext(MessageContext);
  if (!context) {
    throw new Error('useMessageContext must be used within MessageProvider');
  }
  return context;
}
```

- [ ] **Step 2: 提交 MessageContext**

```bash
git add src/contexts/MessageContext.tsx
git commit -m "feat: 添加消息Context和Reducer"
```

---

### Task 5: 创建自定义Hook

**文件:**
- Create: `src/hooks/useMessages.ts`

- [ ] **Step 1: 创建 useMessages Hook**

```typescript
// src/hooks/useMessages.ts
import { useMemo, useCallback } from 'react';
import { useMessageContext } from '@/contexts/MessageContext';
import { useNavigate } from 'react-router-dom';
import { validateAndFallbackRoute } from '@/utils/routeValidator';
import type { MessageFilters } from '@/types/message';

export function useMessages() {
  const { state, dispatch } = useMessageContext();
  const navigate = useNavigate();

  // ===== 派生数据计算 =====

  /**
   * 未读消息数量
   */
  const unreadCount = useMemo(
    () => state.messages.filter(m => m.status === 'unread').length,
    [state.messages]
  );

  /**
   * 最近10条未读消息
   */
  const latestUnreadTop10 = useMemo(
    () =>
      state.messages
        .filter(m => m.status === 'unread')
        .sort((a, b) => b.timestamp - a.timestamp)
        .slice(0, 10),
    [state.messages]
  );

  /**
   * 筛选和排序后的消息列表
   */
  const filteredAndSortedMessages = useMemo(() => {
    let result = [...state.messages];

    // 关键词筛选
    if (state.filters.keyword) {
      const keyword = state.filters.keyword.toLowerCase();
      result = result.filter(
        m =>
          m.title.toLowerCase().includes(keyword) ||
          m.content.toLowerCase().includes(keyword)
      );
    }

    // 状态筛选
    if (state.filters.status !== 'all') {
      result = result.filter(m => m.status === state.filters.status);
    }

    // 类型筛选
    if (state.filters.type !== 'all') {
      result = result.filter(m => m.type === state.filters.type);
    }

    // 排序
    result.sort((a, b) => {
      const order = state.filters.order === 'desc' ? -1 : 1;
      const timeDiff = b.timestamp - a.timestamp;
      // 同时间戳按ID排序保证稳定性
      if (timeDiff === 0) {
        return a.id.localeCompare(b.id);
      }
      return order * timeDiff;
    });

    return result;
  }, [state.messages, state.filters]);

  // ===== 动作方法 =====

  /**
   * 初始化消息
   */
  const initMessages = useCallback(
    (role: 'user' | 'admin') => {
      dispatch({ type: 'INIT_MESSAGES', payload: { role } });
    },
    [dispatch]
  );

  /**
   * 更新筛选条件
   */
  const updateFilters = useCallback(
    (filters: Partial<MessageFilters>) => {
      dispatch({ type: 'UPDATE_FILTERS', payload: filters });
    },
    [dispatch]
  );

  /**
   * 重置筛选条件
   */
  const resetFilters = useCallback(() => {
    dispatch({
      type: 'UPDATE_FILTERS',
      payload: { keyword: '', status: 'all', type: 'all', order: 'desc' },
    });
  }, [dispatch]);

  /**
   * 切换选中状态
   */
  const toggleSelection = useCallback(
    (id: string) => {
      dispatch({ type: 'TOGGLE_SELECTION', payload: id });
    },
    [dispatch]
  );

  /**
   * 清空选中
   */
  const clearSelection = useCallback(() => {
    dispatch({ type: 'CLEAR_SELECTION' });
  }, [dispatch]);

  /**
   * 标记单条消息为已读
   */
  const markAsRead = useCallback(
    (id: string) => {
      dispatch({ type: 'MARK_AS_READ', payload: id });
    },
    [dispatch]
  );

  /**
   * 标记所有消息为已读
   */
  const markAllAsRead = useCallback(() => {
    dispatch({ type: 'MARK_ALL_AS_READ' });
  }, [dispatch]);

  /**
   * 删除消息
   */
  const deleteMessages = useCallback(
    (ids: string[]) => {
      dispatch({ type: 'DELETE_MESSAGES', payload: ids });
    },
    [dispatch]
  );

  /**
   * 前往处理并标记已读
   */
  const goProcessAndRead = useCallback(
    (id: string) => {
      const message = state.messages.find(m => m.id === id);
      if (!message) return;

      // 标记已读
      dispatch({ type: 'MARK_AS_READ', payload: id });

      // 安全跳转
      const targetPath = validateAndFallbackRoute(message.targetPath);
      navigate(targetPath);
    },
    [state.messages, dispatch, navigate]
  );

  return {
    // 数据
    messages: filteredAndSortedMessages,
    unreadCount,
    latestUnreadTop10,
    filters: state.filters,
    selectedIds: state.selectedIds,
    initializedRole: state.initializedRole,

    // 动作
    initMessages,
    updateFilters,
    resetFilters,
    toggleSelection,
    clearSelection,
    markAsRead,
    markAllAsRead,
    deleteMessages,
    goProcessAndRead,
  };
}
```

- [ ] **Step 2: 提交 useMessages Hook**

```bash
git add src/hooks/useMessages.ts
git commit -m "feat: 添加useMessages自定义Hook"
```

---

## 阶段二：UI组件 (2.0天)

### Task 6: 创建消息下拉面板组件

**文件:**
- Create: `src/components/Message/MessageDropdown.tsx`
- Modify: `src/components/Message/index.scss`

- [ ] **Step 1: 创建 MessageDropdown 组件**

```typescript
// src/components/Message/MessageDropdown.tsx
import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMessages } from '@/hooks/useMessages';

export function MessageDropdown() {
  const { latestUnreadTop10, unreadCount, markAllAsRead, goProcessAndRead } =
    useMessages();
  const navigate = useNavigate();

  // 格式化未读数量显示
  const badgeText = useMemo(() => {
    if (unreadCount === 0) return '';
    return unreadCount > 99 ? '99+' : unreadCount.toString();
  }, [unreadCount]);

  return (
    <div className="dropdown dropdown-end message-dropdown">
      {/* 触发按钮 */}
      <label
        tabIndex={0}
        className="btn btn-ghost btn-circle"
        aria-label={`消息通知${unreadCount > 0 ? `(${unreadCount}条未读)` : ''}`}
      >
        <div className="indicator">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-5 w-5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            aria-hidden="true"
            role="img"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
            />
          </svg>
          {unreadCount > 0 && (
            <span className="badge badge-sm badge-error indicator-item" aria-label={`${unreadCount}条未读消息`}>
              {badgeText}
            </span>
          )}
        </div>
      </label>

      {/* 下拉面板 */}
      <div
        tabIndex={0}
        className="dropdown-content z-[100] card card-compact w-96 bg-base-100 shadow-xl border border-base-300"
      >
        <div className="card-body">
          {/* 标题栏 */}
          <div className="flex items-center justify-between mb-2">
            <h3 className="card-title text-lg">消息中心</h3>
            {unreadCount > 0 && (
              <button
                className="btn btn-xs btn-ghost"
                onClick={markAllAsRead}
              >
                全部标记已读
              </button>
            )}
          </div>

          {/* 消息列表 */}
          <div className="max-h-96 overflow-y-auto">
            {latestUnreadTop10.length === 0 ? (
              <div className="text-center py-8 text-base-content/50">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-12 w-12 mx-auto mb-2 opacity-50"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4"
                  />
                </svg>
                <p>暂无未读消息</p>
              </div>
            ) : (
              <ul className="menu menu-compact w-full">
                {latestUnreadTop10.map(message => (
                  <li key={message.id}>
                    <a
                      className="message-list-item"
                      onClick={() => goProcessAndRead(message.id)}
                    >
                      <div className="flex items-start gap-3">
                        {/* 消息类型图标 */}
                        <div className="mt-1">
                          {message.type === 'system' ? (
                            <svg
                              xmlns="http://www.w3.org/2000/svg"
                              className="h-5 w-5 text-info"
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth="2"
                                d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                              />
                            </svg>
                          ) : (
                            <svg
                              xmlns="http://www.w3.org/2000/svg"
                              className="h-5 w-5 text-success"
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth="2"
                                d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4"
                              />
                            </svg>
                          )}
                        </div>

                        {/* 消息内容 */}
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-sm truncate">
                            {message.title}
                          </p>
                          <p className="text-xs text-base-content/60 truncate">
                            {message.content}
                          </p>
                          <p className="text-xs text-base-content/40 mt-1">
                            {message.time}
                          </p>
                        </div>

                        {/* 未读标记 */}
                        {message.status === 'unread' && (
                          <span className="badge badge-xs badge-primary"></span>
                        )}
                      </div>
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* 底部操作 */}
          <div className="card-actions justify-end mt-2 pt-2 border-t border-base-300">
            <Link
              to="/message"
              className="btn btn-sm btn-ghost"
              onClick={() => {
                // 关闭下拉菜单
                const dropdown = document.activeElement as HTMLElement;
                dropdown?.blur();
              }}
            >
              查看全部
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: 添加下拉面板样式**

```scss
// src/components/Message/index.scss

.message-dropdown {
  // 下拉面板样式
  .dropdown-content {
    margin-top: 8px;
    border-radius: 12px;
    overflow: hidden;
  }

  // 消息列表项样式
  .message-list-item {
    padding: 12px 16px;
    border-radius: 8px;
    transition: all 0.2s ease;
    cursor: pointer;

    &:hover {
      background-color: rgba(255, 255, 255, 0.05);
    }

    [data-theme='light'] &:hover {
      background-color: rgba(0, 0, 0, 0.03);
    }
  }

  // 滚动条样式
  .max-h-96 {
    &::-webkit-scrollbar {
      width: 6px;
    }

    &::-webkit-scrollbar-track {
      background: transparent;
    }

    &::-webkit-scrollbar-thumb {
      background-color: rgba(255, 255, 255, 0.2);
      border-radius: 3px;

      [data-theme='light'] & {
        background-color: rgba(0, 0, 0, 0.2);
      }

      &:hover {
        background-color: rgba(255, 255, 255, 0.3);

        [data-theme='light'] & {
          background-color: rgba(0, 0, 0, 0.3);
        }
      }
    }
  }
}
```

- [ ] **Step 3: 提交下拉面板组件**

```bash
git add src/components/Message/MessageDropdown.tsx src/components/Message/index.scss
git commit -m "feat: 添加消息下拉面板组件"
```

---

### Task 7: 创建消息工具栏组件

**文件:**
- Modify: `src/components/Message/MessageToolbar.tsx`

- [ ] **Step 1: 创建 MessageToolbar 组件**

```typescript
// src/components/Message/MessageToolbar.tsx
import { useState, useEffect } from 'react';
import { useMessages } from '@/hooks/useMessages';

export function MessageToolbar() {
  const {
    filters,
    updateFilters,
    resetFilters,
    markAllAsRead,
    selectedIds,
    deleteMessages,
    clearSelection,
  } = useMessages();

  // 防抖搜索
  const [searchInput, setSearchInput] = useState(filters.keyword);

  useEffect(() => {
    const timer = setTimeout(() => {
      updateFilters({ keyword: searchInput });
    }, 300);

    return () => clearTimeout(timer);
  }, [searchInput, updateFilters]);

  const handleReset = () => {
    setSearchInput('');
    resetFilters();
  };

  const handleBatchDelete = () => {
    if (selectedIds.size === 0) return;

    if (confirm(`确定要删除选中的 ${selectedIds.size} 条消息吗？`)) {
      deleteMessages(Array.from(selectedIds));
      clearSelection();
    }
  };

  return (
    <div className="toolbar">
      {/* 搜索框 */}
      <div className="search-wrapper">
        <input
          type="text"
          placeholder="搜索消息内容"
          className="input input-bordered input-sm w-full max-w-xs"
          value={searchInput}
          onChange={e => setSearchInput(e.target.value)}
        />
      </div>

      {/* 筛选器 */}
      <div className="toolbar-filters flex gap-2">
        {/* 状态筛选 */}
        <select
          className="select select-bordered select-sm toolbar-filter-select"
          value={filters.status}
          onChange={e =>
            updateFilters({ status: e.target.value as typeof filters.status })
          }
        >
          <option value="all">全部状态</option>
          <option value="unread">未读</option>
          <option value="read">已读</option>
        </select>

        {/* 类型筛选 */}
        <select
          className="select select-bordered select-sm toolbar-filter-select"
          value={filters.type}
          onChange={e =>
            updateFilters({ type: e.target.value as typeof filters.type })
          }
        >
          <option value="all">全部类型</option>
          <option value="system">系统通知</option>
          <option value="task">任务消息</option>
        </select>

        {/* 重置按钮 */}
        <button className="btn btn-sm btn-ghost" onClick={handleReset}>
          重置
        </button>
      </div>

      {/* 批量操作 */}
      {selectedIds.size > 0 && (
        <button
          className="btn btn-sm btn-error delete-btn"
          onClick={handleBatchDelete}
        >
          批量删除 ({selectedIds.size})
        </button>
      )}
    </div>
  );
}
```

- [ ] **Step 2: 提交工具栏组件**

```bash
git add src/components/Message/MessageToolbar.tsx
git commit -m "feat: 添加消息工具栏组件"
```

---

### Task 8: 创建消息列表组件

**文件:**
- Modify: `src/components/Message/MessageList.tsx`

- [ ] **Step 1: 创建 MessageList 组件**

```typescript
// src/components/Message/MessageList.tsx
import { useMessages } from '@/hooks/useMessages';

export function MessageList() {
  const {
    messages,
    selectedIds,
    toggleSelection,
    markAsRead,
    deleteMessages,
    goProcessAndRead,
    filters,
    updateFilters,
  } = useMessages();

  const handleSelectAll = () => {
    // 如果已选中全部，则取消全选
    if (selectedIds.size === messages.length) {
      messages.forEach(msg => toggleSelection(msg.id));
    } else {
      // 否则全选当前页
      messages.forEach(msg => {
        if (!selectedIds.has(msg.id)) {
          toggleSelection(msg.id);
        }
      });
    }
  };

  if (messages.length === 0) {
    return (
      <div className="text-center py-16">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className="h-16 w-16 mx-auto mb-4 opacity-30"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
            d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4"
          />
        </svg>
        <p className="text-base-content/50">暂无消息</p>
      </div>
    );
  }

  return (
    <div className="table-container">
      <table className="table table-zebra w-full">
        <thead>
          <tr>
            <th width="48">
              <input
                type="checkbox"
                className="checkbox checkbox-sm"
                checked={
                  messages.length > 0 && selectedIds.size === messages.length
                }
                onChange={handleSelectAll}
              />
            </th>
            <th>消息内容</th>
            <th width="120">消息类型</th>
            <th
              width="160"
              className="cursor-pointer hover:bg-base-200"
              onClick={() =>
                updateFilters({ order: filters.order === 'desc' ? 'asc' : 'desc' })
              }
            >
              <div className="flex items-center gap-2">
                时间
                {filters.order === 'desc' ? (
                  <span>↓</span>
                ) : (
                  <span>↑</span>
                )}
              </div>
            </th>
            <th width="100">状态</th>
            <th width="200">操作</th>
          </tr>
        </thead>
        <tbody>
          {messages.map(message => (
            <tr key={message.id}>
              <td>
                <input
                  type="checkbox"
                  className="checkbox checkbox-sm"
                  checked={selectedIds.has(message.id)}
                  onChange={() => toggleSelection(message.id)}
                />
              </td>
              <td>
                <div>
                  <p className="font-medium">{message.title}</p>
                  <p className="text-sm text-base-content/60 truncate max-w-md">
                    {message.content}
                  </p>
                </div>
              </td>
              <td>
                {message.type === 'system' ? (
                  <span className="badge badge-info badge-sm">系统通知</span>
                ) : (
                  <span className="badge badge-success badge-sm">任务消息</span>
                )}
              </td>
              <td>
                <span className="text-sm text-base-content/60">
                  {message.time}
                </span>
              </td>
              <td>
                {message.status === 'unread' ? (
                  <span className="badge badge-primary badge-sm">未读</span>
                ) : (
                  <span className="badge badge-ghost badge-sm">已读</span>
                )}
              </td>
              <td>
                <div className="flex gap-2">
                  {message.status === 'unread' && (
                    <button
                      className="action-btn btn btn-ghost btn-xs"
                      onClick={() => markAsRead(message.id)}
                    >
                      标记已读
                    </button>
                  )}
                  <button
                    className="action-btn btn btn-ghost btn-xs view-btn"
                    onClick={() => goProcessAndRead(message.id)}
                  >
                    前往处理
                  </button>
                  <button
                    className="action-btn btn btn-ghost btn-xs delete-btn"
                    onClick={() => {
                      if (confirm('确定要删除这条消息吗？')) {
                        deleteMessages([message.id]);
                      }
                    }}
                  >
                    删除
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
```

- [ ] **Step 2: 提交消息列表组件**

```bash
git add src/components/Message/MessageList.tsx
git commit -m "feat: 添加消息列表组件"
```

---

## 阶段三：页面集成 (1.5天)

### Task 9: 创建消息中心页面

**文件:**
- Create: `src/pages/Message/index.tsx`
- Create: `src/pages/Message/index.scss`

- [ ] **Step 1: 创建消息中心页面**

```typescript
// src/pages/Message/index.tsx
import { useEffect } from 'react';
import { useMessages } from '@/hooks/useMessages';
import { MessageToolbar } from '@/components/Message/MessageToolbar';
import { MessageList } from '@/components/Message/MessageList';

export default function MessagePage() {
  const { initMessages, markAllAsRead, selectedIds, deleteMessages, clearSelection } =
    useMessages();

  // 初始化消息（基于当前角色）
  useEffect(() => {
    const role = (() => {
      try {
        return (localStorage.getItem('userRole') as 'user' | 'admin') || 'user';
      } catch {
        // localStorage读取失败，使用默认值
        console.warn('[MessagePage] localStorage读取失败，使用默认角色：user');
        return 'user';
      }
    })();
    initMessages(role);
  }, [initMessages]);

  const handleMarkAllAsRead = () => {
    markAllAsRead();
  };

  const handleBatchDelete = () => {
    if (selectedIds.size === 0) return;

    if (confirm(`确定要删除选中的 ${selectedIds.size} 条消息吗？`)) {
      deleteMessages(Array.from(selectedIds));
      clearSelection();
    }
  };

  return (
    <div className="message-page">
      {/* 页面头部 */}
      <div className="page-header">
        <div className="header-title-group">
          <h1 className="page-title">消息中心</h1>
        </div>
        <div className="header-actions flex gap-2">
          <button className="action-btn" onClick={handleMarkAllAsRead}>
            全部标记已读
          </button>
          {selectedIds.size > 0 && (
            <button className="action-btn delete-btn" onClick={handleBatchDelete}>
              批量删除 ({selectedIds.size})
            </button>
          )}
        </div>
      </div>

      {/* 工具栏 */}
      <MessageToolbar />

      {/* 消息列表 */}
      <MessageList />
    </div>
  );
}
```

- [ ] **Step 2: 添加页面样式（复用unified.scss通用样式）**

```scss
// src/pages/Message/index.scss
// 注意：以下样式类已在 src/styles/unified.scss 中定义，直接复用：
// - .page-header (页面头部布局)
// - .toolbar (工具栏布局)
// - .toolbar-filter-select (筛选下拉框)
// - .search-wrapper (搜索框容器)
// - .table-container (表格容器)
// - .action-btn (操作按钮)
// - .delete-btn (删除按钮样式)

.message-page {
  padding: 24px;
  max-width: 1400px;
  margin: 0 auto;

  // 如需调整 .page-header 样式，使用选择器权重覆盖
  .page-header {
    // 可选的特殊调整（如有需要）
  }
}

// 响应式
@media (max-width: 768px) {
  .message-page {
    padding: 16px;
  }
}
```

- [ ] **Step 3: 提交消息中心页面**

```bash
git add src/pages/Message/index.tsx src/pages/Message/index.scss
git commit -m "feat: 添加消息中心页面"
```

---

### Task 10: 配置路由

**文件:**
- Modify: `src/router/index.tsx`

- [ ] **Step 1: 添加消息中心路由**

```typescript
// 在 src/router/index.tsx 中找到路由配置，添加以下路由

import MessagePage from '@/pages/Message';

// 在路由配置数组中添加
{
  path: '/message',
  element: <MessagePage />,
},
```

- [ ] **Step 2: 提交路由配置**

```bash
git add src/router/index.tsx
git commit -m "feat: 添加消息中心路由"
```

---

### Task 11: 在Header中集成通知功能

**文件:**
- Modify: `src/components/layout/Header.tsx`
- Modify: `src/components/layout/Header.scss`

**重要说明**: 当前Header组件中有静态的通知功能代码，需要完全替换为新的MessageDropdown组件。

- [ ] **Step 1: 修改Header组件**

```typescript
// 在 src/components/layout/Header.tsx 中：

// 1. 顶部添加导入
import { MessageDropdown } from '@/components/Message/MessageDropdown';

// 2. 删除现有的通知相关代码（具体位置根据实际代码）：
//    - 删除 notifications 数组（如果有）
//    - 删除 notificationsOpen 状态（如果有）
//    - 删除现有的通知下拉菜单 JSX 代码

// 3. 在主题切换按钮后、用户头像前添加 MessageDropdown
<div className="header-right">
  {/* 主题切换按钮 */}
  <ThemeToggle />

  {/* 新的消息通知下拉面板 */}
  <MessageDropdown />

  {/* 用户头像/菜单 */}
  <UserMenu />
</div>
```

**示例替换代码**：
```typescript
// 原代码（示例）：
const [notificationsOpen, setNotificationsOpen] = useState(false);
const notifications = [...]; // 静态通知数组

return (
  <div className="dropdown">
    <button onClick={() => setNotificationsOpen(!notificationsOpen)}>
      <i className="fas fa-bell"></i>
      <span className="badge">{notifications.length}</span>
    </button>
    {notificationsOpen && (
      <div className="dropdown-menu">
        {/* 旧的通知列表 */}
      </div>
    )}
  </div>
);

// 新代码：
<MessageDropdown />
```

- [ ] **Step 2: 添加Header样式增强**

```scss
// src/components/layout/Header.scss

// 消息通知样式
.message-dropdown {
  margin-right: 8px;
}

// 确保下拉面板在其他元素之上
.dropdown-content {
  z-index: 100;
}
```

- [ ] **Step 3: 提交Header修改**

```bash
git add src/components/layout/Header.tsx src/components/layout/Header.scss
git commit -m "feat: 在Header中集成消息通知功能"
```

---

### Task 12: 包裹MessageProvider

**文件:**
- Modify: `src/App.tsx`

- [ ] **Step 1: 在App中包裹MessageProvider**

```typescript
// 在 src/App.tsx 中导入并使用 MessageProvider

import { MessageProvider } from '@/contexts/MessageContext';

// 在 return 语句中，用 MessageProvider 包裹现有的 Router
export default function App() {
  return (
    <MessageProvider>
      <RouterProvider router={router} />
    </MessageProvider>
  );
}
```

- [ ] **Step 2: 提交Provider包裹**

```bash
git add src/App.tsx
git commit -m "feat: 包裹MessageProvider"
```

---

## 阶段四：测试与优化 (1.0天)

### Task 13: 功能测试

- [ ] **Step 1: 启动开发服务器**

```bash
npm run dev
```

- [ ] **Step 2: 测试Header通知下拉面板**

测试项清单：
1. ✅ 未读数量=0时，角标隐藏
2. ✅ 未读数量=5时，显示数字5
3. ✅ 未读数量>99时，显示"99+"
4. ✅ 点击铃铛图标，展开下拉面板
5. ✅ 下拉面板显示最近10条未读消息
6. ✅ 点击"全部标记已读"，未读消息清空
7. ✅ 点击消息项，标记已读并跳转
8. ✅ 点击"查看全部"，跳转到消息中心页面
9. ✅ 无未读消息时，显示空状态提示

- [ ] **Step 3: 测试消息中心页面**

测试项清单：
1. ✅ 页面标题显示"消息中心"
2. ✅ 输入关键词搜索，显示匹配结果
3. ✅ 点击"重置"，清空搜索关键词
4. ✅ 切换状态筛选（全部/未读/已读）
5. ✅ 切换类型筛选（全部/系统通知/任务消息）
6. ✅ 点击时间列，切换升序/降序
7. ✅ 点击"标记已读"，状态更新，按钮隐藏
8. ✅ 点击"前往处理"，标记已读并跳转
9. ✅ 点击"删除"，删除单条消息
10. ✅ 勾选多条消息，点击"批量删除"
11. ✅ 点击"全部标记已读"，所有未读变为已读

- [ ] **Step 4: 测试角色适配**

测试项清单：
1. ✅ 用户端登录，显示用户端消息模板
2. ✅ 管理端登录，显示管理端消息模板
3. ✅ 切换角色后，消息列表更新

- [ ] **Step 5: 测试主题兼容**

测试项清单：
1. ✅ 暗色模式下，显示正常
2. ✅ 亮色模式下，显示正常
3. ✅ 切换主题，无样式异常

- [ ] **Step 6: 测试路由异常处理**

测试项清单：
1. ✅ 跳转到有效路由，成功跳转
2. ✅ 跳转到无效路由，回退到首页
3. ✅ 跳转后返回，页面状态正确

---

### Task 14: 性能测试

**说明**: 性能测试使用Chrome DevTools的Performance面板进行手动测量，这是最准确的方法。

- [ ] **Step 1: 测试下拉面板展开性能**

使用Chrome DevTools Performance面板：
1. 打开Chrome DevTools（F12）
2. 切换到"Performance"标签
3. 点击"录制"按钮（圆点）
4. 点击Header的铃铛图标展开下拉面板
5. 停止录制
6. 在录制结果中查找"Click"事件和后续渲染
7. 查看从Click到渲染完成的耗时

预期结果：< 50ms

**替代方法**：在MessageDropdown组件中添加性能监控（可选）：
```typescript
// 在 MessageDropdown.tsx 中添加：
const handleDropdownToggle = (isOpen: boolean) => {
  if (isOpen) {
    performance.mark('dropdown-open-start');
  }
};
```

- [ ] **Step 2: 测试消息列表首次渲染性能**

使用React DevTools Profiler：
1. 打开React DevTools
2. 切换到"Profiler"标签
3. 点击录制按钮
4. 导航到消息中心页面
5. 停止录制
6. 查看MessagePage组件的渲染时间

预期结果：< 100ms

- [ ] **Step 3: 测试筛选和排序性能**

使用Chrome DevTools Performance面板：
1. 打开Performance标签
2. 点击录制
3. 在消息中心页面执行筛选或排序操作
4. 停止录制
5. 查看从操作到DOM更新的耗时

预期结果：< 50ms

- [ ] **Step 3: 测试筛选和排序性能**

```javascript
// 在控制台执行
performance.mark('filter-start');
// 执行筛选或排序操作
performance.mark('filter-end');
performance.measure('filter', 'filter-start', 'filter-end');
console.log(performance.getEntriesByName('filter')[0].duration);
```

预期结果：< 50ms

---

### Task 15: 兼容性测试

- [ ] **Step 1: 浏览器兼容性测试**

测试环境：
- Chrome 120+
- Firefox 120+
- Safari 17+

- [ ] **Step 2: 移动端适配测试**

1. 打开Chrome DevTools
2. 切换到设备模拟模式
3. 选择iPhone、Android等设备
4. 测试页面布局和交互

- [ ] **Step 3: 可访问性测试**

测试项清单：
1. ✅ Tab键导航：所有交互元素可按Tab键访问
2. ✅ Enter键操作：焦点在按钮上按Enter可触发
3. ✅ ARIA标签：所有图标有aria-label

---

### Task 16: 代码优化与最终提交

- [ ] **Step 1: 代码格式化**

```bash
npm run format
```

- [ ] **Step 2: 代码检查**

```bash
npm run lint
```

- [ ] **Step 3: 最终提交**

```bash
git add .
git commit -m "feat: 完成消息中心模块开发

- 实现Header通知下拉面板
- 实现消息中心页面
- 支持用户端/管理端双角色适配
- 支持搜索、筛选、排序、批量操作
- 使用React Context + useReducer管理状态

已通过功能和性能测试"
```

---

## 附录：测试数据生成

如需更多测试数据，可在 `src/utils/messageTemplate.ts` 中扩展模板数组：

```typescript
// 扩展示例：添加更多用户端消息
const USER_TEMPLATES = [
  // 原有模板...
  {
    title: '形象生成任务提示',
    content: '您提交的形象生成任务"测试2"生成成功',
    type: 'task',
    targetPath: '/avatar',
  },
  // 添加更多...
];

// 生成指定数量的消息
export function generateMockMessages(role: 'user' | 'admin', count: number = 50): MessageItem[] {
  const templates = role === 'user' ? USER_TEMPLATES : ADMIN_TEMPLATES;

  return Array.from({ length: count }, (_, index) => {
    const template = templates[index % templates.length];
    return {
      id: `msg-${role}-${Date.now()}-${index}`,
      timestamp: Date.now() - index * 3600000,
      status: index < Math.floor(count * 0.3) ? 'unread' : 'read', // 30%未读
      time: formatTime(Date.now() - index * 3600000),
      roleScope: role,
      ...template,
    };
  });
}
```

---

## 验收检查清单

在完成所有任务后，使用以下清单进行最终验收：

### Header下拉面板
- [ ] 右上角显示铃铛图标
- [ ] 未读数量>0时显示角标数字（< 30ms响应）
- [ ] 角标超过99时显示"99+"
- [ ] 点击展开下拉面板（< 50ms展开）
- [ ] 面板显示最近10条未读消息
- [ ] 点击"全部标记已读"清空未读状态
- [ ] 点击"查看全部"跳转到/message
- [ ] 点击消息项标记已读并跳转（< 30ms响应）
- [ ] 无未读消息时显示空状态提示

### 消息中心页面
- [ ] 页面标题显示"消息中心"
- [ ] 表格显示消息内容、类型、时间、状态、操作列
- [ ] 首次渲染时间 < 100ms
- [ ] 支持按关键词搜索消息（300ms防抖）
- [ ] 支持按状态筛选（全部/未读/已读）（< 50ms响应）
- [ ] 支持按类型筛选（全部/系统通知/任务消息）
- [ ] 支持点击时间列切换升降序
- [ ] 默认按时间降序排列
- [ ] 点击"标记已读"更新状态并隐藏按钮
- [ ] 点击"前往处理"标记已读并跳转
- [ ] 点击"删除"删除单条消息
- [ ] 支持勾选多条消息批量删除
- [ ] 点击"全部标记已读"更新所有未读消息
- [ ] 点击"重置"清空搜索关键词
- [ ] 消息数量上限100条

### 角色适配
- [ ] 用户端登录显示用户端消息模板
- [ ] 管理端登录显示管理端消息模板
- [ ] 切换角色后消息列表同步更新
- [ ] 消息跳转路径与角色匹配

### 主题兼容
- [ ] 暗色模式下显示正常
- [ ] 亮色模式下显示正常
- [ ] 切换主题无样式异常

### 性能指标
- [ ] 下拉面板展开时间 < 50ms
- [ ] 消息列表首次渲染 < 100ms
- [ ] 筛选/排序响应时间 < 50ms

---

**实施计划完成。所有任务已详细定义，包含完整代码、测试步骤和提交命令。**

**下一步：选择执行方式（Subagent-Driven 或 Inline Execution）**
