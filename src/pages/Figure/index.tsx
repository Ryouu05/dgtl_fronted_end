import { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useLocation } from 'react-router-dom';
import FormSelect from '@/components/FormSelect';
import Confirm from '@/components/Confirm';
import { GetFigureList, RemoveFigure, ToggleFigureStatus } from '@/api/figure';
import './Figure.scss';

interface Figure {
  id: string;
  name: string;
  gender?: string;
  description?: string;
  status: number; // 1=启用, 2=禁用
  isSystem?: boolean;
  createType?: string;
  createTime?: number;
  previewUrl?: string;
  sourceImageUrl?: string;
}

interface PageResult {
  records: Figure[];
  total: number;
  page: number;
  pageSize: number;
}

export default function FigureList() {
  const location = useLocation();
  const [currentTab, setCurrentTab] = useState<'system' | 'mine'>('system');
  const [searchKeyword, setSearchKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize] = useState(10);
  const [total, setTotal] = useState(0);
  const [figureData, setFigureData] = useState<Figure[]>([]);
  const [loading, setLoading] = useState(false);
  const [deleteFigureId, setDeleteFigureId] = useState<string | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  // 防止重复请求的标记
  const isFetchingRef = useRef(false);

  // 获取用户角色
  const userRole = localStorage.getItem('userRole') || 'user';

  // 根据角色确定标签名称
  const tabLabels = userRole === 'admin'
    ? { system: '系统形象', mine: '用户形象' }
    : { system: '公共形象', mine: '我的形象' };

  // 根据角色确定页面标题和副标题
  const pageTitle = userRole === 'admin' ? '形象管理' : '我的形象';
  const pageSubtitle = userRole === 'admin'
    ? '管理系统和用户创建的数字人形象'
    : '管理我的数字人形象';

  const fetchFigures = useCallback(async () => {
    // 防止并发请求
    if (isFetchingRef.current) {
      console.log('⚠️ 请求正在进行中，已跳过');
      return;
    }

    isFetchingRef.current = true;
    setLoading(true);

    try {
      const params: Record<string, unknown> = {
        page: currentPage,
        pageSize,
        tab: currentTab  // 传递 tab 参数，让后端根据角色过滤
      };
      if (searchKeyword) params.name = searchKeyword;
      if (statusFilter) params.status = Number(statusFilter);

      console.log('===== 请求参数 ======', {
        tab: currentTab,
        userRole,
        currentPage,
        pageSize,
        searchKeyword,
        statusFilter
      });

      const res = await GetFigureList(params) as { result: PageResult };

      if (res?.result) {
        const rawList = res.result.records ?? [];

        console.log('===== 后端返回的记录 ======');
        console.log('记录数量:', rawList.length);
        rawList.forEach((item: any, index: number) => {
          console.log(`记录 ${index}:`, {
            id: item.id,
            name: item.name,
            isSystem: item.isSystem,
            userId: item.userId
          });
        });

        const processedList = rawList.map((item: any) => ({
          id: item.id ?? '',
          name: item.name ?? '',
          gender: item.gender ?? '',
          description: item.description ?? '',
          status: item.status ?? 1,
          isSystem: item.isSystem ?? false,
          createType: item.createType ?? '',
          createTime: item.createTime ?? Date.now(),
          previewUrl: item.previewUrl ?? '',
          sourceImageUrl: item.sourceImageUrl ?? ''
        }));

        // 根据当前tab筛选：system只显示isSystem=true，mine只显示isSystem=false
        const filteredList = processedList.filter((item) => {
          if (currentTab === 'system') {
            return item.isSystem === true;
          } else {
            return item.isSystem === false;
          }
        });

        console.log('===== 筛选后的记录 ======');
        console.log('筛选前数量:', processedList.length);
        console.log('筛选后数量:', filteredList.length);
        console.log('当前tab:', currentTab);

        setFigureData(filteredList);
        setTotal(filteredList.length);
      }
    } catch (error) {
      console.error('获取形象列表失败:', error);
    } finally {
      setLoading(false);
      isFetchingRef.current = false;
    }
  }, [currentPage, pageSize, searchKeyword, statusFilter, currentTab]);

  // 组件挂载或参数变化时加载数据
  useEffect(() => {
    fetchFigures();
  }, [fetchFigures]);

  // 当路由变化时刷新列表（例如从新增/编辑页面返回）
  useEffect(() => {
    // 路由变化时强制刷新，跳过初始化检查
    fetchFigures();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]);

  const handleDelete = (id: string) => {
    setDeleteFigureId(id);
    setShowDeleteModal(true);
  };

  const confirmDelete = async () => {
    if (!deleteFigureId) return;
    try {
      await RemoveFigure({ id: deleteFigureId });
      fetchFigures();
    } catch (error) {
      console.error('删除失败:', error);
    }
    setShowDeleteModal(false);
    setDeleteFigureId(null);
  };

  const toggleStatus = async (id: string, currentStatus: number) => {
    try {
      // 切换状态：1=启用 → 2=禁用，2=禁用 → 1=启用
      const newStatus = currentStatus === 1 ? 2 : 1;
      await ToggleFigureStatus({ id, status: newStatus });

      // 刷新列表
      fetchFigures();
    } catch (error) {
      console.error('切换状态失败:', error);
    }
  };

  const formatTime = (ts: number) => {
    if (!ts) return '-';
    return new Date(ts).toLocaleString('zh-CN');
  };

  const totalPages = Math.ceil(total / pageSize);

  return (
    <div className="figure-page">
      <div className="page-header">
        <div className="header-title-group">
          <h1 className="page-title">{pageTitle}</h1>
          <p className="page-subtitle">{pageSubtitle}</p>
        </div>
        <div className="header-actions">
          <Link to="/figure/add" className="btn-primary">
            <i className="fas fa-plus"></i> 新增形象
          </Link>
        </div>
      </div>

      {/* 标签页切换 */}
      <div className="tab-container">
        <button
          className={`tab-button ${currentTab === 'system' ? 'active' : ''}`}
          onClick={() => { setCurrentTab('system'); setCurrentPage(1); }}
        >
          {tabLabels.system}
        </button>
        <button
          className={`tab-button ${currentTab === 'mine' ? 'active' : ''}`}
          onClick={() => { setCurrentTab('mine'); setCurrentPage(1); }}
        >
          {tabLabels.mine}
        </button>
      </div>

      <div className="toolbar">
        <div className="search-wrapper">
          <input
            type="text"
            placeholder="搜索形象名称..."
            value={searchKeyword}
            onChange={(e) => { setSearchKeyword(e.target.value); setCurrentPage(1); }}
            className="search-input"
          />
          {searchKeyword && (
            <button
              type="button"
              className="search-clear-btn"
              onClick={() => { setSearchKeyword(''); setCurrentPage(1); }}
            >
              <i className="fas fa-times"></i>
            </button>
          )}
          <button className="search-btn">
            <i className="fas fa-search"></i>
          </button>
        </div>
        <FormSelect
          value={statusFilter}
          onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(1); }}
          className="toolbar-filter-select"
        >
          <option value="">全部状态</option>
          <option value="1">已启用</option>
          <option value="2">已禁用</option>
        </FormSelect>
      </div>

      <div className="figure-container">
        {loading ? (
          <div className="loading-state">
            <i className="fas fa-spinner fa-spin"></i> 加载中...
          </div>
        ) : figureData.length > 0 ? (
          <div className="card-grid">
            {figureData.map(figure => (
              <div className={`figure-card ${figure.status === 1 ? 'status-enabled' : 'status-disabled'}`} key={figure.id}>
                {/* 形象预览区域 */}
                <div className="figure-preview">
                  {figure.previewUrl ? (
                    <img
                      src={figure.previewUrl.replace(/http:\/\/192\.168\.0\.\d+:\d+/, 'http://192.168.0.40:10002')}
                      alt={figure.name}
                      className="figure-image"
                      onError={(e) => {
                        (e.target as HTMLImageElement).style.display = 'none';
                        const icon = (e.target as HTMLElement).nextElementSibling as HTMLElement;
                        if (icon) icon.style.display = 'block';
                      }}
                    />
                  ) : null}
                  <div className="figure-icon" style={{ display: figure.previewUrl ? 'none' : 'flex' }}>
                    <i className="fas fa-user-circle"></i>
                  </div>
                  {figure.gender && (
                    <div className="figure-gender-badge">
                      <i className={`fas fa-${figure.gender === '男' ? 'mars' : 'venus'}`}></i>
                    </div>
                  )}
                </div>

                {/* 形象详情 */}
                <div className="figure-details">
                  <div className="figure-title-row">
                    <h3 className="figure-name" title={figure.name}>{figure.name}</h3>
                    <span className={`figure-status-badge ${figure.status === 1 ? 'status-enabled' : 'status-disabled'}`}>
                      {figure.status === 1 ? '已启用' : '已禁用'}
                    </span>
                  </div>
                  
                  <p className="figure-desc" title={figure.description || ''}>
                    {figure.description || '暂无描述'}
                  </p>

                  {/* 形象元数据 */}
                  <div className="figure-meta">
                    {figure.gender && (
                      <div className="meta-item">
                        <i className="fas fa-user-tag"></i>
                        <span>{figure.gender}</span>
                      </div>
                    )}
                    {figure.createType && (
                      <div className="meta-item">
                        <i className="fas fa-plus-circle"></i>
                        <span>{figure.createType}</span>
                      </div>
                    )}
                    <div className="meta-item">
                      <i className="fas fa-calendar-alt"></i>
                      <span>{formatTime(figure.createTime || 0)}</span>
                    </div>
                  </div>

                  {/* 操作按钮 */}
                  <div className="figure-card-actions">
                    <Link to={`/figure/edit/${figure.id}`} className="action-btn btn-secondary" title="编辑">
                      <i className="fas fa-edit"></i>
                      <span>编辑</span>
                    </Link>
                    <button
                      onClick={() => toggleStatus(figure.id, figure.status)}
                      className={`action-btn ${figure.status === 1 ? 'btn-warning' : 'btn-success'}`}
                      title={figure.status === 1 ? '禁用' : '启用'}
                    >
                      <i className={`fas fa-${figure.status === 1 ? 'ban' : 'check'}`}></i>
                      <span>{figure.status === 1 ? '禁用' : '启用'}</span>
                    </button>
                    <button
                      onClick={() => handleDelete(figure.id)}
                      className="action-btn delete-btn"
                      title="删除"
                    >
                      <i className="fas fa-trash"></i>
                      <span>删除</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <div className="empty-icon">
              <i className="fas fa-user-circle"></i>
            </div>
            <p className="empty-text">暂无形象数据</p>
            <p className="empty-hint">点击右上角"新增形象"按钮创建第一个形象</p>
          </div>
        )}


      </div>

      <Confirm
        open={showDeleteModal}
        title="确认删除"
        description="确定要删除该形象吗？此操作不可恢复。"
        cancelText="取消"
        confirmText="确认删除"
        variant="danger"
        onCancel={() => { setShowDeleteModal(false); setDeleteFigureId(null); }}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
