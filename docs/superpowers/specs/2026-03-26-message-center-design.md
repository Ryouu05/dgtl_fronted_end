# 消息中心模块设计文档

**日期**: 2026-03-26
**状态**: 设计稿 v2.0（按评审意见修改）
**作者**: Claude (猫娘幽浮喵)

---

## 一、设计概述

### 1.1 背景
项目需要为用户端和管理端添加统一的"消息中心"功能，用于展示系统通知和任务消息。当前为纯前端开发阶段，所有交互使用本地模拟数据，不涉及真实API调用。

### 1.2 目标
- 在顶部导航栏右侧添加消息通知图标，支持未读数量角标提示
- 点击图标展开快捷查看面板，显示最近10条未读消息
- 创建独立的"消息中心"页面，支持完整的消息管理功能
- 支持用户端/管理端两种角色，展示不同的消息模板
- 提供完整的消息操作：标记已读、删除、批量操作、筛选、排序

### 1.3 约束条件
- **纯前端实现**，使用本地mock数据
- **不修改后端项目文件**
- **遵循项目开发规范**：状态管理使用 React Query 或 React Context（不引入Zustand等额外状态库）
- **优先使用DaisyUI组件**，不足时使用Tailwind CSS
- **保持项目现有的暗色/亮色主题兼容性**
- **遵循KISS、YAGNI、DRY、SOLID原则**

---

## 二、架构设计

### 2.1 技术选型

| 技术项 | 选型 | 说明 |
|--------|------|------|
| **状态管理** | React Context + useReducer | 符合项目规范，无需引入额外依赖 |
| **路由** | React Router | 新增 `/message` 路由 |
| **UI组件** | DaisyUI + Tailwind CSS | 优先DaisyUI，不足时用Tailwind |
| **主题系统** | [data-theme] 变量体系 | 项目现有主题系统 |
| **数据持久化** | localStorage | 可选，用于刷新后保持状态 |

**选型说明**：
- 根据《开发规范.md》要求，状态管理使用 TanStack React Query 或 React Context
- 本模块为纯前端mock实现，无异步数据请求，使用 **React Context + useReducer** 更合适
- 避免引入 Zustand 等额外状态库，保持项目技术栈统一

### 2.2 架构分层

```
┌─────────────────────────────────────────────┐
│           展示层 (Presentation)              │
├─────────────────────────────────────────────┤
│  Header 下拉面板    │   消息中心页面        │
│  - 未读角标         │   - 完整列表          │
│  - 最近10条未读     │   - 搜索筛选          │
│  - 全部标记已读     │   - 批量操作          │
└─────────────────────────────────────────────┘
                      ↓
┌─────────────────────────────────────────────┐
│        状态层 (State Management)             │
├─────────────────────────────────────────────┤
│        React Context + useReducer            │
│  - MessageProvider (Context)                 │
│  - messageReducer (状态更新逻辑)             │
│  - useMessageContext (Hook)                 │
└─────────────────────────────────────────────┘
                      ↓
┌─────────────────────────────────────────────┐
│         数据层 (Data Source)                 │
├─────────────────────────────────────────────┤
│           Mock Data                          │
│  - 用户端消息模板                            │
│  - 管理端消息模板                            │
└─────────────────────────────────────────────┘
```

### 2.3 目录结构

```
src/
├── contexts/
│   └── MessageContext.tsx          # React Context + Reducer
├── hooks/
│   └── useMessages.ts              # 自定义Hook封装业务逻辑
├── pages/
│   └── Message/
│       ├── index.tsx                # 消息中心页面
│       └── index.scss               # 页面样式
├── components/
│   ├── layout/
│   │   ├── Header.tsx               # 头部组件（增强通知功能）
│   │   └── Header.scss              # 头部样式
│   └── Message/
│       ├── MessageDropdown.tsx      # 消息下拉面板组件
│       ├── MessageList.tsx          # 消息列表组件
│       ├── MessageToolbar.tsx       # 工具栏组件
│       └── index.scss               # 组件样式
├── router/
│   └── index.tsx                    # 路由配置（新增 /message）
├── utils/
│   └── messageTemplate.ts           # 消息模板工具函数
└── types/
    └── message.ts                   # 消息类型定义
```

