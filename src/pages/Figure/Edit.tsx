import { useState, FormEvent } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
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

interface TriggerConfig {
  actionId: string;
  actionName: string;
  triggers: string;
}

export default function FigureEdit() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();

  const [formData, setFormData] = useState({
    name: '客服小艾',
    gender: 'female',
    description: '专业客服形象，适合客服场景使用',
    status: true,
  });

  const [actionVideos, setActionVideos] = useState<ActionVideo[]>([
    { id: '1', name: '待机动作', fileName: 'idle.webm', fileSize: '8.5MB', status: 'completed', triggers: [] },
    { id: '2', name: '打招呼动作', fileName: 'hello.webm', fileSize: '6.2MB', status: 'completed', triggers: ['你好', '打个招呼', '哈喽'] },
    { id: '3', name: '讲解动作1', fileName: 'explain1.webm', fileSize: '12.3MB', status: 'completed', triggers: ['讲解', '介绍'] },
    { id: '4', name: '特定动作（跳舞）', fileName: 'dance.webm', fileSize: '-', status: 'generating', progress: 65, triggers: ['跳个舞', '来一段'] },
  ]);

  const [triggerConfigs, setTriggerConfigs] = useState<TriggerConfig[]>([
    { actionId: '2', actionName: '打招呼动作', triggers: '你好,打个招呼,哈喽' },
    { actionId: '4', actionName: '特定动作（跳舞）', triggers: '跳个舞,来一段,表演一下' },
  ]);

  const [showTriggerModal, setShowTriggerModal] = useState(false);
  const [editingTrigger, setEditingTrigger] = useState<TriggerConfig | null>(null);
  const [triggerWords, setTriggerWords] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();

    // 模拟保存
    console.log('保存数据:', formData);

    setTimeout(() => {
      navigate('/figure');
    }, 1500);
  };

  const openTriggerModal = (actionId: string) => {
    const config = triggerConfigs.find(t => t.actionId === actionId);
    if (config) {
      setEditingTrigger(config);
      setTriggerWords(config.triggers);
      setShowTriggerModal(true);
    }
  };

  const saveTrigger = () => {
    if (editingTrigger) {
      setTriggerConfigs(triggerConfigs.map(t =>
        t.actionId === editingTrigger.actionId
          ? { ...t, triggers: triggerWords }
          : t
      ));
    }
    setShowTriggerModal(false);
    setEditingTrigger(null);
    setTriggerWords('');
  };

  // 更新视频触发词
  const updateVideoTriggers = (videoId: string, triggersStr: string) => {
    const newTriggers = triggersStr.split(',').map(t => t.trim()).filter(t => t);
    setActionVideos(actionVideos.map(v =>
      v.id === videoId ? { ...v, triggers: newTriggers } : v
    ));
  };

  return (
    <div className="figure-edit-page">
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
                  <select
                    value={formData.gender}
                    onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                    className="form-select"
                  >
                    <option value="female">女性</option>
                    <option value="male">男性</option>
                  </select>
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
                        <span className="video-status-badge status-completed">已生成</span>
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

            {/* 触发词配置 */}
            <div className="edit-card">
              <h2 className="edit-card-title">触发词配置</h2>
              <div className="edit-card-body">
                {triggerConfigs.map(config => (
                  <div key={config.actionId} className="trigger-item">
                    <div className="trigger-info">
                      <div className="trigger-name">{config.actionName}</div>
                      <div className="trigger-words">触发词：{config.triggers}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => openTriggerModal(config.actionId)}
                      className="btn-edit-trigger"
                    >
                      <i className="fas fa-edit"></i>
                    </button>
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

      {/* 触发词编辑弹窗 */}
      {showTriggerModal && (
        <div className="modal-overlay" onClick={() => setShowTriggerModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h3 className="modal-title">
              编辑{editingTrigger?.actionName}触发词
            </h3>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">触发词</label>
                <textarea
                  value={triggerWords}
                  onChange={(e) => setTriggerWords(e.target.value)}
                  className="form-textarea"
                  rows={3}
                  placeholder="多个触发词用逗号分隔"
                />
                <span className="form-hint">多个触发词用逗号或顿号分隔</span>
              </div>
            </div>
            <div className="modal-actions">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setShowTriggerModal(false)}
              >
                取消
              </button>
              <button type="button" className="btn-primary" onClick={saveTrigger}>
                保存
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
