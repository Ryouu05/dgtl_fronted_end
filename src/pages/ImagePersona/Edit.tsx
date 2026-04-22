import type { ChangeEvent, FormEvent } from 'react';
import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate, useParams, Link, useSearchParams } from 'react-router-dom';
import BaseImage from '@/components/BaseImage';

import {
  createEmptyFigureVideosMap,
  fetchFigureEditViewData,
  fetchFigureTaskStatus,
  fetchFigureVideosMap,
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
import { getDeviceOptimalVideoUrl } from '@/utils/videoHelper';
import { useToast } from '@/hooks/useToast';
import './Edit.scss';

export default function FigureEdit() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { show } = useToast();
  const [searchParams] = useSearchParams();
  const from = searchParams.get('from') || 'system';
  const aiPollingTimerRef = useRef<number | null>(null);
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
  const [videosMap, setVideosMap] = useState<FigureVideosMap>(
    createEmptyFigureVideosMap(),
  );

  const mergeVideoDrafts = useCallback(
    (nextMap: FigureVideosMap, currentMap: FigureVideosMap): FigureVideosMap => {
      const mergedMap = createEmptyFigureVideosMap();

      (Object.keys(nextMap) as ActionType[]).forEach((actionType) => {
        const currentById = new Map(
          currentMap[actionType].map((video) => [video.id, video]),
        );

        mergedMap[actionType] = nextMap[actionType].map((video) => {
          const draft = currentById.get(video.id);
          if (!draft) {
            return video;
          }

          return {
            ...video,
            triggerWords: draft.triggerWords ?? video.triggerWords,
            pendingFile: draft.pendingFile ?? undefined,
            name: draft.pendingFile ? draft.name : video.name,
            isPendingCreate: draft.isPendingCreate ?? false,
          };
        });
      });

      return mergedMap;
    },
    [],
  );

  const loadFigureData = useCallback(async () => {
    if (!id) {
      return;
    }

    try {
      const data = await fetchFigureEditViewData(id);
      setFigureData(data.figure);
      setFormData(data.formData);
      setVideosMap((prev) => mergeVideoDrafts(data.videosMap, prev));
    } catch (error) {
      console.error('鍔犺浇褰㈣薄鏁版嵁澶辫触:', error);
      show('鍔犺浇褰㈣薄鏁版嵁澶辫触', { type: 'error' });
    }
  }, [id, mergeVideoDrafts, show]);

  const loadVideoList = useCallback(async () => {
    if (!id) {
      return;
    }

    try {
      const nextVideosMap = await fetchFigureVideosMap(id);
      setVideosMap((prev) => mergeVideoDrafts(nextVideosMap, prev));
    } catch (error) {
      console.error('鍔犺浇瑙嗛鍒楄〃澶辫触:', error);
    }
  }, [id, mergeVideoDrafts]);

  useEffect(() => {
    void loadFigureData();
  }, [loadFigureData]);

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
          if (aiPollingTimerRef.current !== null) {
            window.clearInterval(aiPollingTimerRef.current);
            aiPollingTimerRef.current = null;
          }
          return;
        }

        attempts += 1;
        if (attempts >= maxAttempts) {
          if (aiPollingTimerRef.current !== null) {
            window.clearInterval(aiPollingTimerRef.current);
            aiPollingTimerRef.current = null;
          }
        }
      } catch (error) {
        if (!cancelled) {
          console.error('AI 褰㈣薄缁撴灉鑷姩鍒锋柊澶辫触:', error);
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
      show('缂哄皯褰㈣薄 ID', { type: 'error' });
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

      show('淇濆瓨鎴愬姛', { type: 'success' });
      setTimeout(() => {
        navigate(`/avatar?tab=${from}&t=` + Date.now());
      }, 1500);
    } catch (error: any) {
      console.error('淇濆瓨褰㈣薄澶辫触:', error);
      show(error?.message || '淇濆瓨澶辫触锛岃绋嶅悗閲嶈瘯', { type: 'error' });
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

  const validateVideoFile = (file: File): boolean => {
    if (!file.type.includes('webm')) {
      show('浠呮敮鎸?WebM 鏍煎紡', { type: 'error' });
      return false;
    }

    if (file.size > 30 * 1024 * 1024) {
      show('瑙嗛澶у皬涓嶈兘瓒呰繃 30MB', { type: 'error' });
      return false;
    }

    return true;
  };

  const handleReUploadVideo = async (
    video: FigureVideoItem,
    e: ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];

    if (!validateVideoFile(file)) {
      e.target.value = '';
      return;
    }

    setVideosMap((prev) => {
      const next = { ...prev };
      for (const actionType of Object.keys(next) as ActionType[]) {
        next[actionType] = next[actionType].map((item) =>
          item.id === video.id
            ? { ...item, name: file.name, pendingFile: file }
            : item,
        );
      }

      return next;
    });

    show('宸叉殏瀛樻柊瑙嗛锛屼繚瀛樹慨鏀瑰悗鐢熸晥', { type: 'success' });
    e.target.value = '';
  };

  const handleUploadVideo = (
    actionType: ActionType,
    e: ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];

    if (!id) {
      show('缂哄皯褰㈣薄 ID', { type: 'error' });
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
        },
      ],
    }));

    show('\u5df2\u6682\u5b58\u65b0\u89c6\u9891\uff0c\u4fdd\u5b58\u540e\u5f00\u59cb\u4e0a\u4f20\u5904\u7406', { type: 'success' });
    e.target.value = '';
  };

  const handleReUploadImage = async (file: File) => {
    if (!id) {
      show('缂哄皯褰㈣薄 ID', { type: 'error' });
      return;
    }

    if (!file.type.startsWith('image/')) {
      show('\u4ec5\u652f\u6301\u56fe\u7247\u683c\u5f0f', { type: 'error' });
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      show('鍥剧墖澶у皬涓嶈兘瓒呰繃 5MB', { type: 'error' });
      return;
    }

    setUploadingImage(true);

    try {
      const imageUrl = await replaceFigureImage(id, file, false);

      setFigureData((prev) => (
        prev
          ? { ...prev, previewUrl: imageUrl }
          : prev
      ));

      // 瀵逛簬AI鐢熸垚鐨勫舰璞★紝閲嶆柊涓婁紶鍥剧墖鍚庡仠姝㈣疆璇㈢敓鎴愮姸鎬侊紝闃叉閲嶆柊瑙﹀彂鐢熸垚浠诲姟
      if (figureData?.createType === CREATE_TYPE.AI && aiPollingTimerRef.current !== null) {
        window.clearInterval(aiPollingTimerRef.current);
        aiPollingTimerRef.current = null;
        console.log('[AI Generation] 鍥剧墖閲嶆柊涓婁紶鍚庡凡鍋滄鐢熸垚鐘舵€佽疆璇紝闃叉閲嶆柊瑙﹀彂AI鐢熸垚浠诲姟');
      }

      show('\u5f62\u8c61\u56fe\u7247\u91cd\u65b0\u4e0a\u4f20\u6210\u529f\uff0c\u0041\u0049\u751f\u6210\u5f62\u8c61\u7684\u56fe\u7247\u5df2\u66f4\u65b0\u3002\u6ce8\u610f\uff1a\u91cd\u65b0\u4e0a\u4f20\u56fe\u7247\u540e\u4e0d\u4f1a\u518d\u89e6\u53d1\u0041\u0049\u751f\u6210\u4efb\u52a1\uff0c\u89c6\u9891\u9700\u8981\u624b\u52a8\u4e0a\u4f20', { type: 'success' });
    } catch (error) {
      console.error('閲嶆柊涓婁紶鍥剧墖澶辫触:', error);
      show('鍥剧墖涓婁紶澶辫触', { type: 'error' });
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
      show('\u0041\u0049\u751f\u6210\u5f62\u8c61\u91cd\u65b0\u4e0a\u4f20\u56fe\u7247\u540e\u4e0d\u4f1a\u518d\u6b21\u89e6\u53d1\u751f\u6210\u4efb\u52a1\uff0c\u60a8\u9700\u8981\u624b\u52a8\u4e0a\u4f20\u89c6\u9891\u6587\u4ef6', { type: 'info' });
    }

    void handleReUploadImage(file);
    e.target.value = '';
  };
  return (
    <div className="figure-edit-page">
      {/* 椤甸潰鏍囬 */}
      <div className="figure-edit-header">
        <Link to={`/avatar?tab=${from}`} className="back-button">
          <i className="fas fa-arrow-left"></i>
        </Link>
        <h1 className="figure-edit-title">缂栬緫褰㈣薄</h1>
      </div>

      <div className="figure-edit-content">
        {/* 宸︿晶棰勮 */}
        <div className="figure-edit-sidebar">
          <div className="preview-card">
            <div className="preview-card-header">
              <h3 className="preview-card-title">褰㈣薄棰勮</h3>
              {/* 鎵€鏈夊舰璞￠兘鍙互閲嶆柊涓婁紶鍥剧墖 - 浠呯鐞嗗憳鍙 */}
              {isAdmin() && (
                <label className="btn-reupload-image" title="閲嶆柊涓婁紶褰㈣薄鍥剧墖">
                  <i className={`fas ${uploadingImage ? 'fa-spinner fa-spin' : 'fa-upload'}`}></i>
                  {uploadingImage ? '涓婁紶涓?..' : '閲嶆柊涓婁紶'}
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
              {figureData?.previewUrl || figureData?.sourceImageUrl ? (
                <BaseImage
                  src={figureData.previewUrl || figureData.sourceImageUrl}
                  alt="褰㈣薄棰勮"
                  className="preview-img"
                  containerClassName="preview-img-container"
                  placeholderIcon="fas fa-user preview-icon"
                />
              ) : (
                <i className="fas fa-user preview-icon"></i>
              )}
              {!figureData?.previewUrl && !figureData?.sourceImageUrl && <i className="fas fa-user preview-icon"></i>}
            </div>
            <div className="preview-info">
              <div className="preview-info-item">
                <span className="info-label">{'\u540d\u79f0\uff1a'}</span>
                <span className="info-value">{formData.name}</span>
              </div>
              <div className="preview-info-item">
                <span className="info-label">鐘舵€侊細</span>
                <span className={`status-badge ${formData.status ? 'status-enabled' : 'status-disabled'}`}>
                  {formData.status ? '鍚敤' : '绂佺敤'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* 鍙充晶缂栬緫 */}
        <div className="figure-edit-main">
          <form onSubmit={handleSubmit}>
            {/* 鍩烘湰淇℃伅 */}
            <div className="edit-card">
              <h2 className="edit-card-title">鍩烘湰淇℃伅</h2>
              <div className="edit-card-body">
                <div className="form-group">
                  <label className="form-label">鍚嶇О</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="form-input"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">鎻忚堪</label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="form-textarea"
                    rows={3}
                  />
                </div>
              </div>
            </div>

            {/* 鍔ㄤ綔瑙嗛绠＄悊 */}
            <div className="edit-card">
              <h2 className="edit-card-title">鍔ㄤ綔瑙嗛绠＄悊</h2>
              {figureData?.createType === CREATE_TYPE.AI && (
                <div className="edit-card-hint">
                  <i className="fas fa-info-circle"></i>
                  AI鐢熸垚褰㈣薄鐨勮棰戝彧鑳介€氳繃鏈湴涓婁紶淇敼锛屼笉鏀寔閲嶆柊AI鐢熸垚銆傛偍鍙互淇敼瑙﹀彂璇嶏紝鎴栭噸鏂颁笂浼犳柊鐨勮棰戞枃浠躲€?
                </div>
              )}
              <div className="edit-card-body">
                {[ACTION_TYPE.IDLE, ACTION_TYPE.GREETING, ACTION_TYPE.EXPLAINING, ACTION_TYPE.CUSTOM].map(actionType => {
                  const videos = videosMap[actionType];
                  return (
                    <div key={actionType} className="action-type-group">
                      <div className="action-type-label">{ACTION_TYPE_LABELS[actionType]}</div>
                      {videos && videos.length > 0 ? (
                        videos.map(video => (
                          <div key={video.id} className="video-item-expanded">
                            <div className="video-header">
                              <div
                                className="video-thumbnail video-thumbnail-clickable"
                                onClick={() => {
                                  if (video.videoUrl || video.movUrl) {
                                    setPreviewVideo(video);
                                  }
                                }}
                              >
                                {video.videoUrl || video.movUrl ? (
                                  <>
                                    <video
                                      src={getFullImageUrl(getDeviceOptimalVideoUrl(video.videoUrl, video.movUrl))}
                                      className="video-thumb-player"
                                      muted
                                      playsInline
                                      webkit-playsinline="true"
                                      preload="metadata"
                                    />
                                    <i className="fas fa-play video-icon"></i>
                                  </>
                                ) : (
                                  <div className="video-thumb-placeholder">
                                    <i className="fas fa-film"></i>
                                    <span>{'\u5f85\u4fdd\u5b58'}</span>
                                  </div>
                                )}
                              </div>
                              <div className="video-info">
                                <div className="video-name">{getFigureVideoDisplayName(video)}</div>
                              </div>
                              <span className={`video-status-badge ${video.pendingFile ? 'status-pending' : 'status-completed'}`}>
                                {video.pendingFile ? '\u5f85\u4fdd\u5b58' : '\u5df2\u751f\u6210'}
                              </span>
                              <label className="btn-reupload-video" title="閲嶆柊涓婁紶">
                                <i className="fas fa-sync-alt"></i>
                                閲嶆柊涓婁紶
                                <input
                                  type="file"
                                  accept="video/webm"
                                  onChange={(e) => handleReUploadVideo(video, e)}
                                  className="hidden-input"
                                />
                              </label>
                            </div>
                            <div className="video-trigger-section">
                              <label className="form-label">{'\u89e6\u53d1\u8bcd'}</label>
                              <input
                                type="text"
                                className="form-input"
                                placeholder="澶氫釜瑙﹀彂璇嶇敤閫楀彿鍒嗛殧锛屼緥濡傦細浣犲ソ,鎵撲釜鎷涘懠,鍝堝柦"
                                value={video.triggerWords || ''}
                                onChange={(e) => updateVideoTriggers(video.id, e.target.value)}
                              />
                              <span className="form-hint">杈撳叆瑙﹀彂鍚庢挱鏀炬瑙嗛鐨勫叧閿瘝锛屽涓敤閫楀彿鍒嗛殧</span>
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="video-item-empty">
                          <div className="empty-video-text">鏆傛棤{ACTION_TYPE_LABELS[actionType]}瑙嗛</div>
                          <label
                            className="btn-reupload-video"
                            title={`涓婁紶${ACTION_TYPE_LABELS[actionType]}瑙嗛`}
                          >
                            <i className="fas fa-upload"></i>
                            涓婁紶瑙嗛
                            <input
                              type="file"
                              accept="video/webm"
                              onChange={(e) => handleUploadVideo(actionType, e)}
                              className="hidden-input"
                            />
                          </label>
                        </div>
                      )}
                    </div>
                  );
                })}
                {Object.values(videosMap).every(v => v.length === 0) && (
                  <div className="empty-videos">{'\u6682\u65e0\u52a8\u4f5c\u89c6\u9891\uff0c\u60a8\u53ef\u4ee5\u6309\u52a8\u4f5c\u7c7b\u578b\u4e0a\u4f20'}</div>
                )}
              </div>
            </div>

            {/* 鎿嶄綔鎸夐挳 */}
            <div className="edit-actions">
              <button type="submit" className="btn-save" disabled={loading}>
                {loading ? (
                  <>
                    <i className="fas fa-spinner fa-spin"></i> 淇濆瓨涓?..
                  </>
                ) : (
                  <>
                    <i className="fas fa-save"></i> 淇濆瓨淇敼
                  </>
                )}
              </button>
              <Link to={`/avatar?tab=${from}`} className="btn-cancel">
                鍙栨秷
              </Link>
            </div>
          </form>
        </div>
      </div>
      {/* 瑙嗛棰勮寮圭獥 */}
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
              <video
                src={getFullImageUrl(getDeviceOptimalVideoUrl(previewVideo.videoUrl, previewVideo.movUrl))}
                controls
                autoPlay
                playsInline
                webkit-playsinline="true"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}