### 2.4 状态管理架构（React Context + useReducer）

```typescript
// src/contexts/MessageContext.tsx
import { createContext, useReducer, useContext, ReactNode } from 'react';

// ===== 类型定义 =====
interface MessageState {
  messages: MessageItem[];
  initializedRole: 'user' | 'admin' | null;
  filters: MessageFilters;
  selectedIds: Set<string>;
}

interface MessageFilters {
  keyword: string;
  status: 'all' | 'unread' | 'read';
  type: 'all' | 'system' | 'task';
  order: 'desc' | 'asc';
}

type MessageAction =
  | { type: 'INIT_MESSAGES'; payload: { role: 'user' | 'admin' } }
  | { type: 'UPDATE_FILTERS'; payload: Partial<MessageFilters> }
  | { type: 'TOGGLE_SELECTION'; payload: string }
  | { type: 'CLEAR_SELECTION' }
  | { type: 'MARK_AS_READ'; payload: string }
  | { type: 'MARK_ALL_AS_READ' }
  | { type: 'DELETE_MESSAGES'; payload: string[] };

// ===== Reducer =====
function messageReducer(state: MessageState, action: MessageAction): MessageState {
  switch (action.type) {
    case 'INIT_MESSAGES':
      return {
        ...state,
        messages: generateMockMessages(action.payload.role),
        initializedRole: action.payload.role,
      };
    case 'UPDATE_FILTERS':
      return { ...state, filters: { ...state.filters, ...action.payload } };
    case 'TOGGLE_SELECTION':
      const newSelected = new Set(state.selectedIds);
      if (newSelected.has(action.payload)) {
        newSelected.delete(action.payload);
      } else {
        newSelected.add(action.payload);
      }
      return { ...state, selectedIds: newSelected };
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
        selectedIds: new Set([...state.selectedIds].filter(id => !action.payload.includes(id))),
      };
    default:
      return state;
  }
}

// ===== Context =====
interface MessageContextType {
  state: MessageState;
  dispatch: React.Dispatch<MessageAction>;
}

const MessageContext = createContext<MessageContextType | null>(null);

// ===== Provider =====
export function MessageProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(messageReducer, {
    messages: [],
    initializedRole: null,
    filters: { keyword: '', status: 'all', type: 'all', order: 'desc' },
    selectedIds: new Set(),
  });

  return (
    <MessageContext.Provider value={{ state, dispatch }}>
      {children}
    </MessageContext.Provider>
  );
}

// ===== Custom Hook =====
export function useMessageContext() {
  const context = useContext(MessageContext);
  if (!context) {
    throw new Error('useMessageContext must be used within MessageProvider');
  }
  return context;
}
```

