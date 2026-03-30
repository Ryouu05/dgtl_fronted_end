import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import FormSelect from '@/components/FormSelect';
import { get } from '@/api/axios-init';
import './OperationLog.scss';

interface OperationLog {
  id: string;
  name?: string;
  createTime: number;
  updateTime?: number;
  module: string;
  operation: string;
  resourceId: string;
  resourceName: string;
  description: string;
  operatorId: string;
  operatorName: string;
  ipAddress: string;
  status: number;
  errorMessage: string;
}

interface Statistics {
  totalOps: number;
  successOps: number;
  failedOps: number;
  moduleStats: Array<{ module: string; count: number }>;
  operationStats: Array<{ operation: string; count: number }>;
}

// 模块映射
const MODULE_MAP: Record<string, string> = {
  'Avatar': '形象管理',
  'Voice': '声音管理',
  'Background': '背景管理',
  'DigitalHuman': '数字人管理',
  'DocKnowledge': '文档知识库',
  'QAKnowledge': '问答知识库',
  'Application': '应用信息',
  'UserInfo': '用户管理',
};

// 操作类型映射
const OPERATION_MAP: Record<string, string> = {
  'Create': '创建',
  'Update': '更新',
  'Delete': '删除',
  'Upload': '上传',
  'ToggleStatus': '切换状态',
  'Clone': '克隆',
  'Import': '导入',
  'Export': '导出',
};

