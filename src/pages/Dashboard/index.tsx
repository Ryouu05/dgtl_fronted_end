import { useState, useEffect, useRef } from 'react';
import { Chart, registerables } from 'chart.js';
import ReactDatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';

import { GetAIAssistantList } from '@/api/aiAssistant'
import './Dashboard.scss';

// 注册 Chart.js 组件
Chart.register(...registerables);

interface DashboardData {
  users: { total: number; todayNew: number };
  avatars: { total: number; todayNew: number };
  knowledge: { total: number; doc: number; qa: number };
  resources: { total: number; video: number; doc: number; model3d: number };
  interactions: { total: number; today: number };
  storage: { total: number; used: number; figure: number; bg: number; kb: number; resource: number; other: number };
  models: {
    asr: { status: 'normal' | 'warning' | 'error'; successRate: number; calls: number };
    llm: { status: 'normal' | 'warning' | 'error'; successRate: number; calls: number };
    tts: { status: 'normal' | 'warning' | 'error'; successRate: number; calls: number };
    lipSync: { status: 'normal' | 'warning' | 'error'; successRate: number; calls: number };
  };
}

export default function Dashboard() {
  const [lastRefreshTime, setLastRefreshTime] = useState('');
  const [dashboardData, setDashboardData] = useState<DashboardData>({
    users: { total: 1234, todayNew: 21 },
    avatars: { total: 89, todayNew: 3 },
    knowledge: { total: 156, doc: 98, qa: 58 },
    resources: { total: 245, video: 110, doc: 86, model3d: 49 },
    interactions: { total: 12500, today: 342 },
    storage: { total: 500, used: 324, figure: 128, bg: 45, kb: 89, resource: 52, other: 10 },
    models: {
      asr: { status: 'normal', successRate: 99.2, calls: 45200 },
      llm: { status: 'normal', successRate: 99.8, calls: 52100 },
      tts: { status: 'warning', successRate: 98.5, calls: 38600 },
      lipSync: { status: 'normal', successRate: 98.5, calls: 59500 }
    }
  });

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
    const interval = setInterval(() => {
      refreshData();
    }, 30000);
    return () => clearInterval(interval);
  }, []);

  // 初始化图表
  useEffect(() => {
      GetAIAssistantList().then(e => {
          console.warn(e)
      })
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
          labels: ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'],
          datasets: [{
            label: '交互次数',
            data: [1200, 1900, 1500, 2100, 1800, 2400, 2000, 2200, 2600, 2300, 2800, 2500],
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

  const refreshData = () => {
    const randomChange = Math.floor((Math.random() - 0.5) * 10);
    setDashboardData(prev => ({
      ...prev,
      users: { ...prev.users, total: prev.users.total + randomChange }
    }));
    updateLastRefreshTime();
  };

  const getStatusBadge = (status: 'normal' | 'warning' | 'error') => {
    const config = {
      normal: { class: 'success', text: '正常', dot: 'normal' },
      warning: { class: 'warning', text: '高负载', dot: 'warning' },
      error: { class: 'error', text: '异常', dot: 'error' }
    };
    return config[status];
  };

  const formatNumber = (num: number) => {
    if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'K';
    }
    return num.toLocaleString();
  };

  const storagePercentage = Math.round((dashboardData.storage.used / dashboardData.storage.total) * 100);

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
                  {dashboardData.users.total.toLocaleString()}
                </div>
                <div className="stat-description">添加{dashboardData.users.todayNew}人 / 注册{dashboardData.users.todayNew}人</div>
              </div>
              <div className="stat-icon primary">
                <i className="fas fa-users"></i>
              </div>
            </div>
            <div className="stat-footer">
              <div className="stat-trend">
                <i className="fas fa-arrow-up"></i>
                <span>今日新增 +{dashboardData.users.todayNew}</span>
              </div>
            </div>
          </div>

          {/* 数字人总数 */}
          <div className="stat-card">
            <div className="stat-header">
              <div className="stat-info">
                <div className="stat-label">数字人总数</div>
                <div className="stat-value secondary">
                  {dashboardData.avatars.total}
                </div>
                <div className="stat-description">系统{Math.floor(dashboardData.avatars.total / 3)} / 用户{dashboardData.avatars.total - Math.floor(dashboardData.avatars.total / 3)}</div>
              </div>
              <div className="stat-icon secondary">
                <i className="fas fa-robot"></i>
              </div>
            </div>
            <div className="stat-footer">
              <div className="stat-trend">
                <i className="fas fa-arrow-up"></i>
                <span>今日新增 +{dashboardData.avatars.todayNew}</span>
              </div>
            </div>
          </div>

          {/* 知识库总数 */}
          <div className="stat-card">
            <div className="stat-header">
              <div className="stat-info">
                <div className="stat-label">知识库总数</div>
                <div className="stat-value accent">
                  {dashboardData.knowledge.total}
                </div>
                <div className="stat-description">
                  文档 {dashboardData.knowledge.doc} / 问答 {dashboardData.knowledge.qa}
                </div>
              </div>
              <div className="stat-icon accent">
                <i className="fas fa-book"></i>
              </div>
            </div>
              <div className="stat-footer">
                  <div className="stat-trend">
                      <i className="fas fa-arrow-up"></i>
                      <span>今日新增 +{dashboardData.avatars.todayNew}</span>
                  </div>
              </div>
          </div>

          {/* 资源总数 */}
          <div className="stat-card">
            <div className="stat-header">
              <div className="stat-info">
                <div className="stat-label">资源总数</div>
                <div className="stat-value info">
                  {dashboardData.resources.total}
                </div>
                <div className="stat-description">
                  视频 {dashboardData.resources.video} / 文档 {dashboardData.resources.doc} / 3D {dashboardData.resources.model3d}
                </div>
              </div>
              <div className="stat-icon info">
                <i className="fas fa-folder"></i>
              </div>
            </div>
              <div className="stat-footer">
                  <div className="stat-trend">
                      <i className="fas fa-arrow-up"></i>
                      <span>今日新增 +{dashboardData.avatars.todayNew}</span>
                  </div>
              </div>
          </div>

          {/* 交互总次数 */}
          <div className="stat-card">
            <div className="stat-header">
              <div className="stat-info">
                <div className="stat-label">交互总次数</div>
                <div className="stat-value success">
                  {formatNumber(dashboardData.interactions.total)}
                </div>
                <div className="stat-description">累计对话交互轮次</div>
              </div>
              <div className="stat-icon success">
                <i className="fas fa-comments"></i>
              </div>
            </div>
            <div className="stat-footer">
              <div className="stat-trend">
                <i className="fas fa-arrow-up"></i>
                <span>今日 +{dashboardData.interactions.today}</span>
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
                    setTrendTimeFilter(e.target.value);
                    setShowTrendDateRange(e.target.value === '自定义');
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
                  <div className={`model-status-dot ${getStatusBadge(dashboardData.models.asr.status).dot}`}></div>
                  <span className="model-name">ASR 语音识别</span>
                </div>
                <div className="model-item-right">
                  <span className="model-stat-info">成功率 {dashboardData.models.asr.successRate}%</span>
                  <span className="model-stat-divider">·</span>
                  <span className="model-stat-info">调用 {formatNumber(dashboardData.models.asr.calls)} 次</span>
                  <span className={`model-badge ${getStatusBadge(dashboardData.models.asr.status).class}`}>
                    {getStatusBadge(dashboardData.models.asr.status).text}
                  </span>
                </div>
              </div>
              {/* LLM 大语言模型 */}
              <div className="model-item">
                <div className="model-item-left">
                  <div className={`model-status-dot ${getStatusBadge(dashboardData.models.llm.status).dot}`}></div>
                  <span className="model-name">LLM 大语言模型</span>
                </div>
                <div className="model-item-right">
                  <span className="model-stat-info">成功率 {dashboardData.models.llm.successRate}%</span>
                  <span className="model-stat-divider">·</span>
                  <span className="model-stat-info">调用 {formatNumber(dashboardData.models.llm.calls)} 次</span>
                  <span className={`model-badge ${getStatusBadge(dashboardData.models.llm.status).class}`}>
                    {getStatusBadge(dashboardData.models.llm.status).text}
                  </span>
                </div>
              </div>
              {/* TTS 语音合成 */}
              <div className="model-item">
                <div className="model-item-left">
                  <div className={`model-status-dot ${getStatusBadge(dashboardData.models.tts.status).dot}`}></div>
                  <span className="model-name">TTS 语音合成</span>
                </div>
                <div className="model-item-right">
                  <span className="model-stat-info">成功率 {dashboardData.models.tts.successRate}%</span>
                  <span className="model-stat-divider">·</span>
                  <span className="model-stat-info">调用 {dashboardData.models.tts.calls.toLocaleString()} 次</span>
                  <span className={`model-badge ${getStatusBadge(dashboardData.models.tts.status).class}`}>
                    {getStatusBadge(dashboardData.models.tts.status).text}
                  </span>
                </div>
              </div>
              {/* 口型驱动 */}
              <div className="model-item">
                <div className="model-item-left">
                  <div className={`model-status-dot ${getStatusBadge(dashboardData.models.lipSync.status).dot}`}></div>
                  <span className="model-name">口型驱动</span>
                </div>
                <div className="model-item-right">
                  <span className="model-stat-info">成功率 {dashboardData.models.lipSync.successRate}%</span>
                  <span className="model-stat-divider">·</span>
                  <span className="model-stat-info">调用 {formatNumber(dashboardData.models.lipSync.calls)} 次</span>
                  <span className={`model-badge ${getStatusBadge(dashboardData.models.lipSync.status).class}`}>
                    {getStatusBadge(dashboardData.models.lipSync.status).text}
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
            <div className="storage-overview">
              <div className="storage-row">
                <span className="storage-row-label">系统总容量</span>
                <span className="storage-row-value">{dashboardData.storage.total} GB</span>
              </div>
              <div className="storage-row">
                <span className="storage-row-label">已用容量</span>
                <span className="storage-row-value primary">
                  {dashboardData.storage.used} GB ({storagePercentage}%)
                </span>
              </div>
              <div className="storage-row">
                <span className="storage-row-label">剩余容量</span>
                <span className="storage-row-value success">
                  {dashboardData.storage.total - dashboardData.storage.used} GB ({100 - storagePercentage}%)
                </span>
              </div>
              <div style={{ marginTop: 'var(--spacing-md)' }}>
                <div className="storage-progress">
                  <div
                    className="storage-progress-bar"
                    style={{ width: `${storagePercentage}%` }}
                  ></div>
                </div>
              </div>
            </div>
            <div className="storage-breakdown">
              <div className="storage-item">
                <div className="storage-item-left">
                  <div className="storage-item-dot primary"></div>
                  <span className="storage-item-label">形象文件</span>
                </div>
                <div className="storage-item-right">
                  <span className="storage-item-value">{dashboardData.storage.figure} GB</span>
                  <div className="storage-item-bar">
                    <div
                      className="storage-item-bar-fill primary"
                      style={{ width: `${(dashboardData.storage.figure / dashboardData.storage.total) * 100}%` }}
                    ></div>
                  </div>
                </div>
              </div>
              <div className="storage-item">
                <div className="storage-item-left">
                  <div className="storage-item-dot secondary"></div>
                  <span className="storage-item-label">背景文件</span>
                </div>
                <div className="storage-item-right">
                  <span className="storage-item-value">{dashboardData.storage.bg} GB</span>
                  <div className="storage-item-bar">
                    <div
                      className="storage-item-bar-fill secondary"
                      style={{ width: `${(dashboardData.storage.bg / dashboardData.storage.total) * 100}%` }}
                    ></div>
                  </div>
                </div>
              </div>
              <div className="storage-item">
                <div className="storage-item-left">
                  <div className="storage-item-dot accent"></div>
                  <span className="storage-item-label">知识库文件</span>
                </div>
                <div className="storage-item-right">
                  <span className="storage-item-value">{dashboardData.storage.kb} GB</span>
                  <div className="storage-item-bar">
                    <div
                      className="storage-item-bar-fill accent"
                      style={{ width: `${(dashboardData.storage.kb / dashboardData.storage.total) * 100}%` }}
                    ></div>
                  </div>
                </div>
              </div>
              <div className="storage-item">
                <div className="storage-item-left">
                  <div className="storage-item-dot info"></div>
                  <span className="storage-item-label">资源文件</span>
                </div>
                <div className="storage-item-right">
                  <span className="storage-item-value">{dashboardData.storage.resource} GB</span>
                  <div className="storage-item-bar">
                    <div
                      className="storage-item-bar-fill info"
                      style={{ width: `${(dashboardData.storage.resource / dashboardData.storage.total) * 100}%` }}
                    ></div>
                  </div>
                </div>
              </div>
              <div className="storage-item">
                <div className="storage-item-left">
                  <div className="storage-item-dot quaternary"></div>
                  <span className="storage-item-label">其他</span>
                </div>
                <div className="storage-item-right">
                  <span className="storage-item-value">{dashboardData.storage.other} GB</span>
                  <div className="storage-item-bar">
                    <div
                      className="storage-item-bar-fill quaternary"
                      style={{ width: `${(dashboardData.storage.other / dashboardData.storage.total) * 100}%` }}
                    ></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
