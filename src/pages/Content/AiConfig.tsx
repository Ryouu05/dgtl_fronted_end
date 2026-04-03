import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import FormSelect from '@/components/FormSelect';
import { GetAIAssistantList, SaveAIAssistant, UpdateAIAssistant } from '@/api/aiAssistant.ts';
import { GetDocKnowledgeList, GetQAKnowledgeList } from '@/api/knowledge';
import { useToast } from '@/hooks/useToast';
import './AiConfig.scss';

interface PresetQuestion {
  id: number;
  question: string;
}

interface KnowledgeBase {
  id: string;
  name: string;
  type: 'doc' | 'qa';
  status: 'enabled' | 'disabled';
}

export default function AiConfig() {
  const { show } = useToast();
  const [loading, setLoading] = useState(false);

  const [config, setConfig] = useState({
    id: '',
    aiName: 'AI助手',
    welcomeMessage: '您好，我是AI助手，有什么可以帮助您的吗？',
    knowledgeBaseId: '',
    maxTokens: 2000,
    temperature: 0.7,
  });
  const [presetQuestions, setPresetQuestions] = useState<PresetQuestion[]>([]);
  const [knowledgeBases, setKnowledgeBases] = useState<KnowledgeBase[]>([]);
  const [loadingKB, setLoadingKB] = useState(false);
  const [newQuestion, setNewQuestion] = useState('');

  useEffect(() => {
    loadAIConfig();
    loadKnowledgeBases();
  }, []);

  const loadAIConfig = async () => {
    try {
      const listRes = (await GetAIAssistantList({ page: 1, pageSize: 100 })) as any;

      if (listRes?.code === 200 && listRes?.result?.records?.length > 0) {
        const records = listRes.result.records;
        const latestRecord = records.sort((a: any, b: any) => {
          const timeA = a.updateTime || a.createTime || 0;
          const timeB = b.updateTime || b.createTime || 0;
          return timeB - timeA;
        })[0];

        setConfig({
          id: latestRecord.id || '',
          aiName: latestRecord.name || latestRecord.aiName || 'AI助手',
          welcomeMessage: latestRecord.welcomeMessage || '您好，我是AI助手，有什么可以帮助您的吗？',
          knowledgeBaseId: latestRecord.knowledgeBaseId || '',
          maxTokens: latestRecord.maxTokens || 2000,
          temperature: latestRecord.temperature || 0.7,
        });

        if (latestRecord.presetQuestions) {
          try {
            let questions = latestRecord.presetQuestions;
            if (typeof questions === 'string') {
              questions = JSON.parse(questions);
            }
            if (Array.isArray(questions)) {
              setPresetQuestions(
                questions.map((q: string, index: number) => ({
                  id: index + 1,
                  question: q,
                }))
              );
            }
          } catch (e) {
            console.error('解析 presetQuestions 失败:', e);
          }
        }
      } else {
        setPresetQuestions([
          { id: 1, question: '如何使用数字人系统？' },
          { id: 2, question: '如何创建新的数字人？' },
          { id: 3, question: '如何上传形象和声音？' },
        ]);
      }
    } catch (error) {
      console.error('加载 AI 配置失败:', error);
    }
  };

  const loadKnowledgeBases = async () => {
    setLoadingKB(true);
    try {
      const [docRes, qaRes] = await Promise.all([
        GetDocKnowledgeList({ tab: 'system' }) as any,
        GetQAKnowledgeList({ tab: 'system' }) as any,
      ]);

      const allKnowledgeBases: KnowledgeBase[] = [];

      if (docRes?.code === 200) {
        let docRecords = docRes?.result?.records || docRes?.result?.list || [];
        if (!Array.isArray(docRecords)) docRecords = [];

        allKnowledgeBases.push(
          ...docRecords.map((item: any) => ({
            id: item.id || item.Id || '',
            name: item.name || item.Name || '未命名知识库',
            type: 'doc' as const,
            status: item.status === 1 || item.status === 'enabled' ? 'enabled' : 'disabled',
          }))
        );
      }

      if (qaRes?.code === 200) {
        let qaRecords = qaRes?.result?.records || qaRes?.result?.list || [];
        if (!Array.isArray(qaRecords)) qaRecords = [];

        allKnowledgeBases.push(
          ...qaRecords.map((item: any) => ({
            id: item.id || item.Id || '',
            name: item.name || item.Name || '未命名知识库',
            type: 'qa' as const,
            status: item.status === 1 || item.status === 'enabled' ? 'enabled' : 'disabled',
          }))
        );
      }

      setKnowledgeBases(allKnowledgeBases);
    } catch (error) {
      console.error('加载知识库列表失败:', error);
    } finally {
      setLoadingKB(false);
    }
  };

  const handleSave = async () => {
    setLoading(true);
    try {
      const payload = {
        name: config.aiName,
        welcomeMessage: config.welcomeMessage,
        knowledgeBaseId: config.knowledgeBaseId,
        maxTokens: config.maxTokens,
        temperature: config.temperature,
        presetQuestions: presetQuestions.map((q) => q.question),
      };

      let response;
      if (config.id) {
        response = (await UpdateAIAssistant({ id: config.id, ...payload })) as any;
      } else {
        response = (await SaveAIAssistant(payload)) as any;
      }

      if (response.code === 200) {
        show('AI配置保存成功', { type: 'success' });
        if (!config.id && response.result?.id) {
          setConfig((prev) => ({ ...prev, id: response.result.id }));
        }
      } else {
        show(response.message || '保存失败', { type: 'error' });
      }
    } catch (error: any) {
      show(error.message || '保存失败，请稍后重试', { type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const addQuestion = () => {
    if (!newQuestion.trim()) return;
    setPresetQuestions((prev) => [
      ...prev,
      {
        id: Date.now(),
        question: newQuestion.trim(),
      },
    ]);
    setNewQuestion('');
  };

  const removeQuestion = (id: number) => {
    setPresetQuestions((prev) => prev.filter((q) => q.id !== id));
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
            <p className="page-subtitle">配置 AI 助手的基本信息和行为</p>
          </div>
        </div>
      </div>

      <div className="config-form">
        <div className="form-section">
          <div className="section-title">基本信息</div>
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
                关联知识库
                {loadingKB && <span className="loading-text">加载中...</span>}
              </label>
              <FormSelect
                value={config.knowledgeBaseId}
                onChange={(e) => setConfig((prev) => ({ ...prev, knowledgeBaseId: e.target.value }))}
                disabled={loadingKB}
              >
                <option value="">请选择知识库</option>
                {knowledgeBases.map((kb) => (
                  <option key={kb.id} value={kb.id} disabled={kb.status === 'disabled'}>
                    {kb.name} ({kb.type === 'doc' ? '文档' : '问答'})
                  </option>
                ))}
              </FormSelect>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">欢迎消息</label>
            <textarea
              className="form-textarea"
              value={config.welcomeMessage}
              onChange={(e) => setConfig((prev) => ({ ...prev, welcomeMessage: e.target.value }))}
              placeholder="请输入AI助手的欢迎消息"
              rows={3}
            />
          </div>
        </div>

        <div className="form-section">
          <div className="section-title">预设问题 ({presetQuestions.length})</div>
          <div className="questions-list">
            {presetQuestions.map((q, index) => (
              <div key={q.id} className="question-item">
                <span className="question-number">{index + 1}</span>
                <span className="question-text">{q.question}</span>
                <button onClick={() => removeQuestion(q.id)} className="question-remove">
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
              onKeyDown={(e) => e.key === 'Enter' && addQuestion()}
            />
            <button onClick={addQuestion} className="btn-add-question">
              <i className="fas fa-plus"></i>
              添加问题
            </button>
          </div>
        </div>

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
    </div>
  );
}
