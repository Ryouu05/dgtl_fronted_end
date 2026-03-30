// src/utils/messageTemplate.ts
import type { MessageItem } from '@/types/message';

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
    targetPath: '/figure',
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
