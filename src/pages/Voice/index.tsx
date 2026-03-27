import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import FormSelect from '@/components/FormSelect';
import Confirm from '@/components/Confirm';
import { GetVoiceList, RemoveVoice } from '@/api/voice';
import './Voice.scss';

interface Voice {
  id: string;
  name: string;
  gender: string;
  description: string;
  status: number; // 1=启用, 2=禁用
  isSystem?: boolean;
  createTime?: number;
}

export default function VoiceList() {
  const [currentTab, setCurrentTab] = useState<'system' | 'mine'>('system');
  const [searchKeyword, setSearchKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [showAudioModal, setShowAudioModal] = useState(false);
  const [selectedVoice, setSelectedVoice] = useState<Voice | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteVoiceId, setDeleteVoiceId] = useState<string | null>(null);
  const [voiceData, setVoiceData] = useState<Voice[]>([]);
  const [loading, setLoading] = useState(false);

  // 获取用户角色
  const userRole = localStorage.getItem('userRole') || 'user';

  // 根据角色确定标签名称
  const tabLabels = userRole === 'admin'
    ? { system: '系统声音', mine: '用户声音' }
    : { system: '公共声音', mine: '我的声音' };

  // 加载声音列表
  useEffect(() => {
    fetchVoices();
  }, [currentTab]);

  const fetchVoices = async () => {
    setLoading(true);
    try {
      const res = await GetVoiceList({ tab: currentTab }) as any;
      if (res?.code === 200 && res?.result) {
        const records = res.result.records || res.result.list || [];
        setVoiceData(records);
      }
    } catch (error) {
      console.error('获取声音列表失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const handlePlay = (voice: Voice) => {
    setSelectedVoice(voice);
    setShowAudioModal(true);
  };

  const handleDelete = (id: string) => {
    setDeleteVoiceId(id);
    setShowDeleteModal(true);
  };

  const confirmDelete = async () => {
    if (!deleteVoiceId) return;
    try {
      await RemoveVoice({ id: deleteVoiceId });
      setShowDeleteModal(false);
      setDeleteVoiceId(null);
      fetchVoices(); // 刷新列表
    } catch (error) {
      console.error('删除失败:', error);
    }
  };

  const handleToggleStatus = (id: number) => {
    // 切换启用/禁用状态（仅管理员可操作）
    const targetArray = currentTab === 'system' ? systemVoices : myVoices;
    const item = targetArray.find(v => v.id === id);
    if (item) {
      item.status = item.status === 'enabled' ? 'disabled' : 'enabled';
      // 这里可以添加实际的API调用和toast提示
      console.log(`声音 ${id} 状态已更新为: ${item.status}`);
    }
  };

  const renderVoiceCard = (voice: Voice) => (
    <div key={voice.id} className="voice-card">
      <div className="voice-icon-wrapper">
        <div className={`voice-icon ${voice.gender === '女' ? 'female' : 'male'}`}>
          <i className={`fas fa-${voice.gender === '女' ? 'venus' : 'mars'}`}></i>
        </div>
      </div>
      <div className="voice-details">
        <div className="voice-title-row">
          <h3 className="voice-name">{voice.name}</h3>
          <span className={`voice-status-badge ${voice.status === 1 ? 'status-enabled' : 'status-disabled'}`}>
            {voice.status === 1 ? '已启用' : '已禁用'}
          </span>
        </div>
        <p className="voice-desc">{voice.description || '暂无描述'}</p>
        <div className="voice-card-actions">
          <button onClick={() => handlePlay(voice)} className="action-btn play-btn">
            <i className="fas fa-play"></i> 试听
          </button>
          <div className="action-group">
            {/* 管理员专属：启用/禁用切换按钮 */}
            {userRole === 'admin' && (
              <button
                onClick={() => handleToggleStatus(voice.id)}
                className={`action-btn icon-btn toggle-btn ${voice.status === 'enabled' ? 'toggle-enabled' : 'toggle-disabled'}`}
                title={voice.status === 'enabled' ? '点击禁用' : '点击启用'}
              >
                <i className={`fas fa-${voice.status === 'enabled' ? 'toggle-on' : 'toggle-off'}`}></i>
              </button>
            )}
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
          <p className="page-subtitle">{userRole === 'admin' ? '管理系统和用户创建的数字人声音' : '管理您的数字人声音'}</p>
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
          <option value="1">已启用</option>
          <option value="2">已禁用</option>
        </FormSelect>
      </div>

      {/* 声音卡片网格 */}
      <div className="voice-grid">
        {loading ? (
          <div className="loading-state">
            <i className="fas fa-spinner fa-spin"></i> 加载中...
          </div>
        ) : voiceData.length > 0 ? (
          voiceData
            .filter(voice => {
              const matchKeyword = !searchKeyword ||
                voice.name.toLowerCase().includes(searchKeyword.toLowerCase()) ||
                (voice.description && voice.description.toLowerCase().includes(searchKeyword.toLowerCase()));
              const matchStatus = !statusFilter || voice.status.toString() === statusFilter;
              return matchKeyword && matchStatus;
            })
            .map(renderVoiceCard)
        ) : (
          <div className="empty-state">
            <div className="empty-icon">
              <i className="fas fa-microphone"></i>
            </div>
            <p className="empty-text">暂无声音数据</p>
            <p className="empty-hint">点击右上角"新增声音"按钮创建第一个声音</p>
          </div>
        )}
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
      <Confirm
        open={showDeleteModal}
        title="确认删除"
        description="确定要删除该声音吗？此操作不可恢复。"
        cancelText="取消"
        confirmText="确认删除"
        variant="danger"
        onCancel={() => {
          setShowDeleteModal(false);
          setDeleteVoiceId(null);
        }}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
