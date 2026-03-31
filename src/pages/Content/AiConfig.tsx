import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import FormSelect from '@/components/FormSelect';
import { GetAIAssistant, GetAIAssistantList, SaveAIAssistant, UpdateAIAssistant } from '@/api/aiAssistant.ts';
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
    temperature: 0.7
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
      console.log('开始加载AI配置...');

      // 查询所有记录，按更新时间排序，获取最新的一条
      const listRes = await GetAIAssistantList({ page: 1, pageSize: 100 }) as any;
      console.log('AI配置列表响应:', listRes);

      if (listRes?.code === 200 && listRes?.result?.records?.length > 0) {
        // 获取最新更新的记录（按 createTime 或 updateTime 排序）
        const records = listRes.result.records;
        const latestRecord = records.sort((a: any, b: any) => {
          const timeA = a.updateTime || a.createTime || 0;
          const timeB = b.updateTime || b.createTime || 0;
          return timeB - timeA;
        })[0];

        console.log('找到最新的AI配置:', latestRecord);
        console.log('记录总数:', records.length, '，最新记录ID:', latestRecord.id);

        setConfig({
          id: latestRecord.id || '',
          aiName: latestRecord.name || latestRecord.aiName || 'AI助手',
          welcomeMessage: latestRecord.welcomeMessage || '您好，我是AI助手，有什么可以帮助您的吗？',
          knowledgeBaseId: latestRecord.knowledgeBaseId || '',
          maxTokens: latestRecord.maxTokens || 2000,
          temperature: latestRecord.temperature || 0.7
        });
        if (latestRecord.presetQuestions) {
          try {
            // 后端返回的可能是数组格式，也可能是JSON字符串
            let questions = latestRecord.presetQuestions;
            if (typeof questions === 'string') {
              questions = JSON.parse(questions);
            }
            // 将字符串数组转换为PresetQuestion对象数组
            if (Array.isArray(questions)) {
              setPresetQuestions(questions.map((q: string, index: number) => ({
                id: index + 1,
                question: q
              })));
            }
          } catch (e) {
            console.error('解析presetQuestions失败:', e);
          }
        }
      } else {
        console.log('没有找到已保存的AI配置，使用默认值');
        // 设置默认的预设问题
        setPresetQuestions([
          { id: 1, question: '如何使用数字人系统？' },
          { id: 2, question: '如何创建新的数字人？' },
          { id: 3, question: '如何上传形象和声音？' }
        ]);
      }
    } catch (error) {
      console.error('加载AI配置失败:', error);
    }
  };

  const loadKnowledgeBases = async () => {
    setLoadingKB(true);
    try {
      console.log('开始加载知识库列表...');
      const [docRes, qaRes] = await Promise.all([
        GetDocKnowledgeList({ tab: 'system' }) as any,
        GetQAKnowledgeList({ tab: 'system' }) as any
      ]);

      console.log('文档知识库响应:', docRes);
      console.log('问答知识库响应:', qaRes);

      const allKnowledgeBases: KnowledgeBase[] = [];

      if (docRes?.code === 200) {
        let docRecords = docRes?.result?.records || docRes?.result?.list || [];
        if (!Array.isArray(docRecords)) docRecords = [];

        const docKBs = docRecords.map((item: any) => ({
          id: item.id || item.Id || '',
          name: item.name || item.Name || '未命名知识库',
          type: 'doc' as const,
          status: item.status === 1 || item.status === 'enabled' ? 'enabled' : 'disabled'
        }));
        allKnowledgeBases.push(...docKBs);
      }

      if (qaRes?.code === 200) {
        let qaRecords = qaRes?.result?.records || qaRes?.result?.list || [];
        if (!Array.isArray(qaRecords)) qaRecords = [];

        const qaKBs = qaRecords.map((item: any) => ({
          id: item.id || item.Id || '',
          name: item.name || item.Name || '未命名知识库',
          type: 'qa' as const,
          status: item.status === 1 || item.status === 'enabled' ? 'enabled' : 'disabled'
        }));
        allKnowledgeBases.push(...qaKBs);
      }

      console.log('合并后的知识库列表:', allKnowledgeBases);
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
        presetQuestions: presetQuestions.map(q => q.question)
      };

      console.log('开始保存AI配置，当前ID:', config.id);
      console.log('保存数据:', payload);
      console.log('当前预设问题数量:', presetQuestions.length);
      console.log('预设问题详情:', presetQuestions);

      let response;
      if (config.id) {
        console.log('更新AI配置，ID:', config.id);
        response = await UpdateAIAssistant({ id: config.id, ...payload }) as any;
      } else {
        console.log('创建新AI配置');
        response = await SaveAIAssistant(payload) as any;
      }

      console.log('AI配置保存响应:', response);

      if (response.code === 200) {
        show('AI配置保存成功！', { type: 'success' });
        if (!config.id && response.result?.id) {
          console.log('保存成功，设置ID:', response.result.id);
          setConfig(prev => ({ ...prev, id: response.result.id }));
        }
      } else {
        console.error('保存失败，响应码:', response.code, '消息:', response.message);
        show(response.message || '保存失败', { type: 'error' });
      }
    } catch (error: any) {
      console.error('保存AI配置异常:', error);
      show(error.message || '保存失败，请稍后重试', { type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const addQuestion = () => {
    console.log('添加问题被调用，当前输入值:', newQuestion);
    if (newQuestion.trim()) {
      const newQuestionObj = {
        id: Date.now(),
        question: newQuestion.trim()
      };
      console.log('准备添加新问题:', newQuestionObj);
      setPresetQuestions(prev => {
        const updated = [...prev, newQuestionObj];
        console.log('更新后的问题列表:', updated);
        return updated;
      });
      setNewQuestion('');
      console.log('添加问题成功，已清空输入框');
    } else {
      console.log('输入框为空，无法添加问题');
    }
  };

  const removeQuestion = (id: number) => {
    console.log('删除问题被调用，ID:', id);
    setPresetQuestions(prev => {
      const updated = prev.filter(q => q.id !== id);
      console.log('删除后的问题列表:', updated);
      return updated;
    });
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
              <label className="form-label">
                关联知识库
                {loadingKB && <span className="loading-text">加载中...</span>}
              </label>
              <FormSelect
                value={config.knowledgeBaseId}
                onChange={(e) => setConfig(prev => ({ ...prev, knowledgeBaseId: e.target.value }))}
                disabled={loadingKB}
              >
                <option value="">请选择知识库</option>
                {knowledgeBases.map(kb => (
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
                onChange={(e) => {
                  const newValue = Number(e.target.value);
                  console.log('maxTokens 改变:', config.maxTokens, '->', newValue);
                  setConfig(prev => ({ ...prev, maxTokens: newValue }));
                }}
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
                onChange={(e) => {
                  const newValue = Number(e.target.value);
                  console.log('temperature 改变:', config.temperature, '->', newValue);
                  setConfig(prev => ({ ...prev, temperature: newValue }));
                }}
                className="range-slider"
              />
            </div>
          </div>
        </div>

        {/* 预设问题 */}
        <div className="form-section">
          <div className="section-title">预设问题 ({presetQuestions.length})</div>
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
