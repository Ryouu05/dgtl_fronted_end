import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { GetCopywritingList, SaveCopywriting, UpdateCopywriting } from '@/api/copywriting';
import './Script.scss';

interface ScriptData {
  // 录制文案数组
  recordScripts: string[];
  // 试听文案
  auditionScript: string;
  // 形象生成提示词（四个动作视频）
  avatarPrompts: {
    idle: string;       // 待机动作
    greeting: string;   // 打招呼动作
    explaining: string; // 讲解动作
    custom: string;     // 特定动作
  };
  // 动作视频触发词（按动作类型固定4个）
  videoTriggers: {
    idle: string;       // 待机动作
    greeting: string;   // 打招呼动作
    explaining: string; // 讲解动作
    custom: string;     // 特定动作
  };
}

export default function ScriptManagement() {
  const [loading, setLoading] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastType, setToastType] = useState<'success' | 'error' | 'info'>('info');
  const [activeTab, setActiveTab] = useState<'voice' | 'avatar'>('voice');

  const [scriptData, setScriptData] = useState<ScriptData>({
    // 录制文案示例
    recordScripts: [
      '您好，欢迎使用琥珀AI数字人系统。我是一名智能助手，可以为您提供专业的咨询和服务。如果您有任何问题，请随时告诉我。',
      '人工智能技术正在改变我们的生活。通过深度学习和自然语言处理，我们创造了更加智能、更加人性化的交互体验。',
      '在这春暖花开的季节里，愿您心情愉快，万事如意。让我们一起迎接美好的明天，创造更加精彩的未来。',
      '科技的发展离不开创新与探索。我们始终致力于为用户提供最优质的服务，让科技真正服务于人类的生活。',
      '数字人技术是人工智能与虚拟现实的完美结合。通过语音合成、面部表情模拟等技术，让虚拟角色更加真实生动。'
    ],
    // 试听文案
    auditionScript: '您好，很高兴为您服务。',
    // 形象生成提示词
    avatarPrompts: {
      idle: '一个友好的数字人形象，穿着专业商务服装，面带中性表情，以优雅的姿势站立，带有轻微的呼吸动作，高质量3D渲染',
      greeting: '一个友好的数字人形象，挥手打招呼，面带温暖的微笑，穿着专业商务服装，欢迎的手势，流畅的动画，高质量3D渲染',
      explaining: '一个专业的数字人形象，手势配合讲解内容，表情认真专注，穿着专业商务服装，讲解演示动作，高质量3D渲染',
      custom: '一个富有表现力的数字人形象，展示特定动作，动作自然流畅，穿着专业商务服装，自定义动画，高质量3D渲染'
    },
    // 动作视频触发词（逗号分隔）
    videoTriggers: {
      idle: '',
      greeting: '你好,你好呀,在吗,您好,打招呼,问候,哈喽',
      explaining: '讲解,介绍,说明,解释',
      custom: '跳个舞,来一段,表演一下'
    }
  });

  useEffect(() => {
    loadScriptData();
  }, []);

  const showToastMessage = (message: string, type: 'success' | 'error' | 'info') => {
    setToastMessage(message);
    setToastType(type);
    setShowToast(true);
    setTimeout(() => setShowToast(false), 3000);
  };

  const loadScriptData = async () => {
    try {
      const res = await GetCopywritingList({ page: 1, pageSize: 100 }) as any;
      if (res?.code === 200 && res?.result?.records) {
        const copywritings = res.result.records;
        const newScriptData = { ...scriptData };

        copywritings.forEach((item: any) => {
          switch (item.name) {
            case 'recordScripts':
              newScriptData.recordScripts = JSON.parse(item.content || '[]');
              break;
            case 'auditionScript':
              newScriptData.auditionScript = item.content || '';
              break;
            case 'avatarPrompts':
              newScriptData.avatarPrompts = JSON.parse(item.content || '{}');
              break;
            case 'videoTriggers':
              newScriptData.videoTriggers = JSON.parse(item.content || '{}');
              break;
          }
        });

        setScriptData(newScriptData);
      }
    } catch (error) {
      console.error('加载文案配置失败:', error);
    }
  };

  // 处理录制文案更新
  const handleRecordScriptChange = (index: number, value: string) => {
    setScriptData(prev => ({
      ...prev,
      recordScripts: prev.recordScripts.map((item, i) => i === index ? value : item)
    }));
  };

  // 添加录制文案
  const addRecordScript = () => {
    setScriptData(prev => ({
      ...prev,
      recordScripts: [...prev.recordScripts, '']
    }));
  };

  // 删除录制文案
  const removeRecordScript = (index: number) => {
    setScriptData(prev => ({
      ...prev,
      recordScripts: prev.recordScripts.filter((_, i) => i !== index)
    }));
  };

  // 保存
  const handleSave = async () => {
    setLoading(true);
    try {
      // 保存录制文案
      await SaveCopywriting({
        name: 'recordScripts',
        module: 1,
        content: JSON.stringify(scriptData.recordScripts),
        sort: 1
      });

      // 保存试听文案
      await SaveCopywriting({
        name: 'auditionScript',
        module: 1,
        content: scriptData.auditionScript,
        sort: 2
      });

      // 保存形象生成提示词
      await SaveCopywriting({
        name: 'avatarPrompts',
        module: 2,
        content: JSON.stringify(scriptData.avatarPrompts),
        sort: 3
      });

      // 保存动作视频触发词
      await SaveCopywriting({
        name: 'videoTriggers',
        module: 2,
        content: JSON.stringify(scriptData.videoTriggers),
        sort: 4
      });

      showToastMessage('文案配置保存成功！', 'success');
    } catch (error: any) {
      showToastMessage(error.message || '保存失败，请稍后重试', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="script-page">
      {showToast && (
        <div className={`toast toast-${toastType}`}>{toastMessage}</div>
      )}
      <div className="page-header">
        <div className="header-left">
          <Link to="/content" className="back-link">
            <i className="fas fa-arrow-left"></i>
            <span>返回</span>
          </Link>
          <div className="header-title-group">
            <h1 className="page-title">文案管理</h1>
            <p className="page-subtitle">管理系统中的各类默认文案和提示词</p>
          </div>
        </div>
      </div>

      <div className="script-container">
        {/* 标签切换 */}
        <div className="tab-container">
          <button
            className={`tab-button ${activeTab === 'voice' ? 'active' : ''}`}
            onClick={() => setActiveTab('voice')}
          >
            <i className="fas fa-microphone"></i>
            <span>声音管理文案</span>
          </button>
          <button
            className={`tab-button ${activeTab === 'avatar' ? 'active' : ''}`}
            onClick={() => setActiveTab('avatar')}
          >
            <i className="fas fa-user"></i>
            <span>形象管理文案</span>
          </button>
        </div>

        {/* 声音管理文案 */}
        {activeTab === 'voice' && (
          <div className="tab-content">
            {/* 录制文案 */}
            <div className="script-section">
              <div className="section-header">
                <h3 className="section-title">
                  <i className="fas fa-file-alt"></i>
                  录制文案
                </h3>
                <p className="section-desc">声音管理模块中，用户选择"录制音频"时显示的示例文本</p>
              </div>
              <div className="script-items">
                {scriptData.recordScripts.map((script, index) => (
                  <div key={index} className="script-item">
                    <div className="item-header">
                      <span className="item-label">示例 {index + 1}</span>
                      {scriptData.recordScripts.length > 1 && (
                        <button
                          className="btn-remove"
                          onClick={() => removeRecordScript(index)}
                          title="删除"
                        >
                          <i className="fas fa-trash"></i>
                        </button>
                      )}
                    </div>
                    <textarea
                      className="script-textarea"
                      value={script}
                      onChange={(e) => handleRecordScriptChange(index, e.target.value)}
                      placeholder="请输入示例文本..."
                      rows={3}
                    />
                  </div>
                ))}
                <button className="btn-add" onClick={addRecordScript}>
                  <i className="fas fa-plus"></i>
                  添加示例文案
                </button>
              </div>
            </div>

            {/* 试听文案 */}
            <div className="script-section">
              <div className="section-header">
                <h3 className="section-title">
                  <i className="fas fa-headphones"></i>
                  试听文案
                </h3>
                <p className="section-desc">声音管理模块中，"试听文本"字段的默认值</p>
              </div>
              <div className="single-script">
                <textarea
                  className="script-textarea"
                  value={scriptData.auditionScript}
                  onChange={(e) => setScriptData(prev => ({ ...prev, auditionScript: e.target.value }))}
                  placeholder="请输入试听文案..."
                  rows={3}
                />
              </div>
            </div>
          </div>
        )}

        {/* 形象管理文案 */}
        {activeTab === 'avatar' && (
          <div className="tab-content">
            {/* 形象生成提示词 */}
            <div className="script-section">
              <div className="section-header">
                <h3 className="section-title">
                  <i className="fas fa-magic"></i>
                  形象生成提示词
                </h3>
                <p className="section-desc">形象管理模块选择"AI生成"方式时，用于生成四个动作视频的提示词</p>
              </div>
              <div className="prompt-grid">
                <div className="prompt-item">
                  <div className="prompt-label">
                    <i className="fas fa-pause-circle"></i>
                    待机动作
                  </div>
                  <textarea
                    className="script-textarea"
                    value={scriptData.avatarPrompts.idle}
                    onChange={(e) => setScriptData(prev => ({
                      ...prev,
                      avatarPrompts: { ...prev.avatarPrompts, idle: e.target.value }
                    }))}
                    placeholder="请输入待机动作的生成提示词..."
                    rows={4}
                  />
                </div>
                <div className="prompt-item">
                  <div className="prompt-label">
                    <i className="fas fa-hand-paper"></i>
                    打招呼动作
                  </div>
                  <textarea
                    className="script-textarea"
                    value={scriptData.avatarPrompts.greeting}
                    onChange={(e) => setScriptData(prev => ({
                      ...prev,
                      avatarPrompts: { ...prev.avatarPrompts, greeting: e.target.value }
                    }))}
                    placeholder="请输入打招呼动作的生成提示词..."
                    rows={4}
                  />
                </div>
                <div className="prompt-item">
                  <div className="prompt-label">
                    <i className="fas fa-chalkboard-teacher"></i>
                    讲解动作
                  </div>
                  <textarea
                    className="script-textarea"
                    value={scriptData.avatarPrompts.explaining}
                    onChange={(e) => setScriptData(prev => ({
                      ...prev,
                      avatarPrompts: { ...prev.avatarPrompts, explaining: e.target.value }
                    }))}
                    placeholder="请输入讲解动作的生成提示词..."
                    rows={4}
                  />
                </div>
                <div className="prompt-item">
                  <div className="prompt-label">
                    <i className="fas fa-star"></i>
                    特定动作
                  </div>
                                   <textarea
                    className="script-textarea"
                    value={scriptData.avatarPrompts.custom}
                    onChange={(e) => setScriptData(prev => ({
                      ...prev,
                      avatarPrompts: { ...prev.avatarPrompts, custom: e.target.value }
                    }))}
                    placeholder="请输入特定动作的生成提示词..."
                    rows={4}
                  />
                </div>
              </div>
            </div>

            {/* 动作视频触发词 */}
            <div className="script-section">
              <div className="section-header">
                <h3 className="section-title">
                  <i className="fas fa-bolt"></i>
                  动作视频触发词
                </h3>
                <p className="section-desc">形象管理模块中，每个动作视频对应的默认触发词（多个用逗号分隔）</p>
              </div>
              <div className="prompt-grid single-column">
                <div className="prompt-item">
                  <div className="prompt-label">
                    <i className="fas fa-pause-circle"></i>
                    待机动作
                  </div>
                  <input
                    type="text"
                    className="script-input"
                    value={scriptData.videoTriggers.idle}
                    onChange={(e) => setScriptData(prev => ({
                      ...prev,
                      videoTriggers: { ...prev.videoTriggers, idle: e.target.value }
                    }))}
                    placeholder="待机动作通常不需要触发词，可以留空"
                  />
                  <span className="input-hint">待机动作通常不需要触发词</span>
                </div>
                <div className="prompt-item">
                  <div className="prompt-label">
                    <i className="fas fa-hand-paper"></i>
                    打招呼动作
                  </div>
                  <input
                    type="text"
                    className="script-input"
                    value={scriptData.videoTriggers.greeting}
                    onChange={(e) => setScriptData(prev => ({
                      ...prev,
                      videoTriggers: { ...prev.videoTriggers, greeting: e.target.value }
                    }))}
                    placeholder="多个触发词用逗号分隔，如：你好,打招呼,哈喽"
                  />
                </div>
                <div className="prompt-item">
                  <div className="prompt-label">
                    <i className="fas fa-chalkboard-teacher"></i>
                    讲解动作
                  </div>
                  <input
                    type="text"
                    className="script-input"
                    value={scriptData.videoTriggers.explaining}
                    onChange={(e) => setScriptData(prev => ({
                      ...prev,
                      videoTriggers: { ...prev.videoTriggers, explaining: e.target.value }
                    }))}
                    placeholder="多个触发词用逗号分隔，如：讲解,介绍,说明"
                  />
                </div>
                <div className="prompt-item">
                  <div className="prompt-label">
                    <i className="fas fa-star"></i>
                    特定动作
                  </div>
                  <input
                    type="text"
                    className="script-input"
                    value={scriptData.videoTriggers.custom}
                    onChange={(e) => setScriptData(prev => ({
                      ...prev,
                      videoTriggers: { ...prev.videoTriggers, custom: e.target.value }
                    }))}
                    placeholder="多个触发词用逗号分隔，如：跳个舞,来一段"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 操作按钮 */}
        <div className="form-actions">
          <button onClick={handleSave} className="btn-submit" disabled={loading}>
            {loading ? (
              <>
                <i className="fas fa-spinner fa-spin"></i>
                保存中...
              </>
            ) : (
              <>
                <i className="fas fa-save"></i>
                保存更改
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
