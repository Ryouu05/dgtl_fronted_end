import type { FormEvent } from 'react';
import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import BaseImage from '@/components/BaseImage';
import { GetFigure, GetFigureVideoList, UpdateFigure, UploadFigureImage, UploadFigureVideo } from '@/api/figure';
import { isAdmin } from '@/utils/auth';
import { ACTION_TYPE, ACTION_TYPE_LABELS, type ActionType } from '@/utils/constants';
import { getFullImageUrl } from '@/utils/image';
import { useToast } from '@/hooks/useToast';
import './Edit.scss';

// 后端视频数据结构
interface AvatarVideo {
  id: string;
  avatarId: string;
  actionType: number;
  name: string;
  videoUrl: string;
  movUrl?: string;
  sort: number;
  triggerWords?: string;
  pendingFile?: File | null;
}

const getVideoDisplayName = (video: AvatarVideo) => {
  if (video.name?.trim()) return video.name;
  const raw = video.videoUrl || video.movUrl || '';
  const segments = raw.split('/');
  return segments[segments.length - 1] || '未命名视频';
};

// 后端动作类型数字 -> 前端 ActionType 字符串 映射
const ACTION_TYPE_NUMBER_MAP: Record<number, ActionType> = {
  1: ACTION_TYPE.IDLE,
  2: ACTION_TYPE.GREETING,
  3: ACTION_TYPE.EXPLAINING,
  4: ACTION_TYPE.CUSTOM,
};

// 前端 ActionType 字符串 -> 后端动作类型数字 映射
const ACTION_TYPE_CODE_MAP: Record<ActionType, number> = {
  [ACTION_TYPE.IDLE]: 1,
  [ACTION_TYPE.GREETING]: 2,
  [ACTION_TYPE.EXPLAINING]: 3,
  [ACTION_TYPE.CUSTOM]: 4,
};

interface Figure {
  id: string;
  name: string;
  gender: string | number;
  description: string;
  status: number; // 1=启用, 2=禁用
  previewUrl?: string;
  createType?: 'ai' | 'upload'; // 创建方式
}

