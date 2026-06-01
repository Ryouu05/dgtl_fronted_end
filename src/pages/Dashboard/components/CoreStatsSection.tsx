import type { CoreStatCard } from '../dashboardShared';

interface CoreStatsSectionProps {
  coreStats: CoreStatCard[];
}

export default function CoreStatsSection({ coreStats }: CoreStatsSectionProps) {
  return (
    <section className="dashboard-section">
      <div className="section-header">
        <h2 className="section-title">
          <i className="fas fa-chart-bar"></i>
          系统核心数据
          <span className="section-badge">实时</span>
        </h2>
      </div>

      <div className="stats-grid">
        {coreStats.map((item) => (
          <article className={`stat-card tone-${item.tone}`} key={item.label}>
            <div className="stat-card-head">
              <div>
                <div className="stat-label">{item.label}</div>
                <div className="stat-value">{item.value}</div>
                <div className="stat-meta">{item.meta}</div>
              </div>
              <div className="stat-icon">
                <i className={`fas ${item.icon}`}></i>
              </div>
            </div>
            <div className="stat-divider"></div>
            <div className="stat-footer">
              <span className="stat-trend">
                <i className="fas fa-chart-line"></i>
                {item.trend}
              </span>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
