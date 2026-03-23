import { useState } from 'react';
import { Link } from 'react-router-dom';
import './Script.scss';

interface ScriptData {
  // 录制文案数组
  recordScripts: string[];
  // 试听文案
  auditionScript: string;
  // 形象生成提示词（四个动作视频）
  avatarPrompts: {
    idle: string;      // 待机动作
    greeting: string;  // 打招呼动作
    thinking: string;  // 思考动作
    talking: string;   // 说话动作
  };
  // 动作视频触发词
  videoTriggers: string[];
}

export default function ScriptManagement() {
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
      thinking: '一个思考的数字人形象，手托下巴，略微向上看的沉思表情，穿着专业商务服装，思考姿势，高质量3D渲染',
      talking: '一个富有表现力的数字人形象，说话时带有手势，友好且引人入胜的风度，穿着专业商务服装，对话动画，高质量3D渲染'
    },
    // 动作视频触发词
    videoTriggers: [
      '你好',
      '你好呀',
      '在吗',
      '您好',
      '打招呼',
      '问候',
      '哈喽'
    ]
  });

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

  // 处理触发词更新
  const handleTriggerChange = (index: number, value: string) => {
    setScriptData(prev => ({
      ...prev,
      videoTriggers: prev.videoTriggers.map((item, i) => i === index ? value : item)
    }));
  };

  // 添加触发词
  const addTrigger = () => {
    setScriptData(prev => ({
      ...prev,
      videoTriggers: [...prev.videoTriggers, '']
    }));
  };

  // 删除触发词
  const removeTrigger = (index: number) => {
    setScriptData(prev => ({
      ...prev,
      videoTriggers: prev.videoTriggers.filter((_, i) => i !== index)
    }));
  };

  // 保存
  const handleSave = () => {
    console.log('保存文案配置:', scriptData);
    // 这里应该调用实际的API
    alert('保存成功！');
  };

  return (
    <div className="script-page">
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
                    <i className="fas fa-brain"></i>
                    思考动作
                  </div>
                  <textarea
                    className="script-textarea"
                    value={scriptData.avatarPrompts.thinking}
                    onChange={(e) => setScriptData(prev => ({
                      ...prev,
                      avatarPrompts: { ...prev.avatarPrompts, thinking: e.target.value }
                    }))}
                    placeholder="请输入思考动作的生成提示词..."
                    rows={4}
                  />
                </div>
                <div className="prompt-item">
                  <div className="prompt-label">
                    <i className="fas fa-comment"></i>
                    说话动作
                  </div>
                                   <textarea
                    className="script-textarea"
                    value={scriptData.avatarPrompts.talking}
                    onChange={(e) => setScriptData(prev => ({
                      ...prev,
                      avatarPrompts: { ...prev.avatarPrompts, talking: e.target.value }
                    }))}
                    placeholder="请输入说话动作的生成提示词..."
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
                <p className="section-desc">形象管理模块中，填写视频触发词时系统提供的默认触发词</p>
              </div>
              <div className="script-items">
                {scriptData.videoTriggers.map((trigger, index) => (
                  <div key={index} className="script-item">
                    <div className="item-header">
                      <span className="item-label">触发词 {index + 1}</span>
                      {scriptData.videoTriggers.length > 1 && (
                        <button
                          className="btn-remove"
                          onClick={() => removeTrigger(index)}
                          title="删除"
                        >
                          <i className="fas fa-trash"></i>
                        </button>
                      )}
                    </div>
                    <input
                      type="text"
                      className="script-input"
                      value={trigger}
                      onChange={(e) => handleTriggerChange(index, e.target.value)}
                      placeholder="请输入触发词..."
                    />
                  </div>
                ))}
                <button className="btn-add" onClick={addTrigger}>
                  <i className="fas fa-plus"></i>
                  添加触发词
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 操作按钮 */}
        <div className="form-actions">
          <button onClick={handleSave} className="btn-submit">
            <i className="fas fa-save"></i>
            保存更改
          </button>
        </div>
      </div>
    </div>
  );
}