export default function OperationLog() {
  const [logs, setLogs] = useState<OperationLog[]>([]);
  const [statistics, setStatistics] = useState<Statistics | null>(null);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [total, setTotal] = useState(0);

  // 筛选条件
  const [moduleFilter, setModuleFilter] = useState('');
  const [operationFilter, setOperationFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<number | null>(null);

  // 加载操作日志列表
  const fetchLogs = async () => {
    setLoading(true);
    try {
      const params: Record<string, unknown> = {
        pageNum: page,
        pageSize,
      };
      if (moduleFilter) params.module = moduleFilter;
      if (operationFilter) params.operation = operationFilter;
      if (statusFilter !== null) params.status = statusFilter;

      const res = await get('/OperationLog/list', params) as any;
      console.log('操作日志列表:', res);

      if (res?.code === 200) {
        const result = res?.result;
        if (Array.isArray(result?.records)) {
          setLogs(result.records);
          setTotal(result.total || 0);
        } else if (Array.isArray(result?.records)) {
          setLogs(result.records);
          setTotal(result.total || 0);
        } else {
          setLogs([]);
          setTotal(0);
        }
      }
    } catch (error) {
      console.error('获取操作日志失败:', error);
      setLogs([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  };

  // 加载统计数据
  const fetchStatistics = async () => {
    try {
      const res = await get('/OperationLog/statistics', { days: 7 }) as any;
      console.log('操作统计:', res);

      if (res?.code === 200) {
        setStatistics(res?.result);
      }
    } catch (error) {
      console.error('获取统计数据失败:', error);
    }
  };

  useEffect(() => {
    fetchLogs();
    fetchStatistics();
  }, [page, moduleFilter, operationFilter, statusFilter]);

  // 格式化时间
  const formatTime = (timestamp: number) => {
    if (!timestamp) return '-';
    const date = new Date(timestamp);
    return date.toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  };

  // 获取模块名称
  const getModuleName = (module: string) => {
    return MODULE_MAP[module] || module;
  };

  // 获取操作名称
  const getOperationName = (operation: string) => {
    return OPERATION_MAP[operation] || operation;
  };

  // 获取状态标签
  const getStatusBadge = (status: number) => {
    if (status === 1) {
      return <span className="status-badge status-success">成功</span>;
    }
    return <span className="status-badge status-failed">失败</span>;
  };

  // 重置筛选
  const handleReset = () => {
    setModuleFilter('');
    setOperationFilter('');
    setStatusFilter(null);
    setPage(1);
  };

  return (
    <div className="operation-log-page">
      {/* 页面标题 */}
      <div className="page-header">
        <div className="header-left">
          <Link to="/content" className="back-link">
            <i className="fas fa-arrow-left"></i>
            <span>返回</span>
          </Link>
          <div className="header-title-group">
            <h1 className="page-title">操作日志</h1>
            <p className="page-subtitle">查看系统操作记录和统计分析</p>
          </div>
        </div>
      </div>

      {/* 统计卡片 */}
      {statistics && (
        <div className="stats-cards">
          <div className="stat-card">
            <div className="stat-header">
              <div className="stat-info">
                <div className="stat-label">总操作数</div>
                <div className="stat-value primary">{statistics.totalOps}</div>
                {/*<div className="stat-description">7天累计操作</div>*/}
              </div>
              <div className="stat-icon primary">
                <i className="fas fa-chart-line"></i>
              </div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-header">
              <div className="stat-info">
                <div className="stat-label">成功操作</div>
                <div className="stat-value success">{statistics.successOps}</div>
                <div className="stat-description">执行成功</div>
              </div>
              <div className="stat-icon success">
                <i className="fas fa-check-circle"></i>
              </div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-header">
              <div className="stat-info">
                <div className="stat-label">失败操作</div>
                <div className="stat-value error">{statistics.failedOps}</div>
                <div className="stat-description">执行失败</div>
              </div>
              <div className="stat-icon error">
                <i className="fas fa-times-circle"></i>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 筛选栏 */}
      <div className="filter-bar">
        <FormSelect
          value={moduleFilter}
          onChange={(e) => {
            setModuleFilter(e.target.value);
            setPage(1);
          }}
          className="filter-select"
        >
          <option value="">全部模块</option>
          <option value="Avatar">形象管理</option>
          <option value="Voice">声音管理</option>
          <option value="Background">背景管理</option>
          <option value="DigitalHuman">数字人管理</option>
          <option value="DocKnowledge">文档知识库</option>
          <option value="QAKnowledge">问答知识库</option>
          <option value="Application">应用信息</option>
          <option value="UserInfo">用户管理</option>
        </FormSelect>

        <FormSelect
          value={operationFilter}
          onChange={(e) => {
            setOperationFilter(e.target.value);
            setPage(1);
          }}
          className="filter-select"
        >
          <option value="">全部操作</option>
          <option value="Create">创建</option>
          <option value="Update">更新</option>
          <option value="Delete">删除</option>
          <option value="Upload">上传</option>
          <option value="ToggleStatus">切换状态</option>
          <option value="Clone">克隆</option>
        </FormSelect>

        <FormSelect
          value={statusFilter === null ? '' : statusFilter.toString()}
          onChange={(e) => {
            setStatusFilter(e.target.value === '' ? null : parseInt(e.target.value));
            setPage(1);
          }}
          className="filter-select"
        >
          <option value="">全部状态</option>
          <option value="1">成功</option>
          <option value="0">失败</option>
        </FormSelect>

        <button className="btn-reset" onClick={handleReset}>
          <i className="fas fa-redo"></i> 重置
        </button>
      </div>

      {/* 日志列表 */}
      <div className="log-table-container">
        {loading ? (
          <div className="loading-container">
            <div className="loading-spinner"></div>
            <p>加载中...</p>
          </div>
        ) : logs.length === 0 ? (
          <div className="empty-state">
            <i className="fas fa-inbox"></i>
            <p>暂无操作日志</p>
          </div>
        ) : (
          <>
            <table className="log-table">
              <thead>
                <tr>
                  <th>操作时间</th>
                  <th>模块</th>
                  <th>操作类型</th>
                  <th>资源名称</th>
                  <th>操作人</th>
                  <th>IP地址</th>
                  <th>状态</th>
                  <th>描述</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log.id}>
                    <td>{formatTime(log.createTime)}</td>
                    <td>{getModuleName(log.module)}</td>
                    <td>{getOperationName(log.operation)}</td>
                    <td>{log.resourceName || log.resourceId || '-'}</td>
                    <td>{log.operatorName || log.operatorId || '-'}</td>
                    <td>{log.ipAddress || '-'}</td>
                    <td>{getStatusBadge(log.status)}</td>
                    <td className="description-cell">
                      {log.description || '-'}
                      {log.errorMessage && (
                        <div className="error-message">{log.errorMessage}</div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* 分页 */}
            {total > pageSize && (
              <div className="pagination">
                <button
                  className="pagination-btn"
                  disabled={page === 1}
                  onClick={() => setPage(p => p - 1)}
                >
                  <i className="fas fa-chevron-left"></i> 上一页
                </button>
                <span className="pagination-info">
                  第 {page} 页，共 {Math.ceil(total / pageSize)} 页
                </span>
                <button
                  className="pagination-btn"
                  disabled={page >= Math.ceil(total / pageSize)}
                  onClick={() => setPage(p => p + 1)}
                >
                  下一页 <i className="fas fa-chevron-right"></i>
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
