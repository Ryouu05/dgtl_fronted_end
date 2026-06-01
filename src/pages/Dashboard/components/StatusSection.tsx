import ReactDatePicker from 'react-datepicker';
import type { DashboardStatusSectionProps } from '../dashboardShared';

export default function StatusSection({
  modelTimeFilter,
  showModelDateRange,
  modelDateRange,
  modelStatus,
  maxModelUsage,
  storageStatus,
  storagePercent,
  storageBreakdown,
  parseDateValue,
  formatDateValue,
  setModelTimeFilter,
  setShowModelDateRange,
  setModelDateRange,
  fetchModelStatus,
  getStatusBadge,
  calculateCostPercentage,
  resolveUsageUnit,
  formatUsageValue,
  getUsageLabel,
  formatCurrency,
  formatNumber,
  formatBytes,
  getStorageTone,
}: DashboardStatusSectionProps) {
  return (
    <section className="dashboard-section">
      <div className="section-header">
        <h2 className="section-title">
          <i className="fas fa-server"></i>
          系统状态监测
        </h2>
      </div>

      <div className="status-grid">
        <article className="panel-card status-panel">
          <div className="panel-header">
            <h3 className="panel-title">模型运行状态</h3>
            <div className="panel-actions">
              <select
                className="chart-select"
                value={modelTimeFilter}
                onChange={(event) => {
                  const value = event.target.value as typeof modelTimeFilter;
                  setModelTimeFilter(value);
                  setShowModelDateRange(value === 'custom');
                  if (value !== 'custom') {
                    void fetchModelStatus(value, undefined, undefined);
                  }
                }}
              >
                <option value="day">最近一天</option>
                <option value="month">最近一月</option>
                <option value="year">最近一年</option>
                <option value="custom">自定义</option>
              </select>
            </div>
          </div>

          {showModelDateRange && (
            <div className="date-range-picker">
              <div className="date-range-item">
                <label className="date-range-label">开始日期</label>
                <ReactDatePicker
                  selected={parseDateValue(modelDateRange.start)}
                  onChange={(date) =>
                    setModelDateRange((current) => ({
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
                  selected={parseDateValue(modelDateRange.end)}
                  onChange={(date) =>
                    setModelDateRange((current) => ({
                      ...current,
                      end: formatDateValue(date),
                    }))
                  }
                  className="date-range-input"
                  dateFormat="yyyy-MM-dd"
                  placeholderText="选择结束日期"
                  minDate={parseDateValue(modelDateRange.start) ?? undefined}
                />
              </div>
              <button
                type="button"
                className="chart-select chart-button"
                onClick={() => void fetchModelStatus('custom', modelDateRange.start, modelDateRange.end)}
              >
                查询
              </button>
            </div>
          )}

          <div className="model-stats">
            <div className="model-stat">
              <div className="model-stat-value primary">{modelStatus.monitoredModels}</div>
              <div className="model-stat-label">监测模型数</div>
            </div>
            <div className="model-stat">
              <div className="model-stat-value success">{modelStatus.successRate.toFixed(1)}%</div>
              <div className="model-stat-label">整体成功率</div>
            </div>
            <div className="model-stat">
              <div className="model-stat-value accent">
                {modelStatus.usageAvailable ? formatCurrency(modelStatus.totalCost) : '--'}
              </div>
              <div className="model-stat-label">总花费</div>
            </div>
            <div className="model-stat">
              <div className="model-stat-value neutral">{formatNumber(modelStatus.totalCalls)}</div>
              <div className="model-stat-label">调用次数</div>
            </div>
          </div>

          <div className="model-list">
            {modelStatus.modelDetails.map((model, index) => {
              const badge = getStatusBadge(model.status);
              const totalCostForCalc = modelStatus.totalCost > 0 ? modelStatus.totalCost : 1;
              const costPercentage = calculateCostPercentage(model.cost, totalCostForCalc);
              const usageUnit = resolveUsageUnit(model.unit, model.name);
              const usagePercentage =
                maxModelUsage > 0 && model.totalTokens > 0
                  ? Math.min((model.totalTokens / maxModelUsage) * 100, 100)
                  : 0;
              const usageText = formatUsageValue(model.totalTokens, usageUnit);
              const usageLabel = getUsageLabel(usageUnit);

              return (
                <div className="model-item" key={`${model.name}-${index}`}>
                  <div className="model-item-left">
                    <div className={`model-status-dot ${badge.dot}`}></div>
                    <div className="model-copy">
                      <div className="model-name">{model.name}</div>
                      <div className="model-stat-info">
                        状态：{model.statusText}
                        <span className="model-stat-divider">·</span>
                        调用 {formatNumber(model.totalCalls)} 次
                        {model.totalTokens > 0 && usageText && (
                          <>
                            <span className="model-stat-divider">·</span>
                            {usageLabel} {usageText}
                          </>
                        )}
                      </div>
                      {model.cost > 0 ? (
                        <div className="model-cost-info">
                          <div className="model-cost-bar-container">
                            <div className="model-cost-bar">
                              <div
                                className="model-cost-bar-fill"
                                style={{ width: `${costPercentage}%` }}
                              ></div>
                            </div>
                            <div className="model-cost-text">
                              <span className="model-cost-value">{formatCurrency(model.cost)}</span>
                              <span className="model-cost-percent">{costPercentage.toFixed(1)}%</span>
                            </div>
                          </div>
                        </div>
                      ) : model.totalTokens > 0 && usageText ? (
                        <div className="model-cost-info">
                          <div className="model-cost-bar-container">
                            <div className="model-cost-bar">
                              <div
                                className="model-cost-bar-fill usage-bar"
                                style={{ width: `${usagePercentage || 100}%` }}
                              ></div>
                            </div>
                            <div className="model-cost-text">
                              <span className="model-cost-value">{usageLabel} {usageText}</span>
                              <span className="model-cost-percent">统计中</span>
                            </div>
                          </div>
                        </div>
                      ) : model.totalCalls > 0 ? (
                        <div className="model-cost-info">
                          <div className="model-cost-bar-container">
                            <div className="model-cost-bar">
                              <div
                                className="model-cost-bar-fill calls-bar"
                                style={{ width: '100%' }}
                              ></div>
                            </div>
                            <div className="model-cost-text">
                              <span className="model-cost-value">调用 {formatNumber(model.totalCalls)} 次</span>
                              <span className="model-cost-percent">统计中</span>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="model-cost-info">
                          <div className="model-cost-bar-container">
                            <div className="model-cost-bar">
                              <div
                                className="model-cost-bar-fill empty-bar"
                                style={{ width: '0%' }}
                              ></div>
                            </div>
                            <div className="model-cost-text">
                              <span className="model-cost-value empty-text">暂无使用数据</span>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="model-item-right">
                    <span className={`model-badge ${badge.className}`}>{model.statusText}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </article>

        <article className="panel-card status-panel">
          <div className="panel-header">
            <h3 className="panel-title">存储使用状态</h3>
          </div>

          {storageStatus ? (
            <div className="storage-panel-body">
              <div className="storage-summary">
                <div className="storage-summary-row">
                  <span>系统总容量</span>
                  <strong>{formatBytes(storageStatus.totalSpace)}</strong>
                </div>
                <div className="storage-summary-row">
                  <span>已用容量</span>
                  <strong className="used">
                    {formatBytes(storageStatus.usedSpace)} ({storagePercent < 0.01 ? '<0.01' : storagePercent.toFixed(2)}%)
                  </strong>
                </div>
                <div className="storage-summary-row">
                  <span>剩余容量</span>
                  <strong className="free">
                    {formatBytes(storageStatus.availableSpace)} ({(() => {
                      const remain = 100 - storagePercent;
                      return remain > 99.99 ? '>99.99' : remain.toFixed(2);
                    })()}%)
                  </strong>
                </div>
              </div>

              <div className="storage-progress">
                <div className="storage-progress-bar" style={{ width: `${storagePercent}%` }}></div>
              </div>

              <div className="storage-breakdown">
                {storageBreakdown.map((detail, index) => {
                  const tone = getStorageTone(index);
                  const percent = storageStatus.usedSpace ? (detail.size / storageStatus.usedSpace) * 100 : 0;

                  return (
                    <div className="storage-item" key={`${detail.label}-${index}`}>
                      <div className="storage-item-left">
                        <span className={`storage-item-dot ${tone}`}></span>
                        <span className="storage-item-label">
                          {detail.label}
                          {detail.count > 0 ? ` (${detail.count})` : ''}
                        </span>
                      </div>
                      <div className="storage-item-right">
                        <span className="storage-item-value">{formatBytes(detail.size)}</span>
                        <div className="storage-item-bar">
                          <div
                            className={`storage-item-bar-fill ${tone}`}
                            style={{ width: `${Math.min(percent, 100)}%` }}
                          ></div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="dashboard-loading">
              <div className="loading-spinner"></div>
              <p>加载中...</p>
            </div>
          )}
        </article>
      </div>
    </section>
  );
}
