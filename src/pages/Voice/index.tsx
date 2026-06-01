import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import FormSelect from '@/components/FormSelect';
import Confirm from '@/components/Confirm';
import EmptyState from '@/components/EmptyState';
import BaseImage from '@/components/BaseImage';
import Pagination from '@/components/Pagination';
import '@/components/Pagination/index.scss';
import {
  deleteVoice,
  fetchPlayableVoiceUrl,
  fetchVoiceCloneTaskStatus,
  fetchVoiceListViewData,
  fetchVoicePreviewBlob,
  startVoiceReclone,
  toggleVoiceEnabled,
} from '@/services/voice.service';
import type { VoiceListItem, VoiceTab } from '@/types/voice.types';
import { useToast } from '@/hooks/useToast';
import { isAdmin } from '@/utils/auth';
import { canManageResource } from '@/utils/resourcePermission';
import './Voice.scss';

type VoiceModalState = VoiceListItem & { audioUrl?: string };

export default function VoiceList() {
  const { show } = useToast();
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = (searchParams.get('tab') as VoiceTab) || 'system';
  const [currentTab, setCurrentTab] = useState<VoiceTab>(initialTab);
  const [searchKeyword, setSearchKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize] = useState(15);
  const [total, setTotal] = useState(0);
  const [showAudioModal, setShowAudioModal] = useState(false);
  const [selectedVoice, setSelectedVoice] = useState<VoiceModalState | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteVoiceId, setDeleteVoiceId] = useState<string | null>(null);
  const [voiceData, setVoiceData] = useState<VoiceListItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [cloningVoices, setCloningVoices] = useState<Set<string>>(new Set()); // 正在克隆的声音ID集合
  const pollingIds = useRef<Set<string>>(new Set()); // 已启动轮询的ID，防止重复

  // 监听URL参数变化
  useEffect(() => {
    const tabParam = searchParams.get('tab') as VoiceTab;
    if (tabParam && (tabParam === 'system' || tabParam === 'mine')) {
      setCurrentTab(tabParam);
    }
  }, [searchParams]);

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
    void fetchVoices(currentTab);
  }, [currentTab, currentPage, pageSize, searchKeyword, statusFilter]);

  useEffect(() => {
    if (!showAudioModal || !selectedVoice?.audioUrl || !audioRef.current) {
      return;
    }

    const audio = audioRef.current;
    audio.load();
    void audio.play().catch((error) => {
      console.error('弹窗音频自动播放失败:', error);
    });
  }, [showAudioModal, selectedVoice?.audioUrl]);

  const fetchVoices = async (tab: VoiceTab = currentTab) => {
    setLoading(true);
    try {
      const data = await fetchVoiceListViewData(tab, {
        page: currentPage,
        pageSize,
        keyword: searchKeyword,
        status: statusFilter,
      });
      setVoiceData(data.items);
      setTotal(data.total);
      // 对所有克隆中或等待中的声音自动启动轮询
      data.items.filter(v => v.taskStatus === 0 || v.taskStatus === 1).forEach(v => {
        if (!pollingIds.current.has(v.id)) {
          pollCloneStatus(v.id);
        }
      });
    } catch (error) {
      console.error('获取声音列表失败:', error);
      show('获取声音列表失败，请重试', { type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handlePlay = async (voice: VoiceListItem) => {
    try {
      // 如果正在克隆中，提示用户等待
      if (voice.taskStatus === 1) {
        show('声音克隆中，请稍后再试', { type: 'info' });
        return;
      }

      // 如果克隆失败，提示用户
      if (voice.taskStatus === 3) {
        show('声音克隆失败，无法试听', { type: 'error' });
        return;
      }

      // 检查是否需要重新克隆：
      // 1. 克隆已完成（taskStatus === 2）
      // 2. 试听文本已变化（sampleText !== auditionText）
      const needsReclone = voice.taskStatus === 2 &&
                            voice.sampleText &&
                            voice.auditionText &&
                            voice.sampleText !== voice.auditionText;

      if (needsReclone) {
        show('试听文案已变化，正在重新克隆...', { type: 'info' });
        await handleReclone(voice.id, voice.sampleText);
        // 等待克隆完成后再播放
        await waitForCloneComplete(voice.id, () => {
          void playVoiceAudio(voice);
        });
      } else {
        // 直接播放试听音频（优先播放已保存的克隆音频）
        await playVoiceAudio(voice);
      }
    } catch (error) {
      console.error('试听异常:', error);
      show('试听失败，请重试', { type: 'error' });
    }
  };

  // 播放声音音频
  const playVoiceAudio = async (voice: VoiceListItem) => {
    try {
      // 如果克隆已完成，先尝试播放已保存的克隆音频
      if (voice.taskStatus === 2) {
        const audioUrl = await fetchPlayableVoiceUrl(voice.id);

        if (audioUrl) {
          setSelectedVoice({
            ...voice,
            audioUrl,
          });
          setShowAudioModal(true);
          return;
        }
      }

      // 如果没有已保存的克隆音频，生成并播放预览
      const previewText = voice.sampleText || voice.auditionText || '';
      if (previewText) {
        await generateAndPlayPreview(voice);
        return;
      }

      // 如果没有预览文本，尝试播放原始音频
      const audioUrl = await fetchPlayableVoiceUrl(voice.id);

      if (audioUrl) {
        setSelectedVoice({
          ...voice,
          audioUrl,
        });
        setShowAudioModal(true);
      } else {
        show('试听失败：未返回音频地址', { type: 'error' });
      }
    } catch (error) {
      console.error('播放音频异常:', error);
      show('播放失败，请重试', { type: 'error' });
    }
  };

  // 生成并播放预览音频
  const generateAndPlayPreview = async (voice: VoiceListItem) => {
    try {
      const blob = await fetchVoicePreviewBlob({
        voiceId: voice.id,
        text: voice.sampleText || voice.auditionText || '',
        speed: 1.0,
        pitch: 1.0,
      });

      const audioUrl = URL.createObjectURL(blob);
      setSelectedVoice({
        ...voice,
        audioUrl,
      });
      setShowAudioModal(true);
    } catch (error) {
      console.error('生成预览音频失败:', error);
      show('音频生成失败，请重试', { type: 'error' });
    }
  };

  // 重新克隆声音
  const handleReclone = async (voiceId: string, sampleText: string) => {
    try {
      setCloningVoices(prev => new Set([...prev, voiceId]));

      await startVoiceReclone(voiceId, sampleText);
      show('重新克隆任务已启动', { type: 'success' });

      // 更新本地状态
      setVoiceData(prev => prev.map(v =>
        v.id === voiceId ? { ...v, taskStatus: 1, auditionText: sampleText } : v
      ));

      // 启动轮询检查任务状态
      pollCloneStatus(voiceId);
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
    pollingIds.current.add(voiceId);
    const interval = setInterval(async () => {
      try {
        const taskStatus = await fetchVoiceCloneTaskStatus({ id: voiceId });
        setVoiceData(prev => prev.map(v =>
          v.id === voiceId ? { ...v, taskStatus } : v
        ));

        // 任务完成或失败时停止轮询
        if (taskStatus === 2 || taskStatus === 3) {
          clearInterval(interval);
          pollingIds.current.delete(voiceId);
          // 刷新列表数据以获取最新的 auditionText
          await fetchVoices();

          if (taskStatus === 2) {
            show('声音克隆完成', { type: 'success' });
          } else {
            show('声音克隆失败，请重试', { type: 'error' });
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
    await new Promise<void>((resolve) => {
      const interval = setInterval(async () => {
        try {
          const taskStatus = await fetchVoiceCloneTaskStatus({ id: voiceId });
          setVoiceData(prev => prev.map(v =>
            v.id === voiceId ? { ...v, taskStatus } : v
          ));

          if (taskStatus === 2) {
            clearInterval(interval);
            // 刷新列表数据以获取最新的 auditionText
            await fetchVoices();
            callback();
            resolve();
          } else if (taskStatus === 3) {
            clearInterval(interval);
            show('声音克隆失败，无法试听', { type: 'error' });
            resolve();
          }
        } catch (error) {
          console.error('检查任务状态失败:', error);
        }
      }, 3000);

      setTimeout(() => {
        clearInterval(interval);
        resolve();
      }, 300000);
    });
  };

  const handleDelete = (id: string) => {
    setDeleteVoiceId(id);
    setShowDeleteModal(true);
  };

  const closeAudioModal = () => {
    if (selectedVoice?.audioUrl?.startsWith('blob:')) {
      URL.revokeObjectURL(selectedVoice.audioUrl);
    }

    setShowAudioModal(false);
    setSelectedVoice(null);
  };

  const confirmDelete = async () => {
    if (!deleteVoiceId) return;
    try {
      await deleteVoice(deleteVoiceId);
      setShowDeleteModal(false);
      setDeleteVoiceId(null);
      await fetchVoices();
    } catch (error) {
      console.error('删除失败:', error);
    }
  };

  const handleToggleStatus = async (id: string) => {
    try {
      const voice = voiceData.find(v => v.id === id);
      if (!voice) return;

      const newStatus = await toggleVoiceEnabled(id, voice.status);
      setVoiceData(prev => prev.map(v =>
        v.id === id ? { ...v, status: newStatus } : v
      ));
    } catch (error) {
      console.error('切换状态失败:', error);
      show('操作失败', { type: 'error' });
    }
  };

  const renderVoiceCard = (voice: VoiceListItem) => {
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
            {cloneStatusText && voice.taskStatus === 2 && (
              <span className="voice-clone-badge clone-success">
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
              <Link to={`/voice/add/${voice.id}?from=${currentTab}`} className="action-btn icon-btn">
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
          onClick={() => { 
            setCurrentTab('system'); 
            setCurrentPage(1);
            setSearchParams({ tab: 'system' });
          }}
        >
          {tabLabels.system}
        </button>
        <button
          className={`tab-button ${currentTab === 'mine' ? 'active' : ''}`}
          onClick={() => { 
            setCurrentTab('mine'); 
            setCurrentPage(1);
            setSearchParams({ tab: 'mine' });
          }}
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
        <FormSelect
          value={statusFilter}
          onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(1); }}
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
          voiceData.map(renderVoiceCard)
        ) : (
          <EmptyState
            icon="microphone"
            text="暂无声音数据"
            hint='点击右上角"新增声音"按钮创建第一个声音'
          />
        )}
      </div>

      {/* 分页组件 */}
      {!loading && voiceData.length > 0 && (
        <div className="pagination-wrapper">
          <Pagination
            current={currentPage}
            total={total}
            pageSize={pageSize}
            onChange={setCurrentPage}
          />
        </div>
      )}

      {/* 试听弹窗 */}
      {showAudioModal && selectedVoice && (
        <div className="modal-backdrop" onClick={closeAudioModal}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">试听：{selectedVoice.name}</h3>
              <button onClick={closeAudioModal} className="modal-close">
                <i className="fas fa-times"></i>
              </button>
            </div>
            <div className="modal-body">
              {selectedVoice.audioUrl ? (
                <div className="audio-player-wrapper">
                  <audio
                    key={selectedVoice.audioUrl}
                    ref={audioRef}
                    src={selectedVoice.audioUrl}
                    controls
                    autoPlay
                    preload="auto"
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
