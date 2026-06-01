/**
 * 用户 PC 端首页 - 模拟数据
 *
 * @description 提供首页的模拟数据，用于开发和测试
 */

import type {
  StatsData,
  TrendData,
  QuotaData,
  AvatarListItem,
} from './types';
import { GetUserQuotaUsage } from '@/services/api/quota';
import type { UserQuotaUsage } from '@/services/api/quota';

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
  knowledgeDetail: '文档 15 | 问答 10',
  resourceCount: 43,
  resourceVideoCount: 20,
  resourceDocCount: 15,
  resourceModelCount: 8,
  resourceDetail: '视频 20 | 文档 15 | 3D 8',
  totalInteractions: 1200,
  todayInteractions: 23,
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
  { id: '5', name: '培训导师' },
];

// ==================== 趋势数据 ====================

/**
 * 模拟趋势数据
 */
export const mockTrendData: Record<string, TrendData> = {
  day: {
    labels: ['00:00', '04:00', '08:00', '12:00', '16:00', '20:00', '23:59'],
    data: [12, 8, 15, 25, 30, 45, 35],
  },
  month: {
    labels: ['1日', '5日', '10日', '15日', '20日', '25日', '30日'],
    data: [65, 59, 80, 81, 56, 55, 72],
  },
  year: {
    labels: ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'],
    data: [100, 120, 150, 170, 180, 200, 220, 240, 260, 280, 300, 320],
  },
  custom: {
    labels: ['3/19', '3/20', '3/21', '3/22', '3/23', '3/24', '3/25'],
    data: [45, 52, 38, 65, 72, 58, 80],
  },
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
      resource: 3.5,
    },
  },
  figureGeneration: {
    used: 7,
    total: 10,
  },
  voiceCloning: {
    used: 3,
    total: 5,
  },
};

// ==================== 数据获取函数 ====================

/**
 * 获取统计数据（模拟 API）
 */
export const fetchStatsData = async (): Promise<StatsData> => {
  await new Promise((resolve) => setTimeout(resolve, 500));
  return mockStatsData;
};

/**
 * 获取数字人列表（模拟 API）
 */
export const fetchAvatarList = async (): Promise<AvatarListItem[]> => {
  await new Promise((resolve) => setTimeout(resolve, 300));
  return mockAvatarList;
};

/**
 * 获取趋势数据（模拟 API）
 */
export const fetchTrendData = async (
  filter: string,
  avatarId: string,
): Promise<TrendData> => {
  await new Promise((resolve) => setTimeout(resolve, 400));

  if (avatarId !== 'all') {
    const baseData = mockTrendData[filter] || mockTrendData.month;
    return {
      ...baseData,
      data: baseData.data.map((val) => Math.floor(val * (0.5 + Math.random()))),
    };
  }

  return mockTrendData[filter] || mockTrendData.month;
};

/**
 * 获取额度数据（真实 API，失败时使用模拟数据）
 */
export const fetchQuotaData = async (): Promise<QuotaData> => {
  try {
    const res = await GetUserQuotaUsage() as {
      code?: number;
      result?: UserQuotaUsage;
    };
    if (res?.code === 200 && res?.result) {
      const usage = res.result;
      return {
        storage: {
          used: usage.storageUsed / 1024,
          total: usage.storageTotal / 1024,
          breakdown: {
            figure: usage.storageUsed * 0.25 / 1024,
            background: usage.storageUsed * 0.15 / 1024,
            knowledge: usage.storageUsed * 0.35 / 1024,
            resource: usage.storageUsed * 0.25 / 1024,
          },
        },
        figureGeneration: {
          used: usage.figureGenerationUsed,
          total: usage.figureGenerationTotal,
        },
        voiceCloning: {
          used: usage.voiceCloneUsed,
          total: usage.voiceCloneTotal,
        },
      };
    }
  } catch (error) {
    console.error('获取额度数据失败，使用模拟数据:', error);
  }

  await new Promise((resolve) => setTimeout(resolve, 400));
  return mockQuotaData;
};

// ==================== 工具函数 ====================

/**
 * 格式化数字（大数字显示为 K/M）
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
 * 格式化时间为 HH:mm:ss
 */
export const formatTime = (date: Date): string => {
  const hours = date.getHours().toString().padStart(2, '0');
  const minutes = date.getMinutes().toString().padStart(2, '0');
  const seconds = date.getSeconds().toString().padStart(2, '0');
  return `${hours}:${minutes}:${seconds}`;
};

/**
 * 计算百分比
 */
export const calculatePercentage = (used: number, total: number): number => {
  if (total === 0) return 0;
  return Math.min(Math.round((used / total) * 100), 100);
};
