import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import FormSelect from '@/components/FormSelect';
import Confirm from '@/components/Confirm';
import EmptyState from '@/components/EmptyState';
import { GetDigitalHumanList, RemoveDigitalHuman } from '@/api/digitalHuman';
import './Avatar.scss';

type ToastType = 'success' | 'error' | 'info';

interface Avatar {
  id: string;
  name: string;
  description: string;
  figure: string;
  voice: string;
  status: 'enabled' | 'disabled';
  interactions: number;
  isSystem: boolean;
}

export default function AvatarList() {
  const [currentTab, setCurrentTab] = useState<'system' | 'mine'>('system');
  const [searchKeyword, setSearchKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [deleteAvatarId, setDeleteAvatarId] = useState<string | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [avatars, setAvatars] = useState<Avatar[]>([]);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastType, setToastType] = useState<ToastType>('info');

  // 获取用户角色
  const userRole = localStorage.getItem('userRole') || 'user';

  // 根据角色确定页面标题和副标题
  const pageTitle = userRole === 'admin' ? '数字人管理' : '我的数字人';
  const pageSubtitle = userRole === 'admin'
    ? '管理系统和用户创建的数字人角色'
    : '管理我的数字人角色';

  const showToastMessage = (message: string, type: ToastType = 'info') => {
    setToastMessage(message);
    setToastType(type);
    setShowToast(true);
    setTimeout(() => setShowToast(false), 3000);
  };

  // 获取数字人列表
  const fetchAvatars = async () => {
    try {
      const params: any = {};
      if (currentTab === 'system') {
        params.tab = 'system';
      } else {
        params.tab = 'user';
      }
      
      const response = await GetDigitalHumanList(params) as any;
      console.log('===== 调试：显示所有记录 ======');
      console.log('原始记录数量:', response?.result?.records?.length || 0);
      
      if (response?.result?.records) {
        const records = response.result.records.map((record: any) => ({
          id: record.id,
          name: record.name || '',
          description: record.description || '',
          figure: record.avatarId || '',
          voice: record.voiceId || '',
          status: record.status === 1 ? 'enabled' : 'disabled',
          interactions: record.interactCount || 0,
          isSystem: record.isSystem === true
        }));
        
        console.log('转换后的记录:', records);
        setAvatars(records);
      }
    } catch (error) {
      console.error('获取数字人列表失败:', error);
      setAvatars([]);
    }
  };

  useEffect(() => {
    fetchAvatars();
  }, [currentTab]);

  const getFilteredAvatars = (): Avatar[] => {
    return avatars.filter(avatar => {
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
      const res = await RemoveDigitalHuman({ id: deleteAvatarId }) as { code: number; message: string };
      if (res?.code === 200) {
        showToastMessage('删除成功', 'success');
        fetchAvatars();
      } else {
        showToastMessage(res?.message || '删除失败', 'error');
      }
    } catch (error) {
      console.error('删除数字人失败:', error);
      showToastMessage('删除失败，请重试', 'error');
    }
    setShowDeleteModal(false);
    setDeleteAvatarId(null);
  };

  const handleToggleStatus = (id: number) => {
    // 切换启用/禁用状态（仅管理员可操作）
    const targetArray = currentTab === 'system' ? systemAvatars : myAvatars;
    const item = targetArray.find(a => a.id === id);
    if (item) {
      item.status = item.status === 'enabled' ? 'disabled' : 'enabled';
      // 这里可以添加实际的API调用和toast提示
      console.log(`数字人 ${id} 状态已更新为: ${item.status}`);
    }
  };

  const formatNumber = (num: number): string => {
    if (num >= 10000) {
      return (num / 10000).toFixed(1) + 'w';
    } else if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'k';
    }
    return num.toString();
  };

  const renderAvatarCard = (avatar: Avatar) => (
    <div key={avatar.id} className="avatar-card">
      <div className="avatar-preview">
        <i className="fas fa-robot avatar-icon"></i>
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
          <span className="meta-item">
            <i className="fas fa-image"></i> {avatar.figure}
          </span>
          <span className="meta-item">
            <i className="fas fa-microphone"></i> {avatar.voice}
          </span>
        </div>
        <div className="avatar-stats">
          <i className="fas fa-comments"></i> {formatNumber(avatar.interactions)} 次交互
        </div>
        <div className="avatar-card-actions">
          {/* 管理员专属：启用/禁用切换按钮 */}
          {userRole === 'admin' && (
            <button
              onClick={() => handleToggleStatus(avatar.id)}
              className={`action-btn toggle-btn ${avatar.status === 'enabled' ? 'toggle-enabled' : 'toggle-disabled'}`}
              title={avatar.status === 'enabled' ? '点击禁用' : '点击启用'}
            >
              <i className={`fas fa-${avatar.status === 'enabled' ? 'toggle-on' : 'toggle-off'}`}></i>
            </button>
          )}
          <Link to={`/avatar/edit/${avatar.id}`} className="action-btn" title="编辑">
            <i className="fas fa-edit"></i>
          </Link>
          {(userRole === 'admin' || !avatar.isSystem) && (
            <button
              onClick={() => handleDelete(avatar.id)}
              className="action-btn delete-btn"
              title="删除"
            >
              <i className="fas fa-trash"></i>
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="avatar-page">
      {/* 页面标题 */}
      <div className="page-header">
        <div className="header-title-group">
          <h1 className="page-title">{pageTitle}</h1>
          <p className="page-subtitle">{pageSubtitle}</p>
        </div>
        <Link to="/avatar/add" className="btn-primary">
          <i className="fas fa-plus"></i> 新增数字人
        </Link>
      </div>

      {/* 标签页切换 */}
      <div className="tab-container">
        <button
          className={`tab-button ${currentTab === 'system' ? 'active' : ''}`}
          onClick={() => setCurrentTab('system')}
        >
          {userRole === 'admin' ? '系统数字人' : '公共数字人'}
        </button>
        <button
          className={`tab-button ${currentTab === 'mine' ? 'active' : ''}`}
          onClick={() => setCurrentTab('mine')}
        >
          {userRole === 'admin' ? '用户数字人' : '我的数字人'}
        </button>
      </div>

      {/* 操作栏 */}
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
        <FormSelect
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="toolbar-filter-select"
        >
          <option value="">全部状态</option>
          <option value="enabled">已启用</option>
          <option value="disabled">已禁用</option>
        </FormSelect>
      </div>

      {/* 数字人卡片网格 */}
      <div className="card-grid">
        {getFilteredAvatars().length > 0 ? (
          getFilteredAvatars().map(renderAvatarCard)
        ) : (
          <EmptyState
            icon="robot"
            text="暂无数字人数据"
            hint='点击右上角"新增数字人"按钮创建第一个数字人'
          />
        )}
      </div>

      {/* Toast提示 */}
      {showToast && (
        <div className={`toast toast-${toastType}`}>{toastMessage}</div>
      )}

      {/* 删除确认弹窗 */}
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
