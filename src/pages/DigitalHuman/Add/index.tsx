import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import FormSelect from '@/components/FormSelect';
import EmptyState from '@/components/EmptyState';
import { GetDigitalHuman, SaveDigitalHuman, UpdateDigitalHuman } from '@/api/digitalHuman';
import { GetUserList } from '@/api/user';
import { GetFigureList } from '@/api/figure';
import { GetBackgroundList } from '@/api/background';
import { GetVoiceList } from '@/api/voice';
import { GetDocKnowledgeList, GetQAKnowledgeList } from '@/api/knowledge';
import { GetLibraryList } from '@/api/resourceLibrary';
import { LibrarySource, LibraryType } from '@/types/resourceLibrary';
import { BACKGROUND_ORIENTATION_TEXT } from '@/config/index';
import { copyToClipboard } from '@/utils/clipboard';
import { isAdmin } from '@/utils/auth';
import { useToast } from '@/hooks/useToast';
import './Add.scss';

type TabType = 'system' | 'user';
type TerminalVersion = 'mobile' | 'pc';

interface FormData {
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

export default function AvatarAdd() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { show } = useToast();
  const isEdit = !!id;
  const isAdminUser = isAdmin();

  const [ownerType, setOwnerType] = useState<TabType>('system');
  const [selectedUserId, setSelectedUserId] = useState('');
  const [userList, setUserList] = useState<any[]>([]);
  const [resourceTab, setResourceTab] = useState<TabType>(isAdminUser ? 'system' : 'user');
  const [accessUrl, setAccessUrl] = useState('');

  const [formData, setFormData] = useState<FormData>(defaultFormData);
  const [loading, setLoading] = useState(false);
  const [pageLoading, setPageLoading] = useState(false);

  const [figures, setFigures] = useState<any[]>([]);
  const [backgrounds, setBackgrounds] = useState<any[]>([]);
  const [voices, setVoices] = useState<any[]>([]);
  const [knowledgeOptions, setKnowledgeOptions] = useState<KnowledgeOption[]>([]);
  const [resourceOptions, setResourceOptions] = useState<ResourceOption[]>([]);

  const formatTime = (timestamp?: number) => {
    if (!timestamp) return '-';
    return new Date(timestamp).toLocaleString('zh-CN');
  };