```typescript
// src/hooks/useMessages.ts
import { useMemo, useCallback } from 'react';
import { useMessageContext } from '@/contexts/MessageContext';
import { useNavigate } from 'react-router-dom';

export function useMessages() {
  const { state, dispatch } = useMessageContext();
  const navigate = useNavigate();

  // ===== 派生数据（使用 useMemo 计算）=====
  const unreadCount = useMemo(
    () => state.messages.filter(m => m.status === 'unread').length,
    [state.messages]
  );

  const latestUnreadTop10 = useMemo(
    () => state.messages
      .filter(m => m.status === 'unread')
      .sort((a, b) => b.timestamp - a.timestamp)
      .slice(0, 10),
    [state.messages]
  );

  const filteredAndSortedMessages = useMemo(() => {
    let result = [...state.messages];

    // 关键词筛选
    if (state.filters.keyword) {
      result = result.filter(m =>
        m.title.includes(state.filters.keyword) || m.content.includes(state.filters.keyword)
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
      return order * (b.timestamp - a.timestamp);
    });

    return result;
  }, [state.messages, state.filters]);

  // ===== 动作方法 =====
  const initMessages = useCallback((role: 'user' | 'admin') => {
    dispatch({ type: 'INIT_MESSAGES', payload: { role } });
  }, [dispatch]);

  const updateFilters = useCallback((filters: Partial<MessageFilters>) => {
    dispatch({ type: 'UPDATE_FILTERS', payload: filters });
  }, [dispatch]);

  const toggleSelection = useCallback((id: string) => {
    dispatch({ type: 'TOGGLE_SELECTION', payload: id });
  }, [dispatch]);

  const clearSelection = useCallback(() => {
    dispatch({ type: 'CLEAR_SELECTION' });
  }, [dispatch]);

  const markAsRead = useCallback((id: string) => {
    dispatch({ type: 'MARK_AS_READ', payload: id });
  }, [dispatch]);

  const markAllAsRead = useCallback(() => {
    dispatch({ type: 'MARK_ALL_AS_READ' });
  }, [dispatch]);

  const deleteMessages = useCallback((ids: string[]) => {
    dispatch({ type: 'DELETE_MESSAGES', payload: ids });
  }, [dispatch]);

  const goProcessAndRead = useCallback((id: string) => {
    const message = state.messages.find(m => m.id === id);
    if (!message) return;

    // 标记已读
    dispatch({ type: 'MARK_AS_READ', payload: id });

    // 安全跳转
    const targetPath = validateAndFallbackRoute(message.targetPath);
    navigate(targetPath);
  }, [state.messages, dispatch, navigate]);

  return {
    // 数据
    messages: filteredAndSortedMessages,
    unreadCount,
    latestUnreadTop10,
    filters: state.filters,
    selectedIds: state.selectedIds,

    // 动作
    initMessages,
    updateFilters,
    toggleSelection,
    clearSelection,
    markAsRead,
    markAllAsRead,
    deleteMessages,
    goProcessAndRead,
  };
}
```

---

## 三、数据模型

### 3.1 消息实体类型

```typescript
// src/types/message.ts

export interface MessageItem {
  id: string;                      // 消息唯一标识
  title: string;                   // 消息主题
  content: string;                 // 消息内容
  type: 'system' | 'task';         // 消息类型
  status: 'unread' | 'read';       // 消息状态
  time: string;                    // 展示时间（格式化后）
  timestamp: number;               // 排序时间戳
  targetPath: string;              // 前往处理页面路径
  roleScope: 'user' | 'admin';     // 角色可见范围
}

export interface MessageFilters {
  keyword: string;
  status: 'all' | 'unread' | 'read';
  type: 'all' | 'system' | 'task';
  order: 'desc' | 'asc';
}
```

### 3.2 角色消息模板

**用户端消息类型**：
1. 存储容量预警 → 跳转首页
2. 禁用资源提示 → 跳转相应模块
3. 额度返还 → 跳转首页
4. 形象生成任务提示 → 跳转形象管理
5. 声音克隆任务提示 → 跳转声音管理

**管理端消息类型**：
1. 模型服务异常 → 跳转数据概览
2. Token消耗预警 → 跳转数据概览
3. 存储容量预警 → 跳转数据概览
4. 形象生成任务提示 → 跳转形象管理
5. 声音克隆任务提示 → 跳转声音管理

