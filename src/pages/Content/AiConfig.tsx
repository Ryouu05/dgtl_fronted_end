import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import FormSelect from '@/components/FormSelect';
import {
  createDefaultAIAssistantConfigState,
  fetchAIAssistantAvatarOptions,
  fetchAIAssistantConfigViewData,
  fetchAIAssistantKnowledgeBaseOptions,
  fetchAIAssistantVoiceOptions,
  saveAIAssistantConfig,
} from '@/services/aiAssistant.service';
import { useToast } from '@/hooks/useToast';
import type {
  AIAssistantAvatarOption,
  AIAssistantConfigState,
  AIAssistantKnowledgeBaseOption,
  AIAssistantPresetQuestionItem,
  AIAssistantVoiceOption,
} from '@/types/aiAssistant.types';
import './AiConfig.scss';

export default function AiConfig() {
  const { show } = useToast();
  const [loading, setLoading] = useState(false);

  const [config, setConfig] = useState<AIAssistantConfigState>(() =>
    createDefaultAIAssistantConfigState(),
  );
  const [presetQAs, setPresetQAs] = useState<AIAssistantPresetQuestionItem[]>([]);
  const [voices, setVoices] = useState<AIAssistantVoiceOption[]>([]);
  const [avatars, setAvatars] = useState<AIAssistantAvatarOption[]>([]);
  const [knowledgeBases, setKnowledgeBases] = useState<AIAssistantKnowledgeBaseOption[]>([]);
  const [loadingVoice, setLoadingVoice] = useState(false);
  const [loadingAvatar, setLoadingAvatar] = useState(false);
  const [loadingKnowledge, setLoadingKnowledge] = useState(false);

  // 新增 QA 弹窗
  const [showAddQA, setShowAddQA] = useState(false);
  const [newQuestion, setNewQuestion] = useState('');
  const [newAnswer, setNewAnswer] = useState('');

  useEffect(() => {
    let isMounted = true;

    const loadAIConfig = async () => {
      try {
        const data = await fetchAIAssistantConfigViewData();
        if (!isMounted) {
          return;
        }

        setConfig(data.config);
        setPresetQAs(data.presetQAs);
      } catch (error) {
        console.error('加载 AI 配置失败:', error);
      }
    };



    const loadVoices = async () => {
      setLoadingVoice(true);
      try {
        const items = await fetchAIAssistantVoiceOptions();
        if (isMounted) {
          setVoices(items);
        }
      } catch (error) {
        console.error('加载声音列表失败:', error);
      } finally {
        if (isMounted) {
          setLoadingVoice(false);
        }
      }
    };

    const loadAvatars = async () => {
      setLoadingAvatar(true);
      try {
        const items = await fetchAIAssistantAvatarOptions();
        if (isMounted) {
          setAvatars(items);
        }
      } catch (error) {
        console.error('加载形象列表失败:', error);
      } finally {
        if (isMounted) {
          setLoadingAvatar(false);
        }
      }
    };

    const loadKnowledgeBases = async () => {
      setLoadingKnowledge(true);
      try {
        const items = await fetchAIAssistantKnowledgeBaseOptions();
        if (isMounted) {
          setKnowledgeBases(items);
          setConfig((prev) => ({
            ...prev,
            knowledgeBaseIds: prev.knowledgeBaseIds.filter((id) =>
              items.some((item) => item.id === id),
            ),
          }));
        }
      } catch (error) {
        console.error('加载知识库列表失败:', error);
      } finally {
        if (isMounted) {
          setLoadingKnowledge(false);
        }
      }
    };

    void loadAIConfig();
    void loadVoices();
    void loadAvatars();
    void loadKnowledgeBases();

    return () => {
      isMounted = false;
    };
  }, []);

  const handleSave = async () => {
    setLoading(true);
    try {
      const assistantId = await saveAIAssistantConfig(config, presetQAs);

      show('AI配置保存成功', { type: 'success' });
      if (!config.id && assistantId) {
        setConfig((prev) => ({ ...prev, id: assistantId }));
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : '保存失败，请稍后重试';
      show(message, { type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const addQA = () => {
    if (!newQuestion.trim()) {
      show('请输入问题', { type: 'warning' });
      return;
    }
    setPresetQAs((prev) => [
      ...prev,
      { id: String(Date.now()), question: newQuestion.trim(), answer: newAnswer.trim() },
    ]);
    setNewQuestion('');
    setNewAnswer('');
    setShowAddQA(false);
  };

  const removeQA = (id: string) => {
    setPresetQAs((prev) => prev.filter((q) => q.id !== id));
  };

  // 排除某个文件
  const addGreeting = () => {
    setConfig((prev) => ({
      ...prev,
      greetings: [...prev.greetings, ''],
    }));
  };

  const removeGreeting = (index: number) => {
    setConfig((prev) => ({
      ...prev,
      greetings: prev.greetings.filter((_, i) => i !== index),
    }));
  };

  const updateGreeting = (index: number, value: string) => {
    setConfig((prev) => ({
      ...prev,
      greetings: prev.greetings.map((g, i) => (i === index ? value : g)),
    }));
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
            <p className="page-subtitle">配置 AI 助手的基本信息、问答和知识库</p>
          </div>
        </div>
      </div>

      <div className="config-form">
        {/* 基本信息 */}
        <div className="form-section">
          <div className="section-header">
            <i className="fas fa-robot" style={{ color: '#605DFF' }}></i>
            <div className="section-title">基本信息</div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">AI助手名称</label>
              <input
                type="text"
                className="form-input"
                value={config.aiName}
                onChange={(e) => setConfig((prev) => ({ ...prev, aiName: e.target.value }))}
                placeholder="请输入AI助手名称"
              />
            </div>
            <div className="form-group">
              <label className="form-label">
                关联形象
                {loadingAvatar && <span className="loading-text">加载中...</span>}
              </label>
              <FormSelect
                value={config.avatarId}
                onChange={(e) => setConfig((prev) => ({ ...prev, avatarId: e.target.value }))}
                disabled={loadingAvatar}
              >
                <option value="">请选择形象</option>
                {avatars.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </FormSelect>
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">
                关联声音
                {loadingVoice && <span className="loading-text">加载中...</span>}
              </label>
              <FormSelect
                value={config.voiceId}
                onChange={(e) => setConfig((prev) => ({ ...prev, voiceId: e.target.value }))}
                disabled={loadingVoice}
              >
                <option value="">请选择声音</option>
                {voices.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name}
                  </option>
                ))}
              </FormSelect>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">系统提示词（设定）</label>
            <textarea
              className="form-textarea"
              value={config.systemPrompt}
              onChange={(e) => setConfig((prev) => ({ ...prev, systemPrompt: e.target.value }))}
              placeholder="请输入系统提示词，定义 AI 助手的角色和行为"
              rows={4}
            />
          </div>
        </div>

        {/* 开场白 */}
        <div className="form-section">
          <div className="section-header">
            <i className="fas fa-comment-dots" style={{ color: '#22c55e' }}></i>
            <div className="section-title">开场白 ({config.greetings.length})</div>
            <button onClick={addGreeting} className="btn-add-inline" type="button">
              <i className="fas fa-plus"></i> 添加
            </button>
          </div>
          {config.greetings.length === 0 && (
            <div className="empty-hint">暂无开场白，点击"添加"按钮新增</div>
          )}
          {config.greetings.map((g, index) => (
            <div key={index} className="question-item" style={{ marginBottom: '8px' }}>
              <span className="question-number">{index + 1}</span>
              <input
                type="text"
                className="form-input greeting-input"
                value={g}
                onChange={(e) => updateGreeting(index, e.target.value)}
                placeholder="请输入开场白内容"
              />
              <button onClick={() => removeGreeting(index)} className="question-remove" type="button">
                <i className="fas fa-times"></i>
              </button>
            </div>
          ))}
        </div>

        {/* 预设问答 */}
        <div className="form-section">
          <div className="section-header">
            <i className="fas fa-question-circle" style={{ color: '#f59e0b' }}></i>
            <div className="section-title">预设问答 ({presetQAs.length})</div>
            <button onClick={() => setShowAddQA(true)} className="btn-add-inline" type="button">
              <i className="fas fa-plus"></i> 添加问答
            </button>
          </div>

          {presetQAs.length === 0 && (
            <div className="empty-hint">暂无预设问答，点击"添加问答"按钮新增</div>
          )}

          {presetQAs.length > 0 && (
            <div className="preset-table">
              <div className="preset-table-header">
                <span>问题</span>
                <span>答案</span>
                <span>操作</span>
              </div>
              <div className="preset-table-body">
                {presetQAs.map((qa) => (
                  <div key={qa.id} className="preset-row">
                    <p className="cell-question">{qa.question}</p>
                    <p className="cell-answer">{qa.answer || <span style={{ opacity: 0.4 }}>未填写答案</span>}</p>
                    <div className="cell-actions">
                      <button onClick={() => removeQA(qa.id)} className="question-remove" type="button" title="删除">
                        <i className="fas fa-trash-alt"></i>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* 知识库管理 */}
        <div className="form-section">
          <div className="section-header">
            <i className="fas fa-book" style={{ color: '#8b5cf6' }}></i>
            <div className="section-title">知识库 {loadingKnowledge && <span className="loading-text">加载中...</span>}</div>
          </div>

          {/* 知识库选择器 */}
          <div className="form-group">
            <label className="form-label">选择知识库</label>
            <div className="knowledge-selector">
              {knowledgeBases.length === 0 ? (
                <div className="empty-hint">暂无可用知识库</div>
              ) : (
                <div className="knowledge-options">
                  {knowledgeBases.map((kb) => (
                    <label key={kb.id} className="knowledge-checkbox-item">
                      <input
                        type="checkbox"
                        checked={config.knowledgeBaseIds.includes(kb.id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setConfig((prev) => ({
                              ...prev,
                              knowledgeBaseIds: [...prev.knowledgeBaseIds, kb.id],
                            }));
                          } else {
                            setConfig((prev) => ({
                              ...prev,
                              knowledgeBaseIds: prev.knowledgeBaseIds.filter((id) => id !== kb.id),
                            }));
                          }
                        }}
                      />
                      <span className="knowledge-info">
                        <span className="knowledge-name">{kb.name}</span>
                        <span className="knowledge-meta">
                          <span className={`knowledge-type-badge type-${kb.type}`}>
                            {kb.type === 'qa' ? '问答库' : '文档库'}
                          </span>
                          <span className={`knowledge-status-badge status-${kb.status}`}>
                            {kb.status === 'enabled' ? '已启用' : '已禁用'}
                          </span>
                        </span>
                      </span>
                    </label>
                  ))}
                </div>
              )}
              {config.knowledgeBaseIds.length > 0 && (
                <div className="selected-count">
                  已选择 {config.knowledgeBaseIds.length} 个知识库
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 保存按钮 */}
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
                保存配置
              </>
            )}
          </button>
        </div>
      </div>

      {/* 新增问答弹窗 */}
      {showAddQA && (
        <div className="preset-modal-mask" onClick={() => setShowAddQA(false)}>
          <div className="preset-modal" onClick={(e) => e.stopPropagation()}>
            <h3 className="modal-title">添加预设问答</h3>
            <div className="form-group">
              <label className="form-label">问题</label>
              <textarea
                className="form-textarea"
                value={newQuestion}
                onChange={(e) => setNewQuestion(e.target.value)}
                placeholder="请输入用户可能提出的问题"
                rows={3}
              />
            </div>
            <div className="form-group">
              <label className="form-label">答案</label>
              <textarea
                className="form-textarea"
                value={newAnswer}
                onChange={(e) => setNewAnswer(e.target.value)}
                placeholder="请输入 AI 助手对应该问题的回答"
                rows={4}
              />
            </div>
            <div className="modal-actions">
              <button onClick={() => setShowAddQA(false)} className="btn-cancel" type="button">
                取消
              </button>
              <button onClick={addQA} className="btn-submit" type="button">
                <i className="fas fa-plus"></i> 确认添加
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
