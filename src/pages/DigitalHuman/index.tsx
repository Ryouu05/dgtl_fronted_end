import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import FormSelect from '@/components/FormSelect';
import Confirm from '@/components/Confirm';
import EmptyState from '@/components/EmptyState';
import Pagination from '@/components/Pagination';
import '@/components/Pagination/index.scss';
import {
  deleteDigitalHuman,
  fetchDigitalHumanListViewData,
  toggleDigitalHumanEnabled,
} from '@/services/digitalHuman.service';
import type {
  DigitalHumanListItem,
  DigitalHumanOwnerType,
} from '@/types/digitalHuman.types';
import { getFullImageUrl } from '@/utils/image';
import { useToast } from '@/hooks/useToast';
import { isAdmin } from '@/utils/auth';
import { canManageResource } from '@/utils/resourcePermission';
import './Avatar.scss';

export default function DigitalHumanList() {
  const { show } = useToast();
  const [currentTab, setCurrentTab] = useState<DigitalHumanOwnerType>('system');
  const [searchKeyword, setSearchKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [sortBy, setSortBy] = useState<'createdAt' | 'interactCount'>('createdAt');
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize] = useState(8);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [deleteAvatarId, setDeleteAvatarId] = useState<string | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [avatars, setAvatars] = useState<DigitalHumanListItem[]>([]);

  const pageTitle = isAdmin() ? '数字人管理' : '我的数字人';
  const pageSubtitle = isAdmin() ? '管理系统和用户创建的数字人角色' : '管理我的数字人角色';

  useEffect(() => {
    // 页面只关心当前 tab 的卡片数据，列表拼装逻辑已下沉到 service
    const loadList = async () => {
      setLoading(true);
      try {
        const data = await fetchDigitalHumanListViewData(currentTab, {
          page: currentPage,
          pageSize,
          keyword: searchKeyword,
          status: statusFilter,
          sortColumn: sortBy === 'interactCount' ? 'interactCount' : 'createdAt',
          sortType: sortOrder === 'desc' ? 'descending' : 'ascending',
        });
        setAvatars(data.items);
        setTotal(data.total);
      } catch (error) {
        console.error('get digital human list failed', error);
        setAvatars([]);
      } finally {
        setLoading(false);
      }
    };

    void loadList();
  }, [currentTab, currentPage, pageSize, searchKeyword, statusFilter, sortBy, sortOrder]);

  const handleDelete = (id: string) => {
    setDeleteAvatarId(id);
    setShowDeleteModal(true);
  };

  const confirmDelete = async () => {
    if (!deleteAvatarId) {
      return;
    }

    try {
      await deleteDigitalHuman(deleteAvatarId);
      show('删除成功', { type: 'success' });
      const data = await fetchDigitalHumanListViewData(currentTab, {
        page: currentPage,
        pageSize,
        keyword: searchKeyword,
        status: statusFilter,
        sortColumn: sortBy === 'interactCount' ? 'interactCount' : 'createdAt',
        sortType: sortOrder === 'desc' ? 'descending' : 'ascending',
      });
      setAvatars(data.items);
    } catch (error: any) {
      console.error('remove digital human failed', error);
      show(error?.message || '删除失败，请重试', { type: 'error' });
    } finally {
      setShowDeleteModal(false);
      setDeleteAvatarId(null);
    }
  };

  const handleToggleStatus = async (avatar: DigitalHumanListItem) => {
    try {
      await toggleDigitalHumanEnabled(avatar.id, avatar.status);
      show('状态更新成功', { type: 'success' });
      const data = await fetchDigitalHumanListViewData(currentTab, {
        page: currentPage,
        pageSize,
        keyword: searchKeyword,
        status: statusFilter,
        sortColumn: sortBy === 'interactCount' ? 'interactCount' : 'createdAt',
        sortType: sortOrder === 'desc' ? 'descending' : 'ascending',
      });
      setAvatars(data.items);
    } catch (error: any) {
      console.error('toggle digital human status failed', error);
      show(error?.message || '状态更新失败', { type: 'error' });
    }
  };

  const formatNumber = (num: number): string => {
    if (num >= 10000) {
      return `${(num / 10000).toFixed(1)}w`;
    }
    if (num >= 1000) {
      return `${(num / 1000).toFixed(1)}k`;
    }
    return String(num);
  };

  const renderPreview = (avatar: DigitalHumanListItem) => {
    // service 已优先补齐数字人自身预览图，不足时再回退到关联资源图
    const preview = getFullImageUrl(avatar.previewUrl);

    if (preview) {
      return <img src={preview} alt={avatar.name} className="avatar-preview-image" />;
    }

    return <i className="fas fa-robot avatar-icon"></i>;
  };

  const renderAvatarCard = (avatar: DigitalHumanListItem) => {
    const canManageAvatar = canManageResource(avatar.userId);

    return (
      <div key={avatar.id} className="avatar-card">
        <div className="avatar-preview">
          {renderPreview(avatar)}
        </div>
        <div className="avatar-details">
          <div className="avatar-title-row">
            <h3 className="avatar-name">{avatar.name}</h3>
            <span className={`avatar-status-badge ${avatar.status === 1 ? 'status-enabled' : 'status-disabled'}`}>
              {avatar.status === 1 ? '已启用' : '已禁用'}
            </span>
          </div>
          <p className="avatar-desc">{avatar.description}</p>
          <div className="avatar-meta">
            <span className="meta-item"><i className="fas fa-image"></i> {avatar.figureName || '-'}</span>
            <span className="meta-item"><i className="fas fa-microphone"></i> {avatar.voiceName || '-'}</span>
          </div>
          <div className="avatar-stats">
            <i className="fas fa-comments"></i> {formatNumber(avatar.interactions)} 次交互
          </div>
          <div className="avatar-card-actions">
            {isAdmin() && (
              <button
                onClick={() => handleToggleStatus(avatar)}
                className={`action-btn toggle-btn ${avatar.status === 1 ? 'toggle-enabled' : 'toggle-disabled'}`}
                title={avatar.status === 1 ? '点击禁用' : '点击启用'}
              >
                <i className={`fas fa-${avatar.status === 1 ? 'toggle-on' : 'toggle-off'}`}></i>
              </button>
            )}
            {canManageAvatar && (
              <Link to={`/figure/edit/${avatar.id}`} className="action-btn" title="编辑">
                <i className="fas fa-edit"></i>
              </Link>
            )}
            {canManageAvatar && (
              <button onClick={() => handleDelete(avatar.id)} className="action-btn delete-btn" title="删除">
                <i className="fas fa-trash"></i>
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="avatar-page">
      <div className="page-header">
        <div className="header-title-group">
          <h1 className="page-title">{pageTitle}</h1>
          <p className="page-subtitle">{pageSubtitle}</p>
        </div>
        <Link to="/figure/add" className="btn-primary">
          <i className="fas fa-plus"></i> 新增数字人
        </Link>
      </div>

      <div className="tab-container">
        <button className={`tab-button ${currentTab === 'system' ? 'active' : ''}`} onClick={() => { setCurrentTab('system'); setCurrentPage(1); }}>
          {isAdmin() ? '系统数字人' : '公共数字人'}
        </button>
        <button className={`tab-button ${currentTab === 'user' ? 'active' : ''}`} onClick={() => { setCurrentTab('user'); setCurrentPage(1); }}>
          {isAdmin() ? '用户数字人' : '我的数字人'}
        </button>
      </div>

      <div className="toolbar">
        <div className="search-wrapper">
          <input
            type="text"
            placeholder="搜索数字人..."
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
        <FormSelect value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(1); }} className="toolbar-filter-select">
          <option value="">全部状态</option>
          <option value="1">已启用</option>
          <option value="2">已禁用</option>
        </FormSelect>
        <FormSelect
          value={`${sortBy}-${sortOrder}`}
          onChange={(e) => {
            const [field, order] = e.target.value.split('-');
            setSortBy(field as 'createdAt' | 'interactCount');
            setSortOrder(order as 'desc' | 'asc');
            setCurrentPage(1);
          }}
          className="toolbar-filter-select"
        >
          <option value="createdAt-desc">按创建时间（从新到旧）</option>
          <option value="createdAt-asc">按创建时间（从旧到新）</option>
          <option value="interactCount-desc">按调用次数（从多到少）</option>
          <option value="interactCount-asc">按调用次数（从少到多）</option>
        </FormSelect>
      </div>

      <div className={`avatar-container ${!loading && avatars.length === 0 ? 'empty-container' : ''}`}>
        {loading ? (
          <div className="loading-state">
            <i className="fas fa-spinner fa-spin"></i> 加载中...
          </div>
        ) : avatars.length > 0 ? (
          <div className="card-grid">
            {avatars.map(renderAvatarCard)}
          </div>
        ) : (
          <EmptyState
            icon="robot"
            text="暂无数字人数据"
            hint="点击右上角“新增数字人”按钮创建第一个数字人"
          />
        )}
      </div>

      {/* 分页组件 */}
      {!loading && avatars.length > 0 && (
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
        description="确定要删除该数字人吗？此操作不可恢复。"
        cancelText="取消"
        confirmText="确认删除"
        variant="danger"
        onCancel={() => {
          setShowDeleteModal(false);
          setDeleteAvatarId(null);
        }}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
