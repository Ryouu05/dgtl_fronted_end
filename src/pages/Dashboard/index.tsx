import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chart, registerables } from 'chart.js';
import 'react-datepicker/dist/react-datepicker.css';
import { GetDigitalHumanList } from '@/services/api/digitalHuman';
import AnalyticsSection from './components/AnalyticsSection';
import CoreStatsSection from './components/CoreStatsSection';
import StatusSection from './components/StatusSection';
import type { CoreStatCard, DateRange, DigitalHumanOption } from './dashboardShared';

import {
  createEmptyDashboardModelStatusViewData,
  createEmptyDashboardOverviewViewData,
  createEmptyDashboardResourceDistributionViewData,
  fetchDashboardModelStatusViewData,
  fetchDashboardOverviewViewData,
  fetchDashboardResourceDistributionViewData,
  fetchDashboardStorageStatusViewData,
  fetchDashboardTrendViewData,
} from '@/services/statistics.service';
import type {
  DashboardModelStatusViewData,
  DashboardOverviewViewData,
  DashboardResourceDistributionViewData,
  DashboardStorageStatusViewData,
  DashboardTrendPointViewData,
  StatisticsModelRuntimeStatus,
  StatisticsTrendTimeType,
} from '@/types/statistics.types';
import './Dashboard.scss';

Chart.register(...registerables);

function formatNumber(value: number) {
  if (value >= 10000) {
    return `${(value / 1000).toFixed(1)}K`;
  }
  return value.toLocaleString();
}

function formatBytes(bytes: number) {
  if (!bytes) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let size = bytes;
  let unitIndex = 0;

  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024;
    unitIndex += 1;
  }

  const decimals = size >= 10 || unitIndex === 0 ? 0 : 1;
  return `${size.toFixed(decimals)} ${units[unitIndex]}`;
}


function formatDecimal(value: number, precision = 1) {
  if (!Number.isFinite(value)) return '0';
  return value.toFixed(precision);
}

function formatCurrency(value: number) {
  if (!Number.isFinite(value) || value === 0) return '¥0.00';
  return `¥${value.toFixed(2)}`;
}

function formatUsageValue(value: number, unit: string) {
  const normalizedUnit = unit.trim().toLowerCase();
  if (!Number.isFinite(value) || value <= 0) return '';

  if (
    normalizedUnit === '秒' ||
    normalizedUnit === 'sec' ||
    normalizedUnit === 'second' ||
    normalizedUnit === 'seconds'
  ) {
    if (value >= 60) {
      const minutes = Math.floor(value / 60);
      const seconds = Math.round(value % 60);
      return `${minutes} 分 ${seconds} 秒`;
    }
    return `${formatNumber(value)} 秒`;
  }

  if (normalizedUnit === '字符' || normalizedUnit === 'char' || normalizedUnit === 'chars') {
    return `${formatNumber(value)} 字符`;
  }

  if (normalizedUnit === 'token' || normalizedUnit === 'tokens') {
    return `${formatNumber(value)} Tokens`;
  }

  return `${formatNumber(value)} ${unit}`;
}

function getUsageLabel(unit: string) {
  const normalizedUnit = unit.trim().toLowerCase();
  if (
    normalizedUnit === '秒' ||
    normalizedUnit === 'sec' ||
    normalizedUnit === 'second' ||
    normalizedUnit === 'seconds'
  ) {
    return '音频时长';
  }
  if (normalizedUnit === '字符' || normalizedUnit === 'char' || normalizedUnit === 'chars') {
    return '字符消耗';
  }
  if (normalizedUnit === 'token' || normalizedUnit === 'tokens') {
    return 'Token 消耗';
  }
  return '用量消耗';
}

function resolveUsageUnit(unit: string, modelName: string) {
  if (unit.trim()) {
    return unit;
  }

  const normalizedName = modelName.trim().toLowerCase();
  if (normalizedName.includes('llm')) {
    return 'tokens';
  }
  if (normalizedName.includes('tts')) {
    return '字符';
  }
  if (normalizedName.includes('asr')) {
    return '秒';
  }
  return unit;
}

function calculateCostPercentage(cost: number, totalCost: number) {
  if (!totalCost || !cost) return 0;
  return Math.min((cost / totalCost) * 100, 100);
}

