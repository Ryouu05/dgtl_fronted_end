export type StatCardType =
  | 'avatar'
  | 'figure'
  | 'background'
  | 'voice'
  | 'knowledge'
  | 'resource'
  | 'interaction';

export const STAT_CARD_COLORS: Record<StatCardType, string> = {
  avatar: '#605DFF',
  figure: '#3B82F6',
  background: '#10B981',
  voice: '#F59E0B',
  knowledge: '#8B5CF6',
  resource: '#EC4899',
  interaction: '#14B8A6',
} as const;

export interface StatCardProps {
  type: StatCardType;
  value: number | string;
  todayChange?: number;
  detail?: string;
}

export type TimeFilterType = 'day' | 'month' | 'year' | 'custom';

export interface HomeOverviewDto {
  avatarCount: number;
  figureCount: number;
  backgroundCount: number;
  voiceCount: number;
  knowledgeCount: number;
  resourceCount: number;
  resourceModelCount: number;
  totalInteractions: number;
  todayInteractions: number;
}

export interface HomeAvatarOptionDto {
  id: string;
  name: string;
  userId: string;
}

export interface HomeOwnedItemDto {
  id: string;
  name: string;
  userId: string;
}

export interface HomeKnowledgeItemDto {
  id: string;
  name: string;
  userId: string;
  type: 'doc' | 'qa';
  contentCount: number;
}

export interface HomeResourceItemDto {
  id: string;
  name: string;
  userId: string;
  type: 'video' | 'doc';
  fileCount: number;
}

export interface HomeTrendPointDto {
  label: string;
  value: number;
}

export interface HomeQuotaUsageDto {
  storageUsedMb: number;
  storageTotalMb: number;
  figureGenerationUsed: number;
  figureGenerationTotal: number;
  voiceCloneUsed: number;
  voiceCloneTotal: number;
}

export interface StatsData {
  avatarCount: number;
  figureCount: number;
  backgroundCount: number;
  voiceCount: number;
  knowledgeCount: number;
  knowledgeDocCount: number;
  knowledgeQaCount: number;
  knowledgeDetail: string;
  resourceCount: number;
  resourceVideoCount: number;
  resourceDocCount: number;
  resourceModelCount: number;
  resourceDetail: string;
  totalInteractions: number;
  todayInteractions: number;
}

export interface TrendData {
  labels: string[];
  data: number[];
}

export interface TrendChartProps {
  data: TrendData | null;
  isDarkTheme?: boolean;
}

export interface AvatarListItem {
  id: string;
  name: string;
}

export interface QuickActionButtonProps {
  icon: string;
  label: string;
  to: string;
}

export interface StorageBreakdown {
  figure: number;
  background: number;
  knowledge: number;
  resource: number;
}

export interface StorageQuota {
  used: number;
  total: number;
  breakdown: StorageBreakdown;
}

export interface CountQuota {
  used: number;
  total: number;
}

export interface QuotaData {
  storage: StorageQuota;
  figureGeneration: CountQuota;
  voiceCloning: CountQuota;
}

export interface HomeBaseViewData {
  statsData: StatsData;
  avatarList: AvatarListItem[];
  quotaData: QuotaData;
}

export interface HomeTrendQuery {
  timeType: TimeFilterType;
  avatarId?: string;
  startDate?: string;
  endDate?: string;
}
