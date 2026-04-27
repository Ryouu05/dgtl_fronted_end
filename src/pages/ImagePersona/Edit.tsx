import type { ChangeEvent, FormEvent } from 'react';
import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate, useParams, Link, useSearchParams } from 'react-router-dom';
import BaseImage from '@/components/BaseImage';
import {
  createEmptyFigureVideosMap,
  fetchFigureEditViewData,
  fetchFigureTaskStatus,
  replaceFigureImage,
  updateFigure,
} from '@/services/figure.service';
import {
  FIGURE_ACTION_TYPE_CODE_MAP,
  getFigureVideoDisplayName,
} from '@/services/mappers/figure.mapper';
import type {
  FigureDetailViewData,
  FigureFormState,
  FigureVideoItem,
  FigureVideosMap,
} from '@/types/figure.types';
import { isAdmin } from '@/utils/auth';
import { ACTION_TYPE, ACTION_TYPE_LABELS, CREATE_TYPE, type ActionType } from '@/utils/constants';
import { getFullImageUrl } from '@/utils/image';
import { canPlayOnCurrentDevice, getDeviceOptimalVideoUrl } from '@/utils/videoHelper';
import { useToast } from '@/hooks/useToast';
import './Edit.scss';

const hasAllAiActionVideos = (videosMap: FigureVideosMap): boolean => (
  [ACTION_TYPE.IDLE, ACTION_TYPE.GREETING, ACTION_TYPE.EXPLAINING, ACTION_TYPE.CUSTOM]
    .every((actionType) => (videosMap[actionType] || []).length > 0)
);

