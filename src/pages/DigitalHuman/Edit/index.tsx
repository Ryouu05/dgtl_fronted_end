import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import FormSelect from '@/components/FormSelect';
import EmptyState from '@/components/EmptyState';
import { GenerateDigitalHumanUrl, GetDigitalHuman, UpdateDigitalHuman } from '@/services/api/digitalHuman';
import { GetFigureList } from '@/services/api/figure';
import { GetBackgroundList } from '@/services/api/background';
import { GetVoiceList } from '@/services/api/voice';
import { GetDocKnowledgeList, GetQAKnowledgeList } from '@/services/api/knowledge';
import { GetLibraryList } from '@/api/resourceLibrary';
import { LibrarySource, LibraryType } from '@/types/resourceLibrary';
import { copyToClipboard } from '@/utils/clipboard';
import { useToast } from '@/hooks/useToast';
import '../Add/Add.scss';

type TabType = 'system' | 'user';
type TerminalVersion = 'mobile' | 'pc';

interface FormData {
  id: string;
  name: string;
  description: string;
  setting: string;
  intro: string;
  figure: string;
  background: string;
  voice: string;
  voiceSpeed: number;
  voicePitch: number;
  knowledgeBases: string[];
  resourceLibraries: string[];
  terminalVersion: TerminalVersion;
  wakeWords: string[];
  wakeSensitivity: number;
  interruptWords: string[];
  interruptSensitivity: number;
  openingWords: string[];
  waitingWords: string[];
  enabled: boolean;
}

interface KnowledgeOption {
  id: string;
  name: string;
  type: 'doc' | 'qa';
  count: number;
  status: number;
  updatedAt?: number;
}

interface ResourceOption {
  id: string;
  name: string;
  type: 'video' | 'doc';
  fileCount: number;
  status: number;
  updatedAt?: number;
}

interface KnowledgeConfigPayload {
  knowledgeBaseIds: string[];
  resourceLibraryIds: string[];
  terminalVersion: TerminalVersion;
  wakeWords: string[];
  wakeSensitivity: number;
  interruptWords: string[];
  interruptSensitivity: number;
}

const defaultFormData: FormData = {
  id: '',
  name: '',
  description: '',
  setting: '',
  intro: '',
  figure: '',
  background: '',
  voice: '',
  voiceSpeed: 1.0,
  voicePitch: 1.0,
  knowledgeBases: [],
  resourceLibraries: [],
  terminalVersion: 'mobile',
  wakeWords: [''],
  wakeSensitivity: 0.5,
  interruptWords: [''],
  interruptSensitivity: 0.5,
  openingWords: [''],
  waitingWords: [''],
  enabled: true
};

function parseStringArray(raw?: string, fallback: string[] = ['']) {
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function parseKnowledgeConfig(raw?: string) {
  const defaults = {
    knowledgeBases: [] as string[],
    resourceLibraries: [] as string[],
    terminalVersion: 'mobile' as TerminalVersion,
    wakeWords: [''],
    wakeSensitivity: 0.5,
    interruptWords: [''],
    interruptSensitivity: 0.5
  };

  if (!raw) return defaults;

  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return { ...defaults, knowledgeBases: parsed };
    }
    const cfg = parsed as Partial<KnowledgeConfigPayload> & { knowledgeIds?: string[] };
    return {
      ...defaults,
      knowledgeBases: Array.isArray(cfg.knowledgeBaseIds)
        ? cfg.knowledgeBaseIds
        : (Array.isArray(cfg.knowledgeIds) ? cfg.knowledgeIds : []),
      resourceLibraries: Array.isArray(cfg.resourceLibraryIds) ? cfg.resourceLibraryIds : [],
      terminalVersion: cfg.terminalVersion === 'pc' ? 'pc' : 'mobile',
      wakeWords: Array.isArray(cfg.wakeWords) && cfg.wakeWords.length > 0 ? cfg.wakeWords : [''],
      wakeSensitivity: typeof cfg.wakeSensitivity === 'number' ? cfg.wakeSensitivity : 0.5,
      interruptWords: Array.isArray(cfg.interruptWords) && cfg.interruptWords.length > 0 ? cfg.interruptWords : [''],
      interruptSensitivity: typeof cfg.interruptSensitivity === 'number' ? cfg.interruptSensitivity : 0.5
    };
  } catch {
    return defaults;
  }
}

