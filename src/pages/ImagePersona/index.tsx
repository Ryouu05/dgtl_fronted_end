import { useState, useEffect, useCallback, useRef } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import FormSelect from '@/components/FormSelect';
import Confirm from '@/components/Confirm';
import EmptyState from '@/components/EmptyState';
import ImageDisplay from '@/components/BaseImage';
import Pagination from '@/components/Pagination';
import '@/components/Pagination/index.scss';
import {
  deleteFigure,
  fetchFigureEditViewData,
  fetchFigureListViewData,
  fetchFigureTaskStatus,
  toggleFigureEnabled,
} from '@/services/figure.service';
import type { FigureListItem, FigureTab } from '@/types/figure.types';
import { isAdmin } from '@/utils/auth';
import { canManageResource } from '@/utils/resourcePermission';
import { useToast } from '@/hooks/useToast';
import { CREATE_TYPE_VALUE, CREATE_TYPE_TEXT } from '@/config/index';
import './Figure.scss';

export default function FigureList() {
  const toast = useToast();
  const navigate = useNavigate();
  const pollingIds = useRef<Set<string>>(new Set());
  const [searchParams] = useSearchParams();
  const initialTab = (searchParams.get('tab') === 'user' ? 'user' : 'system') as FigureTab;
  const [currentTab, setCurrentTab] = useState<FigureTab>(initialTab);
  const [searchKeyword, setSearchKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize] = useState(10);
  const [total, setTotal] = useState(0);
  const [figureData, setFigureData] = useState<FigureListItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [deleteFigureId, setDeleteFigureId] = useState<string | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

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
    setLoading(true);

    try {
      const data = await fetchFigureListViewData({
        page: currentPage,
        pageSize,
        tab: currentTab,
        keyword: searchKeyword,
        status: statusFilter,
      });

      setFigureData(data.items);
      setTotal(data.total);
    } catch (error) {
      console.error('获取形象列表失败:', error);
    } finally {
      setLoading(false);
    }
  }, [currentPage, pageSize, searchKeyword, statusFilter, currentTab]);

  // 组件挂载或参数变化时加载数据
  useEffect(() => {
    fetchFigures();
  }, [fetchFigures]);

  useEffect(() => {
    const maxPage = Math.max(1, Math.ceil(total / pageSize));
    if (currentPage > maxPage) {
      setCurrentPage(maxPage);
    }
  }, [currentPage, pageSize, total]);

  const pollFigureTaskStatus = useCallback((figureId: string) => {
    if (!figureId || pollingIds.current.has(figureId)) {
      return;
    }

    pollingIds.current.add(figureId);
    let stopped = false;

    const stop = () => {
      stopped = true;
      pollingIds.current.delete(figureId);
    };

    const syncStatus = async () => {
      try {
        const nextStatus = await fetchFigureTaskStatus(figureId);
        if (stopped) {
          return;
        }

        setFigureData((prev) => {
          let changed = false;
          const next = prev.map((item) => {
            if (item.id !== figureId) {
              return item;
            }
            if (item.taskStatus === nextStatus) {
              return item;
            }
            changed = true;
            return {
              ...item,
              taskStatus: nextStatus,
            };
          });
          return changed ? next : prev;
        });

        if (nextStatus === 2 || nextStatus === 3) {
          stop();
          void fetchFigures();
        }
      } catch (error) {
        console.error('获取形象生成状态失败:', error);
        stop();
      }
    };

    void syncStatus();
    const timer = window.setInterval(() => {
      if (stopped) {
        window.clearInterval(timer);
        return;
      }
      void syncStatus();
    }, 15000);

    window.setTimeout(() => {
      stop();
      window.clearInterval(timer);
    }, 5 * 60 * 1000);
  }, [fetchFigures]);

  useEffect(() => {
    figureData.forEach((figure) => {
      if (figure.createType === CREATE_TYPE_VALUE.AI && (figure.taskStatus === 0 || figure.taskStatus === 1)) {
        pollFigureTaskStatus(figure.id);
      }
    });
  }, [figureData, pollFigureTaskStatus]);

  const handleDelete = (id: string) => {
    setDeleteFigureId(id);
    setShowDeleteModal(true);
  };

  const confirmDelete = async () => {
    if (!deleteFigureId) return;
    try {
      await deleteFigure(deleteFigureId);
      await fetchFigures();
    } catch (error) {
      console.error('删除失败:', error);
    }
    setShowDeleteModal(false);
    setDeleteFigureId(null);
  };

  const toggleStatus = async (id: string, currentStatus: number) => {
    try {
      await toggleFigureEnabled(id, currentStatus);
      await fetchFigures();
    } catch (error) {
      console.error('切换状态失败:', error);
    }
  };

  const formatTime = (ts: number) => {
    if (!ts) return '-';
    return new Date(ts).toLocaleString('zh-CN');
  };

  const handleAiEditingUnavailable = (taskStatus?: number) => {
    if (taskStatus === 3) {
      toast.show('AI 形象生成失败，请重新生成或更换素材后再试', 'error');
      return;
    }

    toast.show('AI 形象仍在处理中，待机、打招呼、讲解、特定动作全部生成完成后才可编辑', 'info');
  };

  const handleFigureEdit = async (figure: FigureListItem) => {
    if (figure.createType === CREATE_TYPE_VALUE.AI) {
      if (figure.taskStatus !== 2) {
        handleAiEditingUnavailable(figure.taskStatus);
        return;
      }
      navigate(`/avatar/edit/${figure.id}?from=${currentTab}`);
      return;
    }

    try {
      const detail = await fetchFigureEditViewData(figure.id);
      const videos = Object.values(detail.videosMap).flat();
      const hasUnprocessedVideo = videos.some((video) => !video.movUrl?.trim() && !video.zipUrl?.trim());

      if (hasUnprocessedVideo) {
        toast.show('动作视频仍在后台处理中，处理完成后才能进入编辑页面', 'info');
        return;
      }

      navigate(`/avatar/edit/${figure.id}?from=${currentTab}`);
    } catch (error) {
      console.error('检查形象处理状态失败:', error);
      toast.show('暂时无法确认视频处理状态，请稍后重试', 'error');
    }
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
          <Link to={`/avatar/add?from=${currentTab}`} className="btn-primary">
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
                      <button
                        type="button"
                        className="action-btn icon-btn"
                        title="编辑"
                        onClick={() => void handleFigureEdit(figure)}
                      >
                        <i className="fas fa-edit"></i>
                      </button>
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
            hint="点击右上角“新增形象”按钮创建第一个形象"
          />
        )}


      </div>

      {/* 分页组件 */}
      {!loading && figureData.length > 0 && (
        <div className="pagination-wrapper">
          <Pagination
            current={currentPage}
            total={total}
            pageSize={pageSize}
            onChange={setCurrentPage}
          />
        </div>
      )}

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
