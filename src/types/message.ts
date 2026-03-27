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
  /** 分类筛选 */
  category: 'all' | 'system' | 'task' | 'audit' | 'update';
  /** 已读状态筛选 */
  isRead: 'all' | 'read' | 'unread';
  /** 优先级筛选 */
  priority: 'all' | 'high' | 'medium' | 'low';
  /** 开始日期 */
  startDate: Date | null;
  /** 结束日期 */
  endDate: Date | null;
  /** 排序字段 */
  sortField: 'createTime' | 'readTime';
  /** 排序顺序 */
  sortOrder: 'desc' | 'asc';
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
