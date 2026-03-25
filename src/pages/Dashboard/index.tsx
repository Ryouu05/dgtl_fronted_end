import { useState, useEffect, useRef } from 'react';
import { Chart, registerables } from 'chart.js';
import ReactDatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';

import { GetStatisticsOverview, GetStatisticsTrend } from '@/api/statistics';
import './Dashboard.scss';

// 注册 Chart.js 组件
Chart.register(...registerables);

interface OverviewData {
  userCount: number;
  digitalHumanCount: number;
  knowledgeCount: number;
  interactCount: number;
}

interface TrendPoint {
  date: string;
  count: number;
}

export default function Dashboard() {
  const [lastRefreshTime, setLastRefreshTime] = useState('');
  const [overview, setOverview] = useState<OverviewData>({
    userCount: 0,
    digitalHumanCount: 0,
    knowledgeCount: 0,
    interactCount: 0,
  });
  const [trendData, setTrendData] = useState<TrendPoint[]>([]);

  // 自定义时间范围选择状态
  const [trendTimeFilter, setTrendTimeFilter] = useState('按月');
  const [modelTimeFilter, setModelTimeFilter] = useState('近7天');
  const [showTrendDateRange, setShowTrendDateRange] = useState(false);
  const [showModelDateRange, setShowModelDateRange] = useState(false);
  const [trendDateRange, setTrendDateRange] = useState({ start: '', end: '' });
  const [modelDateRange, setModelDateRange] = useState({ start: '', end: '' });

  // Chart.js 实例引用
  const trendChartRef = useRef<Chart | null>(null);
  const pieChartRef = useRef<Chart | null>(null);
  const trendChartCanvasRef = useRef<HTMLCanvasElement>(null);
  const pieChartCanvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    updateLastRefreshTime();
    fetchOverview();
    fetchTrend('month');
    const interval = setInterval(() => {
      fetchOverview();
      updateLastRefreshTime();
    }, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchOverview = async () => {
    try {
      const res = await GetStatisticsOverview() as { result: OverviewData };
      if (res?.result) setOverview(res.result);
    } catch {
      // 保持已有数据
    }
  };

  const fetchTrend = async (timeType: string, start?: string, end?: string) => {
    try {
      const params: Record<string, string> = { timeType };
      if (start) params.start = start;
      if (end) params.end = end;
      const res = await GetStatisticsTrend(params) as { result: TrendPoint[] };
      if (res?.result) {
        setTrendData(res.result);
        updateTrendChart(res.result);
      }
    } catch {
      // 保持图表现有数据
    }
  };

  // 更新趋势图表数据
  const updateTrendChart = (data: TrendPoint[]) => {
    if (!trendChartRef.current) return;
    const sorted = [...data].sort((a, b) => a.date.localeCompare(b.date));
    trendChartRef.current.data.labels = sorted.map(d => d.date);
    trendChartRef.current.data.datasets[0].data = sorted.map(d => d.count);
    trendChartRef.current.update();
  };

  // 初始化图表
  useEffect(() => {
    if (!trendChartCanvasRef.current || !pieChartCanvasRef.current) return;

    // 销毁已存在的图表
    if (trendChartRef.current) {
      trendChartRef.current.destroy();
    }
    if (pieChartRef.current) {
      pieChartRef.current.destroy();
    }

    // 创建趋势图表（折线图）
    const trendCtx = trendChartCanvasRef.current.getContext('2d');
    if (trendCtx) {
      trendChartRef.current = new Chart(trendCtx, {
        type: 'line',
        data: {
          labels: [],
          datasets: [{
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
            pointBorderWidth: 2
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              display: false
            },
            tooltip: {
              backgroundColor: 'rgba(15, 20, 32, 0.95)',
              titleColor: '#FFFFFF',
              bodyColor: 'rgba(255, 255, 255, 0.8)',
              borderColor: 'rgba(96, 93, 255, 0.3)',
              borderWidth: 1,
              padding: 12,
              displayColors: false,
              titleFont: { size: 13, weight: '600' },
              bodyFont: { size: 12 },
              callbacks: {
                label: function(context) {
                  return `交互次数: ${context.parsed.y}`;
                },
                title: function(context) {
                  return context[0].label;
                }
              }
            }
          },
          scales: {
            y: {
              beginAtZero: true,
              grid: {
                color: 'rgba(255, 255, 255, 0.05)',
                drawBorder: false
              },
              ticks: {
                color: 'rgba(255, 255, 255, 0.5)',
                font: { size: 11 },
                padding: 8
              }
            },
            x: {
              grid: {
                color: 'rgba(255, 255, 255, 0.05)',
                drawBorder: false
              },
              ticks: {
                color: 'rgba(255, 255, 255, 0.5)',
                font: { size: 11 },
                padding: 8
              }
            }
          },
          interaction: {
            intersect: false,
            mode: 'index'
          }
        }
      });
    }

    // 创建饼图（资源类型分布）
    const pieCtx = pieChartCanvasRef.current.getContext('2d');
    if (pieCtx) {
      pieChartRef.current = new Chart(pieCtx, {
        type: 'doughnut',
        data: {
          labels: ['视频资源', '文档资源', '3D模型'],
          datasets: [{
            data: [110, 86, 49],
            backgroundColor: [
              '#605DFF',
              '#3B82F6',
              '#F59E0B'
            ],
            borderWidth: 0,
            hoverOffset: 4
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: '60%',
          plugins: {
            legend: {
              display: false
            },
            tooltip: {
              backgroundColor: 'rgba(15, 20, 32, 0.9)',
              titleColor: '#FFFFFF',
              bodyColor: 'rgba(255, 255, 255, 0.7)',
              borderColor: 'rgba(255, 255, 255, 0.1)',
              borderWidth: 1,
              padding: 12,
              callbacks: {
                label: function(context) {
                  const total = context.dataset.data.reduce((a: number, b: number) => a + b, 0);
                  const percentage = ((context.parsed as number) / total * 100).toFixed(0);
                  return `${context.label}: ${context.parsed} (${percentage}%)`;
                }
              }
            }
          }
        }
      });
    }

    // 清理函数
    return () => {
      if (trendChartRef.current) {
        trendChartRef.current.destroy();
      }
      if (pieChartRef.current) {
        pieChartRef.current.destroy();
      }
    };
  }, []);

  const updateLastRefreshTime = () => {
    const now = new Date();
    setLastRefreshTime(now.toLocaleString('zh-CN'));
  };

  const formatNumber = (num: number) => {
    if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'K';
    }
    return num.toLocaleString();
  };

  const getStatusBadge = (status: 'normal' | 'warning' | 'error') => {
    const config = {
      normal: { class: 'success', text: '正常', dot: 'normal' },
      warning: { class: 'warning', text: '高负载', dot: 'warning' },
      error: { class: 'error', text: '异常', dot: 'error' }
    };
    return config[status];
  };

  return (
    <div className="dashboard">
      {/* 页面标题 */}
      <div className="dashboard-header">
        <h1 className="dashboard-title">数据概览</h1>
        <p className="dashboard-subtitle">系统数据总览，所有数据实时刷新</p>
        <div className="dashboard-meta">
          <i className="fas fa-sync-alt"></i>
          <span>最后刷新：{lastRefreshTime}</span>
        </div>
      </div>

      {/* 1. 系统核心数据 */}
      <section>
        <div className="section-header">
          <h2 className="section-title">
            <i className="fas fa-chart-bar"></i>
            系统核心数据
            <span className="section-badge">实时</span>
          </h2>
        </div>
        <div className="stats-grid">
          {/* 用户总数 */}
          <div className="stat-card">
            <div className="stat-header">
              <div className="stat-info">
                <div className="stat-label">用户总数</div>
                <div className="stat-value primary">
                  {overview.userCount.toLocaleString()}
                </div>
                <div className="stat-description">系统注册用户</div>
              </div>
              <div className="stat-icon primary">
                <i className="fas fa-users"></i>
              </div>
            </div>
          </div>

          {/* 数字人总数 */}
          <div className="stat-card">
            <div className="stat-header">
              <div className="stat-info">
                <div className="stat-label">数字人总数</div>
                <div className="stat-value secondary">
                  {overview.digitalHumanCount}
                </div>
                <div className="stat-description">已启用数字人</div>
              </div>
              <div className="stat-icon secondary">
                <i className="fas fa-robot"></i>
              </div>
            </div>
          </div>

          {/* 知识库总数 */}
          <div className="stat-card">
            <div className="stat-header">
              <div className="stat-info">
                <div className="stat-label">知识库总数</div>
                <div className="stat-value accent">
                  {overview.knowledgeCount}
                </div>
                <div className="stat-description">文档 + 问答知识库</div>
              </div>
              <div className="stat-icon accent">
                <i className="fas fa-book"></i>
              </div>
            </div>
          </div>

          {/* 交互总次数 */}
          <div className="stat-card">
            <div className="stat-header">
              <div className="stat-info">
                <div className="stat-label">交互总次数</div>
                <div className="stat-value success">
                  {formatNumber(overview.interactCount)}
                </div>
                <div className="stat-description">累计对话交互轮次</div>
              </div>
              <div className="stat-icon success">
                <i className="fas fa-comments"></i>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. 系统数据分析 */}
      <section>
        <div className="section-header">
          <h2 className="section-title">
            <i className="fas fa-chart-line"></i>
            系统数据分析
          </h2>
        </div>
        <div className="charts-grid">
          {/* 数字人使用趋势 */}
          <div className="chart-card">
            <div className="chart-card-header">
              <h3 className="chart-card-title">数字人使用趋势</h3>
              <div className="chart-card-filters">
                <select
                  className="chart-select"
                  value={trendTimeFilter}
                  onChange={(e) => {
                    const v = e.target.value;
                    setTrendTimeFilter(v);
                    setShowTrendDateRange(v === '自定义');
                    if (v !== '自定义') {
                      const typeMap: Record<string, string> = { '按日': 'day', '按月': 'month', '按年': 'year' };
                      fetchTrend(typeMap[v] || 'month');
                    }
                  }}
                >
                  <option>按日</option>
                  <option>按月</option>
                  <option>按年</option>
                  <option>自定义</option>
                </select>
                <select className="chart-select" defaultValue="全部数字人">
                  <option>全部数字人</option>
                  <option>客服助手</option>
                  <option>产品讲解</option>
                </select>
              </div>
            </div>
            {/* 自定义时间范围选择器 */}
            {showTrendDateRange && (
              <div className="date-range-picker">
                <div className="date-range-item">
                  <label className="date-range-label">开始日期</label>
                  <ReactDatePicker
                    selected={trendDateRange.start ? new Date(trendDateRange.start) : null}
                    onChange={(date) => setTrendDateRange({ ...trendDateRange, start: date ? date.toISOString().split('T')[0] : '' })}
                    className="date-range-input"
                    dateFormat="yyyy-MM-dd"
                    placeholderText="选择开始日期"
                  />
                </div>
                <div className="date-range-item">
                  <label className="date-range-label">结束日期</label>
                  <ReactDatePicker
                    selected={trendDateRange.end ? new Date(trendDateRange.end) : null}
                    onChange={(date) => setTrendDateRange({ ...trendDateRange, end: date ? date.toISOString().split('T')[0] : '' })}
                    className="date-range-input"
                    dateFormat="yyyy-MM-dd"
                    placeholderText="选择结束日期"
                    minDate={trendDateRange.start ? new Date(trendDateRange.start) : undefined}
                  />
                </div>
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
              <div className="legend-note">数字人对话轮次</div>
            </div>
          </div>

          {/* 资源类型分布 */}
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
                <span>视频资源 45%</span>
              </div>
              <div className="legend-item">
                <div className="legend-dot info"></div>
                <span>文档资源 35%</span>
              </div>
              <div className="legend-item">
                <div className="legend-dot warning"></div>
                <span>3D模型 20%</span>
              </div>
            </div>
            {/*<div className="chart-note">不统计禁用状态</div>*/}
          </div>
        </div>
      </section>

      {/* 3. 系统状态监测 */}
      <section>
        <div className="section-header">
          <h2 className="section-title">
            <i className="fas fa-server"></i>
            系统状态监测
          </h2>
        </div>
        <div className="status-grid">
          {/* 模型运行状态 */}
          <div className="status-card">
            <div className="status-card-header">
              <h3 className="status-card-title">模型运行状态</h3>
              <select
                className="status-card-select"
                value={modelTimeFilter}
                onChange={(e) => {
                  setModelTimeFilter(e.target.value);
                  setShowModelDateRange(e.target.value === '自定义');
                }}
              >
                <option>今日</option>
                <option>近7天</option>
                <option>近30天</option>
                <option>自定义</option>
              </select>
            </div>
            {/* 自定义时间范围选择器 */}
            {showModelDateRange && (
              <div className="date-range-picker">
                <div className="date-range-item">
                  <label className="date-range-label">开始日期</label>
                  <ReactDatePicker
                    selected={modelDateRange.start ? new Date(modelDateRange.start) : null}
                    onChange={(date) => setModelDateRange({ ...modelDateRange, start: date ? date.toISOString().split('T')[0] : '' })}
                    className="date-range-input"
                    dateFormat="yyyy-MM-dd"
                    placeholderText="选择开始日期"
                  />
                </div>
                <div className="date-range-item">
                  <label className="date-range-label">结束日期</label>
                  <ReactDatePicker
                    selected={modelDateRange.end ? new Date(modelDateRange.end) : null}
                    onChange={(date) => setModelDateRange({ ...modelDateRange, end: date ? date.toISOString().split('T')[0] : '' })}
                    className="date-range-input"
                    dateFormat="yyyy-MM-dd"
                    placeholderText="选择结束日期"
                    minDate={modelDateRange.start ? new Date(modelDateRange.start) : undefined}
                  />
                </div>
              </div>
            )}
            <div className="model-stats">
              <div className="model-stat">
                <div className="model-stat-value primary">4</div>
                <div className="model-stat-label">监控模型数</div>
              </div>
              <div className="model-stat">
                <div className="model-stat-value success">99.2%</div>
                <div className="model-stat-label">整体成功率</div>
              </div>
              <div className="model-stat">
                <div className="model-stat-value info">2.5M</div>
                <div className="model-stat-label">Token总数</div>
              </div>
              <div className="model-stat">
                <div className="model-stat-value default">156.8K</div>
                <div className="model-stat-label">调用次数</div>
              </div>
            </div>
            <div className="model-list">
              {/* ASR 语音识别 */}
              <div className="model-item">
                <div className="model-item-left">
                  <div className={`model-status-dot ${getStatusBadge('normal').dot}`}></div>
                  <span className="model-name">ASR 语音识别</span>
                </div>
                <div className="model-item-right">
                  <span className={`model-badge ${getStatusBadge('normal').class}`}>
                    {getStatusBadge('normal').text}
                  </span>
                </div>
              </div>
              {/* LLM 大语言模型 */}
              <div className="model-item">
                <div className="model-item-left">
                  <div className={`model-status-dot ${getStatusBadge('normal').dot}`}></div>
                  <span className="model-name">LLM 大语言模型</span>
                </div>
                <div className="model-item-right">
                  <span className={`model-badge ${getStatusBadge('normal').class}`}>
                    {getStatusBadge('normal').text}
                  </span>
                </div>
              </div>
              {/* TTS 语音合成 */}
              <div className="model-item">
                <div className="model-item-left">
                  <div className={`model-status-dot ${getStatusBadge('normal').dot}`}></div>
                  <span className="model-name">TTS 语音合成</span>
                </div>
                <div className="model-item-right">
                  <span className={`model-badge ${getStatusBadge('normal').class}`}>
                    {getStatusBadge('normal').text}
                  </span>
                </div>
              </div>
              {/* 口型驱动 */}
              <div className="model-item">
                <div className="model-item-left">
                  <div className={`model-status-dot ${getStatusBadge('normal').dot}`}></div>
                  <span className="model-name">口型驱动</span>
                </div>
                <div className="model-item-right">
                  <span className={`model-badge ${getStatusBadge('normal').class}`}>
                    {getStatusBadge('normal').text}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* 存储使用状态 */}
          <div className="status-card">
            <h3 className="status-card-title" style={{ marginBottom: 'var(--spacing-lg)' }}>
              存储使用状态
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '40px 20px', gap: '12px' }}>
              <i className="fas fa-hdd" style={{ fontSize: '36px', color: 'rgba(255,255,255,0.2)' }}></i>
              <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: '14px', margin: 0 }}>存储统计暂未接入</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
