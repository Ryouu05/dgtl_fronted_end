import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import FormSelect from '@/components/FormSelect';
import {
  GetAIAssistantList,
  SaveAIAssistant,
  UpdateAIAssistant,
} from '@/api/aiAssistant.ts';
import {
  GetDocKnowledgeList,
  GetDocKnowledgeFileList,
} from '@/api/knowledge';
import { GetVoiceList } from '@/api/voice';
import { useToast } from '@/hooks/useToast';
import './AiConfig.scss';

interface PresetQA {
  id: number;
  question: string;
  answer: string;
}

interface KnowledgeBase {
  id: string;
  name: string;
  type: 'doc' | 'qa';
  status: 'enabled' | 'disabled';
}

interface KBFile {
  id: string;
  fileName: string;
  fileSize: number;
  status: number;
  createTime: number;
  kbId?: string;
}

interface Voice {
  id: string;
  name: string;
  status: number;
}

export default function AiConfig() {
  const { show } = useToast();
  const [loading, setLoading] = useState(false);

  const [config, setConfig] = useState({
    id: '',
    aiName: 'AI助手',
    systemPrompt: '',
    greetings: ['您好！欢迎来到我们的智能客服系统。'],
    voiceId: '',
    knowledgeBaseIds: [] as string[],
    excludedFileIds: [] as string[],
    maxTokens: 2000,
    temperature: 0.7,
  });

  const [presetQAs, setPresetQAs] = useState<PresetQA[]>([]);
  const [knowledgeBases, setKnowledgeBases] = useState<KnowledgeBase[]>([]);
  const [voices, setVoices] = useState<Voice[]>([]);
  const [loadingKB, setLoadingKB] = useState(false);
  const [loadingVoice, setLoadingVoice] = useState(false);

  // 知识库文件
  const [kbFiles, setKbFiles] = useState<KBFile[]>([]);
  const [loadingFiles, setLoadingFiles] = useState(false);

  // 新增 QA 弹窗
  const [showAddQA, setShowAddQA] = useState(false);
  const [newQuestion, setNewQuestion] = useState('');
  const [newAnswer, setNewAnswer] = useState('');

  useEffect(() => {
    loadAIConfig();
    loadKnowledgeBases();
    loadVoices();
  }, []);

  // 当关联知识库变化时，加载所有选中知识库的文件列表
  useEffect(() => {
    if (config.knowledgeBaseIds.length > 0) {
      setLoadingFiles(true);
      Promise.all(config.knowledgeBaseIds.map((kbId) => loadKBFilesFor(kbId))).then((results) => {
        setKbFiles(results.flat());
        setLoadingFiles(false);
      });
    } else {
      setKbFiles([]);
      setLoadingFiles(false);
    }
  }, [config.knowledgeBaseIds]);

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
          aiName: latestRecord.name || 'AI助手',
          systemPrompt: latestRecord.systemPrompt || '',
          greetings: Array.isArray(latestRecord.greetings) ? latestRecord.greetings : ['您好！欢迎来到我们的智能客服系统。'],
          voiceId: latestRecord.voiceId || '',
          knowledgeBaseIds: Array.isArray(latestRecord.knowledgeIds) ? latestRecord.knowledgeIds : [],
          excludedFileIds: Array.isArray(latestRecord.excludedFileIds) ? latestRecord.excludedFileIds : [],
          maxTokens: latestRecord.maxTokens || 2000,
          temperature: latestRecord.temperature || 0.7,
        });

        // 解析预设问答（兼容新旧格式）
        if (latestRecord.presetQuestions) {
          try {
            let data = latestRecord.presetQuestions;
            if (typeof data === 'string') {
              data = JSON.parse(data);
            }
            if (Array.isArray(data)) {
              setPresetQAs(
                data.map((item: any, index: number) => ({
                  id: index + 1,
                  question: typeof item === 'string' ? item : (item.question || ''),
                  answer: typeof item === 'string' ? '' : (item.answer || ''),
                }))
              );
            }
          } catch (e) {
            console.error('解析 presetQuestions 失败:', e);
          }
        }
      } else {
        setPresetQAs([
          { id: 1, question: '如何使用数字人系统？', answer: '您可以创建数字人、配置形象和声音，然后通过对话或预设问答与用户互动。' },
          { id: 2, question: '如何创建新的数字人？', answer: '进入形象管理页面，上传形象图片，配置声音参数，即可快速创建数字人。' },
        ]);
      }
    } catch (error) {
      console.error('加载 AI 配置失败:', error);
    }
  };

  const loadKnowledgeBases = async () => {
    setLoadingKB(true);
    try {
      const [docRes] = await Promise.all([
        GetDocKnowledgeList({ tab: 'system' }) as any,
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

      setKnowledgeBases(allKnowledgeBases);
    } catch (error) {
      console.error('加载知识库列表失败:', error);
    } finally {
      setLoadingKB(false);
    }
  };

  const loadVoices = async () => {
    setLoadingVoice(true);
    try {
      const res = (await GetVoiceList({ page: 1, pageSize: 500, status: 0 })) as any;
      if (res?.code === 200) {
        let records = res?.result?.records || res?.result?.list || [];
        if (!Array.isArray(records)) records = [];
        setVoices(
          records.map((item: any) => ({
            id: item.id || item.Id || '',
            name: item.name || item.Name || '未命名声音',
            status: item.status ?? 0,
          }))
        );
      }
    } catch (error) {
      console.error('加载声音列表失败:', error);
    } finally {
      setLoadingVoice(false);
    }
  };

  const loadKBFilesFor = async (kbId: string): Promise<KBFile[]> => {
    try {
      const res = (await GetDocKnowledgeFileList({ kbId })) as any;
      if (res?.code === 200) {
        let files = res?.result?.list || res?.result?.records || res?.result || [];
        if (!Array.isArray(files)) files = [];
        return files.map((f: any) => ({
          id: f.id || f.Id || '',
          fileName: f.fileName || f.name || f.FileName || '未知文件',
          fileSize: f.fileSize || f.size || f.FileSize || 0,
          status: f.status ?? 1,
          createTime: f.createTime || f.CreateTime || 0,
          kbId,
        }));
      }
    } catch (error) {
      console.error('加载知识库文件列表失败:', error);
    }
    return [];
  };

  const handleSave = async () => {
    setLoading(true);
    try {
      const payload = {
        name: config.aiName,
        systemPrompt: config.systemPrompt,
        greetings: config.greetings,
        voiceId: config.voiceId,
        knowledgeIds: config.knowledgeBaseIds,
        excludedFileIds: config.excludedFileIds,
        maxTokens: config.maxTokens,
        temperature: config.temperature,
        presetQuestions: presetQAs.map(({ question, answer }) => ({ question, answer })),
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

  const addQA = () => {
    if (!newQuestion.trim()) {
      show('请输入问题', { type: 'warning' });
      return;
    }
    setPresetQAs((prev) => [
      ...prev,
      { id: Date.now(), question: newQuestion.trim(), answer: newAnswer.trim() },
    ]);
    setNewQuestion('');
    setNewAnswer('');
    setShowAddQA(false);
  };

  const removeQA = (id: number) => {
    setPresetQAs((prev) => prev.filter((q) => q.id !== id));
  };

  // 排除某个文件
  const handleExcludeFile = (fileId: string) => {
    setConfig((prev) => ({
      ...prev,
      excludedFileIds: [...prev.excludedFileIds, fileId],
    }));
    show('已排除该文件', { type: 'success' });
  };

  // 重新关联某个文件（从排除列表中移除）
  const handleIncludeFile = (fileId: string) => {
    setConfig((prev) => ({
      ...prev,
      excludedFileIds: prev.excludedFileIds.filter((id) => id !== fileId),
    }));
    show('已重新关联该文件', { type: 'success' });
  };

  // 取消关联整个知识库（同时清理该知识库下文件的排除记录）
  const handleUnlinkKB = (kbId: string) => {
    setConfig((prev) => {
      // 收集该知识库下所有文件 ID
      const kbFileIds = kbFiles
        .filter((f) => f.kbId === kbId)
        .map((f) => f.id);
      return {
        ...prev,
        knowledgeBaseIds: prev.knowledgeBaseIds.filter((id) => id !== kbId),
        // 清理该知识库下文件的排除记录
        excludedFileIds: prev.excludedFileIds.filter((id) => !kbFileIds.includes(id)),
      };
    });
    show('已取消关联该知识库', { type: 'success' });
  };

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

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  const getFileIcon = (fileName: string) => {
    const ext = fileName.split('.').pop()?.toLowerCase();
    if (ext === 'pdf') return 'fas fa-file-pdf icon-pdf';
    if (['doc', 'docx'].includes(ext || '')) return 'fas fa-file-word icon-word';
    if (['txt', 'md'].includes(ext || '')) return 'fas fa-file-alt icon-text';
    return 'fas fa-file icon-default';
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
            <div className="section-title">知识库</div>
          </div>
          <div className="form-group">
            <label className="form-label">
              关联知识库
              {loadingKB && <span className="loading-text">加载中...</span>}
            </label>
            {knowledgeBases.length === 0 && !loadingKB && (
              <div className="empty-hint">暂无可用知识库</div>
            )}
            <div className="kb-checkbox-list">
              {knowledgeBases.map((kb) => {
                const checked = config.knowledgeBaseIds.includes(kb.id);
                return (
                  <label key={kb.id} className={`kb-checkbox-item ${kb.status === 'disabled' ? 'disabled' : ''}`}>
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={kb.status === 'disabled'}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setConfig((prev) => ({
                            ...prev,
                            knowledgeBaseIds: [...prev.knowledgeBaseIds, kb.id],
                          }));
                        } else {
                          handleUnlinkKB(kb.id);
                        }
                      }}
                    />
                    <span className="kb-checkbox-label">
                      {kb.name}
                      <span className="kb-type-tag">{kb.type === 'doc' ? '文档' : '问答'}</span>
                    </span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* 知识库文件列表（按知识库分组，文件级别取消关联） */}
          {config.knowledgeBaseIds.length > 0 && (
            <div className="uploaded-files">
              {loadingFiles && (
                <div className="files-list-header" style={{ padding: '12px 16px', borderRadius: '8px', marginBottom: '12px' }}>
                  <span className="files-count">加载中...</span>
                </div>
              )}

              {config.knowledgeBaseIds.map((kbId) => {
                const kbName = knowledgeBases.find((k) => k.id === kbId)?.name || '未知知识库';
                const files = kbFiles.filter((f) => f.kbId === kbId);
                const excludedCount = files.filter((f) => config.excludedFileIds.includes(f.id)).length;
                const activeCount = files.length - excludedCount;
                return (
                  <div key={kbId} className="kb-file-group">
                    <div className="kb-file-group-header">
                      <span className="kb-file-group-name">
                        <i className="fas fa-folder-open" style={{ color: '#8b5cf6', marginRight: '6px' }}></i>
                        {kbName}
                        <span className="kb-file-count">
                          {excludedCount > 0
                            ? `（${activeCount}/${files.length} 个文件生效）`
                            : `（${files.length} 个文件）`}
                        </span>
                      </span>
                    </div>
                    {files.length === 0 && !loadingFiles && (
                      <div className="empty-hint" style={{ padding: '16px' }}>该知识库暂无文件</div>
                    )}
                    <div className="files-list">
                      {files.map((file) => {
                        const isExcluded = config.excludedFileIds.includes(file.id);
                        return (
                          <div key={file.id} className={`file-item ${isExcluded ? 'file-excluded' : ''}`}>
                            <div className="file-info">
                              <i className={getFileIcon(file.fileName)}></i>
                              <div>
                                <p className="file-name">{file.fileName}</p>
                                <p className="file-size">{formatFileSize(file.fileSize)}</p>
                              </div>
                            </div>
                            {isExcluded ? (
                              <button
                                onClick={() => handleIncludeFile(file.id)}
                                className="btn-include"
                                type="button"
                                title="重新关联"
                              >
                                <i className="fas fa-link"></i> 重新关联
                              </button>
                            ) : (
                              <button
                                onClick={() => handleExcludeFile(file.id)}
                                className="btn-unlink-file"
                                type="button"
                                title="取消关联"
                              >
                                <i className="fas fa-unlink"></i>
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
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