  const renderKnowledgeSelectorLegacy = () => {
    if (knowledgeOptions.length === 0) {
      return <EmptyState icon="book" text="鏆傛棤鍙叧鑱旂煡璇嗗簱" size="small" className="word-empty-state" />;
    }

    return (
      <div className="link-table-wrap">
        <table className="link-table">
          <thead>
            <tr>
              <th>鍚嶇О</th>
              <th>绫诲瀷</th>
              <th>鍐呭鏁伴噺</th>
              <th>鐘舵€?</th>
              <th>鏇存柊鏃堕棿</th>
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
                <td><span className={`type-tag ${kb.type}`}>{kb.type === 'doc' ? '鏂囨。' : '闂瓟'}</span></td>
                <td>{kb.count}</td>
                <td>
                  <span className={`status-tag ${kb.status === 1 ? 'enabled' : 'disabled'}`}>
                    {kb.status === 1 ? '鍚敤' : '绂佺敤'}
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

  const renderResourceSelectorLegacy = () => {
    if (resourceOptions.length === 0) {
      return <EmptyState icon="folder-open" text="鏆傛棤鍙叧鑱旇祫婧愬簱" size="small" className="word-empty-state" />;
    }

    return (
      <div className="link-table-wrap">
        <table className="link-table">
          <thead>
            <tr>
              <th>鍚嶇О</th>
              <th>绫诲瀷</th>
              <th>鏂囦欢鏁伴噺</th>
              <th>鐘舵€?</th>
              <th>鏇存柊鏃堕棿</th>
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
                <td><span className={`type-tag ${item.type}`}>{item.type === 'video' ? '瑙嗛' : '鏂囨。'}</span></td>
                <td>{item.fileCount}</td>
                <td>
                  <span className={`status-tag ${item.status === 1 ? 'enabled' : 'disabled'}`}>
                    {item.status === 1 ? '鍚敤' : '绂佺敤'}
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

  void renderKnowledgeSelectorLegacy;
  void renderResourceSelectorLegacy;

  const clientLink = useMemo(() => {
    if (!isEdit) return '';
    if (!accessUrl) return '';

    // 处理旧格式链接，转换为完整的URL
    if (accessUrl.startsWith('/client/')) {
      const idFromUrl = accessUrl.replace('/client/', '');
      return `https://192.168.0.198/upload/websrc/a8970bd5d4d34ba183f911d617b6b839/?digitalHumanId=${idFromUrl}`;
    }

    // 处理新格式但没有基础URL的情况
    if (accessUrl.startsWith('?digitalHumanId=')) {
      return `https://192.168.0.198/upload/websrc/a8970bd5d4d34ba183f911d617b6b839/${accessUrl}`;
    }

    return accessUrl;
  }, [accessUrl, isEdit]);

  const updateField = <K extends keyof FormData>(field: K, value: FormData[K]) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  useEffect(() => {
    if (!isAdminUser) return;
    GetUserList({ page: 1, pageSize: 1000 })
      .then((res: any) => {
        if (res?.code === 200) {
          setUserList(res?.result?.records || res?.result?.list || []);
        }
      })
      .catch((error) => console.error('load users failed', error));
  }, [isAdminUser]);

  useEffect(() => {
    if (!isAdminUser || isEdit) return;
    setResourceTab(ownerType);
  }, [isAdminUser, isEdit, ownerType]);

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
          GetLibraryList({ source, page: 1, pageSize: 200 }, LibraryType.VIDEO, isAdminUser) as any,
          GetLibraryList({ source, page: 1, pageSize: 200 }, LibraryType.DOC, isAdminUser) as any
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
        console.error('load resource library options failed', error);
        setResourceOptions([]);
      }
    };
    run();
  }, [resourceTab, isAdminUser]);

