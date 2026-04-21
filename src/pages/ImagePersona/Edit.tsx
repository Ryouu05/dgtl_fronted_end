import type { ChangeEvent, FormEvent } from 'react';
import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import BaseImage from '@/components/BaseImage';

import {
  createEmptyFigureVideosMap,
  fetchFigureEditViewData,
  fetchFigureVideosMap,
  replaceFigureImage,
  updateFigure,
  uploadFigureActionVideo,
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
  const [loading, setLoading] = useState(false);
  const [figureData, setFigureData] = useState<FigureDetailViewData | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [removeBackground, setRemoveBackground] = useState(false);
  const [showReuploadModal, setShowReuploadModal] = useState(false);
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

  const loadFigureData = useCallback(async () => {
    if (!id) {
      return;
    }

    try {
      const data = await fetchFigureEditViewData(id);
      setFigureData(data.figure);
      setFormData(data.formData);
      setVideosMap(data.videosMap);
    } catch (error) {
      console.error('加载形象数据失败:', error);
      show('加载形象数据失败', { type: 'error' });
    }
  }, [id, show]);

  const loadVideoList = useCallback(async () => {
    if (!id) {
      return;
    }

    try {
      const nextVideosMap = await fetchFigureVideosMap(id);
      setVideosMap(nextVideosMap);
    } catch (error) {
      console.error('加载视频列表失败:', error);
    }
  }, [id]);

  useEffect(() => {
    void loadFigureData();
  }, [loadFigureData]);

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
        navigate('/avatar');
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

  const uploadVideoFile = async (
    file: File,
    actionType: ActionType,
    sort = 1,
  ): Promise<boolean> => {
    if (!id) {
      show('缺少形象 ID', { type: 'error' });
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

    try {
      await uploadFigureActionVideo(
        id,
        FIGURE_ACTION_TYPE_CODE_MAP[actionType],
        file,
        sort,
      );
      await loadVideoList();
      return true;
    } catch (error) {
      console.error('上传视频失败:', error);
      show('视频上传失败', { type: 'error' });
      return false;
    }
  };

  const handleReUploadVideo = async (
    video: FigureVideoItem,
    e: ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    if (!file) {
      return;
    }

    if (!file.type.includes('webm')) {
      show('仅支持 WebM 格式', { type: 'error' });
      e.target.value = '';
      return;
    }

    if (file.size > 30 * 1024 * 1024) {
      show('视频大小不能超过 30MB', { type: 'error' });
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

    show('已暂存新视频，保存修改后生效', { type: 'success' });
    e.target.value = '';
  };

  const handleUploadVideo = async (
    actionType: ActionType,
    e: ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    if (!file) {
      return;
    }

    const success = await uploadVideoFile(file, actionType, 1);
    if (success) {
      show('视频上传成功', { type: 'success' });
    }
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
    setShowReuploadModal(false);

    try {
      const imageUrl = await replaceFigureImage(id, file, removeBackground);

      setFigureData((prev) => (
        prev
          ? { ...prev, previewUrl: imageUrl }
          : prev
      ));

      show('形象图片重新上传成功', { type: 'success' });
    } catch (error) {
      console.error('重新上传图片失败:', error);
      show('图片上传失败', { type: 'error' });
    } finally {
      setUploadingImage(false);
      setRemoveBackground(false);
    }
  };

  const handleFileSelect = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) {
      return;
    }

    setShowReuploadModal(true);
    (e.target as HTMLInputElement & { tempFile?: File }).tempFile = file;
  };

  const confirmReupload = () => {
    const input = document.querySelector(
      '.btn-reupload-image input[type="file"]',
    ) as (HTMLInputElement & { tempFile?: File }) | null;

    const file = input?.tempFile;
    if (!file) {
      return;
    }

    void handleReUploadImage(file);
    input.value = '';
    input.tempFile = undefined;
  };

  return (
    <div className="figure-edit-page">
      {/* 页面标题 */}
      <div className="figure-edit-header">
        <Link to="/avatar" className="back-button">
          <i className="fas fa-arrow-left"></i>
        </Link>
        <h1 className="figure-edit-title">编辑形象</h1>
      </div>

      <div className="figure-edit-content">
        {/* 左侧预览 */}
        <div className="figure-edit-sidebar">
          <div className="preview-card">
            <div className="preview-card-header">
              <h3 className="preview-card-title">形象预览</h3>
              {/* AI生成方式的形象显示重新上传按钮 - 仅管理员可见 */}
              {isAdmin() && figureData?.createType === CREATE_TYPE.AI && (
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
              {figureData?.previewUrl ? (
                <BaseImage
                  src={figureData.previewUrl}
                  alt="形象预览"
                  className="preview-img"
                  containerClassName="preview-img-container"
                  placeholderIcon="fas fa-user preview-icon"
                />
              ) : (
                <i className="fas fa-user preview-icon"></i>
              )}
              {!figureData?.previewUrl && <i className="fas fa-user preview-icon"></i>}
            </div>
            <div className="preview-info">
              <div className="preview-info-item">
                <span className="info-label">名称：</span>
                <span className="info-value">{formData.name}</span>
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

        {/* 右侧编辑 */}
        <div className="figure-edit-main">
          <form onSubmit={handleSubmit}>
            {/* 基本信息 */}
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

            {/* 动作视频管理 */}
            <div className="edit-card">
              <h2 className="edit-card-title">动作视频管理</h2>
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
                              <div className="video-thumbnail video-thumbnail-clickable" onClick={() => setPreviewVideo(video)}>
                                <video
                                  src={getFullImageUrl(getDeviceOptimalVideoUrl(video.videoUrl, video.movUrl))}
                                  className="video-thumb-player"
                                  muted
                                  playsInline
                                  webkit-playsinline="true"
                                  preload="metadata"
                                />
                                <i className="fas fa-play video-icon"></i>
                              </div>
                              <div className="video-info">
                                <div className="video-name">{getFigureVideoDisplayName(video)}</div>
                              </div>
                              <span className="video-status-badge status-completed">已生成</span>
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
                            </div>
                            <div className="video-trigger-section">
                              <label className="form-label">触发词</label>
                              <input
                                type="text"
                                className="form-input"
                                placeholder="多个触发词用逗号分隔，如：你好,打个招呼,哈喽"
                                value={video.triggerWords || ''}
                                onChange={(e) => updateVideoTriggers(video.id, e.target.value)}
                              />
                              <span className="form-hint">输入触发后播放此视频的关键词，多个用逗号分隔</span>
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="video-item-empty">
                          <div className="empty-video-text">暂无{ACTION_TYPE_LABELS[actionType]}视频</div>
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
                        </div>
                      )}
                    </div>
                  );
                })}
                {Object.values(videosMap).every(v => v.length === 0) && (
                  <div className="empty-videos">暂无动作视频，您可以按动作类型上传</div>
                )}
              </div>
            </div>

            {/* 操作按钮 */}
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
              <Link to="/avatar" className="btn-cancel">
                取消
              </Link>
            </div>
          </form>
        </div>
      </div>

      {/* 重新上传弹窗 */}
      {showReuploadModal && (
        <div className="modal-backdrop" onClick={() => setShowReuploadModal(false)}>
          <div className="modal-box reupload-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">重新上传形象图片</h3>
              <button onClick={() => setShowReuploadModal(false)} className="modal-close">
                <i className="fas fa-times"></i>
              </button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">去除背景</label>
                <div className="remove-background-options">
                  <label className={`radio-option ${!removeBackground ? 'active' : ''}`}>
                    <input
                      type="radio"
                      name="removeBackground"
                      checked={!removeBackground}
                      onChange={() => setRemoveBackground(false)}
                    />
                    <span className="radio-label">否</span>
                    <span className="radio-desc">数字人使用原图背景，更换背景功能受限</span>
                  </label>
                  <label className={`radio-option ${removeBackground ? 'active' : ''}`}>
                    <input
                      type="radio"
                      name="removeBackground"
                      checked={removeBackground}
                      onChange={() => setRemoveBackground(true)}
                    />
                    <span className="radio-label">是</span>
                    <span className="radio-desc">去除背景后，配置数字人时可更换背景</span>
                  </label>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button onClick={() => setShowReuploadModal(false)} className="btn-cancel">
                取消
              </button>
              <button onClick={confirmReupload} className="btn-primary" disabled={uploadingImage}>
                {uploadingImage ? (
                  <>
                    <i className="fas fa-spinner fa-spin"></i> 上传中...
                  </>
                ) : (
                  <>
                    <i className="fas fa-upload"></i> 确认上传
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 视频预览弹窗 */}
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