```typescript
// src/utils/messageTemplate.ts
import { MessageItem } from '@/types/message';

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

const USER_TEMPLATES = [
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

const ADMIN_TEMPLATES = [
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

---

## 四、核心功能设计

### 4.1 Header 通知下拉面板

**功能特性**：
- 右上角铃铛图标显示未读数量角标（超过99显示 `99+`）
- 点击展开下拉面板
- 标题栏："消息中心" + "全部标记已读"按钮
- 列表区：显示最近10条未读消息
- 底部："查看全部"链接，跳转到 `/message`

**交互逻辑**：
- 点击消息项 → 标记已读 + 跳转到 `targetPath`
- 点击"全部标记已读" → 清空未读状态 + 更新角标
- 无未读消息时显示空状态提示

**性能要求**：
- 下拉面板展开时间 < 50ms
- 点击消息响应时间 < 30ms

### 4.2 消息中心页面

**页面布局**：
```
┌─────────────────────────────────────────────┐
│ 页面标题: "消息中心"   [全部标记已读][批量删除]│
├─────────────────────────────────────────────┤
│ [搜索输入框] [状态筛选] [类型筛选] [重置]    │
├─────────────────────────────────────────────┤
│ □ 消息内容 | 类型 | 时间 | 状态 | 操作       │
│ □ ...                                    │
│ □ ...                                    │
└─────────────────────────────────────────────┘
```

**表格列定义**：
- **选择列**: 复选框，支持批量操作
- **消息内容**: 显示 `title` + `content`（可截断）
- **消息类型**: 标签显示（系统通知/任务消息）
- **时间**: 可点击切换升降序
- **状态**: 徽章显示（已读/未读）
- **操作**:
  - "标记已读"（仅未读显示）
  - "前往处理"（标记已读 + 跳转）
  - "删除"

**操作说明**：
- **全部标记已读**: 将所有未读消息状态更新为已读
- **批量删除**: 选中多条消息后一键删除
- **标记已读**: 单条消息标记为已读，操作后隐藏该按钮
- **前往处理**: 跳转到事务处理页面，同时标记已读
- **删除**: 删除单条消息
- **搜索**: 支持按消息内容关键词查询
- **筛选**: 支持按状态（全部/未读/已读）和类型（全部/系统通知/任务消息）筛选
- **排序**: 默认按时间降序，点击时间列切换升降序

**性能要求**：
- 首次渲染时间 < 100ms
- 筛选响应时间 < 50ms
- 排序响应时间 < 50ms

### 4.3 路由跳转策略

**跳转规则**：
- 优先跳转到消息配置的具体页面（`targetPath`）
- 如果目标页面不存在或无法定位具体事务，则跳转到模块首页
- 跳转前自动标记消息为已读

**路由验证逻辑**：

```typescript
// src/utils/routeValidator.ts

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

function validateRoute(targetPath: string): boolean {
  return VALID_ROUTE_PREFIXES.some(prefix => targetPath.startsWith(prefix));
}

