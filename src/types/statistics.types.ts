export type StatisticsTrendTimeType = 'day' | 'month' | 'year' | 'custom';

export type StatisticsModelRuntimeStatus = 'normal' | 'warning' | 'error';

export interface StatisticsOverviewDto {
  userCount: number;
  digitalHumanCount: number;
  knowledgeCount: number;
  resourceCount: number;
  interactCount: number;
  recentUserCount: number;
  recentDigitalHumanCount: number;
  recentKnowledgeCount: number;
  recentResourceCount: number;
  recentInteractCount: number;
}

export interface StatisticsTrendPointDto {
  date: string;
  count: number;
}

export interface StatisticsResourceDistributionDto {
  videoResourceCount: number;
  docResourceCount: number;
  avatarResourceCount: number;
  model3DCount: number;
}

export interface StatisticsModelDetailDto {
  modelName: string;
  status: StatisticsModelRuntimeStatus;
  statusText: string;
  totalTokens: number;
  totalCalls: number;
  usageAvailable: boolean;
  cost: number;        // 成本（元）
  unit: string;        // 单位：tokens/字符/秒
}

export interface StatisticsModelStatusDto {
  monitoredModels: number;
  successRate: number;
  totalTokens: number;
  totalCalls: number;
  usageAvailable: boolean;
  totalCost: number;   // 总花费（元）
  modelDetails: StatisticsModelDetailDto[];
}

export interface StatisticsStorageDetailDto {
  storageType: string;
  count: number;
  totalSize: number;
}

export interface StatisticsStorageStatusDto {
  totalSpace: number;
  usedSpace: number;
  availableSpace: number;
  usagePercent: number;
  storageDetails: StatisticsStorageDetailDto[];
}

export interface DashboardTrendQuery {
  timeType: StatisticsTrendTimeType;
  digitalHumanId?: string;
  startDate?: string;
  endDate?: string;
}

export interface DashboardOverviewViewData {
  userCount: number;
  digitalHumanCount: number;
  knowledgeCount: number;
  resourceCount: number;
  interactionCount: number;
  recentUserCount: number;
  recentDigitalHumanCount: number;
  recentKnowledgeCount: number;
  recentResourceCount: number;
  recentInteractionCount: number;
}

export interface DashboardTrendPointViewData {
  label: string;
  value: number;
}

export interface DashboardResourceDistributionViewData {
  videoCount: number;
  documentCount: number;
  modelCount: number;
  totalCount: number;
}

export interface DashboardModelDetailViewData {
  name: string;
  status: StatisticsModelRuntimeStatus;
  statusText: string;
  totalTokens: number;
  totalCalls: number;
  usageAvailable: boolean;
  cost: number;        // 成本（元）
  unit: string;        // 单位：tokens/字符/秒
}

export interface DashboardModelStatusViewData {
  monitoredModels: number;
  successRate: number;
  totalTokens: number;
  totalCalls: number;
  usageAvailable: boolean;
  totalCost: number;   // 总花费（元）
  modelDetails: DashboardModelDetailViewData[];
}

export interface DashboardStorageDetailViewData {
  label: string;
  count: number;
  size: number;
}

export interface DashboardStorageStatusViewData {
  totalSpace: number;
  usedSpace: number;
  availableSpace: number;
  usagePercent: number;
  details: DashboardStorageDetailViewData[];
}
