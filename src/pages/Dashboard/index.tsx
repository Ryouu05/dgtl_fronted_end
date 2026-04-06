import { useCallback, useEffect, useRef, useState } from 'react';
import { Chart, registerables } from 'chart.js';
import ReactDatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';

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
  if (value >= 1000) {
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

function formatDateValue(date: Date | null): string {
  if (!date) {
    return '';
  }

  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');

  return `${year}-${month}-${day}`;
}

function parseDateValue(value: string): Date | null {
  if (!value) {
    return null;
  }

  const [year, month, day] = value.split('-').map(Number);
  if (!year || !month || !day) {
    return null;
  }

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

export default function Dashboard() {
  const [lastRefreshTime, setLastRefreshTime] = useState('');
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
  const [showTrendDateRange, setShowTrendDateRange] = useState(false);
  const [trendDateRange, setTrendDateRange] = useState({ start: '', end: '' });

  const trendChartRef = useRef<Chart | null>(null);
  const pieChartRef = useRef<Chart | null>(null);
  const trendChartCanvasRef = useRef<HTMLCanvasElement>(null);
  const pieChartCanvasRef = useRef<HTMLCanvasElement>(null);

  const updateLastRefreshTime = useCallback(() => {
    setLastRefreshTime(new Date().toLocaleString('zh-CN'));
  }, []);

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
    async (timeType: StatisticsTrendTimeType, start?: string, end?: string) => {
      try {
        const data = await fetchDashboardTrendViewData({
          timeType,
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

  const fetchModelStatus = useCallback(async () => {
    try {
      const data = await fetchDashboardModelStatusViewData();
      setModelStatus(data);
    } catch {
      // keep current data
    }
  }, []);

  const fetchStorageStatus = useCallback(async () => {
    try {
      const data = await fetchDashboardStorageStatusViewData();
      setStorageStatus(data);
    } catch {
      // keep current data
    }
  }, []);

  useEffect(() => {
    updateLastRefreshTime();
    void fetchOverview();
    void fetchTrend('month');
    void fetchResourceDistribution();
    void fetchModelStatus();
    void fetchStorageStatus();

    const interval = setInterval(() => {
      void fetchOverview();
      void fetchModelStatus();
      void fetchStorageStatus();
      updateLastRefreshTime();
    }, 30000);

    return () => clearInterval(interval);
  }, [
    fetchModelStatus,
    fetchOverview,
    fetchResourceDistribution,
    fetchStorageStatus,
    fetchTrend,
    updateLastRefreshTime,
  ]);

  useEffect(() => {
    if (!trendChartCanvasRef.current || !pieChartCanvasRef.current) return;

    trendChartRef.current?.destroy();
    pieChartRef.current?.destroy();

    const trendCtx = trendChartCanvasRef.current.getContext('2d');
    if (trendCtx) {
      trendChartRef.current = new Chart(trendCtx, {
        type: 'line',
        data: {
          labels: [],
          datasets: [
            {
              label: '交互次数',
              data: [],
              borderColor: '#605DFF',
              backgroundColor: 'rgba(96, 93, 255, 0.1)',
              borderWidth: 3,
              fill: true,
              tension: 0.4,
              pointRadius: 4,
              pointHoverRadius: 6,
              pointBackgroundColor: '#605DFF',
              pointBorderColor: '#FFFFFF',
              pointBorderWidth: 2,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false },
          },
          scales: {
            y: {
              beginAtZero: true,
              grid: { color: 'rgba(255,255,255,0.05)', drawBorder: false },
              ticks: { color: 'rgba(255,255,255,0.5)', font: { size: 11 }, padding: 8 },
            },
            x: {
              grid: { color: 'rgba(255,255,255,0.05)', drawBorder: false },
              ticks: { color: 'rgba(255,255,255,0.5)', font: { size: 11 }, padding: 8 },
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
          labels: ['视频资源', '文档资源', '3D 模型'],
          datasets: [
            {
              data: [0, 0, 0],
              backgroundColor: ['#605DFF', '#3B82F6', '#F59E0B'],
              borderWidth: 0,
              hoverOffset: 4,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: '60%',
          plugins: {
            legend: { display: false },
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

  const calculatePercentage = (value: number) => {
    if (!totalResources) return '0';
    return ((value / totalResources) * 100).toFixed(0);
  };

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <h1 className="dashboard-title">数据概览</h1>
        <p className="dashboard-subtitle">系统核心数据、资源分布与运行状态监测</p>
        <div className="dashboard-meta">
          <i className="fas fa-sync-alt"></i>
          <span>最后刷新：{lastRefreshTime}</span>
        </div>
      </div>

      <section>
        <div className="section-header">
          <h2 className="section-title">
            <i className="fas fa-chart-bar"></i>
            系统核心数据
            <span className="section-badge">实时</span>
          </h2>
        </div>
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-header">
              <div className="stat-info">
                <div className="stat-label">用户总数</div>
                <div className="stat-value primary">{overview.userCount.toLocaleString()}</div>
                <div className="stat-description">系统注册用户</div>
              </div>
              <div className="stat-icon primary">
                <i className="fas fa-users"></i>
              </div>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-header">
              <div className="stat-info">
                <div className="stat-label">数字人总数</div>
                <div className="stat-value secondary">{overview.digitalHumanCount}</div>
                <div className="stat-description">当前启用的数字人</div>
              </div>
              <div className="stat-icon secondary">
                <i className="fas fa-robot"></i>
              </div>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-header">
              <div className="stat-info">
                <div className="stat-label">知识库总数</div>
                <div className="stat-value accent">{overview.knowledgeCount}</div>
                <div className="stat-description">文档库与问答库总和</div>
              </div>
              <div className="stat-icon accent">
                <i className="fas fa-book"></i>
              </div>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-header">
              <div className="stat-info">
                <div className="stat-label">交互总次数</div>
                <div className="stat-value success">{formatNumber(overview.interactionCount)}</div>
                <div className="stat-description">累计对话交互轮次</div>
              </div>
              <div className="stat-icon success">
                <i className="fas fa-comments"></i>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section>
        <div className="section-header">
          <h2 className="section-title">
            <i className="fas fa-chart-line"></i>
            系统数据分析
          </h2>
        </div>
        <div className="charts-grid">
          <div className="chart-card">
            <div className="chart-card-header">
              <h3 className="chart-card-title">数字人使用趋势</h3>
              <div className="chart-card-filters">
                <select
                  className="chart-select"
                  value={trendTimeFilter}
                  onChange={(event) => {
                    const value = event.target.value as StatisticsTrendTimeType;
                    setTrendTimeFilter(value);
                    setShowTrendDateRange(value === 'custom');
                    if (value !== 'custom') {
                      void fetchTrend(value);
                    }
                  }}
                >
                  <option value="day">按日</option>
                  <option value="month">按月</option>
                  <option value="year">按年</option>
                  <option value="custom">自定义</option>
                </select>
              </div>
            </div>

            {showTrendDateRange && (
              <div className="date-range-picker">
                <div className="date-range-item">
                  <label className="date-range-label">开始日期</label>
                  <ReactDatePicker
                    selected={parseDateValue(trendDateRange.start)}
                    onChange={(date) =>
                      setTrendDateRange((current) => ({
                        ...current,
                        start: formatDateValue(date),
                      }))
                    }
                    className="date-range-input"
                    dateFormat="yyyy-MM-dd"
                    placeholderText="选择开始日期"
                  />
                </div>
                <div className="date-range-item">
                  <label className="date-range-label">结束日期</label>
                  <ReactDatePicker
                    selected={parseDateValue(trendDateRange.end)}
                    onChange={(date) =>
                      setTrendDateRange((current) => ({
                        ...current,
                        end: formatDateValue(date),
                      }))
                    }
                    className="date-range-input"
                    dateFormat="yyyy-MM-dd"
                    placeholderText="选择结束日期"
                    minDate={parseDateValue(trendDateRange.start) ?? undefined}
                  />
                </div>
                <button
                  type="button"
                  className="chart-select"
                  onClick={() => void fetchTrend('custom', trendDateRange.start, trendDateRange.end)}
                >
                  查询
                </button>
              </div>
            )}

            <div className="chart-container">
              <canvas ref={trendChartCanvasRef}></canvas>
            </div>
            <div className="chart-card-legend">
              <div className="legend-item">
                <div className="legend-dot primary"></div>
                <span className="legend-label">交互次数</span>
              </div>
              <div className="legend-note">当前已加载 {trendData.length} 个时间点</div>
            </div>
          </div>

          <div className="chart-card">
            <h3 className="chart-card-title" style={{ marginBottom: 'var(--spacing-lg)' }}>
              资源类型分布
            </h3>
            <div className="chart-container">
              <canvas ref={pieChartCanvasRef}></canvas>
            </div>
            <div className="pie-chart-legend">
              <div className="legend-item">
                <div className="legend-dot primary"></div>
                <span>视频资源 {calculatePercentage(resourceDistribution.videoCount)}%</span>
              </div>
              <div className="legend-item">
                <div className="legend-dot info"></div>
                <span>文档资源 {calculatePercentage(resourceDistribution.documentCount)}%</span>
              </div>
              <div className="legend-item">
                <div className="legend-dot warning"></div>
                <span>3D 模型 {calculatePercentage(resourceDistribution.modelCount)}%</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section>
        <div className="section-header">
          <h2 className="section-title">
            <i className="fas fa-server"></i>
            系统状态监测
          </h2>
        </div>
        <div className="status-grid">
          <div className="status-card">
            <div className="status-card-header">
              <h3 className="status-card-title">模型运行状态</h3>
            </div>
            <div className="model-stats">
              <div className="model-stat">
                <div className="model-stat-value primary">{modelStatus.monitoredModels}</div>
                <div className="model-stat-label">监控模型数</div>
              </div>
              <div className="model-stat">
                <div className="model-stat-value success">{modelStatus.successRate.toFixed(1)}%</div>
                <div className="model-stat-label">整体可达率</div>
              </div>
              <div className="model-stat">
                <div className="model-stat-value info">
                  {modelStatus.usageAvailable ? formatNumber(modelStatus.totalTokens) : '--'}
                </div>
                <div className="model-stat-label">Token 总数</div>
              </div>
              <div className="model-stat">
                <div className="model-stat-value default">{formatNumber(modelStatus.totalCalls)}</div>
                <div className="model-stat-label">调用次数</div>
              </div>
            </div>

            <div className="model-list">
              {modelStatus.modelDetails.map((model, index) => {
                const badge = getStatusBadge(model.status);
                return (
                  <div className="model-item" key={`${model.name}-${index}`}>
                    <div className="model-item-left">
                      <div className={`model-status-dot ${badge.dot}`}></div>
                      <div>
                        <div className="model-name">{model.name}</div>
                        <div className="model-stat-info">
                          Tokens: {model.usageAvailable ? formatNumber(model.totalTokens) : '--'}
                          <span className="model-stat-divider"> | </span>
                          Calls: {formatNumber(model.totalCalls)}
                        </div>
                      </div>
                    </div>
                    <div className="model-item-right">
                      <span className={`model-badge ${badge.className}`}>{model.statusText}</span>
                    </div>
                  </div>
                );
              })}
            </div>

            {!modelStatus.usageAvailable && (
              <div style={{ marginTop: '12px', color: 'rgba(255,255,255,0.45)', fontSize: '12px' }}>
                当前版本还没有采集三个模型各自的真实 Token 用量，因此这里只能真实显示为 `--`。
              </div>
            )}
          </div>

          <div className="status-card">
            <h3 className="status-card-title" style={{ marginBottom: 'var(--spacing-lg)' }}>
              存储使用状态
            </h3>
            {storageStatus ? (
              <div style={{ padding: '20px' }}>
                <div style={{ marginBottom: '20px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                    <span style={{ color: 'rgba(255,255,255,0.7)', fontSize: '14px' }}>使用率</span>
                    <span style={{ color: 'rgba(255,255,255,0.9)', fontSize: '14px', fontWeight: '600' }}>
                      {storageStatus.usagePercent.toFixed(1)}%
                    </span>
                  </div>
                  <div style={{ height: '8px', backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: '4px', overflow: 'hidden' }}>
                    <div
                      style={{
                        height: '100%',
                        width: `${storageStatus.usagePercent}%`,
                        backgroundColor:
                          storageStatus.usagePercent > 80
                            ? '#ef4444'
                            : storageStatus.usagePercent > 60
                              ? '#f59e0b'
                              : '#10b981',
                        borderRadius: '4px',
                        transition: 'width 0.3s ease',
                      }}
                    ></div>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px', marginBottom: '20px' }}>
                  <div style={{ backgroundColor: 'rgba(255,255,255,0.05)', padding: '12px', borderRadius: '8px' }}>
                    <div style={{ color: 'rgba(255,255,255,0.5)', fontSize: '12px', marginBottom: '4px' }}>总空间</div>
                    <div style={{ color: 'rgba(255,255,255,0.9)', fontSize: '16px', fontWeight: '600' }}>
                      {formatBytes(storageStatus.totalSpace)}
                    </div>
                  </div>
                  <div style={{ backgroundColor: 'rgba(255,255,255,0.05)', padding: '12px', borderRadius: '8px' }}>
                    <div style={{ color: 'rgba(255,255,255,0.5)', fontSize: '12px', marginBottom: '4px' }}>已使用</div>
                    <div style={{ color: 'rgba(255,255,255,0.9)', fontSize: '16px', fontWeight: '600' }}>
                      {formatBytes(storageStatus.usedSpace)}
                    </div>
                  </div>
                </div>

                <div style={{ maxHeight: '220px', overflowY: 'auto' }}>
                  {storageStatus.details.map((detail, index) => (
                    <div
                      key={`${detail.label}-${index}`}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '8px 0',
                        borderBottom:
                          index < storageStatus.details.length - 1
                            ? '1px solid rgba(255,255,255,0.1)'
                            : 'none',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <i className="fas fa-folder" style={{ color: 'rgba(255,255,255,0.3)', fontSize: '14px' }}></i>
                        <span style={{ color: 'rgba(255,255,255,0.7)', fontSize: '13px' }}>{detail.label}</span>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ color: 'rgba(255,255,255,0.9)', fontSize: '13px', fontWeight: '500' }}>
                          {formatBytes(detail.size)}
                        </div>
                        <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '11px' }}>
                          {detail.count} 个文件
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '40px 20px', gap: '12px' }}>
                <div className="loading-spinner" style={{ width: '32px', height: '32px' }}></div>
                <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: '14px', margin: 0 }}>加载中...</p>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
