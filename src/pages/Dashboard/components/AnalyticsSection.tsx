import ReactDatePicker from 'react-datepicker';
import type { DashboardAnalyticsSectionProps } from '../dashboardShared';

export default function AnalyticsSection({
  digitalHumanFilter,
  digitalHumanOptions,
  trendTimeFilter,
  showTrendDateRange,
  trendDateRange,
  trendData,
  resourceDistribution,
  trendChartCanvasRef,
  pieChartCanvasRef,
  calculatePercentage,
  parseDateValue,
  formatDateValue,
  setDigitalHumanFilter,
  setTrendTimeFilter,
  setShowTrendDateRange,
  setTrendDateRange,
  fetchTrend,
}: DashboardAnalyticsSectionProps) {
  return (
    <section className="dashboard-section">
      <div className="section-header">
        <h2 className="section-title">
          <i className="fas fa-chart-line"></i>
          系统数据分析
        </h2>
      </div>

      <div className="analytics-grid">
        <article className="panel-card chart-panel trend-panel">
          <div className="panel-header">
            <h3 className="panel-title">数字人使用趋势</h3>
            <div className="panel-actions">
              <select
                className="chart-select"
                value={digitalHumanFilter}
                onChange={(event) => setDigitalHumanFilter(event.target.value)}
              >
                <option value="all">全部数字人</option>
                {digitalHumanOptions.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
              <select
                className="chart-select"
                value={trendTimeFilter}
                onChange={(event) => {
                  const value = event.target.value as typeof trendTimeFilter;
                  setTrendTimeFilter(value);
                  setShowTrendDateRange(value === 'custom');
                  if (value !== 'custom') {
                    void fetchTrend(
                      value,
                      undefined,
                      undefined,
                      digitalHumanFilter === 'all' ? undefined : digitalHumanFilter,
                    );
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
                className="chart-select chart-button"
                onClick={() =>
                  void fetchTrend(
                    'custom',
                    trendDateRange.start,
                    trendDateRange.end,
                    digitalHumanFilter === 'all' ? undefined : digitalHumanFilter,
                  )
                }
              >
                查询
              </button>
            </div>
          )}

          <div className="chart-container trend-container">
            <canvas ref={trendChartCanvasRef}></canvas>
          </div>

          <div className="chart-card-legend">
            <div className="legend-item">
              <div className="legend-dot primary"></div>
              <span className="legend-label">交互次数</span>
            </div>
            <div className="legend-note">已加载 {trendData.length} 个时间点</div>
          </div>
        </article>

        <article className="panel-card chart-panel pie-panel">
          <div className="panel-header">
            <h3 className="panel-title">资源类型分布</h3>
          </div>

          <div className="chart-container pie-container">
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
              <span>形象资源 {calculatePercentage(resourceDistribution.modelCount)}%</span>
            </div>
          </div>
        </article>
      </div>
    </section>
  );
}