function validateAndFallbackRoute(targetPath: string): string {
  if (validateRoute(targetPath)) {
    return targetPath;
  }

  // 回退到首页
  console.warn(`Invalid route: ${targetPath}, fallback to /`);
  return '/';
}
```

**错误处理**：
- 路由不存在时，回退到首页，显示toast提示"目标页面不存在"
- 标记已读操作始终执行，即使跳转失败
- 跳转失败不影响本地状态更新

---

## 五、代码改动清单

### 5.1 新增的文件

| 文件路径 | 说明 | 代码行数（预估） |
|---------|------|----------------|
| `src/types/message.ts` | 消息类型定义 | ~30 |
| `src/contexts/MessageContext.tsx` | React Context + Reducer | ~120 |
| `src/hooks/useMessages.ts` | 自定义Hook封装 | ~100 |
| `src/utils/messageTemplate.ts` | 消息模板工具 | ~80 |
| `src/utils/routeValidator.ts` | 路由验证工具 | ~30 |
| `src/pages/Message/index.tsx` | 消息中心页面 | ~300 |
| `src/pages/Message/index.scss` | 页面样式 | ~150 |
| `src/components/Message/MessageDropdown.tsx` | 下拉面板组件 | ~200 |
| `src/components/Message/MessageList.tsx` | 消息列表组件 | ~250 |
| `src/components/Message/MessageToolbar.tsx` | 工具栏组件 | ~150 |
| `src/components/Message/index.scss` | 组件样式 | ~200 |
| **总计** | | **~1610 行** |

### 5.2 修改的文件

| 文件路径 | 修改内容 | 影响范围 |
|---------|---------|---------|
| `src/router/index.tsx` | 添加 `/message` 路由配置 | 新增1个路由 |
| `src/components/layout/Header.tsx` | 集成消息通知功能 | 修改~50行 |
| `src/components/layout/Header.scss` | 新增下拉面板样式 | 新增~100行 |
| `src/App.tsx` | 包裹 MessageProvider | 新增~5行 |

### 5.3 删除的代码

无删除操作。

### 5.4 样式复用清单

| 样式类名 | 用途 | 位置 | 复用情况 |
|---------|------|------|---------|
| `.page-header` | 页面头部布局 | `src/styles/unified.scss` | ✅ 复用 |
| `.toolbar` | 工具栏布局 | `src/styles/unified.scss` | ✅ 复用 |
| `.toolbar-filter-select` | 筛选下拉框 | `src/styles/unified.scss` | ✅ 复用 |
| `.search-wrapper` | 搜索框容器 | `src/styles/unified.scss` | ✅ 复用 |
| `.table-container` | 表格容器 | `src/styles/unified.scss` | ✅ 复用 |
| `.action-btn` | 操作按钮 | `src/index.scss` | ✅ 复用 |
| `.delete-btn` | 删除按钮样式 | `src/index.scss` | ✅ 复用 |
| `.message-dropdown` | 消息下拉面板 | `src/components/Message/index.scss` | ❌ 新增 |
| `.message-list-item` | 消息列表项 | `src/components/Message/index.scss` | ❌ 新增 |
| `.message-toolbar` | 消息工具栏 | `src/components/Message/index.scss` | ❌ 新增 |

---

## 六、技术规范

### 6.1 代码规范遵循

- **组件定义**: 使用函数式组件 + Hooks
- **类型定义**: 使用 TypeScript 接口定义所有数据结构
- **文件命名**:
  - 组件文件：大驼峰（如 `MessageDropdown.tsx`）
  - 工具文件：小驼峰（如 `messageTemplate.ts`）
  - 样式文件：与组件同名（如 `index.scss`）
- **路径别名**: 使用 `@/` 别名引用 src 目录
- **状态管理**: 使用 React Context + useReducer（符合项目规范）

### 6.2 组件设计原则

- **单一职责**: 每个组件只负责一个功能模块
- **可复用性**: 通用组件抽取到 `src/components/Message/`
- **Props 类型**: 所有 Props 必须定义 TypeScript 接口
- **性能优化**: 使用 `React.memo`、`useMemo`、`useCallback` 避免不必要的渲染

### 6.3 样式规范

- **DaisyUI 优先**: 优先使用 DaisyUI 组件类（`badge`、`btn`、`dropdown`、`table`）
- **主题兼容**: 使用 `[data-theme]` 变量，支持暗色/亮色主题切换
- **样式复用**: 优先复用 `src/styles/unified.scss` 通用样式
- **响应式设计**: 支持移动端适配

---

## 七、性能优化方案

### 7.1 消息数据量控制

- **消息上限**: 最多保留 100 条消息，超过时自动删除最早的消息
- **下拉面板限制**: 仅显示最近 10 条未读消息
- **分页加载**: 暂不实现（YAGNI，当前数据量不大）

### 7.2 渲染性能优化

| 优化项 | 实现方式 | 预期效果 |
|--------|---------|---------|
| 避免不必要渲染 | React.memo 包裹列表项组件 | 减少重渲染 |
| 缓存计算结果 | useMemo 计算派生数据 | 避免重复计算 |
| 缓存事件处理 | useCallback 缓存事件函数 | 避免子组件更新 |
| 虚拟滚动 | 暂不实现（数据量<100） | - |

### 7.3 状态更新优化

- **批量更新**: 使用 `useReducer` 一次性更新多个状态
- **防抖搜索**: 搜索输入框使用 300ms 防抖
- **筛选优化**: 先筛选再排序，避免对大量数据排序

### 7.4 性能监控指标

| 指标 | 目标值 | 测量方式 |
|------|--------|---------|
| 下拉面板展开时间 | < 50ms | Performance API |
| 消息列表首次渲染 | < 100ms | React DevTools |
| 筛选/排序响应时间 | < 50ms | Performance API |
| 内存占用 | < 5MB | Chrome DevTools |

---

## 八、风险评估

### 8.1 技术风险

| 风险项 | 风险等级 | 影响 | 缓解措施 | 负责人 |
|--------|----------|------|---------|--------|
| 消息数据量过大导致性能问题 | 中 | 用户体验下降 | 设置消息上限（100条），使用useMemo优化 | 前端开发 |
| Context性能问题（频繁渲染） | 低 | 页面卡顿 | 使用useMemo/useCallback优化，考虑拆分Context | 前端开发 |
| 路由跳转失败 | 中 | 功能不可用 | 添加路由验证和错误处理 | 前端开发 |
| 主题切换时样式异常 | 低 | 视觉问题 | 充分测试两种主题 | 前端开发 |

### 8.2 业务风险

| 风险项 | 风险等级 | 影响 | 缓解措施 | 负责人 |
|--------|----------|------|---------|--------|
| 角色切换时状态不同步 | 低 | 数据不一致 | 使用localStorage持久化状态 | 前端开发 |
| 用户误删重要消息 | 低 | 数据丢失 | 删除前二次确认 | 前端开发 |
| 消息模板配置错误 | 中 | 跳转错误 | 添加路由验证，回退到首页 | 前端开发 |

### 8.3 兼容性风险

| 风险项 | 风险等级 | 影响 | 缓解措施 | 负责人 |
|--------|----------|------|---------|--------|
| 浏览器兼容性问题 | 低 | 功能不可用 | 支持Chrome 120+、Firefox 120+、Safari 17+ | 前端开发 |
| 移动端适配问题 | 低 | 用户体验差 | 响应式设计，测试移动端 | 前端开发 |

### 8.4 维护风险

| 风险项 | 风险等级 | 影响 | 缓解措施 | 负责人 |
|--------|----------|------|---------|--------|
| 代码复杂度增加 | 中 | 维护困难 | 遵循SOLID原则，组件职责单一 | 前端开发 |
| 缺少文档 | 低 | 理解困难 | 补充代码注释和设计文档 | 前端开发 |

---

## 九、测试要点

### 9.1 功能测试

#### Header 下拉面板测试

| 测试用例 | 预期结果 | 优先级 |
|---------|---------|--------|
| 未读数量=0 | 隐藏角标或显示0 | P0 |
| 未读数量=5 | 显示角标数字5 | P0 |
| 未读数量>99 | 显示角标"99+" | P1 |
| 点击铃铛图标 | 展开下拉面板，显示最近10条未读 | P0 |
| 点击"全部标记已读" | 所有未读变为已读，角标清空 | P0 |
| 点击"查看全部" | 跳转到 `/message` 页面 | P0 |
| 点击消息项 | 标记已读并跳转到目标页面 | P0 |
| 无未读消息时展开 | 显示"暂无未读消息"空状态 | P1 |

#### 消息中心页面测试

| 测试用例 | 预期结果 | 优先级 |
|---------|---------|--------|
| 页面首次加载 | 显示所有消息，默认按时间降序 | P0 |
| 输入关键词搜索 | 显示匹配的消息 | P0 |
| 点击"重置" | 清空搜索关键词，保留筛选 | P0 |
| 切换状态筛选 | 显示对应状态的消息 | P0 |
| 切换类型筛选 | 显示对应类型的消息 | P0 |
| 点击时间列 | 切换升序/降序排列 | P0 |
| 点击"标记已读" | 消息状态变为已读，按钮隐藏 | P0 |
| 点击"前往处理" | 标记已读并跳转到目标页面 | P0 |
| 点击"删除" | 删除该条消息 | P0 |
| 勾选多条消息后点击"批量删除" | 删除选中的所有消息 | P0 |
| 点击"全部标记已读" | 所有未读变为已读 | P0 |

#### 角色适配测试

| 测试用例 | 预期结果 | 优先级 |
|---------|---------|--------|
| 用户端登录 | 显示用户端消息模板 | P0 |
| 管理端登录 | 显示管理端消息模板 | P0 |
| 切换角色 | 消息列表更新为对应角色模板 | P0 |
| 点击消息跳转 | 跳转到正确的页面 | P0 |

#### 路由异常处理测试

| 测试用例 | 预期结果 | 优先级 |
|---------|---------|--------|
| 跳转有效路由 | 成功跳转到目标页面 | P0 |
| 跳转无效路由 | 回退到首页，显示toast提示 | P1 |
| 跳转后返回 | 页面状态正确（已读消息保持已读） | P0 |

### 9.2 性能测试

| 测试用例 | 目标值 | 测试方式 |
|---------|--------|---------|
| 下拉面板展开时间 | < 50ms | Performance API |
| 消息列表首次渲染 | < 100ms | React DevTools Profiler |
| 筛选/排序响应时间 | < 50ms | Performance API |
| 100条消息滚动流畅度 | 60fps | Chrome DevTools Performance |

### 9.3 兼容性测试

| 测试项 | 测试范围 | 优先级 |
|--------|---------|--------|
| 浏览器兼容性 | Chrome 120+、Firefox 120+、Safari 17+ | P1 |
| 主题兼容性 | 暗色/亮色主题 | P0 |
| 移动端适配 | iPhone、Android手机 | P1 |
| 屏幕阅读器 | 支持ARIA标签 | P2 |

### 9.4 可访问性测试

| 测试用例 | 预期结果 | 优先级 |
|---------|---------|--------|
| Tab键导航 | 所有交互元素可按Tab键访问 | P1 |
| Enter键操作 | 焦点在按钮上按Enter可触发 | P1 |
| ARIA标签 | 所有图标和按钮有aria-label | P2 |
| 颜色对比度 | 符合WCAG 2.1 AA标准 | P2 |

---

## 十、验收标准

### 10.1 Header 下拉面板验收

- [ ] 右上角显示铃铛图标
- [ ] 未读数量>0时显示角标数字（**< 30ms 响应**）
- [ ] 角标超过99时显示 `99+`
- [ ] 点击展开下拉面板（**< 50ms 展开**）
- [ ] 面板显示最近10条未读消息
- [ ] 点击"全部标记已读"清空未读状态
- [ ] 点击"查看全部"跳转到 `/message`
- [ ] 点击消息项标记已读并跳转（**< 30ms 响应**）
- [ ] 无未读消息时显示空状态提示
- [ ] 支持Tab键导航和Enter键操作

### 10.2 消息中心页面验收

- [ ] 页面标题显示"消息中心"
- [ ] 表格显示消息内容、类型、时间、状态、操作列
- [ ] 首次渲染时间 < 100ms
- [ ] 支持按关键词搜索消息（**300ms 防抖**）
- [ ] 支持按状态筛选（全部/未读/已读）（**< 50ms 响应**）
- [ ] 支持按类型筛选（全部/系统通知/任务消息）
- [ ] 支持点击时间列切换升降序
- [ ] 默认按时间降序排列
- [ ] 点击"标记已读"更新状态并隐藏按钮
- [ ] 点击"前往处理"标记已读并跳转
- [ ] 点击"删除"删除单条消息
- [ ] 支持勾选多条消息批量删除
- [ ] 点击"全部标记已读"更新所有未读消息
- [ ] 点击"重置"清空搜索关键词
- [ ] 消息数量上限100条，超过自动删除最早的消息

### 10.3 角色适配验收

- [ ] 用户端登录显示用户端消息模板
- [ ] 管理端登录显示管理端消息模板
- [ ] 切换角色后消息列表同步更新
- [ ] 消息跳转路径与角色匹配

### 10.4 主题兼容验收

- [ ] 暗色模式下显示正常
- [ ] 亮色模式下显示正常
- [ ] 切换主题无样式异常
- [ ] 颜色对比度符合WCAG 2.1 AA标准

### 10.5 兼容性验收

- [ ] Chrome 120+ 正常运行
- [ ] Firefox 120+ 正常运行
- [ ] Safari 17+ 正常运行
- [ ] 移动端自适应布局正常

---

## 十一、实施计划

### 11.1 开发顺序

#### 阶段1：基础设施（串行）
1. **类型定义** (`src/types/message.ts`)
   - 定义 `MessageItem`、`MessageFilters` 等类型

2. **工具函数** (`src/utils/messageTemplate.ts`, `src/utils/routeValidator.ts`)
   - 实现消息模板生成
   - 实现路由验证逻辑

3. **Context + Reducer** (`src/contexts/MessageContext.tsx`)
   - 创建 MessageProvider
   - 实现 messageReducer
   - 实现 useMessageContext Hook

4. **自定义Hook** (`src/hooks/useMessages.ts`)
   - 封装业务逻辑
   - 计算派生数据
   - 提供动作方法

#### 阶段2：UI组件（并行）
5. **消息组件库** (`src/components/Message/`)
   - MessageDropdown（下拉面板）
   - MessageList（消息列表）
   - MessageToolbar（工具栏）

6. **Header增强** (`src/components/layout/Header.tsx`)
   - 集成 MessageDropdown
   - 添加未读角标
   - 实现点击交互

#### 阶段3：页面集成（串行）
7. **消息中心页面** (`src/pages/Message/index.tsx`)
   - 创建页面布局
   - 集成消息组件
   - 实现完整交互

8. **路由配置** (`src/router/index.tsx`)
   - 添加 `/message` 路由

9. **Provider包裹** (`src/App.tsx`)
   - 包裹 MessageProvider

#### 阶段4：样式与测试（串行）
10. **样式调整**
    - 页面样式 (`src/pages/Message/index.scss`)
    - 组件样式 (`src/components/Message/index.scss`)
    - Header样式 (`src/components/layout/Header.scss`)

11. **测试与优化**
    - 功能测试
    - 性能测试
    - 兼容性测试

### 11.2 任务依赖关系图

```mermaid
graph TD
    A[类型定义] --> B[工具函数]
    B --> C[Context + Reducer]
    C --> D[自定义Hook]
    D --> E[消息组件库]
    D --> F[Header增强]
    E --> G[消息中心页面]
    F --> G
    G --> H[路由配置]
    H --> I[Provider包裹]
    I --> J[样式调整]
    J --> K[测试与优化]

    style A fill:#e1f5e1
    style C fill:#fff4e1
    style E fill:#e1f0ff
    style F fill:#e1f0ff
    style K fill:#f5e1f5