  useEffect(() => {
    if (!isEdit || !id) return;
    setPageLoading(true);
    GetDigitalHuman({ id })
      .then((res: any) => {
        if (res?.code !== 200 || !res?.result) return;
        const data = res.result;
        const ownerUserId = data.userId || data.UserId || data.user_id || '';
        setAccessUrl(data.accessUrl || '');
        const cfg = parseKnowledgeConfig(data.knowledgeIds);
        setOwnerType(ownerUserId ? 'user' : 'system');
        setSelectedUserId(ownerUserId || '');
        setResourceTab(ownerUserId ? 'user' : 'system');
        setFormData({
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
      .finally(() => setPageLoading(false));
  }, [id, isEdit, show]);

  const toggleItem = (field: 'knowledgeBases' | 'resourceLibraries', value: string) => {
    setFormData((prev) => ({
      ...prev,
      [field]: prev[field].includes(value)
        ? prev[field].filter((id) => id !== value)
        : [...prev[field], value]
    }));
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

  const validateAll = () => {
    if (!formData.name.trim()) {
      show('请输入数字人名称', { type: 'error' });
      return false;
    }
    if (!formData.figure || !formData.background || !formData.voice) {
      show('请完整选择形象、背景和声音', { type: 'error' });
      return false;
    }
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
    if (!isEdit && isAdminUser && ownerType === 'user' && !selectedUserId) {
      show('请选择用户', { type: 'error' });
      return false;
    }
    return true;
  };

  const handleSubmit = async () => {
    if (!validateAll()) return;
    setLoading(true);
    try {
      const knowledgeConfig: KnowledgeConfigPayload = {
        knowledgeBaseIds: formData.knowledgeBases,
        resourceLibraryIds: formData.resourceLibraries,
        terminalVersion: formData.terminalVersion,
        wakeWords: formData.terminalVersion === 'pc' ? trimWordList(formData.wakeWords) : [],
        wakeSensitivity: formData.wakeSensitivity,
        interruptWords: formData.terminalVersion === 'pc' ? trimWordList(formData.interruptWords) : [],
        interruptSensitivity: formData.interruptSensitivity
      };

      const payload: Record<string, unknown> = {
        name: formData.name,
        description: formData.description || undefined,
        setting: formData.setting || undefined,
        introduction: formData.intro || undefined,
        avatarId: formData.figure || undefined,
        backgroundId: formData.background || undefined,
        voiceId: formData.voice || undefined,
        voiceSpeed: formData.voiceSpeed,
        voicePitch: formData.voicePitch,
        greetings: JSON.stringify(trimWordList(formData.openingWords)),
        waitWords: JSON.stringify(trimWordList(formData.waitingWords)),
        knowledgeIds: JSON.stringify(knowledgeConfig)
      };

      if (isEdit) {
        payload.id = id;
        payload.status = formData.enabled ? 1 : 2;
        const res = await UpdateDigitalHuman(payload) as any;
        if (res?.code !== 200) throw new Error(res?.message || '保存失败');
        show('保存成功', { type: 'success' });
      } else {
        if (isAdminUser) {
          payload.userId = ownerType === 'system' ? '' : selectedUserId;
        }
        const res = await SaveDigitalHuman(payload) as any;
        if (res?.code !== 200) throw new Error(res?.message || '创建失败');
        show('创建成功', { type: 'success' });
      }
      setTimeout(() => navigate('/figure?t=' + Date.now()), 800);
    } catch (error: any) {
      show(error?.message || '提交失败', { type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  if (pageLoading) {
    return (
      <div className="avatar-add-page">
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>加载中...</p>
        </div>
      </div>
    );
  }

  const getBackgroundOptionText = (bg: any) => {
    const orientation = bg.orientation ? BACKGROUND_ORIENTATION_TEXT[bg.orientation] || '' : '';
    const owner = bg.userId == null ? (isAdminUser ? '系统' : '公共') : (isAdminUser ? '用户' : '我的');
    const tags = [orientation, owner].filter(Boolean).join(' · ');
    return tags ? `${bg.name}（${tags}）` : bg.name;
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
          <i className="fas fa-plus"></i>
          <span>新增</span>
        </button>
      </div>
      <div className="word-items-list">
        {formData[field].map((word, index) => (
          <div key={`${field}-${index}`} className="word-item">
            <input
              type="text"
              className="form-input"
              placeholder={placeholder}
              value={word}
              onChange={(e) => updateWordItem(field, index, e.target.value)}
              maxLength={maxLength}
            />
            {formData[field].length > 1 && (
              <button
                type="button"
                className="remove-item-btn"
                onClick={() => removeWordItem(field, index)}
                title="删除"
              >
                <i className="fas fa-times"></i>
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div className="avatar-add-page">
      <div className="page-header">
        <div className="header-left">
          <Link to="/figure" className="back-btn">
            <i className="fas fa-arrow-left"></i>
          </Link>
          <h1 className="page-title">{isEdit ? '编辑数字人' : '新增数字人'}</h1>
        </div>
      </div>

      <form onSubmit={(e) => { e.preventDefault(); handleSubmit(); }} className="avatar-form">
        {isAdminUser && !isEdit && (
          <div className="form-section">
            <div className="section-title">资源所有者</div>
            <div className="owner-type-wrapper">
              <button type="button" className={`type-option ${ownerType === 'system' ? 'active' : ''}`} onClick={() => setOwnerType('system')}>
                <i className="fas fa-globe"></i>
                <span>公共资源</span>
              </button>
              <button type="button" className={`type-option ${ownerType === 'user' ? 'active' : ''}`} onClick={() => setOwnerType('user')}>
                <i className="fas fa-user"></i>
                <span>指定用户</span>
              </button>
            </div>
            {ownerType === 'user' && (
              <div className="form-group" style={{ marginTop: '16px' }}>
                <label className="form-label">用户 <span className="required">*</span></label>
                <FormSelect value={selectedUserId} onChange={(e) => setSelectedUserId(e.target.value)}>
                  <option value="">请选择用户</option>
                  {userList.map((user) => (
                    <option key={user.id} value={user.id}>
                      {user.name || user.code} ({user.phone || user.email || '无联系方式'})
                    </option>
                  ))}
                </FormSelect>
              </div>
            )}
          </div>
        )}

        <div className="form-section">
          <div className="section-title">基本信息</div>
          <div className="form-group">
            <label className="form-label">名称 <span className="required">*</span></label>
            <input id="name-input" type="text" className="form-input" placeholder="请输入数字人名称（不超过10字）" value={formData.name} onChange={(e) => updateField('name', e.target.value)} maxLength={10} />
            <div className="char-count">{formData.name.length}/10</div>
          </div>
          <div className="form-group">
            <label className="form-label">描述</label>
            <textarea className="form-textarea" placeholder="请输入描述（不超过50字）" value={formData.description} onChange={(e) => updateField('description', e.target.value)} maxLength={50} rows={3} />
            <div className="char-count">{formData.description.length}/50</div>
          </div>
          <div className="form-group">
            <label className="form-label">设定</label>
            <textarea className="form-textarea" placeholder="请输入数字人设定（不超过2000字）" value={formData.setting} onChange={(e) => updateField('setting', e.target.value)} maxLength={2000} rows={6} />
            <div className="char-count">{formData.setting.length}/2000</div>
          </div>
          <div className="form-group">
            <label className="form-label">自我介绍</label>
            <textarea className="form-textarea" placeholder="请输入自我介绍（不超过500字）" value={formData.intro} onChange={(e) => updateField('intro', e.target.value)} maxLength={500} rows={4} />
            <div className="char-count">{formData.intro.length}/500</div>
          </div>
        </div>

        <div className="form-section" id="appearance-section">
          <div className="section-title">形象与声音</div>
          <div className="form-group">
            <label className="form-label">选择形象 <span className="required">*</span></label>
            <FormSelect value={formData.figure} onChange={(e) => updateField('figure', e.target.value)}>
              <option value="">请选择形象</option>
              {figures.map((figure) => <option key={figure.id} value={figure.id}>{figure.name}</option>)}
            </FormSelect>
          </div>
          <div className="form-group">
            <label className="form-label">选择背景 <span className="required">*</span></label>
            <FormSelect value={formData.background} onChange={(e) => updateField('background', e.target.value)}>
              <option value="">请选择背景</option>
              {backgrounds.map((bg) => <option key={bg.id} value={bg.id}>{getBackgroundOptionText(bg)}</option>)}
            </FormSelect>
          </div>
          <div className="form-group">
            <label className="form-label">选择声音 <span className="required">*</span></label>
            <FormSelect value={formData.voice} onChange={(e) => updateField('voice', e.target.value)}>
              <option value="">请选择声音</option>
              {voices.map((voice) => <option key={voice.id} value={voice.id}>{voice.name}</option>)}
            </FormSelect>
          </div>
        </div>

        <div className="form-section">
          <div className="section-title">终端与资源配置</div>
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

        {!isEdit && (
          <div className="form-section">
            <div className="section-title">状态设置</div>
            <label className="checkbox-item">
              <input type="checkbox" checked={formData.enabled} onChange={(e) => updateField('enabled', e.target.checked)} />
              <span>创建后立即启用</span>
            </label>
          </div>
        )}

        {isEdit && (
          <div className="form-section">
            <div className="section-title">客户端链接</div>
            <div className="client-link-card">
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
            </div>
          </div>
        )}

        <div className="form-actions">
          <button type="submit" className="btn btn-success" disabled={loading}>
            {loading ? '提交中...' : (isEdit ? '保存' : '创建')}
          </button>
          <button type="button" className="btn btn-cancel" onClick={() => navigate('/figure')}>
            取消
          </button>
        </div>
      </form>
    </div>
  );
}
