import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import FormSelect from '@/components/FormSelect';
import Confirm from '@/components/Confirm';
import EmptyState from '@/components/EmptyState';
import BaseImage from '@/components/BaseImage';
import { GetVoiceList, RemoveVoice, PlayVoice, ToggleVoiceStatus } from '@/api/voice';
import { useToast } from '@/hooks/useToast';
import './Voice.scss';

interface Voice {
  id: string;
  name: string;
  description: string;
  status: number; // 1=启用, 2=禁用
  userId?: string; // 资源所有者ID（空=公共资源）
  createTime?: number;
  audioUrl?: string; // 试听音频URL
  auditionText?: string; // 试听文本
  previewUrl?: string; // 预览图URL
}

export default function VoiceList() {
  const { show } = useToast();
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
  let userRole = localStorage.getItem('userRole') || 'user';
  const currentUserId = localStorage.getItem('userId') || '';
  console.log('[Role] 原始userRole:', userRole, '类型:', typeof userRole);

  // 处理数字角色（0=管理员, 1=普通用户）
  if (userRole === '0' || userRole === 0) {
    userRole = 'admin';
    console.log('[Role] 转换为admin');
  } else if (userRole === '1' || userRole === 1) {
    userRole = 'user';
    console.log('[Role] 转换为user');
  }

  console.log('[Role] 最终userRole:', userRole, '是否为admin:', userRole === 'admin');

  // 根据角色确定标签名称
  const tabLabels = userRole === 'admin'
    ? { system: '系统声音', mine: '用户声音' }
    : { system: '公共声音', mine: '我的声音' };

  // 根据角色确定页面标题和副标题
  const pageTitle = userRole === 'admin' ? '声音管理' : '我的声音';
  const pageSubtitle = userRole === 'admin'
    ? '管理系统和用户创建的数字人声音'
    : '管理我的数字人声音';

  // 加载声音列表
  useEffect(() => {
    fetchVoices();
  }, [currentTab]);

  const fetchVoices = async () => {
    setLoading(true);
    try {
      console.log('===== 获取声音列表 =====');
      console.log('当前标签:', currentTab);
      console.log('用户角色:', userRole);
      console.log('用户角色类型:', typeof userRole);

      const res = await GetVoiceList({ tab: currentTab }) as any;
      console.log('声音列表响应:', res);
      console.log('响应码:', res?.code);
      console.log('完整result对象:', JSON.stringify(res?.result, null, 2));

      if (res?.code === 200 && res?.result) {
        // 尝试多种可能的数据路径
        let rawList = res.result.records || res.result.list || res.result.data || [];
        // 确保rawList是数组，如果不是则使用空数组
        if (!Array.isArray(rawList)) {
          console.log('rawList不是数组，使用空数组');
          rawList = [];
        }
        console.log('原始记录数量:', rawList.length);
        console.log('rawList类型:', Array.isArray(rawList) ? '数组' : typeof rawList);
        console.log('rawList内容:', JSON.stringify(rawList, null, 2));

        const processedList = rawList.map((item: any) => {
          // 详细日志：检查所有可能的字段
          console.log('===== 原始声音数据 =====');
          console.log('完整对象:', JSON.stringify(item, null, 2));
          console.log('所有字段名:', Object.keys(item));
          console.log('previewUrl相关:', {
            previewUrl: item.previewUrl,
            PreviewUrl: item.PreviewUrl,
            preview_url: item.preview_url,
            avatar: item.avatar,
            Avatar: item.Avatar,
            icon: item.icon,
            Icon: item.Icon
          });
          console.log('userId相关:', {
            userId: item.userId,
            UserId: item.UserId,
            is_system: item.is_system
          });

          // 处理各种可能的字段名
          const voice = {
            id: item.id || item.Id || '',
            name: item.name || item.Name || '',
            description: item.description || item.Description || '',
            status: item.status || item.Status || 1,
            userId: item.userId || item.UserId || '',
            createTime: item.createTime || item.CreateTime || item.create_at || Date.now(),
            audioUrl: item.audioUrl || item.AudioUrl || '',
            auditionText: item.auditionText || item.AuditionText || item.sampleText || item.SampleText || '',
            // 尝试更多可能的预览图字段名
            previewUrl: item.previewUrl || item.PreviewUrl || item.preview_url || item.avatar || item.Avatar || item.icon || item.Icon || ''
          };

          console.log('处理后的声音:', voice);
          return voice;
        });

        // 根据当前tab筛选：system只显示公共资源（userId为空），mine只显示用户资源
        const filteredList = processedList.filter((item) => {
          const isPublicResource = !item.userId;
          if (currentTab === 'system') {
            return isPublicResource;
          } else {
            return !isPublicResource;
          }
        });

        console.log('筛选后记录数量:', filteredList.length);
        console.log('筛选后列表:', filteredList);

        setVoiceData(filteredList);
      }
    } catch (error) {
      console.error('获取声音列表失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const handlePlay = async (voice: Voice) => {
    try {
      console.log('===== 试听声音 =====');
      console.log('声音ID:', voice.id);
      console.log('声音名称:', voice.name);

      const res = await PlayVoice({ id: voice.id }) as any;
      console.log('试听完整响应:', res);
      console.log('响应码:', res?.code);
      console.log('响应结果:', res?.result);

      // 尝试从不同的路径获取音频URL
      let audioUrl = null;
      if (res?.code === 200) {
        // 尝试多种可能的响应格式
        if (res?.result?.url) {
          audioUrl = res.result.url;
        } else if (res?.result?.Url) {
          audioUrl = res.result.Url;
        } else if (res?.result?.audioUrl) {
          audioUrl = res.result.audioUrl;
        } else if (typeof res?.result === 'string') {
          audioUrl = res.result;
        } else if (res?.data?.url) {
          audioUrl = res.data.url;
        }

        console.log('解析的音频URL:', audioUrl);

        if (audioUrl) {
          // 设置音频URL并显示弹窗
          setSelectedVoice({
            ...voice,
            audioUrl
          });
          setShowAudioModal(true);
        } else {
          console.error('无法从响应中提取音频URL');
          show('试听失败：未返回音频地址', { type: 'error' });
        }
      } else {
        console.error('试听响应码异常:', res?.code);
        show(res?.message || '试听失败，请重试', { type: 'error' });
      }
    } catch (error) {
      console.error('试听异常:', error);
      show('试听失败，请重试', { type: 'error' });
    }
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

  const handleToggleStatus = async (id: string) => {
    try {
      const voice = voiceData.find(v => v.id === id);
      if (!voice) return;

      // 切换状态：1=启用 → 2=禁用，2=禁用 → 1=启用
      const newStatus = voice.status === 1 ? 2 : 1;

      console.log(`切换声音状态: ${id} from ${voice.status} to ${newStatus}`);

      const res = await ToggleVoiceStatus({ id, status: newStatus }) as any;
      console.log('切换状态响应:', res);

      if (res?.code === 200) {
        // 更新本地状态
        setVoiceData(prev => prev.map(v =>
          v.id === id ? { ...v, status: newStatus } : v
        ));
      } else {
        show(res?.message || '操作失败', { type: 'error' });
      }
    } catch (error) {
      console.error('切换状态失败:', error);
      show('操作失败', { type: 'error' });
    }
  };

  const renderVoiceCard = (voice: Voice) => (
    <div key={voice.id} className="voice-card">
      <div className="voice-icon-wrapper">
        {voice.previewUrl ? (
          <BaseImage
            src={voice.previewUrl}
            alt={voice.name}
            className="voice-preview-image"
            placeholderIcon="fas fa-microphone"
          />
        ) : (
          <div className="voice-icon">
            <i className="fas fa-microphone"></i>
          </div>
        )}
      </div>
      <div className="voice-details">
        <div className="voice-title-row">
          <h3 className="voice-name">{voice.name}</h3>
          <span className={`voice-status-badge ${voice.status === 1 ? 'status-enabled' : 'status-disabled'}`}>
            {voice.status === 1 ? '已启用' : '已禁用'}
          </span>
        </div>
        <p className="voice-desc">{voice.description || '暂无描述'}</p>

        {/* 显示试听文本 */}
        {voice.auditionText && (
          <div className="voice-audition">
            <i className="fas fa-quote-left"></i>
            <span>{voice.auditionText}</span>
          </div>
        )}

        <div className="voice-card-actions">
          <button onClick={() => handlePlay(voice)} className="action-btn play-btn">
            <i className="fas fa-play"></i> 试听
          </button>
          <div className="action-group">
            {/* 启用/禁用切换按钮：管理员可以操作所有声音，普通用户只能操作自己的声音 */}
            {(userRole === 'admin' || (!!voice.userId && voice.userId === currentUserId)) && (
              <button
                onClick={() => handleToggleStatus(voice.id)}
                className={`action-btn icon-btn toggle-btn ${voice.status === 1 ? 'toggle-enabled' : 'toggle-disabled'}`}
                title={voice.status === 1 ? '点击禁用' : '点击启用'}
              >
                <i className={`fas fa-${voice.status === 1 ? 'toggle-on' : 'toggle-off'}`}></i>
              </button>
            )}
            {/* 编辑按钮：管理员可以编辑所有声音，普通用户只能编辑自己的声音 */}
            {(userRole === 'admin' || (!!voice.userId && voice.userId === currentUserId)) && (
              <Link to={`/voice/edit/${voice.id}`} className="action-btn icon-btn">
                <i className="fas fa-edit"></i>
              </Link>
            )}
            {/* 删除按钮：管理员可以删除所有声音，普通用户只能删除自己的声音 */}
            {(userRole === 'admin' || (!!voice.userId && voice.userId === currentUserId)) && (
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
          <h1 className="page-title">{pageTitle}</h1>
          <p className="page-subtitle">{pageSubtitle}</p>
        </div>
        <Link to={`/voice/add?from=${currentTab}`} className="btn-primary">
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
      <div className={`voice-grid ${!loading && voiceData.length === 0 ? 'empty-container' : ''}`}>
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
          <EmptyState
            icon="microphone"
            text="暂无声音数据"
            hint='点击右上角"新增声音"按钮创建第一个声音'
          />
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
              {(selectedVoice as any).audioUrl ? (
                <div className="audio-player-wrapper">
                  <audio
                    src={(selectedVoice as any).audioUrl}
                    controls
                    autoPlay
                    className="tts-audio"
                    style={{ width: '100%' }}
                  />
                </div>
              ) : (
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
              )}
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
