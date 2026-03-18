import { useState } from 'react';
import { Link } from 'react-router-dom';
import './Background.scss';

interface Background {
  id: number;
  name: string;
  type: 'image' | 'video';
  description: string;
  preview: string;
  status: 'enabled' | 'disabled';
  isSystem: boolean;
}

export default function BackgroundList() {
  const [currentTab, setCurrentTab] = useState<'system' | 'mine'>('system');
  const [searchKeyword, setSearchKeyword] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [selectedBackground, setSelectedBackground] = useState<Background | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteBgId, setDeleteBgId] = useState<number | null>(null);

  // 获取用户角色
  const userRole = localStorage.getItem('userRole') || 'user';

  // 根据角色确定标签名称
  const tabLabels = userRole === 'admin'
    ? { system: '系统背景', mine: '用户背景' }
    : { system: '公共背景', mine: '我的背景' };

  // 模拟数据
  const systemBackgrounds: Background[] = [
    {
      id: 1,
      name: '现代办公室',
      type: 'image',
      description: '简洁现代的办公室背景',
      preview: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      status: 'enabled',
      isSystem: true
    },
    {
      id: 2,
      name: '科技感背景',
      type: 'image',
      description: '科技感十足的深色背景',
      preview: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)',
      status: 'enabled',
      isSystem: true
    },
    {
      id: 3,
      name: '会议室',
      type: 'image',
      description: '专业会议场景背景',
      preview: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
      status: 'enabled',
      isSystem: true
    },
    {
      id: 4,
      name: '自然风光',
      type: 'image',
      description: '清新自然的外景背景',
      preview: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
      status: 'disabled',
      isSystem: true
    },
    {
      id: 5,
      name: '动态粒子',
      type: 'video',
      description: '动态粒子效果视频背景',
      preview: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
      status: 'enabled',
      isSystem: true
    },
  ];

  const myBackgrounds: Background[] = [
    {
      id: 6,
      name: '自定义背景1',
      type: 'image',
      description: '用户上传的背景',
      preview: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
      status: 'enabled',
      isSystem: false
    },
    {
      id: 7,
      name: '自定义背景2',
      type: 'image',
      description: '用户上传的背景',
      preview: 'linear-gradient(135deg, #30cfd0 0%, #330867 100%)',
      status: 'enabled',
      isSystem: false
    },
  ];

  const getFilteredBackgrounds = (): Background[] => {
    const data = currentTab === 'system' ? systemBackgrounds : myBackgrounds;
    return data.filter(bg => {
      const matchKeyword = !searchKeyword ||
        bg.name.toLowerCase().includes(searchKeyword.toLowerCase()) ||
        bg.description.toLowerCase().includes(searchKeyword.toLowerCase());
      const matchType = !typeFilter || bg.type === typeFilter;
      const matchStatus = !statusFilter || bg.status === statusFilter;
      return matchKeyword && matchType && matchStatus;
    });
  };

  const handlePreview = (bg: Background) => {
    setSelectedBackground(bg);
    setShowPreviewModal(true);
  };

  const handleDelete = (id: number) => {
    setDeleteBgId(id);
    setShowDeleteModal(true);
  };

  const confirmDelete = () => {
    setShowDeleteModal(false);
    setDeleteBgId(null);
  };

  const renderBgCard = (bg: Background) => (
    <div key={bg.id} className="bg-card">
      <div className="bg-preview" style={{ background: bg.preview }}>
        <span className={`bg-type-badge ${bg.type === 'video' ? 'type-video' : 'type-image'}`}>
          <i className={`fas fa-${bg.type === 'video' ? 'video' : 'image'}`}></i>
          {bg.type === 'video' ? '视频' : '图片'}
        </span>
      </div>
      <div className="bg-details">
        <div className="bg-title-row">
          <h3 className="bg-name">{bg.name}</h3>
          <span className={`bg-status-badge ${bg.status === 'enabled' ? 'status-enabled' : 'status-disabled'}`}>
            {bg.status === 'enabled' ? '已启用' : '已禁用'}
          </span>
        </div>
        <p className="bg-desc">{bg.description}</p>
        <div className="bg-card-actions">
          <Link to={`/background/edit/${bg.id}`} className="action-btn icon-btn" title="编辑">
            <i className="fas fa-edit"></i>
          </Link>
          {(userRole === 'admin' || !bg.isSystem) && (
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

  return (
    <div className="background-page">
      {/* 页面标题 */}
      <div className="page-header">
        <div className="header-title-group">
          <h1 className="page-title">背景管理</h1>
          <p className="page-subtitle">管理系统和用户创建的数字人背景</p>
        </div>
        <Link to="/background/add" className="btn-primary">
          <i className="fas fa-plus"></i> 新增背景
        </Link>
      </div>

      {/* 标签页切换 */}
      <div className="tab-container">
        <button
          className={`tab-button ${currentTab === 'system' ? 'active' : ''}`}
          onClick={() => setCurrentTab('system')}
        >
          {tabLabels.system}
        </button>
        <button
          className={`tab-button ${currentTab === 'mine' ? 'active' : ''}`}
          onClick={() => setCurrentTab('mine')}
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
            onChange={(e) => setSearchKeyword(e.target.value)}
            className="search-input"
          />
          <button className="search-btn">
            <i className="fas fa-search"></i>
          </button>
        </div>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="filter-dropdown"
        >
          <option value="">全部类型</option>
          <option value="image">图片</option>
          <option value="video">视频</option>
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="filter-dropdown"
        >
          <option value="">全部状态</option>
          <option value="enabled">已启用</option>
          <option value="disabled">已禁用</option>
        </select>
      </div>

      {/* 背景卡片网格 */}
      <div className="bg-grid">
        {getFilteredBackgrounds().map(renderBgCard)}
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
              <div
                className="preview-large"
                style={{ background: selectedBackground.preview }}
              >
                <span className={`preview-type-badge ${selectedBackground.type === 'video' ? 'type-video' : 'type-image'}`}>
                  <i className={`fas fa-${selectedBackground.type === 'video' ? 'video' : 'image'}`}></i>
                  {selectedBackground.type === 'video' ? '视频' : '图片'}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 删除确认弹窗 */}
      {showDeleteModal && (
        <div className="modal-backdrop" onClick={() => setShowDeleteModal(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-title-row">
              <i className="fas fa-exclamation-triangle warning-icon"></i>
              <h3 className="modal-title">确认删除</h3>
            </div>
            <p className="modal-text">确定要删除该背景吗？此操作不可恢复。</p>
            <div className="modal-buttons">
              <button
                className="btn-cancel"
                onClick={() => setShowDeleteModal(false)}
              >
                取消
              </button>
              <button className="btn-danger" onClick={confirmDelete}>
                确认删除
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
