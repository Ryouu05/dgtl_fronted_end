import { useState } from 'react';
import { Link } from 'react-router-dom';
import FormSelect from '@/components/FormSelect';
import './AiConfig.scss';

interface PresetQuestion {
  id: number;
  question: string;
}

export default function AiConfig() {
  const [config, setConfig] = useState({
    aiName: 'AI助手',
    welcomeMessage: '您好，我是AI助手，有什么可以帮助您的吗？',
    knowledgeBaseId: '',
    maxTokens: 2000,
    temperature: 0.7
  });
  const [presetQuestions, setPresetQuestions] = useState<PresetQuestion[]>([
    { id: 1, question: '如何使用数字人系统？' },
    { id: 2, question: '如何创建新的数字人？' },
    { id: 3, question: '如何上传形象和声音？' }
  ]);
  const [newQuestion, setNewQuestion] = useState('');

  const handleSave = () => {
    console.log('保存AI配置:', config);
    console.log('预设问题:', presetQuestions);
  };

  const addQuestion = () => {
    if (newQuestion.trim()) {
      setPresetQuestions(prev => [...prev, {
        id: Date.now(),
        question: newQuestion.trim()
      }]);
      setNewQuestion('');
    }
  };

  const removeQuestion = (id: number) => {
    setPresetQuestions(prev => prev.filter(q => q.id !== id));
  };

  return (
    <div className="ai-config-page">
      <div className="page-header">
        <div className="header-left">
          <Link to="/content" className="back-link">
            <i className="fas fa-arrow-left"></i>
            <span>返回</span>
          </Link>
          <div className="header-title-group">
            <h1 className="page-title">AI助手配置</h1>
            <p className="page-subtitle">配置AI助手的基本信息和行为</p>
          </div>
        </div>
      </div>

      <div className="config-form">
        {/* 基本信息配置 */}
        <div className="form-section">
          <div className="section-title">基本信息</div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">AI助手名称</label>
              <input
                type="text"
                className="form-input"
                value={config.aiName}
                onChange={(e) => setConfig(prev => ({ ...prev, aiName: e.target.value }))}
                placeholder="请输入AI助手名称"
              />
            </div>
            <div className="form-group">
              <label className="form-label">关联知识库</label>
              <FormSelect
                value={config.knowledgeBaseId}
                onChange={(e) => setConfig(prev => ({ ...prev, knowledgeBaseId: e.target.value }))}
              >
                <option value="">请选择知识库</option>
                <option value="1">产品介绍知识库</option>
                <option value="2">常见问题知识库</option>
              </FormSelect>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">欢迎消息</label>
            <textarea
              className="form-textarea"
              value={config.welcomeMessage}
              onChange={(e) => setConfig(prev => ({ ...prev, welcomeMessage: e.target.value }))}
              placeholder="请输入AI助手的欢迎消息"
              rows={3}
            />
          </div>
        </div>

        {/* 参数配置 */}
        <div className="form-section">
          <div className="section-title">参数配置</div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">
                最大Token数
                <span className="form-hint">{config.maxTokens}</span>
              </label>
              <input
                type="range"
                min="500"
                max="4000"
                step="100"
                value={config.maxTokens}
                onChange={(e) => setConfig(prev => ({ ...prev, maxTokens: Number(e.target.value) }))}
                className="range-slider"
              />
            </div>
            <div className="form-group">
              <label className="form-label">
                温度参数
                <span className="form-hint">{config.temperature}</span>
              </label>
              <input
                type="range"
                min="0"
                max="1"
                step="0.1"
                value={config.temperature}
                onChange={(e) => setConfig(prev => ({ ...prev, temperature: Number(e.target.value) }))}
                className="range-slider"
              />
            </div>
          </div>
        </div>

        {/* 预设问题 */}
        <div className="form-section">
          <div className="section-title">预设问题</div>
          <div className="questions-list">
            {presetQuestions.map((q, index) => (
              <div key={q.id} className="question-item">
                <span className="question-number">{index + 1}</span>
                <span className="question-text">{q.question}</span>
                <button
                  onClick={() => removeQuestion(q.id)}
                  className="question-remove"
                >
                  <i className="fas fa-times"></i>
                </button>
              </div>
            ))}
          </div>
          <div className="add-question-wrapper">
            <input
              type="text"
              className="form-input"
              value={newQuestion}
              onChange={(e) => setNewQuestion(e.target.value)}
              placeholder="输入新的预设问题"
              onKeyPress={(e) => e.key === 'Enter' && addQuestion()}
            />
            <button onClick={addQuestion} className="btn-add-question">
              <i className="fas fa-plus"></i>
              添加问题
            </button>
          </div>
        </div>

        {/* 操作按钮 */}
        <div className="form-actions">
          <button onClick={handleSave} className="btn-submit">
            <i className="fas fa-save"></i>
            保存配置
          </button>
        </div>
      </div>
    </div>
  );
}
