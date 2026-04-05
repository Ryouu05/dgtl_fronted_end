import { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useLocation } from 'react-router-dom';
import FormSelect from '@/components/FormSelect';
import Confirm from '@/components/Confirm';
import EmptyState from '@/components/EmptyState';
import ImageDisplay from '@/components/BaseImage';
import { GetFigureList, RemoveFigure, ToggleFigureStatus } from '@/api/figure';
import { isAdmin, getUserRole } from '@/utils/auth';
import { canManageResource } from '@/utils/resourcePermission';
import { CREATE_TYPE_VALUE, CREATE_TYPE_TEXT } from '@/config/index';
import './Figure.scss';

interface Figure {
  id: string;
  name: string;
  gender?: string;
  description?: string;
  status: number; // 1=启用, 2=禁用
  userId?: string;
  createType?: number; // 1=AI生成, 2=上传文件
  createTime?: number;
  previewUrl?: string;
  sourceImageUrl?: string;
  taskStatus?: number;
}

interface PageResult {
  records: Figure[];
  total: number;
  page: number;
  pageSize: number;
}

export default function FigureList() {
  const location = useLocation();
  const [currentTab, setCurrentTab] = useState<'system' | 'user'>('system');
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
  const userRole = getUserRole();

  // 根据角色确定标签名称
  const tabLabels = isAdmin()
    ? { system: '系统形象', user: '用户形象' }
    : { system: '公共形象', user: '我的形象' };

  // 根据角色确定页面标题和副标题
  const pageTitle = isAdmin() ? '形象管理' : '我的形象';
  const pageSubtitle = isAdmin()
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
            userId: item.userId,
            previewUrl: item.previewUrl,
            sourceImageUrl: item.sourceImageUrl,
            createType: item.createType
          });
        });

        const processedList = rawList.map((item: any) => ({
          id: item.id ?? '',
          name: item.name ?? '',
          gender: item.gender ?? '',
          description: item.description ?? '',
          status: item.status ?? 1,
          userId: item.userId,
          createType: item.createType ?? '',
          createTime: item.createTime ?? Date.now(),
          previewUrl: item.previewUrl ?? '',
          sourceImageUrl: item.sourceImageUrl ?? '',
          taskStatus: item.taskStatus ?? 0,
        }));

        console.log('===== 处理后的记录 ======');
        console.log('记录数量:', processedList.length);
        console.log('当前tab:', currentTab);

        // 后端已经根据 tab 参数筛选过了，直接使用
        setFigureData(processedList);
        setTotal(res.result.total ?? processedList.length);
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

  useEffect(() => {
    const hasPendingAI = figureData.some(item =>
      item.createType === CREATE_TYPE_VALUE.AI &&
      (item.taskStatus === 0 || item.taskStatus === 1)
    );
    if (!hasPendingAI) {
      return;
    }

    const timer = window.setInterval(() => {
      fetchFigures();
    }, 5000);

    return () => window.clearInterval(timer);
  }, [figureData, fetchFigures]);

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
          <Link to="/avatar/add" className="btn-primary">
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
          className={`tab-button ${currentTab === 'user' ? 'active' : ''}`}
          onClick={() => { setCurrentTab('user'); setCurrentPage(1); }}
        >
          {tabLabels.user}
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

      <div className={`figure-container ${!loading && figureData.length === 0 ? 'empty-container' : ''}`}>
        {loading ? (
          <div className="loading-state">
            <i className="fas fa-spinner fa-spin"></i> 加载中...
          </div>
        ) : figureData.length > 0 ? (
          <div className="card-grid">
            {figureData.map(figure => {
              const canManageFigure = canManageResource(figure.userId);
              return (
              <div className="figure-card" key={figure.id}>
                {/* 形象预览区域 */}
                <div className="figure-preview">
                  <ImageDisplay
                    src={figure.previewUrl || figure.sourceImageUrl}
                    alt={figure.name}
                    placeholderIcon="fas fa-user-circle"
                    className="figure-image"
                  />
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
                  {figure.createType && (
                    <div className="figure-meta-info">
                      <span className={`create-type-badge ${figure.createType === CREATE_TYPE_VALUE.AI ? 'create-ai' : 'create-upload'}`}>
                        <i className={`fas ${figure.createType === CREATE_TYPE_VALUE.AI ? 'fa-robot' : 'fa-upload'}`}></i>
                        {CREATE_TYPE_TEXT[figure.createType]}
                      </span>
                      {figure.createType === CREATE_TYPE_VALUE.AI && figure.taskStatus !== undefined && (
                        <span className={`create-type-badge ${
                          figure.taskStatus === 2 ? 'create-upload' :
                          figure.taskStatus === 3 ? 'status-disabled' :
                          'create-ai'
                        }`}>
                          {figure.taskStatus === 0 && '排队中'}
                          {figure.taskStatus === 1 && '生成中'}
                          {figure.taskStatus === 2 && '已完成'}
                          {figure.taskStatus === 3 && '生成失败'}
                        </span>
                      )}
                    </div>
                  )}

                  {/* 操作按钮 */}
                  <div className="figure-card-actions">
                    {/* 管理员专属：启用/禁用切换按钮 */}
                    {isAdmin() && (
                      <button
                        onClick={() => toggleStatus(figure.id, figure.status)}
                        className={`action-btn icon-btn toggle-btn ${figure.status === 1 ? 'toggle-enabled' : 'toggle-disabled'}`}
                        title={figure.status === 1 ? '点击禁用' : '点击启用'}
                      >
                        <i className={`fas fa-${figure.status === 1 ? 'toggle-on' : 'toggle-off'}`}></i>
                      </button>
                    )}
                    {canManageFigure && (
                      <Link to={`/avatar/edit/${figure.id}`} className="action-btn icon-btn" title="编辑">
                        <i className="fas fa-edit"></i>
                      </Link>
                    )}
                    {canManageFigure && (
                      <button
                        onClick={() => handleDelete(figure.id)}
                        className="action-btn icon-btn delete-btn"
                        title="删除"
                      >
                        <i className="fas fa-trash"></i>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
            })}
          </div>
        ) : (
          <EmptyState
            icon="user-circle"
            text="暂无形象数据"
            hint='点击右上角"新增形象"按钮创建第一个形象'
          />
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
