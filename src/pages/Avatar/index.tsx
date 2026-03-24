import { useState } from 'react';
import { Link } from 'react-router-dom';
import FormSelect from '@/components/FormSelect';
import Confirm from '@/components/Confirm';
import './Avatar.scss';

interface Avatar {
  id: number;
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
  const [deleteAvatarId, setDeleteAvatarId] = useState<number | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  // 获取用户角色
  const userRole = localStorage.getItem('userRole') || 'user';

  // 模拟数据
  const systemAvatars: Avatar[] = [
    {
      id: 1,
      name: '客服助手',
      description: '专业的客服数字人，适用于各种客服场景',
      figure: '客服形象01',
      voice: '温柔女声',
      status: 'enabled',
      interactions: 15234,
      isSystem: true
    },
    {
      id: 2,
      name: '产品讲解',
      description: '擅长产品介绍和功能演示',
      figure: '商务形象01',
      voice: '沉稳男声',
      status: 'enabled',
      interactions: 8921,
      isSystem: true
    },
    {
      id: 3,
      name: '培训讲师',
      description: '专业的培训教学数字人',
      figure: '教师形象01',
      voice: '亲切女声',
      status: 'enabled',
      interactions: 6534,
      isSystem: true
    },
    {
      id: 4,
      name: '导购助手',
      description: '商场导购和产品推荐',
      figure: '导购形象01',
      voice: '活泼女声',
      status: 'disabled',
      interactions: 2341,
      isSystem: true
    },
    {
      id: 5,
      name: '新闻主播',
      description: '新闻播报和资讯阅读',
      figure: '主播形象01',
      voice: '标准播音',
      status: 'enabled',
      interactions: 4521,
      isSystem: true
    }
  ];

  const myAvatars: Avatar[] = [
    {
      id: 101,
      name: '我的助手01',
      description: '自定义的助手数字人',
      figure: '自定义形象01',
      voice: '自定义声音01',
      status: 'enabled',
      interactions: 1234,
      isSystem: false
    },
    {
      id: 102,
      name: '产品专员',
      description: '产品介绍专用数字人',
      figure: '商务形象02',
      voice: '专业男声',
      status: 'enabled',
      interactions: 567,
      isSystem: false
    }
  ];

  const getFilteredAvatars = (): Avatar[] => {
    const data = currentTab === 'system' ? systemAvatars : myAvatars;
    return data.filter(avatar => {
      const matchKeyword = !searchKeyword ||
        avatar.name.toLowerCase().includes(searchKeyword.toLowerCase()) ||
        avatar.description.toLowerCase().includes(searchKeyword.toLowerCase());
      const matchStatus = !statusFilter || avatar.status === statusFilter;
      return matchKeyword && matchStatus;
    });
  };

  const handleDelete = (id: number) => {
    setDeleteAvatarId(id);
    setShowDeleteModal(true);
  };

  const confirmDelete = () => {
    // 模拟删除操作
    console.log('删除数字人 ID:', deleteAvatarId);
    setShowDeleteModal(false);
    setDeleteAvatarId(null);
    // 这里可以添加实际的删除逻辑和toast提示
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
          <h1 className="page-title">数字人管理</h1>
          <p className="page-subtitle">管理系统和用户创建的数字人形象</p>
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
        {getFilteredAvatars().map(renderAvatarCard)}
      </div>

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
