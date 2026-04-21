import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import FormSelect from '@/components/FormSelect';
import Confirm from '@/components/Confirm';
import EmptyState from '@/components/EmptyState';
import ImageDisplay from '@/components/BaseImage';
import Pagination from '@/components/Pagination';
import '@/components/Pagination/index.scss';
import {
  deleteBackground,
  fetchBackgroundListViewData,
  toggleBackgroundEnabled,
} from '@/services/background.service';
import type { BackgroundListItem, BackgroundTab } from '@/types/background.types';
import { useToast } from '@/hooks/useToast';
import { isAdmin } from '@/utils/auth';
import { canManageResource } from '@/utils/resourcePermission';
import { BACKGROUND_ORIENTATION_TEXT } from '@/config';
import './Background.scss';

type BackgroundModalState = BackgroundListItem;

export default function BackgroundList() {
  const { show } = useToast();
  const [currentTab, setCurrentTab] = useState<BackgroundTab>('system');
  const [searchKeyword, setSearchKeyword] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [orientationFilter, setOrientationFilter] = useState<string>('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize] = useState(10);
  const [total, setTotal] = useState(0);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [selectedBackground, setSelectedBackground] = useState<BackgroundModalState | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteBgId, setDeleteBgId] = useState<string | null>(null);
  const [bgData, setBgData] = useState<BackgroundListItem[]>([]);
  const [loading, setLoading] = useState(false);

  // 根据角色确定标签名称
  const tabLabels = isAdmin()
    ? { system: '系统背景', mine: '用户背景' }
    : { system: '公共背景', mine: '我的背景' };

  // 根据角色确定页面标题和副标题
  const pageTitle = isAdmin() ? '背景管理' : '我的背景';
  const pageSubtitle = isAdmin()
    ? '管理系统和用户创建的数字人背景'
    : '管理我的数字人背景';

  // 加载背景列表
  useEffect(() => {
    void fetchBackgrounds(currentTab);
  }, [currentTab, currentPage, pageSize, searchKeyword, statusFilter, orientationFilter]);

  const fetchBackgrounds = async (tab: BackgroundTab = currentTab) => {
    setLoading(true);
    try {
      const data = await fetchBackgroundListViewData(tab, {
        page: currentPage,
        pageSize,
        keyword: searchKeyword,
        status: statusFilter,
      });
      setBgData(data.items);
      setTotal(data.total);
    } catch (error) {
      console.error('获取背景列表失败:', error);
      show('获取背景列表失败，请重试', { type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handlePreview = (bg: BackgroundListItem) => {
    setSelectedBackground(bg);
    setShowPreviewModal(true);
  };

  const handleDelete = (id: string) => {
    setDeleteBgId(id);
    setShowDeleteModal(true);
  };

  const confirmDelete = async () => {
    if (!deleteBgId) return;
    try {
      await deleteBackground(deleteBgId);
      setShowDeleteModal(false);
      setDeleteBgId(null);
      await fetchBackgrounds(); // 刷新列表
    } catch (error) {
      console.error('删除失败:', error);
      show('删除失败，请重试', { type: 'error' });
    }
  };

  const handleToggleStatus = async (id: string, currentStatus: number) => {
    try {
      await toggleBackgroundEnabled(id, currentStatus);
      await fetchBackgrounds(); // 刷新列表
    } catch (error) {
      console.error('切换状态失败:', error);
      show('切换状态失败，请重试', { type: 'error' });
    }
  };

  const renderBgCard = (bg: BackgroundListItem) => {
    const canManageBackground = canManageResource(bg.userId);

    return (
      <div key={bg.id} className={`bg-card ${bg.orientation === 'vertical' ? 'bg-card-vertical' : 'bg-card-horizontal'}`}>
        <div
          className={`bg-preview ${bg.orientation === 'vertical' ? 'bg-preview-vertical' : 'bg-preview-horizontal'}`}
          onClick={() => handlePreview(bg)}
          style={{ cursor: 'pointer' }}
        >
          <ImageDisplay
            src={bg.imageUrl}
            alt={bg.name}
            placeholderIcon="fas fa-image"
            className="bg-image"
          />
        </div>
        <div className="bg-details">
          <div className="bg-title-row">
            <h3 className="bg-name" title={bg.name}>{bg.name}</h3>
            <div className="bg-badges">
              {currentTab !== 'mine' && bg.orientation && (
                <span className={`bg-orientation-badge ${bg.orientation === 'horizontal' ? 'orientation-horizontal' : 'orientation-vertical'}`}>
                  {BACKGROUND_ORIENTATION_TEXT[bg.orientation] || bg.orientation}
                </span>
              )}
              <span className={`bg-status-badge ${bg.status === 1 ? 'status-enabled' : 'status-disabled'}`}>
                {bg.status === 1 ? '已启用' : '已禁用'}
              </span>
            </div>
          </div>
          <p className="bg-desc" title={bg.description || ''}>{bg.description || '暂无描述'}</p>
          <div className="bg-card-actions">
            {/* 管理员专属：启用/禁用切换按钮 */}
            {isAdmin() && (
              <button
                onClick={() => handleToggleStatus(bg.id, bg.status)}
                className={`action-btn icon-btn toggle-btn ${bg.status === 1 ? 'toggle-enabled' : 'toggle-disabled'}`}
                title={bg.status === 1 ? '点击禁用' : '点击启用'}
              >
                <i className={`fas fa-${bg.status === 1 ? 'toggle-on' : 'toggle-off'}`}></i>
              </button>
            )}
            {canManageBackground && (
              <Link to={`/background/add/${bg.id}`} className="action-btn icon-btn" title="编辑">
                <i className="fas fa-edit"></i>
              </Link>
            )}
            {canManageBackground && (
              <button
                onClick={() => handleDelete(bg.id)}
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
  };

  return (
    <div className="background-page">
      {/* 页面标题 */}
      <div className="page-header">
        <div className="header-title-group">
          <h1 className="page-title">{pageTitle}</h1>
          <p className="page-subtitle">{pageSubtitle}</p>
        </div>
        <Link to="/background/add" className="btn-primary">
          <i className="fas fa-plus"></i> 新增背景
        </Link>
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

      {/* 操作栏 */}
      <div className="toolbar">
        <div className="search-wrapper">
          <input
            type="text"
            placeholder="搜索背景..."
            value={searchKeyword}
            onChange={(e) => { setSearchKeyword(e.target.value); setCurrentPage(1); }}
            className="search-input"
          />
          {searchKeyword && (
            <button
              type="button"
              className="search-clear-btn"
              onClick={() => { setSearchKeyword(''); setCurrentPage(1); }}
              aria-label="清空搜索"
              title="清空"
            >
              <i className="fas fa-times"></i>
            </button>
          )}
          <button className="search-btn">
            <i className="fas fa-search"></i>
          </button>
        </div>
        {/*<FormSelect*/}
        {/*  value={typeFilter}*/}
        {/*  onChange={(e) => setTypeFilter(e.target.value)}*/}
        {/*  className="toolbar-filter-select"*/}
        {/*>*/}
        {/*  <option value="">全部类型</option>*/}
        {/*  <option value="1">图片</option>*/}
        {/*  <option value="2">视频</option>*/}
        {/*</FormSelect>*/}
        <FormSelect
          value={statusFilter}
          onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(1); }}
          className="toolbar-filter-select"
        >
          <option value="">全部状态</option>
          <option value="1">已启用</option>
          <option value="2">已禁用</option>
        </FormSelect>
        {currentTab === 'system' && (
          <FormSelect
            value={orientationFilter}
            onChange={(e) => { setOrientationFilter(e.target.value); setCurrentPage(1); }}
            className="toolbar-filter-select"
          >
            <option value="">全部方向</option>
            <option value="horizontal">横版</option>
            <option value="vertical">竖版</option>
          </FormSelect>
        )}
      </div>

      {/* 分辨率说明 - 仅在"我的背景"标签页显示 */}
      {currentTab === 'mine' && (
        <div className="resolution-info-box">
          <div className="info-icon">
            <i className="fas fa-info-circle"></i>
          </div>
          <div className="info-content">
            <div className="info-title">分辨率和比例建议</div>
            <div className="info-text">
              <span className="info-item"><strong>横版背景：</strong>推荐比例 16:9，分辨率不低于 1K（1920×1080）</span>
              <span className="info-item"><strong>竖版背景：</strong>推荐比例 3:4，分辨率不低于 1K（1080×1440）</span>
            </div>
          </div>
        </div>
      )}

      {/* 背景卡片网格 */}
      <div className={`bg-grid ${!loading && bgData.length === 0 ? 'empty-grid' : ''}`}>
        {loading ? (
          <div className="loading-state">
            <i className="fas fa-spinner fa-spin"></i> 加载中...
          </div>
        ) : bgData.length > 0 ? (
          bgData
            .filter(bg => {
              const matchKeyword = !searchKeyword ||
                bg.name.toLowerCase().includes(searchKeyword.toLowerCase()) ||
                (bg.description && bg.description.toLowerCase().includes(searchKeyword.toLowerCase()));
              const matchType = !typeFilter || bg.type.toString() === typeFilter;
              const matchStatus = !statusFilter || bg.status.toString() === statusFilter;
              const matchOrientation = !orientationFilter || bg.orientation === orientationFilter;
              return matchKeyword && matchType && matchStatus && matchOrientation;
            })
            .map(renderBgCard)
        ) : (
          <EmptyState
            icon="image"
            text="暂无背景数据"
            hint='点击右上角"新增背景"按钮创建第一个背景'
          />
        )}
      </div>

      {/* 预览弹窗 */}
      {showPreviewModal && selectedBackground && (
        <div className="modal-backdrop" onClick={() => setShowPreviewModal(false)}>
          <div className="modal-box preview-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{selectedBackground.name}</h3>
              <button onClick={() => setShowPreviewModal(false)} className="modal-close">
                <i className="fas fa-times"></i>
              </button>
            </div>
            <div className="modal-body">
              <div className="preview-large">
                <ImageDisplay
                  src={selectedBackground.imageUrl}
                  alt={selectedBackground.name}
                  placeholderIcon="fas fa-image"
                  showLoading={true}
                />
                <span className={`preview-type-badge ${selectedBackground.type === 2 ? 'type-video' : 'type-image'}`}>
                  <i className={`fas fa-${selectedBackground.type === 2 ? 'video' : 'image'}`}></i>
                  {selectedBackground.type === 2 ? '视频' : '图片'}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 分页组件 */}
      {!loading && bgData.length > 0 && (
        <div className="pagination-wrapper">
          <Pagination
            current={currentPage}
            total={total}
            pageSize={pageSize}
            onChange={setCurrentPage}
          />
        </div>
      )}

      {/* 删除确认弹窗 */}
      <Confirm
        open={showDeleteModal}
        title="确认删除"
        description="确定要删除该背景吗？此操作不可恢复。"
        cancelText="取消"
        confirmText="确认删除"
        variant="danger"
        onCancel={() => {
          setShowDeleteModal(false);
          setDeleteBgId(null);
        }}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