function formatDateValue(date: Date | null): string {
  if (!date) return '';

  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function parseDateValue(value: string): Date | null {
  if (!value) return null;

  const [year, month, day] = value.split('-').map(Number);
  if (!year || !month || !day) return null;

  return new Date(year, month - 1, day);
}

function getStatusBadge(status: StatisticsModelRuntimeStatus) {
  switch (status) {
    case 'normal':
      return { className: 'success', dot: 'normal' };
    case 'warning':
      return { className: 'warning', dot: 'warning' };
    default:
      return { className: 'error', dot: 'error' };
  }
}

function getStorageTone(index: number) {
  const tones = ['primary', 'secondary', 'accent', 'info', 'muted'] as const;
  return tones[index % tones.length];
}

export default function Dashboard() {
  const [lastRefreshTime, setLastRefreshTime] = useState(() => new Date().toLocaleString('zh-CN'));
  const [overview, setOverview] = useState<DashboardOverviewViewData>(
    createEmptyDashboardOverviewViewData(),
  );
  const [trendData, setTrendData] = useState<DashboardTrendPointViewData[]>([]);
  const [resourceDistribution, setResourceDistribution] =
    useState<DashboardResourceDistributionViewData>(
      createEmptyDashboardResourceDistributionViewData(),
    );
  const [modelStatus, setModelStatus] = useState<DashboardModelStatusViewData>(
    createEmptyDashboardModelStatusViewData(),
  );
  const [storageStatus, setStorageStatus] = useState<DashboardStorageStatusViewData | null>(null);
  const [trendTimeFilter, setTrendTimeFilter] = useState<StatisticsTrendTimeType>('month');
  const [modelTimeFilter, setModelTimeFilter] = useState<StatisticsTrendTimeType>('day');
  const [digitalHumanFilter, setDigitalHumanFilter] = useState('all');
  const [digitalHumanOptions, setDigitalHumanOptions] = useState<DigitalHumanOption[]>([]);
  const [showTrendDateRange, setShowTrendDateRange] = useState(false);
  const [showModelDateRange, setShowModelDateRange] = useState(false);
  const [trendDateRange, setTrendDateRange] = useState<DateRange>({ start: '', end: '' });
  const [modelDateRange, setModelDateRange] = useState<DateRange>({ start: '', end: '' });

  const trendChartRef = useRef<Chart | null>(null);
  const pieChartRef = useRef<Chart | null>(null);
  const trendChartCanvasRef = useRef<HTMLCanvasElement>(null);
  const pieChartCanvasRef = useRef<HTMLCanvasElement>(null);

  const updateTrendChart = useCallback((data: DashboardTrendPointViewData[]) => {
    if (!trendChartRef.current) return;

    trendChartRef.current.data.labels = data.map((item) => item.label);
    trendChartRef.current.data.datasets[0].data = data.map((item) => item.value);
    trendChartRef.current.update();
  }, []);

  const updatePieChart = useCallback((data: DashboardResourceDistributionViewData) => {
    if (!pieChartRef.current) return;

    pieChartRef.current.data.datasets[0].data = [
      data.videoCount,
      data.documentCount,
      data.modelCount,
    ];
    pieChartRef.current.update();
  }, []);

  const fetchOverview = useCallback(async () => {
    try {
      const data = await fetchDashboardOverviewViewData();
      setOverview(data);
    } catch {
      // keep current data
    }
  }, []);

  const fetchTrend = useCallback(
    async (
      timeType: StatisticsTrendTimeType,
      start?: string,
      end?: string,
      digitalHumanId?: string,
    ) => {
      try {
        const data = await fetchDashboardTrendViewData({
          timeType,
          digitalHumanId,
          startDate: start,
          endDate: end,
        });
        setTrendData(data);
        updateTrendChart(data);
      } catch {
        // keep current data
      }
    },
    [updateTrendChart],
  );

  const fetchResourceDistribution = useCallback(async () => {
    try {
      const data = await fetchDashboardResourceDistributionViewData();
      setResourceDistribution(data);
      updatePieChart(data);
    } catch {
      // keep current data
    }
  }, [updatePieChart]);

  const fetchModelStatus = useCallback(
    async (timeType: StatisticsTrendTimeType, start?: string, end?: string) => {
      try {
        const data = await fetchDashboardModelStatusViewData({
          timeType,
          startDate: start,
          endDate: end,
        });
        setModelStatus(data);
      } catch {
        // keep current data
      }
    },
    [],
  );

  const fetchStorageStatus = useCallback(async () => {
    try {
      const data = await fetchDashboardStorageStatusViewData();
      setStorageStatus(data);
    } catch {
      // keep current data
    }
  }, []);

  const fetchDigitalHumanOptions = useCallback(async () => {
    try {
      const response = await GetDigitalHumanList({ page: 1, pageSize: 1000 });
      const options = (response?.result?.records ?? [])
        .filter((item) => item.id && item.name)
        .map((item) => ({ id: item.id, name: item.name }));
      setDigitalHumanOptions(options);
    } catch {
      setDigitalHumanOptions([]);
    }
  }, []);

  useEffect(() => {
    queueMicrotask(() => {
      void fetchOverview();
      void fetchTrend(
        trendTimeFilter,
        trendDateRange.start || undefined,
        trendDateRange.end || undefined,
        digitalHumanFilter === 'all' ? undefined : digitalHumanFilter,
      );
      void fetchResourceDistribution();
      void fetchModelStatus(
        modelTimeFilter,
        modelDateRange.start || undefined,
        modelDateRange.end || undefined,
      );
      void fetchStorageStatus();
      void fetchDigitalHumanOptions();
    });

    const interval = setInterval(() => {
      void fetchOverview();
      void fetchModelStatus(
        modelTimeFilter,
        modelDateRange.start || undefined,
        modelDateRange.end || undefined,
      );
      void fetchStorageStatus();
      setLastRefreshTime(new Date().toLocaleString('zh-CN'));
    }, 30000);

    return () => clearInterval(interval);
  }, [
    digitalHumanFilter,
    fetchDigitalHumanOptions,
    fetchModelStatus,
    fetchOverview,
    fetchResourceDistribution,
    fetchStorageStatus,
    fetchTrend,
    modelDateRange.end,
    modelDateRange.start,
    modelTimeFilter,
    trendDateRange.end,
    trendDateRange.start,
    trendTimeFilter,
  ]);

  useEffect(() => {
    if (!trendChartCanvasRef.current || !pieChartCanvasRef.current) return;

    trendChartRef.current?.destroy();
    pieChartRef.current?.destroy();

    const trendCtx = trendChartCanvasRef.current.getContext('2d');
    if (trendCtx) {
      const gradient = trendCtx.createLinearGradient(0, 0, 0, 280);
      gradient.addColorStop(0, 'rgba(98, 95, 255, 0.32)');
      gradient.addColorStop(1, 'rgba(98, 95, 255, 0.03)');

      trendChartRef.current = new Chart(trendCtx, {
        type: 'line',
        data: {
          labels: [],
          datasets: [
            {
              label: '交互次数',
              data: [],
              borderColor: '#7068ff',
              backgroundColor: gradient,
              borderWidth: 2.5,
              fill: true,
              tension: 0.38,
              pointRadius: 4,
              pointHoverRadius: 5,
              pointBackgroundColor: '#7068ff',
              pointBorderColor: '#eef2ff',
              pointBorderWidth: 2,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false },
            tooltip: {
              backgroundColor: '#121a2a',
              borderColor: 'rgba(122, 136, 255, 0.25)',
              borderWidth: 1,
              titleColor: '#f8fbff',
              bodyColor: '#d7def2',
              displayColors: false,
            },
          },
          scales: {
            y: {
              beginAtZero: true,
              grid: { color: 'rgba(164, 174, 216, 0.08)', drawBorder: false },
              ticks: { color: 'rgba(215, 222, 242, 0.62)', font: { size: 11 }, padding: 8 },
            },
            x: {
              grid: { color: 'rgba(164, 174, 216, 0.06)', drawBorder: false },
              ticks: { color: 'rgba(215, 222, 242, 0.62)', font: { size: 11 }, padding: 8 },
            },
          },
          interaction: {
            intersect: false,
            mode: 'index',
          },
        },
      });
    }

    const pieCtx = pieChartCanvasRef.current.getContext('2d');
    if (pieCtx) {
      pieChartRef.current = new Chart(pieCtx, {
        type: 'doughnut',
        data: {
          labels: ['视频资源', '文档资源', '形象资源'],
          datasets: [
            {
              data: [0, 0, 0],
              backgroundColor: ['#655df6', '#4182f0', '#f7a71a'],
              borderWidth: 0,
              hoverOffset: 6,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: '66%',
          plugins: {
            legend: { display: false },
            tooltip: {
              backgroundColor: '#121a2a',
              borderColor: 'rgba(122, 136, 255, 0.25)',
              borderWidth: 1,
              titleColor: '#f8fbff',
              bodyColor: '#d7def2',
            },
          },
        },
      });
    }

    return () => {
      trendChartRef.current?.destroy();
      pieChartRef.current?.destroy();
    };
  }, []);

  const totalResources = resourceDistribution.totalCount;

  const calculatePercentage = useCallback((value: number) => {
    if (!totalResources) return '0';
    return ((value / totalResources) * 100).toFixed(0);
  }, [totalResources]);

  const coreStats = useMemo<CoreStatCard[]>(() => [
    {
      label: '用户总数',
      value: overview.userCount.toLocaleString(),
      meta: `有效用户 ${overview.userCount} / 累计交互 ${formatNumber(overview.interactionCount)}`,
      trend: `近期新增 ${formatNumber(overview.recentUserCount)}`,
      tone: 'primary',
      icon: 'fa-users',
    },
    {
      label: '数字人总数',
      value: overview.digitalHumanCount.toLocaleString(),
      meta: `启用数字人 ${overview.digitalHumanCount} / 人均交互 ${formatDecimal(
        overview.digitalHumanCount > 0 ? overview.interactionCount / overview.digitalHumanCount : 0,
      )}`,
      trend: `近期新增 ${formatNumber(overview.recentDigitalHumanCount)}`,
      tone: 'secondary',
      icon: 'fa-robot',
    },
    {
      label: '知识库总数',
      value: overview.knowledgeCount.toLocaleString(),
      meta: `人均知识库 ${formatDecimal(
        overview.digitalHumanCount > 0 ? overview.knowledgeCount / overview.digitalHumanCount : 0,
      )} 个`,
      trend: `近期新增 ${formatNumber(overview.recentKnowledgeCount)}`,
      tone: 'warning',
      icon: 'fa-book',
    },
    {
      label: '资源总数',
      value: formatNumber(resourceDistribution.totalCount),
      meta: `视频 ${resourceDistribution.videoCount} / 文档 ${resourceDistribution.documentCount} / 形象 ${resourceDistribution.modelCount}`,
      trend: `近期新增 ${formatNumber(overview.recentResourceCount)}`,
      tone: 'violet',
      icon: 'fa-folder',
    },
    {
      label: '交互总次数',
      value: formatNumber(overview.interactionCount),
      meta: `单用户均值 ${formatDecimal(
        overview.userCount > 0 ? overview.interactionCount / overview.userCount : 0,
      )} 次`,
      trend: `近期新增 ${formatNumber(overview.recentInteractionCount)}`,
      tone: 'success',
      icon: 'fa-comments',
    },
  ], [overview, resourceDistribution]);

  const storagePercent = storageStatus?.usagePercent ?? 0;
  const storageBreakdown = storageStatus?.details ?? [];
  const maxModelUsage = useMemo(() => {
    const usageList = modelStatus.modelDetails
      .map((item) => item.totalTokens)
      .filter((value) => Number.isFinite(value) && value > 0);

    return usageList.length > 0 ? Math.max(...usageList) : 0;
  }, [modelStatus.modelDetails]);

  return (
    <div className="dashboard dashboard-theme">
      <header className="dashboard-hero">
        <div>
          <h1 className="dashboard-title">数据概览</h1>
          <p className="dashboard-subtitle">管理系统实时数据统计与运行状态监测</p>
          <div className="dashboard-meta">
            <i className="fas fa-clock-rotate-left"></i>
            <span>最后刷新：{lastRefreshTime}</span>
          </div>
        </div>
      </header>

      <CoreStatsSection coreStats={coreStats} />

      <AnalyticsSection
        digitalHumanFilter={digitalHumanFilter}
        digitalHumanOptions={digitalHumanOptions}
        trendTimeFilter={trendTimeFilter}
        showTrendDateRange={showTrendDateRange}
        trendDateRange={trendDateRange}
        trendData={trendData}
        resourceDistribution={resourceDistribution}
        trendChartCanvasRef={trendChartCanvasRef}
        pieChartCanvasRef={pieChartCanvasRef}
        calculatePercentage={calculatePercentage}
        parseDateValue={parseDateValue}
        formatDateValue={formatDateValue}
        setDigitalHumanFilter={setDigitalHumanFilter}
        setTrendTimeFilter={setTrendTimeFilter}
        setShowTrendDateRange={setShowTrendDateRange}
        setTrendDateRange={setTrendDateRange}
        fetchTrend={fetchTrend}
      />

      <StatusSection
        modelTimeFilter={modelTimeFilter}
        showModelDateRange={showModelDateRange}
        modelDateRange={modelDateRange}
        modelStatus={modelStatus}
        maxModelUsage={maxModelUsage}
        storageStatus={storageStatus}
        storagePercent={storagePercent}
        storageBreakdown={storageBreakdown}
        parseDateValue={parseDateValue}
        formatDateValue={formatDateValue}
        setModelTimeFilter={setModelTimeFilter}
        setShowModelDateRange={setShowModelDateRange}
        setModelDateRange={setModelDateRange}
        fetchModelStatus={fetchModelStatus}
        getStatusBadge={getStatusBadge}
        calculateCostPercentage={calculateCostPercentage}
        resolveUsageUnit={resolveUsageUnit}
        formatUsageValue={formatUsageValue}
        getUsageLabel={getUsageLabel}
        formatCurrency={formatCurrency}
        formatNumber={formatNumber}
        formatBytes={formatBytes}
        getStorageTone={getStorageTone}
      />
    </div>
  );
}
