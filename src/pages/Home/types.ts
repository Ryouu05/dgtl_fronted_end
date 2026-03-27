/**
 * 用户PC端首页 - 类型定义
 *
 * @description 包含首页所有组件的 TypeScript 类型定义
 * @author 浮浮酱
 * @date 2026-03-25
 */

// ==================== 数据卡片类型 ====================

/**
 * 数据卡片类型
 */
export type StatCardType =
  | 'avatar'      // 我的数字人
  | 'figure'      // 我的形象
  | 'background'  // 我的背景
  | 'voice'       // 我的声音
  | 'knowledge'   // 我的知识库
  | 'resource'    // 我的资源
  | 'interaction'; // 交互总次数

/**
 * 数据卡片颜色映射
 */
export const STAT_CARD_COLORS: Record<StatCardType, string> = {
  avatar: '#605DFF',      // 主色
  figure: '#3B82F6',      // 蓝色
  background: '#10B981',  // 绿色
  voice: '#F59E0B',       // 橙色
  knowledge: '#8B5CF6',   // 紫色
  resource: '#EC4899',    // 粉色
  interaction: '#14B8A6'  // 青色
} as const;

// ==================== 数据卡片 Props ====================

/**
 * StatCard 组件 Props
 */
export interface StatCardProps {
  /** 卡片类型 */
  type: StatCardType;
  /** 主数值 */
  value: number | string;
  /** 今日变化（可选） */
  todayChange?: number;
  /** 详细描述（可选，如"文档15 · 问答10"） */
  detail?: string;
}

// ==================== 统计数据类型 ====================

/**
 * 统计数据结构
 */
export interface StatsData {
  /** 我的数字人数量 */
  avatarCount: number;
  /** 我的形象数量 */
  figureCount: number;
  /** 我的背景数量 */
  backgroundCount: number;
  /** 我的声音数量 */
  voiceCount: number;
  /** 我的知识库数量 */
  knowledgeCount: number;
  /** 我的资源数量 */
  resourceCount: number;
  /** 交互总次数 */
  totalInteractions: number;
  /** 今日新增次数 */
  todayInteractions: number;
}

// ==================== 趋势图表类型 ====================

/**
 * 时间筛选类型
 */
export type TimeFilterType = 'day' | 'month' | 'year' | 'custom';

/**
 * 趋势数据结构
 */
export interface TrendData {
  /** 时间轴标签 */
  labels: string[];
  /** 数据值 */
  data: number[];
}

/**
 * TrendChart 组件 Props
 */
export interface TrendChartProps {
  /** 时间筛选类型 */
  filter: TimeFilterType;
  /** 选中的数字人ID */
  avatarId: string;
  /** 图表数据 */
  data?: TrendData;
}

/**
 * 数字人列表项
 */
export interface AvatarListItem {
  id: string;
  name: string;
}

// ==================== 快捷操作类型 ====================

/**
 * QuickActionButton 组件 Props
 */
export interface QuickActionButtonProps {
  /** Emoji 图标 */
  icon: string;
  /** 按钮文字 */
  label: string;
  /** 跳转路径 */
  to: string;
}

// ==================== 剩余额度类型 ====================

/**
 * 空间容量分类明细
 */
export interface StorageBreakdown {
  /** 形象占用（GB） */
  figure: number;
  /** 背景占用（GB） */
  background: number;
  /** 知识库占用（GB） */
  knowledge: number;
  /** 资源占用（GB） */
  resource: number;
}

/**
 * 空间容量数据
 */
export interface StorageQuota {
  /** 已用容量（GB） */
  used: number;
  /** 总容量（GB） */
  total: number;
  /** 分类明细 */
  breakdown: StorageBreakdown;
}

/**
 * 次数额度数据（形象生成/声音克隆）
 */
export interface CountQuota {
  /** 已用次数 */
  used: number;
  /** 可用次数 */
  total: number;
}

/**
 * 额度数据结构
 */
export interface QuotaData {
  /** 空间容量 */
  storage: StorageQuota;
  /** 形象生成次数 */
  figureGeneration: CountQuota;
  /** 声音克隆次数 */
  voiceCloning: CountQuota;
}

// ==================== 页面状态类型 ====================

/**
 * HomePage 组件状态
 */
export interface HomePageState {
  /** 统计数据 */
  statsData: StatsData | null;
  /** 图表时间筛选 */
  trendTimeFilter: TimeFilterType;
  /** 选中的数字人 */
  selectedAvatar: string;
  /** 自定义日期范围 */
  customDateRange: [Date, Date] | null;
  /** 最后更新时间 */
  lastUpdateTime: string;
  /** 是否正在刷新 */
  isRefreshing: boolean;
  /** 数字人列表 */
  avatarList: AvatarListItem[];
  /** 趋势数据 */
  trendData: TrendData | null;
  /** 额度数据 */
  quotaData: QuotaData | null;
}

// ==================== API 响应类型 ====================

/**
 * 统计数据 API 响应
 */
export interface StatsDataResponse {
  code: number;
  message: string;
  result: StatsData;
}

/**
 * 趋势数据 API 响应
 */
export interface TrendDataResponse {
  code: number;
  message: string;
  result: TrendData;
}

/**
 * 额度数据 API 响应
 */
export interface QuotaDataResponse {
  code: number;
  message: string;
  result: QuotaData;
}

// ==================== 工具函数类型 ====================

/**
 * 格式化数字（如 1200 -> 1.2K）
 */
export type FormatNumberFunction = (num: number) => string;

/**
 * 格式化时间（如 Date -> "14:35:22"）
 */
export type FormatTimeFunction = (date: Date) => string;
