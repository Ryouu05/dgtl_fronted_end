import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import FormSelect from '@/components/FormSelect';
import Confirm from '@/components/Confirm';
import EmptyState from '@/components/EmptyState';
import BaseImage from '@/components/BaseImage';
import { GetVoiceList, RemoveVoice, PlayVoice, ToggleVoiceStatus, RecloneVoice, GetVoiceTaskStatus, PreviewVoice } from '@/api/voice';
import { useToast } from '@/hooks/useToast';
import { isAdmin } from '@/utils/auth';
import { canManageResource } from '@/utils/resourcePermission';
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
  taskStatus?: number; // 克隆任务状态：0=等待，1=进行中，2=完成，3=失败
  sampleText?: string; // 试听文案（用于判断是否需要重新克隆）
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
  const [cloningVoices, setCloningVoices] = useState<Set<string>>(new Set()); // 正在克隆的声音ID集合

  // 获取用户角色
  // 根据角色确定标签名称
  const tabLabels = isAdmin()
    ? { system: '系统声音', mine: '用户声音' }
    : { system: '公共声音', mine: '我的声音' };

  // 根据角色确定页面标题和副标题
  const pageTitle = isAdmin() ? '声音管理' : '我的声音';
  const pageSubtitle = isAdmin()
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
      console.log('用户角色:', isAdmin() ? 'admin' : 'user');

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
            auditionText: item.auditionText || item.AuditionText || '',
            sampleText: item.sampleText || item.SampleText || item.auditionText || item.AuditionText || '',
            taskStatus: item.taskStatus || item.TaskStatus || 0,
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
      console.log('试听文本:', voice.sampleText);
      console.log('上次克隆文本:', voice.auditionText);

      // 检查是否需要重新克隆
      const needsReclone = voice.sampleText && voice.auditionText &&
                            voice.sampleText !== voice.auditionText;

      if (needsReclone) {
        show('试听文案已变化，正在重新生成...', { type: 'info' });
        await handleReclone(voice.id, voice.sampleText);
        // 等待克隆完成后再播放
        await waitForCloneComplete(voice.id, () => playVoiceAudio(voice));
      } else {
        // 直接播放试听音频
        await playVoiceAudio(voice);
      }
    } catch (error) {
      console.error('试听异常:', error);
      show('试听失败，请重试', { type: 'error' });
    }
  };

  // 播放声音音频
  const playVoiceAudio = async (voice: Voice) => {
    try {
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
          // 如果没有试听音频URL，尝试使用PreviewVoice接口实时生成
          if (voice.sampleText) {
            await generateAndPlayPreview(voice);
          } else {
            console.error('无法从响应中提取音频URL');
            show('试听失败：未返回音频地址', { type: 'error' });
          }
        }
      } else {
        console.error('试听响应码异常:', res?.code);
        show(res?.message || '试听失败，请重试', { type: 'error' });
      }
    } catch (error) {
      console.error('播放音频异常:', error);
      show('播放失败，请重试', { type: 'error' });
    }
  };

  // 生成并播放预览音频
  const generateAndPlayPreview = async (voice: Voice) => {
    try {
      const res = await PreviewVoice({
        voiceId: voice.id,
        text: voice.sampleText || voice.auditionText || '',
        speed: 1.0,
        pitch: 1.0
      }) as any;

      if (res instanceof Blob) {
        const audioUrl = URL.createObjectURL(res);
        setSelectedVoice({
          ...voice,
          audioUrl
        });
        setShowAudioModal(true);
      } else {
        show('音频生成失败，请重试', { type: 'error' });
      }
    } catch (error) {
      console.error('生成预览音频失败:', error);
      show('音频生成失败，请重试', { type: 'error' });
    }
  };

  // 重新克隆声音
  const handleReclone = async (voiceId: string, sampleText: string) => {
    try {
      setCloningVoices(prev => new Set([...prev, voiceId]));

      const res = await RecloneVoice({ id: voiceId, sampleText }) as any;
      if (res?.code === 200) {
        show('重新克隆任务已启动', { type: 'success' });

        // 更新本地状态
        setVoiceData(prev => prev.map(v =>
          v.id === voiceId ? { ...v, taskStatus: 1, auditionText: sampleText } : v
        ));

        // 启动轮询检查任务状态
        pollCloneStatus(voiceId);
      } else {
        show(res?.message || '启动克隆任务失败', { type: 'error' });
      }
    } catch (error) {
      console.error('重新克隆失败:', error);
      show('重新克隆失败，请重试', { type: 'error' });
    } finally {
      setCloningVoices(prev => {
        const newSet = new Set(prev);
        newSet.delete(voiceId);
        return newSet;
      });
    }
  };

  // 轮询克隆任务状态
  const pollCloneStatus = (voiceId: string) => {
    const interval = setInterval(async () => {
      try {
        const res = await GetVoiceTaskStatus({ id: voiceId }) as any;
        if (res?.code === 200 && res?.result !== undefined) {
          setVoiceData(prev => prev.map(v =>
            v.id === voiceId ? { ...v, taskStatus: res.result } : v
          ));

          // 任务完成或失败时停止轮询
          if (res.result === 2 || res.result === 3) {
            clearInterval(interval);
            if (res.result === 2) {
              show('声音克隆完成', { type: 'success' });
            } else {
              show('声音克隆失败，请重试', { type: 'error' });
            }
          }
        }
      } catch (error) {
        console.error('检查任务状态失败:', error);
      }
    }, 3000);

    // 5分钟后停止轮询
    setTimeout(() => clearInterval(interval), 300000);
  };

  // 等待克隆完成
  const waitForCloneComplete = async (voiceId: string, callback: () => void) => {
    const interval = setInterval(async () => {
      try {
        const res = await GetVoiceTaskStatus({ id: voiceId }) as any;
        if (res?.code === 200 && res?.result !== undefined) {
          setVoiceData(prev => prev.map(v =>
            v.id === voiceId ? { ...v, taskStatus: res.result } : v
          ));

          if (res.result === 2) {
            clearInterval(interval);
            callback();
          } else if (res.result === 3) {
            clearInterval(interval);
            show('声音克隆失败，无法试听', { type: 'error' });
          }
        }
      } catch (error) {
        console.error('检查任务状态失败:', error);
      }
    }, 3000);

    setTimeout(() => clearInterval(interval), 300000);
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

  const renderVoiceCard = (voice: Voice) => {
    const canManageVoice = canManageResource(voice.userId);
    const isCloning = cloningVoices.has(voice.id) || voice.taskStatus === 1;

    // 克隆状态显示
    const getCloneStatusText = () => {
      if (voice.taskStatus === 1) return '克隆中...';
      if (voice.taskStatus === 2) return '克隆完成';
      if (voice.taskStatus === 3) return '克隆失败';
      return null;
    };

    const cloneStatusText = getCloneStatusText();

    return (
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
          <div className="status-badges">
            <span className={`voice-status-badge ${voice.status === 1 ? 'status-enabled' : 'status-disabled'}`}>
              {voice.status === 1 ? '已启用' : '已禁用'}
            </span>
            {cloneStatusText && (
              <span className={`voice-clone-badge ${voice.taskStatus === 2 ? 'clone-success' : voice.taskStatus === 3 ? 'clone-failed' : 'clone-progress'}`}>
                {cloneStatusText}
              </span>
            )}
          </div>
        </div>
        <p className="voice-desc">{voice.description || '暂无描述'}</p>

        {/* 显示试听文本 */}
        {(voice.auditionText || voice.sampleText) && (
          <div className="voice-audition">
            <i className="fas fa-quote-left"></i>
            <span>{voice.sampleText || voice.auditionText}</span>
          </div>
        )}

        <div className="voice-card-actions">
          <button
            onClick={() => handlePlay(voice)}
            className="action-btn play-btn"
            disabled={isCloning}
          >
            <i className={`fas fa-${isCloning ? 'spinner fa-spin' : 'play'}`}></i>
            {isCloning ? '生成中...' : '试听'}
          </button>
          {canManageVoice && (
            <button
              onClick={() => {
                const textToClone = voice.sampleText || voice.auditionText || '';
                if (textToClone) {
                  handleReclone(voice.id, textToClone);
                } else {
                  show('请先编辑声音并设置试听文案', { type: 'warning' });
                }
              }}
              className="action-btn clone-btn"
              disabled={isCloning}
            >
              <i className={`fas fa-${isCloning ? 'spinner fa-spin' : 'magic'}`}></i>
              {isCloning ? '克隆中...' : '开始克隆'}
            </button>
          )}
          <div className="action-group">
            {/* 启用/禁用切换按钮：仅管理员可见 */}
            {isAdmin() && (
              <button
                onClick={() => handleToggleStatus(voice.id)}
                className={`action-btn icon-btn toggle-btn ${voice.status === 1 ? 'toggle-enabled' : 'toggle-disabled'}`}
                title={voice.status === 1 ? '点击禁用' : '点击启用'}
              >
                <i className={`fas fa-${voice.status === 1 ? 'toggle-on' : 'toggle-off'}`}></i>
              </button>
            )}
            {/* 编辑按钮：管理员可以编辑所有声音，普通用户只能编辑自己的声音 */}
            {canManageVoice && (
              <Link to={`/voice/add/${voice.id}`} className="action-btn icon-btn">
                <i className="fas fa-edit"></i>
              </Link>
            )}
            {/* 删除按钮：管理员可以删除所有声音，普通用户只能删除自己的声音 */}
            {canManageVoice && (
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
  };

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
