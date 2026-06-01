import type {
  DashboardModelStatusViewData,
  DashboardResourceDistributionViewData,
  DashboardStorageStatusViewData,
  DashboardTrendPointViewData,
  StatisticsTrendTimeType,
} from '@/types/statistics.types';

export type CoreStatCard = {
  label: string;
  value: string;
  meta: string;
  trend: string;
  tone: 'primary' | 'secondary' | 'warning' | 'violet' | 'success';
  icon: string;
};

export type DigitalHumanOption = {
  id: string;
  name: string;
};

export type DateRange = {
  start: string;
  end: string;
};

export interface DashboardAnalyticsSectionProps {
  digitalHumanFilter: string;
  digitalHumanOptions: DigitalHumanOption[];
  trendTimeFilter: StatisticsTrendTimeType;
  showTrendDateRange: boolean;
  trendDateRange: DateRange;
  trendData: DashboardTrendPointViewData[];
  resourceDistribution: DashboardResourceDistributionViewData;
  trendChartCanvasRef: React.RefObject<HTMLCanvasElement | null>;
  pieChartCanvasRef: React.RefObject<HTMLCanvasElement | null>;
  calculatePercentage: (value: number) => string;
  parseDateValue: (value: string) => Date | null;
  formatDateValue: (value: Date | null) => string;
  setDigitalHumanFilter: (value: string) => void;
  setTrendTimeFilter: (value: StatisticsTrendTimeType) => void;
  setShowTrendDateRange: (value: boolean) => void;
  setTrendDateRange: React.Dispatch<React.SetStateAction<DateRange>>;
  fetchTrend: (
    timeType: StatisticsTrendTimeType,
    start?: string,
    end?: string,
    digitalHumanId?: string,
  ) => Promise<void>;
}

export interface DashboardStatusSectionProps {
  modelTimeFilter: StatisticsTrendTimeType;
  showModelDateRange: boolean;
  modelDateRange: DateRange;
  modelStatus: DashboardModelStatusViewData;
  maxModelUsage: number;
  storageStatus: DashboardStorageStatusViewData | null;
  storagePercent: number;
  storageBreakdown: DashboardStorageStatusViewData['details'];
  parseDateValue: (value: string) => Date | null;
  formatDateValue: (value: Date | null) => string;
  setModelTimeFilter: (value: StatisticsTrendTimeType) => void;
  setShowModelDateRange: (value: boolean) => void;
  setModelDateRange: React.Dispatch<React.SetStateAction<DateRange>>;
  fetchModelStatus: (timeType: StatisticsTrendTimeType, start?: string, end?: string) => Promise<void>;
  getStatusBadge: (status: string) => { className: string; dot: string };
  calculateCostPercentage: (cost: number, totalCost: number) => number;
  resolveUsageUnit: (unit: string, modelName: string) => string;
  formatUsageValue: (value: number, unit: string) => string;
  getUsageLabel: (unit: string) => string;
  formatCurrency: (value: number) => string;
  formatNumber: (value: number) => string;
  formatBytes: (bytes: number) => string;
  getStorageTone: (index: number) => string;
}
