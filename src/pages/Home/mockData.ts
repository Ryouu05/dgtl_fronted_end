/**
 * 用户PC端首页 - 模拟数据
 *
 * @description 提供首页的模拟数据，用于开发和测试
 * @author 浮浮酱
 * @date 2026-03-25
 */

import type {
  StatsData,
  TrendData,
  QuotaData,
  AvatarListItem
} from './types';
import { GetUserQuotaUsage } from '@/api/quota';
import type { UserQuotaUsage } from '@/api/quota';

// ==================== 统计数据 ====================

/**
 * 模拟统计数据
 */
export const mockStatsData: StatsData = {
  avatarCount: 12,
  figureCount: 8,
  backgroundCount: 15,
  voiceCount: 6,
  knowledgeCount: 25,
  knowledgeDocCount: 15,
  knowledgeQaCount: 10,
  knowledgeDetail: '文档15 · 问答10',
  resourceCount: 43,
  resourceVideoCount: 20,
  resourceDocCount: 15,
  resourceModelCount: 8,
  resourceDetail: '视频20 · 文档15 · 3D8',
  totalInteractions: 1200,
  todayInteractions: 23
};

// ==================== 数字人列表 ====================

/**
 * 模拟数字人列表
 */
export const mockAvatarList: AvatarListItem[] = [
  { id: '1', name: '客服助手' },
  { id: '2', name: '产品讲解' },
  { id: '3', name: '销售顾问' },
  { id: '4', name: '技术支持' },
  { id: '5', name: '培训导师' }
];

// ==================== 趋势数据 ====================

/**
 * 模拟趋势数据
 */
export const mockTrendData: Record<string, TrendData> = {
  // 按日：每小时数据
  day: {
    labels: ['00:00', '04:00', '08:00', '12:00', '16:00', '20:00', '23:59'],
    data: [12, 8, 15, 25, 30, 45, 35]
  },
  // 按月：每5天数据
  month: {
    labels: ['1日', '5日', '10日', '15日', '20日', '25日', '30日'],
    data: [65, 59, 80, 81, 56, 55, 72]
  },
  // 按年：每月数据
  year: {
    labels: ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'],
    data: [100, 120, 150, 170, 180, 200, 220, 240, 260, 280, 300, 320]
  },
  // 自定义：最近7天
  custom: {
    labels: ['3/19', '3/20', '3/21', '3/22', '3/23', '3/24', '3/25'],
    data: [45, 52, 38, 65, 72, 58, 80]
  }
};

// ==================== 额度数据 ====================

/**
 * 模拟额度数据
 */
export const mockQuotaData: QuotaData = {
  storage: {
    used: 13.0,
    total: 20.0,
    breakdown: {
      figure: 3.2,
      background: 1.8,
      knowledge: 4.5,
      resource: 3.5
    }
  },
  figureGeneration: {
    used: 7,
    total: 10
  },
  voiceCloning: {
    used: 3,
    total: 5
  }
};

// ==================== 数据获取函数 ====================

/**
 * 获取统计数据（模拟API）
 * @returns Promise<StatsData>
 */
export const fetchStatsData = async (): Promise<StatsData> => {
  // 模拟网络延迟
  await new Promise(resolve => setTimeout(resolve, 500));
  return mockStatsData;
};

/**
 * 获取数字人列表（模拟API）
 * @returns Promise<AvatarListItem[]>
 */
export const fetchAvatarList = async (): Promise<AvatarListItem[]> => {
  // 模拟网络延迟
  await new Promise(resolve => setTimeout(resolve, 300));
  return mockAvatarList;
};

/**
 * 获取趋势数据（模拟API）
 * @param filter 时间筛选类型
 * @param avatarId 数字人ID
 * @returns Promise<TrendData>
 */
export const fetchTrendData = async (
  filter: string,
  avatarId: string
): Promise<TrendData> => {
  // 模拟网络延迟
  await new Promise(resolve => setTimeout(resolve, 400));

  // 如果是特定数字人，返回略微不同的数据
  if (avatarId !== 'all') {
    const baseData = mockTrendData[filter] || mockTrendData.month;
    return {
      ...baseData,
      data: baseData.data.map(val => Math.floor(val * (0.5 + Math.random())))
    };
  }

  return mockTrendData[filter] || mockTrendData.month;
};

/**
 * 获取额度数据（真实API，失败时使用模拟数据）
 * @returns Promise<QuotaData>
 */
export const fetchQuotaData = async (): Promise<QuotaData> => {
  try {
    const res = await GetUserQuotaUsage() as {
      code?: number;
      result?: UserQuotaUsage;
    };
    if (res?.code === 200 && res?.result) {
      const usage = res.result;
      // 转换为 QuotaData 格式
      return {
        storage: {
          used: usage.storageUsed / 1024, // MB 转 GB
          total: usage.storageTotal / 1024, // MB 转 GB
          breakdown: {
            figure: usage.storageUsed * 0.25 / 1024, // 简化处理
            background: usage.storageUsed * 0.15 / 1024,
            knowledge: usage.storageUsed * 0.35 / 1024,
            resource: usage.storageUsed * 0.25 / 1024
          }
        },
        figureGeneration: {
          used: usage.figureGenerationUsed,
          total: usage.figureGenerationTotal
        },
        voiceCloning: {
          used: usage.voiceCloneUsed,
          total: usage.voiceCloneTotal
        }
      };
    }
  } catch (error) {
    console.error('获取额度数据失败，使用模拟数据:', error);
  }

  // 失败时返回模拟数据
  await new Promise(resolve => setTimeout(resolve, 400));
  return mockQuotaData;
};

// ==================== 工具函数 ====================

/**
 * 格式化数字（大数字显示为K/M）
 * @param num 数字
 * @returns 格式化后的字符串
 * @example formatNumber(1200) // "1.2K"
 * @example formatNumber(1500000) // "1.5M"
 */
export const formatNumber = (num: number): string => {
  if (num >= 1000000) {
    return `${(num / 1000000).toFixed(1)}M`;
  }
  if (num >= 1000) {
    return `${(num / 1000).toFixed(1)}K`;
  }
  return num.toString();
};

/**
 * 格式化时间为 HH:mm:ss 格式
 * @param date 日期对象
 * @returns 格式化后的时间字符串
 * @example formatTime(new Date()) // "14:35:22"
 */
export const formatTime = (date: Date): string => {
  const hours = date.getHours().toString().padStart(2, '0');
  const minutes = date.getMinutes().toString().padStart(2, '0');
  const seconds = date.getSeconds().toString().padStart(2, '0');
  return `${hours}:${minutes}:${seconds}`;
};

/**
 * 计算百分比
 * @param used 已用量
 * @param total 总量
 * @returns 百分比数值（0-100）
 */
export const calculatePercentage = (used: number, total: number): number => {
  if (total === 0) return 0;
  return Math.min(Math.round((used / total) * 100), 100);
};