export default function FigureEdit() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { show } = useToast();
  const [searchParams] = useSearchParams();
  const from = searchParams.get('from') || 'system';
  const aiPollingTimerRef = useRef<number | null>(null);

  const [pageLoading, setPageLoading] = useState(true);
  const [pageError, setPageError] = useState('');
  const [loading, setLoading] = useState(false);
  const [figureData, setFigureData] = useState<FigureDetailViewData | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [previewVideo, setPreviewVideo] = useState<FigureVideoItem | null>(null);
  const [formData, setFormData] = useState<FigureFormState>({
    name: '',
    gender: 'female',
    description: '',
    status: true,
  });
  const [videosMap, setVideosMap] = useState<FigureVideosMap>(createEmptyFigureVideosMap());

  const aiVideosReady = figureData?.createType !== CREATE_TYPE.AI || hasAllAiActionVideos(videosMap);

  const revokeVideoPreviewUrl = useCallback((url?: string | null) => {
    if (url && url.startsWith('blob:')) {
      URL.revokeObjectURL(url);
    }
  }, []);

  const getVideoPreviewSrc = useCallback((video: FigureVideoItem): string => {
    if (video.localPreviewUrl) {
      return video.localPreviewUrl;
    }

    return getFullImageUrl(getDeviceOptimalVideoUrl(video.videoUrl, video.movUrl));
  }, []);

  const getVideoPreviewState = useCallback((video: FigureVideoItem) => {
    const rawVideoUrl = video.localPreviewUrl || video.videoUrl;
    return canPlayOnCurrentDevice(rawVideoUrl, video.movUrl);
  }, []);

  const mergeVideoDrafts = useCallback(
    (nextMap: FigureVideosMap, currentMap: FigureVideosMap): FigureVideosMap => {
      const mergedMap = createEmptyFigureVideosMap();

      (Object.keys(nextMap) as ActionType[]).forEach((actionType) => {
        const currentById = new Map(currentMap[actionType].map((video) => [video.id, video]));

        mergedMap[actionType] = nextMap[actionType].map((video) => {
          const draft = currentById.get(video.id);
          if (!draft) {
            return video;
          }

          const backendUpdated =
            (!!video.videoUrl && video.videoUrl !== draft.videoUrl) ||
            (!!video.movUrl && video.movUrl !== draft.movUrl) ||
            (!!video.name && video.name !== draft.name);

          if (backendUpdated) {
            revokeVideoPreviewUrl(draft.localPreviewUrl);
          }

          return {
            ...video,
            triggerWords: draft.triggerWords ?? video.triggerWords,
            pendingFile: backendUpdated ? undefined : (draft.pendingFile ?? undefined),
            name: !backendUpdated && draft.pendingFile ? draft.name : video.name,
            isPendingCreate: backendUpdated ? false : (draft.isPendingCreate ?? false),
            localPreviewUrl: backendUpdated ? undefined : (draft.localPreviewUrl ?? undefined),
          };
        });
      });

      return mergedMap;
    },
    [revokeVideoPreviewUrl],
  );

  const loadFigureData = useCallback(async () => {
    if (!id) {
      setPageLoading(false);
      setPageError('缺少形象 ID');
      return;
    }

    try {
      setPageError('');
      const data = await fetchFigureEditViewData(id);
      setFigureData(data.figure);
      setFormData(data.formData);
      setVideosMap((prev) => mergeVideoDrafts(data.videosMap, prev));
    } catch (error) {
      console.error('加载形象数据失败:', error);
      setPageError('加载形象数据失败，请稍后重试');
      show('加载形象数据失败', { type: 'error' });
    } finally {
      setPageLoading(false);
    }
  }, [id, mergeVideoDrafts, show]);

  useEffect(() => {
    void loadFigureData();
  }, [loadFigureData]);

  useEffect(() => {
    return () => {
      const seen = new Set<string>();
      (Object.values(videosMap).flat()).forEach((video) => {
        if (!video.localPreviewUrl || seen.has(video.localPreviewUrl)) {
          return;
        }
        seen.add(video.localPreviewUrl);
        revokeVideoPreviewUrl(video.localPreviewUrl);
      });
    };
  }, [videosMap, revokeVideoPreviewUrl]);

  useEffect(() => {
    if (!id || figureData?.createType !== CREATE_TYPE.AI) {
      return;
    }

    let cancelled = false;
    let attempts = 0;
    const maxAttempts = 40;

    const syncAIGenerationResult = async () => {
      try {
        const nextStatus = await fetchFigureTaskStatus(id);
        if (cancelled) {
          return;
        }

        if (nextStatus === 2 || nextStatus === 3) {
          const data = await fetchFigureEditViewData(id);
          if (cancelled) {
            return;
          }

          setFigureData(data.figure);
          setFormData(data.formData);
          setVideosMap((prev) => mergeVideoDrafts(data.videosMap, prev));

          if (nextStatus === 3 || hasAllAiActionVideos(data.videosMap)) {
            if (aiPollingTimerRef.current !== null) {
              window.clearInterval(aiPollingTimerRef.current);
              aiPollingTimerRef.current = null;
            }
          }
          return;
        }

        const data = await fetchFigureEditViewData(id);
        if (cancelled) {
          return;
        }
        setFigureData(data.figure);
        setFormData(data.formData);
        setVideosMap((prev) => mergeVideoDrafts(data.videosMap, prev));

        if (hasAllAiActionVideos(data.videosMap) && aiPollingTimerRef.current !== null) {
          window.clearInterval(aiPollingTimerRef.current);
          aiPollingTimerRef.current = null;
        }

        attempts += 1;
        if (attempts >= maxAttempts && aiPollingTimerRef.current !== null) {
          window.clearInterval(aiPollingTimerRef.current);
          aiPollingTimerRef.current = null;
        }
      } catch (error) {
        if (!cancelled) {
          console.error('AI 形象结果自动刷新失败:', error);
        }
      }
    };

    void syncAIGenerationResult();
    aiPollingTimerRef.current = window.setInterval(() => {
      void syncAIGenerationResult();
    }, 5000);

    return () => {
      cancelled = true;
      if (aiPollingTimerRef.current !== null) {
        window.clearInterval(aiPollingTimerRef.current);
        aiPollingTimerRef.current = null;
      }
    };
  }, [figureData?.createType, id, mergeVideoDrafts]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (!id) {
      show('缺少形象 ID', { type: 'error' });
      return;
    }

    setLoading(true);
    try {
      await updateFigure(id, {
        name: formData.name,
        gender: formData.gender,
        description: formData.description,
        status: formData.status,
        videosMap,
      });

      show('保存成功', { type: 'success' });
      setTimeout(() => {
        navigate(`/avatar?tab=${from}&t=${Date.now()}`);
      }, 1500);
    } catch (error: any) {
      console.error('保存形象失败:', error);
      show(error?.message || '保存失败，请稍后重试', { type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const updateVideoTriggers = (videoId: string, triggerWords: string) => {
    setVideosMap((prev) => {
      const next = { ...prev };
      for (const actionType of Object.keys(next) as ActionType[]) {
        if (!next[actionType].some((video) => video.id === videoId)) {
          continue;
        }

        next[actionType] = next[actionType].map((video) =>
          video.id === videoId ? { ...video, triggerWords } : video,
        );
        break;
      }
      return next;
    });
  };

  const validateVideoFile = (file?: File): file is File => {
    if (!file) {
      return false;
    }
    if (!file.type.includes('webm')) {
      show('仅支持 WebM 格式', { type: 'error' });
      return false;
    }
    if (file.size > 30 * 1024 * 1024) {
      show('视频大小不能超过 30MB', { type: 'error' });
      return false;
    }
    return true;
  };

  const handleReUploadVideo = (video: FigureVideoItem, e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!validateVideoFile(file)) {
      e.target.value = '';
      return;
    }

    const localPreviewUrl = URL.createObjectURL(file);
    setVideosMap((prev) => {
      const next = { ...prev };
      for (const actionType of Object.keys(next) as ActionType[]) {
        next[actionType] = next[actionType].map((item) =>
          item.id === video.id
            ? (() => {
              revokeVideoPreviewUrl(item.localPreviewUrl);
              return {
                ...item,
                name: file.name,
                pendingFile: file,
                localPreviewUrl,
              };
            })()
            : item,
        );
      }
      return next;
    });

    show('已暂存新视频，保存修改后生效', { type: 'success' });
    e.target.value = '';
  };

  const handleUploadVideo = (actionType: ActionType, e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];

    if (!id) {
      show('缺少形象 ID', { type: 'error' });
      e.target.value = '';
      return;
    }

    if (!validateVideoFile(file)) {
      e.target.value = '';
      return;
    }

    setVideosMap((prev) => ({
      ...prev,
      [actionType]: [
        {
          id: `pending-${actionType}`,
          avatarId: id,
          actionType: FIGURE_ACTION_TYPE_CODE_MAP[actionType],
          name: file.name,
          videoUrl: '',
          movUrl: '',
          zipUrl: '',
          sort: 1,
          triggerWords: '',
          pendingFile: file,
          isPendingCreate: true,
          localPreviewUrl: URL.createObjectURL(file),
        },
      ],
    }));

    show('已暂存新视频，保存后开始上传处理', { type: 'success' });
    e.target.value = '';
  };

  const handleReUploadImage = async (file: File) => {
    if (!id) {
      show('缺少形象 ID', { type: 'error' });
      return;
    }
    if (!file.type.startsWith('image/')) {
      show('仅支持图片格式', { type: 'error' });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      show('图片大小不能超过 5MB', { type: 'error' });
      return;
    }

    setUploadingImage(true);
    try {
      const imageUrl = await replaceFigureImage(id, file, false);
      setFigureData((prev) => (prev ? { ...prev, previewUrl: imageUrl } : prev));

      if (figureData?.createType === CREATE_TYPE.AI && aiPollingTimerRef.current !== null) {
        window.clearInterval(aiPollingTimerRef.current);
        aiPollingTimerRef.current = null;
        console.log('[AI Generation] image replaced, stop polling to avoid re-triggering AI generation');
      }

      show('形象图片重新上传成功。若该形象原本为 AI 生成，图片更新后不会再次自动生成动作视频，视频需手动上传。', { type: 'success' });
    } catch (error) {
      console.error('重新上传图片失败:', error);
      show('图片上传失败', { type: 'error' });
    } finally {
      setUploadingImage(false);
    }
  };

  const handleFileSelect = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) {
      return;
    }

    if (figureData?.createType === CREATE_TYPE.AI) {
      show('AI 生成形象重新上传图片后不会再次自动生成动作视频，您需要手动上传视频文件。', { type: 'info' });
    }

    void handleReUploadImage(file);
    e.target.value = '';
  };

  if (pageLoading) {
    return (
      <div className="figure-edit-page">
        <div className="figure-edit-header">
          <Link to={`/avatar?tab=${from}`} className="back-button">
            <i className="fas fa-arrow-left"></i>
          </Link>
          <h1 className="figure-edit-title">编辑形象</h1>
        </div>
        <div className="figure-edit-content">
          <div className="edit-card" style={{ width: '100%' }}>
            <h2 className="edit-card-title">正在加载形象数据</h2>
            <div className="edit-card-body">
              <p><i className="fas fa-spinner fa-spin"></i> 请稍候，正在同步名称、描述和动作视频。</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!figureData) {
    return (
      <div className="figure-edit-page">
        <div className="figure-edit-header">
          <Link to={`/avatar?tab=${from}`} className="back-button">
            <i className="fas fa-arrow-left"></i>
          </Link>
          <h1 className="figure-edit-title">编辑形象</h1>
        </div>
        <div className="figure-edit-content">
          <div className="edit-card" style={{ width: '100%' }}>
            <h2 className="edit-card-title">暂时无法打开编辑页</h2>
            <div className="edit-card-body">
              <p>{pageError || '未获取到形象数据，请返回列表后重试。'}</p>
              <button type="button" className="btn-save" onClick={() => void loadFigureData()}>
                重新加载
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (figureData.createType === CREATE_TYPE.AI && !aiVideosReady) {
    return (
      <div className="figure-edit-page">
        <div className="figure-edit-header">
          <Link to={`/avatar?tab=${from}`} className="back-button">
            <i className="fas fa-arrow-left"></i>
          </Link>
          <h1 className="figure-edit-title">编辑形象</h1>
        </div>
        <div className="figure-edit-content">
          <div className="edit-card" style={{ width: '100%' }}>
            <h2 className="edit-card-title">AI 形象处理中</h2>
            <div className="edit-card-body">
              <p><i className="fas fa-spinner fa-spin"></i> 四条动作视频尚未全部就绪，当前暂不可编辑。</p>
              <p>页面会自动刷新，待机、打招呼、讲解、特定动作全部生成完成后会自动进入可编辑状态。</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="figure-edit-page">
      <div className="figure-edit-header">
        <Link to={`/avatar?tab=${from}`} className="back-button">
          <i className="fas fa-arrow-left"></i>
        </Link>
        <h1 className="figure-edit-title">编辑形象</h1>
      </div>

      <div className="figure-edit-content">
        <div className="figure-edit-sidebar">
          <div className="preview-card">
            <div className="preview-card-header">
              <h3 className="preview-card-title">形象预览</h3>
              {isAdmin() && (
                <label className="btn-reupload-image" title="重新上传形象图片">
                  <i className={`fas ${uploadingImage ? 'fa-spinner fa-spin' : 'fa-upload'}`}></i>
                  {uploadingImage ? '上传中...' : '重新上传'}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileSelect}
                    disabled={uploadingImage}
                    className="hidden-input"
                  />
                </label>
              )}
            </div>
            <div className="preview-image">
              {figureData.previewUrl || figureData.sourceImageUrl ? (
                <BaseImage
                  src={figureData.previewUrl || figureData.sourceImageUrl}
                  alt="形象预览"
                  className="preview-img"
                  containerClassName="preview-img-container"
                  placeholderIcon="fas fa-user preview-icon"
                />
              ) : (
                <i className="fas fa-user preview-icon"></i>
              )}
            </div>
            <div className="preview-info">
              <div className="preview-info-item">
                <span className="info-label">名称：</span>
                <span className="info-value">{formData.name || '-'}</span>
              </div>
              <div className="preview-info-item">
                <span className="info-label">状态：</span>
                <span className={`status-badge ${formData.status ? 'status-enabled' : 'status-disabled'}`}>
                  {formData.status ? '启用' : '禁用'}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="figure-edit-main">
          <form onSubmit={handleSubmit}>
            <div className="edit-card">
              <h2 className="edit-card-title">基本信息</h2>
              <div className="edit-card-body">
                <div className="form-group">
                  <label className="form-label">名称</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="form-input"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">描述</label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="form-textarea"
                    rows={3}
                  />
                </div>
              </div>
            </div>

            <div className="edit-card">
              <h2 className="edit-card-title">动作视频管理</h2>
              {figureData.createType === CREATE_TYPE.AI && (
                <div className="edit-card-hint">
                  <i className="fas fa-info-circle"></i>
                  AI 生成的形象视频仅支持预览，不支持再次生成。
                </div>
              )}
              <div className="edit-card-body">
                {[ACTION_TYPE.IDLE, ACTION_TYPE.GREETING, ACTION_TYPE.EXPLAINING, ACTION_TYPE.CUSTOM].map((actionType) => {
                  const videos = videosMap[actionType];
                  return (
                    <div key={actionType} className="action-type-group">
                      <div className="action-type-label">{ACTION_TYPE_LABELS[actionType]}</div>
                      {videos && videos.length > 0 ? (
                        videos.map((video) => (
                          <div key={video.id} className="video-item-expanded">
                            <div className="video-header">
                              <div
                                className="video-thumbnail video-thumbnail-clickable"
                                onClick={() => {
                                  const previewState = getVideoPreviewState(video);
                                  if (!previewState.canPlay) {
                                    show(
                                      previewState.reason || '当前浏览器暂不支持该视频预览，请保存后等待转码完成',
                                      { type: previewState.isTranscoding ? 'info' : 'warning' },
                                    );
                                    return;
                                  }

                                  if (video.localPreviewUrl || video.videoUrl || video.movUrl) {
                                    setPreviewVideo(video);
                                  }
                                }}
                              >
                                {video.localPreviewUrl || video.videoUrl || video.movUrl ? (() => {
                                  const previewState = getVideoPreviewState(video);

                                  if (!previewState.canPlay) {
                                    return (
                                      <div className="video-thumb-placeholder">
                                        <i className={`fas ${previewState.isTranscoding ? 'fa-spinner fa-spin' : 'fa-film'}`}></i>
                                        <span>{previewState.reason || '当前浏览器暂不支持预览'}</span>
                                      </div>
                                    );
                                  }

                                  return (
                                    <>
                                      <video
                                        src={getVideoPreviewSrc(video)}
                                        className="video-thumb-player"
                                        muted
                                        playsInline
                                        webkit-playsinline="true"
                                        preload="metadata"
                                      />
                                      <i className="fas fa-play video-icon"></i>
                                    </>
                                  );
                                })() : (
                                  <div className="video-thumb-placeholder">
                                    <i className="fas fa-film"></i>
                                    <span>待保存</span>
                                  </div>
                                )}
                              </div>
                              <div className="video-info">
                                <div className="video-name">{getFigureVideoDisplayName(video)}</div>
                              </div>
                              <span className={`video-status-badge ${video.pendingFile ? 'status-pending' : 'status-completed'}`}>
                                {video.pendingFile ? '待保存' : '已生成'}
                              </span>
                              {isAdmin() && (
                                <label className="btn-reupload-video" title="重新上传">
                                  <i className="fas fa-sync-alt"></i>
                                  重新上传
                                  <input
                                    type="file"
                                    accept="video/webm"
                                    onChange={(e) => handleReUploadVideo(video, e)}
                                    className="hidden-input"
                                  />
                                </label>
                              )}
                            </div>
                            {isAdmin() && (
                              <div className="video-trigger-section">
                                <label className="form-label">触发词</label>
                                <input
                                  type="text"
                                  className="form-input"
                                  placeholder="多个触发词请用英文逗号分隔，例如：你好,打个招呼,哈喽"
                                  value={video.triggerWords || ''}
                                  onChange={(e) => updateVideoTriggers(video.id, e.target.value)}
                                />
                                <span className="form-hint">输入触发后播放此视频的关键词，多个请用逗号分隔</span>
                              </div>
                            )}
                          </div>
                        ))
                      ) : (
                        <div className="video-item-empty">
                          <div className="empty-video-text">暂无{ACTION_TYPE_LABELS[actionType]}视频</div>
                          {isAdmin() && (
                            <label className="btn-reupload-video" title={`上传${ACTION_TYPE_LABELS[actionType]}视频`}>
                              <i className="fas fa-upload"></i>
                              上传视频
                              <input
                                type="file"
                                accept="video/webm"
                                onChange={(e) => handleUploadVideo(actionType, e)}
                                className="hidden-input"
                              />
                            </label>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
                {Object.values(videosMap).every((value) => value.length === 0) && (
                  <div className="empty-videos">暂时没有动作视频，您可以按动作类型上传</div>
                )}
              </div>
            </div>

            <div className="edit-actions">
              <button type="submit" className="btn-save" disabled={loading}>
                {loading ? (
                  <>
                    <i className="fas fa-spinner fa-spin"></i> 保存中...
                  </>
                ) : (
                  <>
                    <i className="fas fa-save"></i> 保存修改
                  </>
                )}
              </button>
              <Link to={`/avatar?tab=${from}`} className="btn-cancel">
                取消
              </Link>
            </div>
          </form>
        </div>
      </div>

      {previewVideo && (
        <div className="video-preview-backdrop" onClick={() => setPreviewVideo(null)}>
          <div className="video-preview-modal" onClick={(e) => e.stopPropagation()}>
            <div className="video-preview-header">
              <h3 className="video-preview-title">{getFigureVideoDisplayName(previewVideo)}</h3>
              <button className="video-preview-close" onClick={() => setPreviewVideo(null)}>
                <i className="fas fa-times"></i>
              </button>
            </div>
            <div className="video-preview-player">
              {getVideoPreviewState(previewVideo).canPlay ? (
                <video
                  src={getVideoPreviewSrc(previewVideo)}
                  controls
                  autoPlay
                  playsInline
                  webkit-playsinline="true"
                />
              ) : (
                <div className="video-thumb-placeholder">
                  <i className={`fas ${getVideoPreviewState(previewVideo).isTranscoding ? 'fa-spinner fa-spin' : 'fa-film'}`}></i>
                  <span>{getVideoPreviewState(previewVideo).reason || '当前浏览器暂不支持该视频预览'}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
