import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import FormSelect from '@/components/FormSelect';
import Confirm from '@/components/Confirm';
import EmptyState from '@/components/EmptyState';
import { GetDigitalHumanList, RemoveDigitalHuman, ToggleDigitalHumanStatus } from '@/api/digitalHuman';
import { GetFigureList } from '@/api/figure';
import { GetBackgroundList } from '@/api/background';
import { getFullImageUrl } from '@/utils/image';
import { useToast } from '@/hooks/useToast';
import { isAdmin } from '@/utils/auth';
import { canManageResource } from '@/utils/resourcePermission';
import './Avatar.scss';

interface AvatarCardItem {
  id: string;
  name: string;
  description: string;
  avatarId: string;
  backgroundId: string;
  voiceId: string;
  previewUrl: string;
  status: 'enabled' | 'disabled';
  interactions: number;
  isSystem: boolean;
  userId?: string;
}

interface FigureLite {
  id: string;
  name: string;
  previewUrl?: string;
}

interface BackgroundLite {
  id: string;
  name: string;
  previewUrl?: string;
}

export default function AvatarList() {
  const { show } = useToast();
  const [currentTab, setCurrentTab] = useState<'system' | 'mine'>('system');
  const [searchKeyword, setSearchKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [deleteAvatarId, setDeleteAvatarId] = useState<string | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [avatars, setAvatars] = useState<AvatarCardItem[]>([]);
  const [figures, setFigures] = useState<FigureLite[]>([]);
  const [backgrounds, setBackgrounds] = useState<BackgroundLite[]>([]);

  const pageTitle = isAdmin() ? '数字人管理' : '我的数字人';
  const pageSubtitle = isAdmin() ? '管理系统和用户创建的数字人角色' : '管理我的数字人角色';

  const fetchAvatars = async () => {
    try {
      const response = await GetDigitalHumanList({ tab: currentTab === 'system' ? 'system' : 'user' }) as any;
      const records = (response?.result?.records || []).map((record: any) => ({
        id: String(record.id || ''),
        name: record.name || '',
        description: record.description || '',
        avatarId: String(record.avatarId || ''),
        backgroundId: String(record.backgroundId || ''),
        voiceId: String(record.voiceId || ''),
        previewUrl: record.previewUrl || '',
        status: record.status === 1 ? 'enabled' : 'disabled',
        interactions: Number(record.interactCount || 0),
        isSystem: !record.userId,
        userId: record.userId ? String(record.userId) : ''
      })) as AvatarCardItem[];
      setAvatars(records);
    } catch (error) {
      console.error('get digital human list failed', error);
      setAvatars([]);
    }
  };

  const fetchResources = async () => {
    const tab = currentTab === 'system' ? 'system' : 'user';
    try {
      const [figureRes, backgroundRes] = await Promise.all([
        GetFigureList({ tab }) as any,
        GetBackgroundList({ tab }) as any
      ]);
      const figureRecords = figureRes?.result?.records || figureRes?.result?.list || [];
      const backgroundRecords = backgroundRes?.result?.records || backgroundRes?.result?.list || [];
      setFigures(
        (Array.isArray(figureRecords) ? figureRecords : []).map((item: any) => ({
          id: String(item.id || ''),
          name: item.name || '',
          previewUrl: item.previewUrl || item.sourceImageUrl || ''
        }))
      );
      setBackgrounds(
        (Array.isArray(backgroundRecords) ? backgroundRecords : []).map((item: any) => ({
          id: String(item.id || ''),
          name: item.name || '',
          previewUrl: item.previewUrl || ''
        }))
      );
    } catch (error) {
      console.error('get figure/background list failed', error);
      setFigures([]);
      setBackgrounds([]);
    }
  };

  useEffect(() => {
    fetchAvatars();
    fetchResources();
  }, [currentTab]);

  const figureMap = useMemo(() => {
    const map = new Map<string, FigureLite>();
    figures.forEach((item) => map.set(item.id, item));
    return map;
  }, [figures]);

  const backgroundMap = useMemo(() => {
    const map = new Map<string, BackgroundLite>();
    backgrounds.forEach((item) => map.set(item.id, item));
    return map;
  }, [backgrounds]);

  const getFilteredAvatars = () => {
    return avatars.filter((avatar) => {
      const matchKeyword = !searchKeyword ||
        avatar.name.toLowerCase().includes(searchKeyword.toLowerCase()) ||
        avatar.description.toLowerCase().includes(searchKeyword.toLowerCase());
      const matchStatus = !statusFilter || avatar.status === statusFilter;
      return matchKeyword && matchStatus;
    });
  };

  const handleDelete = (id: string) => {
    setDeleteAvatarId(id);
    setShowDeleteModal(true);
  };

  const confirmDelete = async () => {
    if (!deleteAvatarId) return;
    try {
      const res = await RemoveDigitalHuman({ id: deleteAvatarId }) as any;
      if (res?.code === 200) {
        show('删除成功', { type: 'success' });
        fetchAvatars();
      } else {
        show(res?.message || '删除失败', { type: 'error' });
      }
    } catch (error) {
      console.error('remove digital human failed', error);
      show('删除失败，请重试', { type: 'error' });
    } finally {
      setShowDeleteModal(false);
      setDeleteAvatarId(null);
    }
  };

  const handleToggleStatus = async (avatar: AvatarCardItem) => {
    try {
      const nextStatus = avatar.status === 'enabled' ? 2 : 1;
      const res = await ToggleDigitalHumanStatus({ id: avatar.id, status: nextStatus }) as any;
      if (res?.code === 200) {
        show('状态更新成功', { type: 'success' });
        fetchAvatars();
      } else {
        show(res?.message || '状态更新失败', { type: 'error' });
      }
    } catch (error) {
      console.error('toggle digital human status failed', error);
      show('状态更新失败', { type: 'error' });
    }
  };

  const formatNumber = (num: number): string => {
    if (num >= 10000) return (num / 10000).toFixed(1) + 'w';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'k';
    return String(num);
  };

  const renderPreview = (avatar: AvatarCardItem) => {
    const figure = figureMap.get(avatar.avatarId);
    const background = backgroundMap.get(avatar.backgroundId);
    const preview = getFullImageUrl(avatar.previewUrl || figure?.previewUrl || background?.previewUrl || '');

    if (preview) {
      return <img src={preview} alt={avatar.name} className="avatar-preview-image" />;
    }
    return <i className="fas fa-robot avatar-icon"></i>;
  };

  const renderAvatarCard = (avatar: AvatarCardItem) => {
    const figureName = figureMap.get(avatar.avatarId)?.name || '-';
    const voiceText = avatar.voiceId || '-';
    const canManageAvatar = canManageResource(avatar.userId);

    return (
      <div key={avatar.id} className="avatar-card">
        <div className="avatar-preview">
          {renderPreview(avatar)}
        </div>
        <div className="avatar-details">
          <div className="avatar-title-row">
            <h3 className="avatar-name">{avatar.name}</h3>
            <span className={`avatar-status-badge ${avatar.status === 'enabled' ? 'status-enabled' : 'status-disabled'}`}>
              {avatar.status === 'enabled' ? '已启用' : '已禁用'}
            </span>
          </div>
          <p className="avatar-desc">{avatar.description}</p>
          <div className="avatar-meta">
            <span className="meta-item"><i className="fas fa-image"></i> {figureName}</span>
            <span className="meta-item"><i className="fas fa-microphone"></i> {voiceText}</span>
          </div>
          <div className="avatar-stats">
            <i className="fas fa-comments"></i> {formatNumber(avatar.interactions)} 次交互
          </div>
          <div className="avatar-card-actions">
            {isAdmin() && (
              <button
                onClick={() => handleToggleStatus(avatar)}
                className={`action-btn toggle-btn ${avatar.status === 'enabled' ? 'toggle-enabled' : 'toggle-disabled'}`}
                title={avatar.status === 'enabled' ? '点击禁用' : '点击启用'}
              >
                <i className={`fas fa-${avatar.status === 'enabled' ? 'toggle-on' : 'toggle-off'}`}></i>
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
        <button className={`tab-button ${currentTab === 'system' ? 'active' : ''}`} onClick={() => setCurrentTab('system')}>
          {isAdmin() ? '系统数字人' : '公共数字人'}
        </button>
        <button className={`tab-button ${currentTab === 'mine' ? 'active' : ''}`} onClick={() => setCurrentTab('mine')}>
          {isAdmin() ? '用户数字人' : '我的数字人'}
        </button>
      </div>

      <div className="toolbar">
        <div className="search-wrapper">
          <input
            type="text"
            placeholder="搜索数字人..."
            value={searchKeyword}
            onChange={(e) => setSearchKeyword(e.target.value)}
            className="search-input"
          />
          {searchKeyword && (
            <button
              type="button"
              className="search-clear-btn"
              onClick={() => setSearchKeyword('')}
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
        <FormSelect value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="toolbar-filter-select">
          <option value="">全部状态</option>
          <option value="enabled">已启用</option>
          <option value="disabled">已禁用</option>
        </FormSelect>
      </div>

      <div className={`avatar-container ${getFilteredAvatars().length === 0 ? 'empty-container' : ''}`}>
        {getFilteredAvatars().length > 0 ? (
          <div className="card-grid">
            {getFilteredAvatars().map(renderAvatarCard)}
          </div>
        ) : (
          <EmptyState
            icon="robot"
            text="暂无数字人数据"
            hint="点击右上角“新增数字人”按钮创建第一个数字人"
          />
        )}
      </div>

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
