import type { FormEvent } from 'react';
import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import FormSelect from '@/components/FormSelect';
import { GetFigure, UpdateFigure, UploadFigureImage } from '@/api/figure';
import './Edit.scss';

interface ActionVideo {
  id: string;
  name: string;
  fileName: string;
  fileSize: string;
  status: 'completed' | 'generating';
  progress?: number;
  triggers: string[];
}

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
  const [loading, setLoading] = useState(false);

  // 获取用户角色
  const userRole = localStorage.getItem('userRole') || 'user';
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastType, setToastType] = useState<'success' | 'error' | 'info'>('success');
  const [figureData, setFigureData] = useState<Figure | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [removeBackground, setRemoveBackground] = useState(false); // 是否去除背景
  const [showReuploadModal, setShowReuploadModal] = useState(false); // 是否显示重新上传弹窗

  const [formData, setFormData] = useState({
    name: '',
    gender: 'female',
    description: '',
    status: true,
  });

  const [actionVideos, setActionVideos] = useState<ActionVideo[]>([
    { id: '1', name: '待机动作', fileName: 'idle.webm', fileSize: '8.5MB', status: 'completed', triggers: [] },
    { id: '2', name: '打招呼动作', fileName: 'hello.webm', fileSize: '6.2MB', status: 'completed', triggers: ['你好', '打个招呼', '哈喽'] },
    { id: '3', name: '讲解动作1', fileName: 'explain1.webm', fileSize: '12.3MB', status: 'completed', triggers: ['讲解', '介绍'] },
  ]);

  const showToastMessage = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToastMessage(message);
    setToastType(type);
    setShowToast(true);
    setTimeout(() => setShowToast(false), 3000);
  };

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
        showToastMessage('加载形象数据失败', 'error');
      }
    } catch (error) {
      console.error('加载形象数据失败:', error);
      showToastMessage('加载形象数据失败', 'error');
    }
  }, [id]);

  useEffect(() => {
    loadFigureData();
  }, [loadFigureData]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (!id) {
      showToastMessage('缺少形象ID', 'error');
      return;
    }

    setLoading(true);

    try {
      console.log('开始保存形象修改...');
      console.log('表单数据:', formData);

      // 尝试多种字段名和格式
      const payload = {
        id: id,
        name: formData.name,
        gender: formData.gender === 'male' ? 1 : 2,  // 数字格式
        sex: formData.gender === 'male' ? 1 : 2,     // 备选字段名
        genderStr: formData.gender === 'male' ? '男' : '女', // 字符串格式
        sexStr: formData.gender === 'male' ? '男' : '女',    // 字符串备选
        description: formData.description,
        status: formData.status ? 1 : 2,
      };

      console.log('发送更新请求，数据:', payload);

      const response = await UpdateFigure(payload) as any;
      console.log('更新响应:', response);

      if (response && response.code === 200) {
        showToastMessage('形象更新成功！', 'success');
        setTimeout(() => {
          navigate('/figure');
        }, 1500);
      } else {
        showToastMessage(response?.message || '更新失败', 'error');
      }
    } catch (error: any) {
      console.error('更新形象失败:', error);
      console.error('错误详情:', error);
      showToastMessage(error.message || '更新失败，请稍后重试', 'error');
    } finally {
      setLoading(false);
    }
  };

  // 更新视频触发词
  const updateVideoTriggers = (videoId: string, triggersStr: string) => {
    const newTriggers = triggersStr.split(',').map(t => t.trim()).filter(t => t);
    setActionVideos(actionVideos.map(v =>
      v.id === videoId ? { ...v, triggers: newTriggers } : v
    ));
  };

  const handleReUploadVideo = (videoId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.includes('webm')) {
      showToastMessage('仅支持WebM格式', 'error');
      return;
    }

    if (file.size > 30 * 1024 * 1024) {
      showToastMessage('视频大小不能超过30MB', 'error');
      return;
    }

    const formatFileSize = (bytes: number): string => {
      if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)}KB`;
      return `${(bytes / (1024 * 1024)).toFixed(1)}MB`;
    };

    setActionVideos(prev => prev.map(v =>
      v.id === videoId
        ? { ...v, fileName: file.name, fileSize: formatFileSize(file.size), status: 'completed' as const }
        : v
    ));

    showToastMessage('视频重新上传成功', 'success');
    e.target.value = '';
  };

  // 重新上传形象图片
  const handleReUploadImage = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      showToastMessage('仅支持图片格式', 'error');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      showToastMessage('图片大小不能超过5MB', 'error');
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

        showToastMessage('形象图片重新上传成功', 'success');
      } else {
        showToastMessage('图片上传失败', 'error');
      }
    } catch (error) {
      console.error('重新上传图片失败:', error);
      showToastMessage('图片上传失败', 'error');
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
      {/* Toast 提示 */}
      {showToast && (
        <div className={`toast toast-${toastType}`}>{toastMessage}</div>
      )}

      {/* 页面标题 */}
      <div className="figure-edit-header">
        <Link to="/figure" className="back-button">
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
              {userRole === 'admin' && figureData?.createType === 'ai' && (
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
                <img
                  src={figureData.previewUrl}
                  alt="形象预览"
                  className="preview-img"
                  onError={(e) => {
                    console.error('图片加载失败:', figureData.previewUrl);
                    (e.target as HTMLImageElement).style.display = 'none';
                    (e.target as HTMLImageElement).nextElementSibling?.classList.remove('hidden');
                  }}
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
                <span className="info-label">性别：</span>
                <span className="info-value">{formData.gender === 'male' ? '男性' : '女性'}</span>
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
                  <label className="form-label">性别</label>
                  <FormSelect
                    value={formData.gender}
                    onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                  >
                    <option value="female">女性</option>
                    <option value="male">男性</option>
                  </FormSelect>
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
                {actionVideos.map(video => (
                  <div key={video.id} className="video-item-expanded">
                    <div className="video-header">
                      <div className="video-thumbnail">
                        <i className={`fas ${video.status === 'generating' ? 'fa-spinner fa-spin' : 'fa-play'} video-icon`}></i>
                      </div>
                      <div className="video-info">
                        <div className="video-name">{video.name}</div>
                        <div className={`video-meta ${video.status === 'generating' ? 'generating' : ''}`}>
                          {video.status === 'generating'
                            ? `生成中... ${video.progress}%`
                            : `${video.fileName} · ${video.fileSize}`
                          }
                        </div>
                      </div>
                      {video.status === 'generating' ? (
                        <div className="video-progress">
                          <progress value={video.progress} max={100} className="progress-bar"></progress>
                        </div>
                      ) : (
                        <>
                          <span className="video-status-badge status-completed">已生成</span>
                          <label className="btn-reupload-video" title="重新上传">
                            <i className="fas fa-sync-alt"></i>
                            重新上传
                            <input
                              type="file"
                              accept="video/webm"
                              onChange={(e) => handleReUploadVideo(video.id, e)}
                              className="hidden-input"
                            />
                          </label>
                        </>
                      )}
                    </div>
                    {video.status === 'completed' && (
                      <div className="video-trigger-section">
                        <label className="form-label">
                          触发词
                          {video.name.includes('待机') && <span className="required"> *</span>}
                        </label>
                        <input
                          type="text"
                          className="form-input"
                          placeholder="多个触发词用逗号分隔，如：你好,打个招呼,哈喽"
                          value={video.triggers.join(',')}
                          onChange={(e) => updateVideoTriggers(video.id, e.target.value)}
                        />
                        <span className="form-hint">
                          {video.name.includes('待机')
                            ? '待机动作通常不需要触发词，可以留空'
                            : '输入触发后播放此视频的关键词，多个用逗号分隔'
                          }
                        </span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* 状态设置 */}
            <div className="edit-card">
              <h2 className="edit-card-title">状态设置</h2>
              <div className="edit-card-body">
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.checked })}
                    className="checkbox-input"
                  />
                  <span className="checkbox-text">启用该形象</span>
                </label>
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
              <Link to="/figure" className="btn-cancel">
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

    </div>
  );
}
