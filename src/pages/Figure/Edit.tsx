import type { FormEvent } from 'react';
import { useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import FormSelect from '@/components/FormSelect';
import './Edit.scss';

interface ActionVideo {
  id: string;
  name: string;
  fileName: string;
  fileSize: string;
  status: 'completed' | 'generating';
  progress?: number;
  triggers: string[]; // 每个视频的触发词
}

interface Figure {
  id: number;
  name: string;
  gender: string;
  description: string;
  status: 'enabled' | 'disabled';
  isSystem: boolean;
  createType: 'ai' | 'upload';
}

// 模拟数据（暂时复制自 index.tsx，后续改用接口获取）
const systemFigures: Figure[] = [
  { id: 1, name: '客服小艾', gender: '女', description: '专业客服形象', status: 'enabled', isSystem: true, createType: 'ai' },
  { id: 2, name: '商务男士', gender: '男', description: '商务场合专用', status: 'enabled', isSystem: true, createType: 'ai' },
  { id: 3, name: '讲师王老师', gender: '男', description: '培训讲师形象', status: 'enabled', isSystem: true, createType: 'upload' },
  { id: 4, name: '导购小李', gender: '女', description: '购物导购形象', status: 'disabled', isSystem: true, createType: 'ai' },
  { id: 5, name: '古风孔子', gender: '男', description: '古代人物形象', status: 'enabled', isSystem: true, createType: 'upload' },
];

const myFigures: Figure[] = [
  { id: 6, name: '自定义形象1', gender: '女', description: '用户自定义', status: 'enabled', isSystem: false, createType: 'ai' },
  { id: 7, name: '自定义形象2', gender: '男', description: '用户自定义', status: 'enabled', isSystem: false, createType: 'upload' },
];

const allFigures = [...systemFigures, ...myFigures];

export default function FigureEdit() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();

  // 根据id查询形象数据（暂时使用模拟数据，后续改用接口）
  const figure = allFigures.find(f => f.id === Number(id));
  const createType = figure?.createType ?? 'ai';

  const [formData, setFormData] = useState({
    name: figure?.name ?? '',
    gender: figure?.gender === '男' ? 'male' : 'female',
    description: figure?.description ?? '',
    status: figure?.status === 'enabled',
  });

  const [actionVideos, setActionVideos] = useState<ActionVideo[]>([
    { id: '1', name: '待机动作', fileName: 'idle.webm', fileSize: '8.5MB', status: 'completed', triggers: [] },
    { id: '2', name: '打招呼动作', fileName: 'hello.webm', fileSize: '6.2MB', status: 'completed', triggers: ['你好', '打个招呼', '哈喽'] },
    { id: '3', name: '讲解动作1', fileName: 'explain1.webm', fileSize: '12.3MB', status: 'completed', triggers: ['讲解', '介绍'] },
    { id: '4', name: '特定动作（跳舞）', fileName: 'dance.webm', fileSize: '-', status: 'generating', progress: 65, triggers: ['跳个舞', '来一段'] },
  ]);

  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastType, setToastType] = useState<'success' | 'error' | 'info'>('success');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();

    // 模拟保存
    console.log('保存数据:', formData);

    setTimeout(() => {
      navigate('/figure');
    }, 1500);
  };

  // 更新视频触发词
  const updateVideoTriggers = (videoId: string, triggersStr: string) => {
    const newTriggers = triggersStr.split(',').map(t => t.trim()).filter(t => t);
    setActionVideos(actionVideos.map(v =>
      v.id === videoId ? { ...v, triggers: newTriggers } : v
    ));
  };

  const showToastMessage = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToastMessage(message);
    setToastType(type);
    setShowToast(true);
    setTimeout(() => setShowToast(false), 3000);
  };

  // 重新上传视频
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
            <h3 className="preview-card-title">形象预览</h3>
            <div className="preview-image">
              <i className="fas fa-user preview-icon"></i>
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
                          <progress value={video.progress} max="100" className="progress-bar"></progress>
                        </div>
                      ) : (
                        <>
                          <span className="video-status-badge status-completed">已生成</span>
                          {createType === 'upload' && (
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
                          )}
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
              <button type="submit" className="btn-save">
                <i className="fas fa-save"></i> 保存修改
              </button>
              <Link to="/figure" className="btn-cancel">
                取消
              </Link>
            </div>
          </form>
        </div>
      </div>

    </div>
  );
}