export default function AvatarEdit() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { show } = useToast();
  const [currentStep, setCurrentStep] = useState(1);
  const totalSteps = 4;
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [accessUrl, setAccessUrl] = useState('');
  const [formData, setFormData] = useState<FormData>({ ...defaultFormData, id: id || '' });
  const [resourceTab, setResourceTab] = useState<TabType>('system');

  const [figures, setFigures] = useState<any[]>([]);
  const [backgrounds, setBackgrounds] = useState<any[]>([]);
  const [voices, setVoices] = useState<any[]>([]);
  const [knowledgeOptions, setKnowledgeOptions] = useState<KnowledgeOption[]>([]);
  const [resourceOptions, setResourceOptions] = useState<ResourceOption[]>([]);

  const clientLink = useMemo(() => accessUrl || '', [accessUrl]);

  const formatTime = (timestamp?: number) => {
    if (!timestamp) return '-';
    return new Date(timestamp).toLocaleString('zh-CN');
  };

  const updateField = <K extends keyof FormData>(field: K, value: FormData[K]) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    GetDigitalHuman({ id })
      .then((res: any) => {
        if (res?.code !== 200 || !res?.result) return;
        const data = res.result;
        const cfg = parseKnowledgeConfig(data.knowledgeIds);

        // 处理accessUrl，构建完整的客户端访问链接
        let accessUrl = data.accessUrl || '';
        if (accessUrl) {
          if (accessUrl.startsWith('/client/')) {
            // 旧格式: /client/{id} -> 新格式: 完整URL
            const idFromUrl = accessUrl.replace('/client/', '');
            accessUrl = `https://192.168.0.198/upload/websrc/a8970bd5d4d34ba183f911d617b6b839/?digitalHumanId=${idFromUrl}`;
          } else if (accessUrl.startsWith('?digitalHumanId=')) {
            // 新格式但没有基础URL，添加基础URL
            accessUrl = `https://192.168.0.198/upload/websrc/a8970bd5d4d34ba183f911d617b6b839/${accessUrl}`;
          }
        }

        setAccessUrl(accessUrl);
        const ownerUserId = data.userId || data.UserId || data.user_id || '';
        setResourceTab(ownerUserId ? 'user' : 'system');
        setFormData({
          id,
          name: data.name || '',
          description: data.description || '',
          setting: data.setting || '',
          intro: data.introduction || '',
          figure: data.avatarId || '',
          background: data.backgroundId || '',
          voice: data.voiceId || '',
          voiceSpeed: data.voiceSpeed || 1.0,
          voicePitch: data.voicePitch || 1.0,
          knowledgeBases: cfg.knowledgeBases,
          resourceLibraries: cfg.resourceLibraries,
          terminalVersion: cfg.terminalVersion,
          wakeWords: cfg.wakeWords,
          wakeSensitivity: cfg.wakeSensitivity,
          interruptWords: cfg.interruptWords,
          interruptSensitivity: cfg.interruptSensitivity,
          openingWords: parseStringArray(data.greetings),
          waitingWords: parseStringArray(data.waitWords),
          enabled: data.status === 1
        });
      })
      .catch((error) => {
        console.error('load digital human failed', error);
        show('加载数据失败', { type: 'error' });
      })
      .finally(() => setLoading(false));
  }, [id, show]);

  useEffect(() => {
    const run = async () => {
      try {
        const [figureRes, bgRes, voiceRes] = await Promise.all([
          GetFigureList({ tab: resourceTab }) as any,
          GetBackgroundList({ tab: resourceTab }) as any,
          GetVoiceList({ tab: resourceTab }) as any
        ]);
        setFigures(figureRes?.result?.records || figureRes?.result?.list || []);
        setBackgrounds(bgRes?.result?.records || bgRes?.result?.list || []);
        setVoices(voiceRes?.result?.records || voiceRes?.result?.list || []);
      } catch (error) {
        console.error('load base resources failed', error);
      }
    };
    run();
  }, [resourceTab]);

  useEffect(() => {
    const run = async () => {
      try {
        const [docRes, qaRes] = await Promise.all([
          GetDocKnowledgeList({ tab: resourceTab }) as any,
          GetQAKnowledgeList({ tab: resourceTab }) as any
        ]);
        const docRecords = docRes?.result?.records || docRes?.result?.list || [];
        const qaRecords = qaRes?.result?.records || qaRes?.result?.list || [];
        const docs: KnowledgeOption[] = (Array.isArray(docRecords) ? docRecords : []).map((item: any) => ({
          id: item.id || item.Id || item.baseEntity?.id || '',
          name: item.name || item.Name || item.baseEntity?.name || '',
          type: 'doc',
          count: Number(item.fileCount || item.FileCount || 0),
          status: Number(item.status || item.Status || 1),
          updatedAt: Number(item.updateTime || item.updatedAt || item.createTime || 0) || undefined
        })).filter((item: KnowledgeOption) => item.id && item.name);
        const qas: KnowledgeOption[] = (Array.isArray(qaRecords) ? qaRecords : []).map((item: any) => ({
          id: item.id || item.Id || item.baseEntity?.id || '',
          name: item.name || item.Name || item.baseEntity?.name || '',
          type: 'qa',
          count: Number(item.qaCount || item.QaCount || 0),
          status: Number(item.status || item.Status || 1),
          updatedAt: Number(item.updateTime || item.updatedAt || item.createTime || 0) || undefined
        })).filter((item: KnowledgeOption) => item.id && item.name);
        setKnowledgeOptions([...docs, ...qas]);
      } catch (error) {
        console.error('load knowledge options failed', error);
        setKnowledgeOptions([]);
      }
    };
    run();
  }, [resourceTab]);

  useEffect(() => {
    const run = async () => {
      try {
        const source = resourceTab === 'system' ? LibrarySource.SYSTEM : LibrarySource.USER;
        const [videoRes, docRes] = await Promise.all([
          GetLibraryList({ source, page: 1, pageSize: 200 }, LibraryType.VIDEO, true) as any,
          GetLibraryList({ source, page: 1, pageSize: 200 }, LibraryType.DOC, true) as any
        ]);
        const videos: ResourceOption[] = (videoRes?.result?.records || []).map((item: any) => ({
          id: item.id || '',
          name: item.name || '',
          type: 'video',
          fileCount: Number(item.fileCount || 0),
          status: Number(item.status || 1),
          updatedAt: Number(item.updateTime || item.updatedAt || item.createTime || 0) || undefined
        })).filter((item: ResourceOption) => item.id && item.name);
        const docs: ResourceOption[] = (docRes?.result?.records || []).map((item: any) => ({
          id: item.id || '',
          name: item.name || '',
          type: 'doc',
          fileCount: Number(item.fileCount || 0),
          status: Number(item.status || 1),
          updatedAt: Number(item.updateTime || item.updatedAt || item.createTime || 0) || undefined
        })).filter((item: ResourceOption) => item.id && item.name);
        setResourceOptions([...videos, ...docs]);
      } catch (error) {
        console.error('load resource options failed', error);
        setResourceOptions([]);
      }
    };
    run();
  }, [resourceTab]);

  const toggleItem = (field: 'knowledgeBases' | 'resourceLibraries', value: string) => {
    setFormData((prev) => ({
      ...prev,
      [field]: prev[field].includes(value)
        ? prev[field].filter((id) => id !== value)
        : [...prev[field], value]
    }));
  };

  const renderKnowledgeSelector = () => {
    if (knowledgeOptions.length === 0) {
      return <EmptyState icon="book" text="暂无可关联知识库" size="small" className="word-empty-state" />;
    }

    return (
      <div className="link-table-wrap">
        <table className="link-table">
          <thead>
            <tr>
              <th>名称</th>
              <th>类型</th>
              <th>内容数量</th>
              <th>状态</th>
              <th>更新时间</th>
            </tr>
          </thead>
          <tbody>
            {knowledgeOptions.map((kb) => (
              <tr
                key={`${kb.type}-${kb.id}`}
                className={formData.knowledgeBases.includes(kb.id) ? 'selected' : ''}
                onClick={() => toggleItem('knowledgeBases', kb.id)}
              >
                <td>{kb.name}</td>
                <td><span className={`type-tag ${kb.type}`}>{kb.type === 'doc' ? '文档' : '问答'}</span></td>
                <td>{kb.count}</td>
                <td>
                  <span className={`status-tag ${kb.status === 1 ? 'enabled' : 'disabled'}`}>
                    {kb.status === 1 ? '启用' : '禁用'}
                  </span>
                </td>
                <td>{formatTime(kb.updatedAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  const renderResourceSelector = () => {
    if (resourceOptions.length === 0) {
      return <EmptyState icon="folder-open" text="暂无可关联资源库" size="small" className="word-empty-state" />;
    }

    return (
      <div className="link-table-wrap">
        <table className="link-table">
          <thead>
            <tr>
              <th>名称</th>
              <th>类型</th>
              <th>文件数量</th>
              <th>状态</th>
              <th>更新时间</th>
            </tr>
          </thead>
          <tbody>
            {resourceOptions.map((item) => (
              <tr
                key={`${item.type}-${item.id}`}
                className={formData.resourceLibraries.includes(item.id) ? 'selected' : ''}
                onClick={() => toggleItem('resourceLibraries', item.id)}
              >
                <td>{item.name}</td>
                <td><span className={`type-tag ${item.type}`}>{item.type === 'video' ? '视频' : '文档'}</span></td>
                <td>{item.fileCount}</td>
                <td>
                  <span className={`status-tag ${item.status === 1 ? 'enabled' : 'disabled'}`}>
                    {item.status === 1 ? '启用' : '禁用'}
                  </span>
                </td>
                <td>{formatTime(item.updatedAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  const addWordItem = (field: 'openingWords' | 'waitingWords' | 'wakeWords' | 'interruptWords') => {
    setFormData((prev) => ({ ...prev, [field]: [...prev[field], ''] }));
  };

  const updateWordItem = (field: 'openingWords' | 'waitingWords' | 'wakeWords' | 'interruptWords', index: number, value: string) => {
    setFormData((prev) => ({
      ...prev,
      [field]: prev[field].map((item, idx) => (idx === index ? value : item))
    }));
  };

  const removeWordItem = (field: 'openingWords' | 'waitingWords' | 'wakeWords' | 'interruptWords', index: number) => {
    setFormData((prev) => ({
      ...prev,
      [field]: prev[field].filter((_, idx) => idx !== index)
    }));
  };

  const trimWordList = (list: string[]) => list.map((item) => item.trim()).filter(Boolean);

  const validateStep = (step: number) => {
    if (step === 1 && !formData.name.trim()) {
      show('请输入数字人名称', { type: 'error' });
      return false;
    }
    if (step === 2 && (!formData.figure || !formData.background || !formData.voice)) {
      show('请完整选择形象、背景和声音', { type: 'error' });
      return false;
    }
    if (step === 3) {
      if (trimWordList(formData.openingWords).length === 0 || trimWordList(formData.waitingWords).length === 0) {
        show('请至少填写一条开场白和等待词', { type: 'error' });
        return false;
      }
      if (formData.terminalVersion === 'pc') {
        if (trimWordList(formData.wakeWords).length === 0 || trimWordList(formData.interruptWords).length === 0) {
          show('PC端请至少填写一条唤醒词和打断词', { type: 'error' });
          return false;
        }
      }
    }
    return true;
  };

  const changeStep = (direction: number) => {
    const next = currentStep + direction;
    if (direction > 0 && !validateStep(currentStep)) return;
    if (next >= 1 && next <= totalSteps) setCurrentStep(next);
  };

  const handleSubmit = async () => {
    if (!validateStep(3) || submitting) return;
    setSubmitting(true);
    try {
      const payload: Record<string, unknown> = {
        id: formData.id,
        name: formData.name,
        description: formData.description || undefined,
        setting: formData.setting || undefined,
        introduction: formData.intro || undefined,
        avatarId: formData.figure || undefined,
        backgroundId: formData.background || undefined,
        voiceId: formData.voice || undefined,
        voiceSpeed: formData.voiceSpeed,
        voicePitch: formData.voicePitch,
        status: formData.enabled ? 1 : 2,
        greetings: JSON.stringify(trimWordList(formData.openingWords)),
        waitWords: JSON.stringify(trimWordList(formData.waitingWords)),
        knowledgeIds: JSON.stringify({
          knowledgeBaseIds: formData.knowledgeBases,
          resourceLibraryIds: formData.resourceLibraries,
          terminalVersion: formData.terminalVersion,
          wakeWords: formData.terminalVersion === 'pc' ? trimWordList(formData.wakeWords) : [],
          wakeSensitivity: formData.wakeSensitivity,
          interruptWords: formData.terminalVersion === 'pc' ? trimWordList(formData.interruptWords) : [],
          interruptSensitivity: formData.interruptSensitivity
        } as KnowledgeConfigPayload)
      };

      const res = await UpdateDigitalHuman(payload) as any;
      if (res?.code !== 200) throw new Error(res?.message || '保存失败');
      show('保存成功', { type: 'success' });
      setTimeout(() => navigate('/figure'), 800);
    } catch (error: any) {
      show(error?.message || '保存失败', { type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const renderWordList = (
    field: 'openingWords' | 'waitingWords' | 'wakeWords' | 'interruptWords',
    label: string,
    placeholder: string,
    maxLength: number
  ) => (
    <div className="form-group">
      <div className="form-label-row">
        <label className="form-label">{label}</label>
        <button type="button" className="add-item-btn" onClick={() => addWordItem(field)}>
          <i className="fas fa-plus"></i><span>新增</span>
        </button>
      </div>
      <div className="word-items-list">
        {formData[field].map((word, index) => (
          <div key={`${field}-${index}`} className="word-item">
            <input type="text" className="form-input" placeholder={placeholder} value={word} onChange={(e) => updateWordItem(field, index, e.target.value)} maxLength={maxLength} />
            {formData[field].length > 1 && (
              <button type="button" className="remove-item-btn" onClick={() => removeWordItem(field, index)} title="删除">
                <i className="fas fa-times"></i>
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="avatar-add-page">
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>加载中...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="avatar-add-page">
      <div className="page-header">
        <div className="header-left">
          <Link to="/figure" className="back-btn"><i className="fas fa-arrow-left"></i></Link>
          <h1 className="page-title">编辑数字人</h1>
        </div>
      </div>

      <div className="steps-container">
        <div className={`step-item ${currentStep >= 1 ? 'active' : ''}`}><div className="step-number">1</div><div className="step-label">基本信息</div></div>
        <div className={`step-line ${currentStep >= 2 ? 'active' : ''}`}></div>
        <div className={`step-item ${currentStep >= 2 ? 'active' : ''}`}><div className="step-number">2</div><div className="step-label">形象声音</div></div>
        <div className={`step-line ${currentStep >= 3 ? 'active' : ''}`}></div>
        <div className={`step-item ${currentStep >= 3 ? 'active' : ''}`}><div className="step-number">3</div><div className="step-label">终端与资源</div></div>
        <div className={`step-line ${currentStep >= 4 ? 'active' : ''}`}></div>
        <div className={`step-item ${currentStep >= 4 ? 'active' : ''}`}><div className="step-number">4</div><div className="step-label">确认</div></div>
      </div>

      <div className="form-container">
        {currentStep === 1 && (
          <div className="step-content">
            <h2 className="section-title">基本信息</h2>
            <div className="form-group">
              <label className="form-label">名称 <span className="required">*</span></label>
              <input type="text" className="form-input" value={formData.name} onChange={(e) => updateField('name', e.target.value)} maxLength={10} />
            </div>
            <div className="form-group"><label className="form-label">描述</label><textarea className="form-textarea" value={formData.description} onChange={(e) => updateField('description', e.target.value)} rows={3} maxLength={50} /></div>
            <div className="form-group"><label className="form-label">设定</label><textarea className="form-textarea" value={formData.setting} onChange={(e) => updateField('setting', e.target.value)} rows={6} maxLength={2000} /></div>
            <div className="form-group"><label className="form-label">自我介绍</label><textarea className="form-textarea" value={formData.intro} onChange={(e) => updateField('intro', e.target.value)} rows={4} maxLength={500} /></div>
          </div>
        )}

        {currentStep === 2 && (
          <div className="step-content">
            <h2 className="section-title">形象与声音</h2>
            <div className="form-group">
              <label className="form-label">选择形象 <span className="required">*</span></label>
              <FormSelect value={formData.figure} onChange={(e) => updateField('figure', e.target.value)}>
                <option value="">请选择形象</option>
                {figures.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
              </FormSelect>
            </div>
            <div className="form-group">
              <label className="form-label">选择背景 <span className="required">*</span></label>
              <FormSelect value={formData.background} onChange={(e) => updateField('background', e.target.value)}>
                <option value="">请选择背景</option>
                {backgrounds.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
              </FormSelect>
            </div>
            <div className="form-group">
              <label className="form-label">选择声音 <span className="required">*</span></label>
              <FormSelect value={formData.voice} onChange={(e) => updateField('voice', e.target.value)}>
                <option value="">请选择声音</option>
                {voices.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
              </FormSelect>
            </div>
          </div>
        )}

        {currentStep === 3 && (
          <div className="step-content">
            <h2 className="section-title">终端与资源配置</h2>
            <div className="form-group">
              <label className="form-label">终端版本</label>
              <div className="owner-type-wrapper">
                <button type="button" className={`type-option ${formData.terminalVersion === 'mobile' ? 'active' : ''}`} onClick={() => updateField('terminalVersion', 'mobile')}>
                  <i className="fas fa-mobile-alt"></i><span>移动端</span>
                </button>
                <button type="button" className={`type-option ${formData.terminalVersion === 'pc' ? 'active' : ''}`} onClick={() => updateField('terminalVersion', 'pc')}>
                  <i className="fas fa-desktop"></i><span>PC端</span>
                </button>
              </div>
            </div>

            {formData.terminalVersion === 'pc' && (
              <>
                {renderWordList('wakeWords', '唤醒词', '请输入唤醒词', 30)}
                <div className="form-group">
                  <label className="form-label">唤醒词灵敏度</label>
                  <input type="range" className="form-slider" min="0" max="1" step="0.05" value={formData.wakeSensitivity} onChange={(e) => updateField('wakeSensitivity', parseFloat(e.target.value))} />
                  <div className="slider-labels"><span>0</span><span className="slider-value">{formData.wakeSensitivity.toFixed(2)}</span><span>1</span></div>
                </div>
                {renderWordList('interruptWords', '打断词', '请输入打断词', 30)}
                <div className="form-group">
                  <label className="form-label">打断词灵敏度</label>
                  <input type="range" className="form-slider" min="0" max="1" step="0.05" value={formData.interruptSensitivity} onChange={(e) => updateField('interruptSensitivity', parseFloat(e.target.value))} />
                  <div className="slider-labels"><span>0</span><span className="slider-value">{formData.interruptSensitivity.toFixed(2)}</span><span>1</span></div>
                </div>
              </>
            )}

            {renderWordList('openingWords', '开场白', '请输入开场白（不超过200字）', 200)}
            {renderWordList('waitingWords', '等待词', '请输入等待词（不超过20字）', 20)}

            <div className="form-group">
              <label className="form-label">关联知识库</label>
              <div className="checkbox-group">
                {renderKnowledgeSelector()}
                {false && (knowledgeOptions.length > 0 ? knowledgeOptions.map((kb) => (
                  <label className="checkbox-item" key={`${kb.type}-${kb.id}`}>
                    <input type="checkbox" checked={formData.knowledgeBases.includes(kb.id)} onChange={() => toggleItem('knowledgeBases', kb.id)} />
                    <span>{kb.name} ({kb.type === 'doc' ? '文档' : '问答'})</span>
                  </label>
                )) : <EmptyState icon="book" text="暂无可关联知识库" size="small" className="word-empty-state" />)}
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">关联资源库</label>
              <div className="checkbox-group">
                {renderResourceSelector()}
                {false && (resourceOptions.length > 0 ? resourceOptions.map((item) => (
                  <label className="checkbox-item" key={`${item.type}-${item.id}`}>
                    <input type="checkbox" checked={formData.resourceLibraries.includes(item.id)} onChange={() => toggleItem('resourceLibraries', item.id)} />
                    <span>{item.name} ({item.type === 'video' ? '视频' : '文档'})</span>
                  </label>
                )) : <EmptyState icon="folder-open" text="暂无可关联资源库" size="small" className="word-empty-state" />)}
              </div>
            </div>
          </div>
        )}

        {currentStep === 4 && (
          <div className="step-content">
            <h2 className="section-title">确认信息</h2>
            <div className="confirm-section">
              <div className="confirm-title">基本信息</div>
              <div className="confirm-content">
                <div className="confirm-item"><span className="confirm-label">名称：</span><span className="confirm-value">{formData.name || '-'}</span></div>
                <div className="confirm-item"><span className="confirm-label">终端：</span><span className="confirm-value">{formData.terminalVersion === 'pc' ? 'PC端' : '移动端'}</span></div>
              </div>
            </div>
            <div className="confirm-section">
              <div className="confirm-title">客户端链接</div>
              <div className="client-link-card">
                <div className="client-link-info">
                  <div className="link-hint">💡 客户端可以通过此链接与数字人进行对话</div>
                  <div className="client-link-row">
                    <input type="text" value={clientLink} className="client-link-input" readOnly />
                    <button
                      type="button"
                      className="client-link-btn primary"
                      onClick={() => {
                        copyToClipboard(clientLink).then((ok) => show(ok ? '链接已复制' : '复制失败', { type: ok ? 'success' : 'error' }));
                      }}
                    >
                      <i className="fas fa-copy"></i>复制
                    </button>
                  </div>
                  <div className="client-link-actions">
                    <button
                      type="button"
                      className="action-link-btn"
                      onClick={async () => {
                        if (!id) return;
                        try {
                          const data = await GenerateDigitalHumanUrl({ id }) as any;
                          if (data?.code === 200 && data?.result) {
                            setAccessUrl(data.result);
                            show('链接已更新', { type: 'success' });
                          } else {
                            throw new Error(data?.message || '生成链接失败');
                          }
                        } catch (error: any) {
                          show(error?.message || '生成链接失败', { type: 'error' });
                        }
                      }}
                    >
                      <i className="fas fa-sync-alt"></i>重新生成链接
                    </button>
                  </div>
                </div>
              </div>
            </div>
            <div className="confirm-section">
              <div className="confirm-title">状态设置</div>
              <label className="checkbox-item">
                <input type="checkbox" checked={formData.enabled} onChange={(e) => updateField('enabled', e.target.checked)} />
                <span>启用数字人</span>
              </label>
            </div>
          </div>
        )}

        <div className="form-actions">
          <button type="button" className="btn btn-secondary" onClick={() => changeStep(-1)} disabled={currentStep === 1}>上一步</button>
          {currentStep < totalSteps ? (
            <button type="button" className="btn btn-primary" onClick={() => changeStep(1)}>下一步</button>
          ) : (
            <button type="button" className="btn btn-success" onClick={handleSubmit} disabled={submitting}>
              {submitting ? '保存中...' : '保存'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