export default function FigureEdit() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { show } = useToast();
  const [loading, setLoading] = useState(false);

  const [figureData, setFigureData] = useState<Figure | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [removeBackground, setRemoveBackground] = useState(false); // 是否去除背景
  const [showReuploadModal, setShowReuploadModal] = useState(false); // 是否显示重新上传弹窗
  const [previewVideo, setPreviewVideo] = useState<AvatarVideo | null>(null); // 当前预览的视频

  const [formData, setFormData] = useState({
    name: '',
    gender: 'female',
    description: '',
    status: true,
  });

  // 按动作类型分组的视频列表
  const [videosMap, setVideosMap] = useState<Record<ActionType, AvatarVideo[]>>({
    [ACTION_TYPE.IDLE]: [],
    [ACTION_TYPE.GREETING]: [],
    [ACTION_TYPE.EXPLAINING]: [],
    [ACTION_TYPE.CUSTOM]: [],
  });

  const loadFigureData = useCallback(async () => {
    if (!id) return;
    try {
      console.log('开始加载形象数据，ID:', id);
      const res = await GetFigure({ id }) as any;
      console.log('形象数据响应:', res);

      if (res?.code === 200 && res?.result) {
        const data = res.result;
        console.log('后端返回的原始数据:', data);
        console.log('gender字段值:', data.gender, '类型:', typeof data.gender);
        setFigureData({
          ...data,
          createType: data.createType || 'ai' // 默认为AI生成方式
        });
        // 处理gender字段：可能是数字(1/2)、字符串("男"/"女")或字符串数字("1"/"2")
        const genderValue = data.gender;
        let isMale = false;
        if (typeof genderValue === 'number') {
          isMale = genderValue === 1;
        } else if (typeof genderValue === 'string') {
          isMale = genderValue === '1' || genderValue === '男';
        }
        console.log('解析后的性别:', isMale ? '男' : '女');
        setFormData({
          name: data.name || '',
          gender: isMale ? 'male' : 'female',
          description: data.description || '',
          status: data.status === 1,
        });
      } else {
        show('加载形象数据失败', { type: 'error' });
      }
    } catch (error) {
      console.error('加载形象数据失败:', error);
      show('加载形象数据失败', { type: 'error' });
    }
  }, [id]);

  // 加载视频列表
  const loadVideoList = useCallback(async () => {
    if (!id) return;
    try {
      const res = await GetFigureVideoList({ avatarId: id }) as any;
      if (res?.code === 200 && Array.isArray(res.result)) {
        const map: Record<ActionType, AvatarVideo[]> = {
          [ACTION_TYPE.IDLE]: [],
          [ACTION_TYPE.GREETING]: [],
          [ACTION_TYPE.EXPLAINING]: [],
          [ACTION_TYPE.CUSTOM]: [],
        };
        for (const video of res.result) {
          const type = ACTION_TYPE_NUMBER_MAP[video.actionType];
          if (type) {
            map[type].push({
              ...video,
              triggerWords: video.triggerWords || video.triggers || '',
            });
          }
        }
        setVideosMap(map);
      }
    } catch (error) {
      console.error('加载视频列表失败:', error);
    }
  }, [id]);

  useEffect(() => {
    loadFigureData();
    loadVideoList();
  }, [loadFigureData, loadVideoList]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (!id) {
      show('????ID', { type: 'error' });
      return;
    }

    setLoading(true);

    try {
      console.log('????????...');
      console.log('????:', formData);

      const payload = {
        id,
        name: formData.name,
        gender: formData.gender === 'male' ? 1 : 2,
        sex: formData.gender === 'male' ? 1 : 2,
        genderStr: formData.gender === 'male' ? '?' : '?',
        sexStr: formData.gender === 'male' ? '?' : '?',
        description: formData.description,
        status: formData.status ? 1 : 2,
      };

      console.log('?????????:', payload);

      const response = await UpdateFigure(payload) as any;
      console.log('????:', response);

      if (response && response.code === 200) {
        const videoRequests = Object.values(videosMap).flat().map(async (video) => {
          const videoFormData = new FormData();
          videoFormData.append('id', video.id);
          videoFormData.append('avatarId', video.avatarId || id);
          videoFormData.append('actionType', String(video.actionType));
          videoFormData.append('sort', String(video.sort ?? 0));
          videoFormData.append('triggerWords', video.triggerWords || '');

          if (video.pendingFile) {
            videoFormData.append('file', video.pendingFile);
            videoFormData.append('processVideo', 'true');
          }

          const uploadResponse = await UploadFigureVideo(videoFormData) as any;
          if (!uploadResponse || uploadResponse.code !== 200) {
            throw new Error(uploadResponse?.message || `${getVideoDisplayName(video)} ????`);
          }
        });

        await Promise.all(videoRequests);
        show('???????', { type: 'success' });
        setTimeout(() => {
          navigate('/avatar');
        }, 1500);
      } else {
        show(response?.message || '????', { type: 'error' });
      }
    } catch (error: any) {
      console.error('??????:', error);
      console.error('????:', error);
      show(error.message || '??????????', { type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  // 更新视频触发词
  const updateVideoTriggers = (videoId: string, triggerWords: string) => {
    setVideosMap(prev => {
      const newMap = { ...prev };
      for (const type of Object.keys(newMap) as ActionType[]) {
        if (newMap[type].some(v => v.id === videoId)) {
          newMap[type] = newMap[type].map(v =>
            v.id === videoId ? { ...v, triggerWords } : v
          );
          break;
        }
      }
      return newMap;
    });
  };

  const uploadVideoFile = async (file: File, actionType: ActionType, sort = 1) => {
    if (!id) {
      show('缺少形象ID', { type: 'error' });
      return false;
    }

    if (!file.type.includes('webm')) {
      show('仅支持WebM格式', { type: 'error' });
      return false;
    }

    if (file.size > 30 * 1024 * 1024) {
      show('视频大小不能超过30MB', { type: 'error' });
      return false;
    }

    try {
      const videoFormData = new FormData();
      videoFormData.append('avatarId', String(id));
      videoFormData.append('actionType', String(ACTION_TYPE_CODE_MAP[actionType]));
      videoFormData.append('sort', String(sort));
      videoFormData.append('file', file);
      videoFormData.append('processVideo', 'true');

      const uploadVideoRes = await UploadFigureVideo(videoFormData) as any;
      if (!uploadVideoRes || uploadVideoRes.code !== 200) {
        show(uploadVideoRes?.message || '视频上传失败', { type: 'error' });
        return false;
      }

      await loadVideoList();
      return true;
    } catch (error) {
      console.error('上传视频失败:', error);
      show('视频上传失败', { type: 'error' });
      return false;
    }
  };

  const handleReUploadVideo = async (video: AvatarVideo, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.includes('webm')) {
      show('仅支持WebM格式', { type: 'error' });
      e.target.value = '';
      return;
    }

    if (file.size > 30 * 1024 * 1024) {
      show('视频大小不能超过30MB', { type: 'error' });
      e.target.value = '';
      return;
    }

    setVideosMap(prev => {
      const next = { ...prev };
      for (const type of Object.keys(next) as ActionType[]) {
        next[type] = next[type].map(item =>
          item.id === video.id
            ? { ...item, name: file.name, pendingFile: file }
            : item
        );
      }
      return next;
    });

    show('已暂存新视频，保存修改后生效', { type: 'success' });
    e.target.value = '';
  };

  const handleUploadVideo = async (actionType: ActionType, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const success = await uploadVideoFile(file, actionType, 1);
    if (success) {
      show('视频上传成功', { type: 'success' });
    }
    e.target.value = '';
  };

  // 重新上传形象图片
  const handleReUploadImage = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      show('仅支持图片格式', { type: 'error' });
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      show('图片大小不能超过5MB', { type: 'error' });
      return;
    }

    setUploadingImage(true);
    setShowReuploadModal(false);
    try {
      console.log('开始重新上传形象图片...');
      console.log('去除背景:', removeBackground);
      const formData = new FormData();
      formData.append('file', file);
      if (removeBackground) {
        formData.append('removeBackground', '1');
      }

      const uploadResponse = await UploadFigureImage(formData) as any;
      console.log('图片上传响应:', uploadResponse);

      if (uploadResponse?.code === 200 && uploadResponse?.result) {
        const imageUrl = typeof uploadResponse.result === 'string'
          ? uploadResponse.result
          : uploadResponse.result.url;

        // 更新预览URL
        if (figureData) {
          setFigureData({
            ...figureData,
            previewUrl: imageUrl
          });
        }

        show('形象图片重新上传成功', { type: 'success' });
      } else {
        show('图片上传失败', { type: 'error' });
      }
    } catch (error) {
      console.error('重新上传图片失败:', error);
      show('图片上传失败', { type: 'error' });
    } finally {
      setUploadingImage(false);
      setRemoveBackground(false); // 重置去除背景选项
    }
  };

  // 处理文件选择
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setShowReuploadModal(true);
      // 暂存文件引用，稍后使用
      (e.target as any).tempFile = file;
    }
  };

  // 确认重新上传
  const confirmReupload = () => {
    const input = document.querySelector('.btn-reupload-image input[type="file"]') as HTMLInputElement;
    const file = (input as any).tempFile;
    if (file) {
      handleReUploadImage(file);
      input.value = '';
    }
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
              {isAdmin() && figureData?.createType === 'ai' && (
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
                                  src={getFullImageUrl(video.videoUrl)}
                                  className="video-thumb-player"
                                  muted
                                  playsInline
                                  preload="metadata"
                                />
                                <i className="fas fa-play video-icon"></i>
                              </div>
                              <div className="video-info">
                                <div className="video-name">{getVideoDisplayName(video)}</div>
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
              <h3 className="video-preview-title">{previewVideo.name}</h3>
              <button className="video-preview-close" onClick={() => setPreviewVideo(null)}>
                <i className="fas fa-times"></i>
              </button>
            </div>
            <div className="video-preview-player">
              <video
                src={getFullImageUrl(previewVideo.videoUrl)}
                controls
                autoPlay
              />
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
