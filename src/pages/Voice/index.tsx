import { useState } from 'react';
import { Link } from 'react-router-dom';
import './Voice.scss';

interface Voice {
  id: number;
  name: string;
  gender: 'male' | 'female';
  description: string;
  status: 'enabled' | 'disabled';
  isSystem: boolean;
}

export default function VoiceList() {
  const [currentTab, setCurrentTab] = useState<'system' | 'mine'>('system');
  const [searchKeyword, setSearchKeyword] = useState('');
  const [genderFilter, setGenderFilter] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [showAudioModal, setShowAudioModal] = useState(false);
  const [selectedVoice, setSelectedVoice] = useState<Voice | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteVoiceId, setDeleteVoiceId] = useState<number | null>(null);

  // 获取用户角色
  const userRole = localStorage.getItem('userRole') || 'user';

  // 根据角色确定标签名称
  const tabLabels = userRole === 'admin'
    ? { system: '系统声音', mine: '用户声音' }
    : { system: '公共声音', mine: '我的声音' };

  // 模拟数据
  const systemVoices: Voice[] = [
    { id: 1, name: '温柔女声', gender: 'female', description: '温柔亲切的女声，适合客服场景', status: 'enabled', isSystem: true },
    { id: 2, name: '沉稳男声', gender: 'male', description: '沉稳大气的男声，适合商务场景', status: 'enabled', isSystem: true },
    { id: 3, name: '活泼少女', gender: 'female', description: '活泼可爱的少女音，适合年轻用户', status: 'enabled', isSystem: true },
    { id: 4, name: '磁性男声', gender: 'male', description: '低沉磁性的男声，适合情感播报', status: 'disabled', isSystem: true },
    { id: 5, name: '专业播音', gender: 'female', description: '标准播音腔，适合新闻资讯', status: 'enabled', isSystem: true },
  ];

  const myVoices: Voice[] = [
    { id: 6, name: '自定义声音1', gender: 'female', description: '用户克隆的声音', status: 'enabled', isSystem: false },
    { id: 7, name: '自定义声音2', gender: 'male', description: '用户克隆的声音', status: 'enabled', isSystem: false },
  ];

  const getFilteredVoices = (): Voice[] => {
    const data = currentTab === 'system' ? systemVoices : myVoices;
    return data.filter(voice => {
      const matchKeyword = !searchKeyword ||
        voice.name.toLowerCase().includes(searchKeyword.toLowerCase()) ||
        voice.description.toLowerCase().includes(searchKeyword.toLowerCase());
      const matchGender = !genderFilter || voice.gender === genderFilter;
      const matchStatus = !statusFilter || voice.status === statusFilter;
      return matchKeyword && matchGender && matchStatus;
    });
  };

  const handlePlay = (voice: Voice) => {
    setSelectedVoice(voice);
    setShowAudioModal(true);
  };

  const handleDelete = (id: number) => {
    setDeleteVoiceId(id);
    setShowDeleteModal(true);
  };

  const confirmDelete = () => {
    setShowDeleteModal(false);
    setDeleteVoiceId(null);
    // 这里可以添加实际的删除逻辑
  };

  const renderVoiceCard = (voice: Voice) => (
    <div key={voice.id} className="voice-card">
      <div className="voice-icon-wrapper">
        <div className={`voice-icon ${voice.gender === 'female' ? 'female' : 'male'}`}>
          <i className={`fas fa-${voice.gender === 'female' ? 'venus' : 'mars'}`}></i>
        </div>
      </div>
      <div className="voice-details">
        <div className="voice-title-row">
          <h3 className="voice-name">{voice.name}</h3>
          <span className={`voice-status-badge ${voice.status === 'enabled' ? 'status-enabled' : 'status-disabled'}`}>
            {voice.status === 'enabled' ? '已启用' : '已禁用'}
          </span>
        </div>
        <p className="voice-desc">{voice.description}</p>
        <div className="voice-card-actions">
          <button onClick={() => handlePlay(voice)} className="action-btn play-btn">
            <i className="fas fa-play"></i> 试听
          </button>
          <div className="action-group">
            <Link to={`/voice/edit/${voice.id}`} className="action-btn icon-btn">
              <i className="fas fa-edit"></i>
            </Link>
            {(userRole === 'admin' || !voice.isSystem) && (
              <button
                onClick={() => handleDelete(voice.id)}
                className="action-btn icon-btn delete-btn"
              >
                <i className="fas fa-trash"></i>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="voice-page">
      {/* 页面标题 */}
      <div className="page-header">
        <div className="header-title-group">
          <h1 className="page-title">声音管理</h1>
          <p className="page-subtitle">管理系统和用户创建的数字人声音</p>
        </div>
        <Link to="/voice/add" className="btn-primary">
          <i className="fas fa-plus"></i> 新增声音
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
            placeholder="搜索声音..."
            value={searchKeyword}
            onChange={(e) => setSearchKeyword(e.target.value)}
            className="search-input"
          />
          <button className="search-btn">
            <i className="fas fa-search"></i>
          </button>
        </div>
        <select
          value={genderFilter}
          onChange={(e) => setGenderFilter(e.target.value)}
          className="filter-dropdown"
        >
          <option value="">全部性别</option>
          <option value="male">男声</option>
          <option value="female">女声</option>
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

      {/* 声音卡片网格 */}
      <div className="voice-grid">
        {getFilteredVoices().map(renderVoiceCard)}
      </div>

      {/* 试听弹窗 */}
      {showAudioModal && selectedVoice && (
        <div className="modal-backdrop" onClick={() => setShowAudioModal(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">试听：{selectedVoice.name}</h3>
              <button onClick={() => setShowAudioModal(false)} className="modal-close">
                <i className="fas fa-times"></i>
              </button>
            </div>
            <div className="modal-body">
              <div className="audio-player-wrapper">
                <div className="audio-waveform">
                  <div className="wave-bar"></div>
                  <div className="wave-bar"></div>
                  <div className="wave-bar"></div>
                  <div className="wave-bar"></div>
                  <div className="wave-bar"></div>
                  <div className="wave-bar"></div>
                  <div className="wave-bar"></div>
                  <div className="wave-bar"></div>
                  <div className="wave-bar"></div>
                  <div className="wave-bar"></div>
                  <div className="wave-bar"></div>
                  <div className="wave-bar"></div>
                </div>
                <div className="audio-controls">
                  <button className="audio-control-btn">
                    <i className="fas fa-play"></i>
                  </button>
                  <div className="audio-progress">
                    <div className="audio-progress-bar"></div>
                  </div>
                  <span className="audio-time">0:00 / 0:30</span>
                </div>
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
            <p className="modal-text">确定要删除该声音吗？此操作不可恢复。</p>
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