```

### 11.3 开发估算

| 阶段 | 任务 | 工作量（人天） |
|------|------|---------------|
| 阶段1 | 基础设施 | 1.5 |
| 阶段2 | UI组件 | 2.0 |
| 阶段3 | 页面集成 | 1.5 |
| 阶段4 | 样式与测试 | 1.0 |
| **总计** | | **6.0 人天** |

---

## 十二、后续优化建议

### 12.1 API集成准备

当前设计为纯前端实现，未来集成API时：

- 替换 `generateMockMessages` 为真实API调用
- 保持 Context 结构不变
- 添加加载状态和错误处理
- 实现轮询或WebSocket获取新消息

```typescript
// 未来API集成示例
async function fetchMessages(role: 'user' | 'admin'): Promise<MessageItem[]> {
  const response = await request.get(`/api/messages/${role}`);
  return response.data;
}
```

### 12.2 功能扩展

- 消息分类标签（按业务类型分组）
- 消息详情弹窗（显示完整内容）
- 消息导出功能（导出为CSV/Excel）
- 消息置顶功能（重要消息置顶）
- 消息转发功能（转发给其他用户）

### 12.3 性能优化

- 虚拟滚动（当消息超过100条时）
- Web Worker处理大量数据计算
- IndexedDB持久化存储

---

## 十三、附录

### 13.1 参考文件

- 现有页面示例: `src/pages/Avatar/index.tsx`
- 现有Header组件: `src/components/layout/Header.tsx`
- 通用样式: `src/styles/unified.scss`
- 全局样式: `src/index.scss`
- 开发规范: `docs/开发规范.md`

### 13.2 设计原则遵循

- **KISS**: 使用React Context而非复杂的Redux/Zustand，保持简单
- **YAGNI**: 不实现虚拟滚动、分页等当前不需要的功能
- **DRY**: 复用 `unified.scss` 通用样式，抽取可复用组件
- **SOLID**: 组件职责单一，依赖Context抽象而非具体实现

### 13.3 版本历史

| 版本 | 日期 | 变更说明 |
|------|------|----------|
| 1.0 | 2026-03-26 | 初始设计版本（使用Zustand） |
| 2.0 | 2026-03-26 | 按评审意见修改：改用React Context，补充代码改动清单、风险评估、性能优化 |

---

**设计文档结束**

**下一步行动**：用户审阅设计文档，确认后进入实施计划（Implementation Plan）阶段。
