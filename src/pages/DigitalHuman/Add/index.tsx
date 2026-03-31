import { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import FormSelect from '@/components/FormSelect';
import { GetDigitalHuman, SaveDigitalHuman, UpdateDigitalHuman } from '@/api/digitalHuman';
import { GetUserList } from '@/api/user';
import { GetFigureList } from '@/api/figure';
import { GetBackgroundList } from '@/api/background';
import { GetVoiceList } from '@/api/voice';
import { useToast } from '@/hooks/useToast';
import EmptyState from '@/components/EmptyState';
import { isAdmin } from '@/utils/auth';
import { BACKGROUND_ORIENTATION_TEXT } from '@/config/index';
import { copyToClipboard } from '@/utils/clipboard';
import './Add.scss';

interface FormData {
  // 基本信息
  name: string;
  description: string;
  setting: string;
  intro: string;
  // 形象声音
  figure: string;
  background: string;
  voice: string;
  voiceSpeed: number;
  voicePitch: number;
  // 知识库
  knowledgeBases: string[];
  openingWords: string[];
  waitingWords: string[];
  // 确认
  enabled: boolean;
}

export default function AvatarAdd() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { show } = useToast();

  // 是否为编辑模式
  const isEdit = !!id;
  const clientLink = isEdit ? `https://example.com/client/figure/${id}` : '';

  const [ownerType, setOwnerType] = useState<'system' | 'user'>('system');
  const [userList, setUserList] = useState<any[]>([]);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [loading, setLoading] = useState(false);
  const [pageLoading, setPageLoading] = useState(false);
  const [figures, setFigures] = useState<any[]>([]);
  const [backgrounds, setBackgrounds] = useState<any[]>([]);
  const [voices, setVoices] = useState<any[]>([]);

  // 检查是否是管理员
  const isAdminUser = isAdmin();

  const [formData, setFormData] = useState<FormData>({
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
    openingWords: [''],
    waitingWords: [''],
    enabled: true
  });

  useEffect(() => {
    if (isAdminUser) {
      loadUserList();
    }
    loadFigures();
    loadBackgrounds();
    loadVoices();
  }, []);

  useEffect(() => {
    if (id) {
      loadDigitalHumanData(id);
    }
  }, [id]);

  const loadDigitalHumanData = async (editId: string) => {
    setPageLoading(true);
    try {
      const res = await GetDigitalHuman({ id: editId }) as any;
      if (res?.code === 200 && res?.result) {
        const data = res.result;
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
          knowledgeBases: data.knowledgeIds ? JSON.parse(data.knowledgeIds) : [],
          openingWords: data.greetings ? JSON.parse(data.greetings) : [''],
          waitingWords: data.waitWords ? JSON.parse(data.waitWords) : [''],
          enabled: data.status === 1
        });
      }
    } catch (error) {
      console.error('加载数字人数据失败:', error);
      show('加载数据失败', { type: 'error' });
    } finally {
      setPageLoading(false);
    }
  };

  const loadUserList = async () => {
    try {
      const res = await GetUserList({ page: 1, pageSize: 1000 }) as any;
      if (res?.code === 200) {
        const records = res?.result?.records || res?.result?.list || [];
        setUserList(records);
      }
    } catch (error) {
      console.error('Avatar: 加载用户列表异常:', error);
    }
  };

  const loadFigures = async () => {
    try {
      const res = await GetFigureList({ tab: 'system' }) as any;
      if (res?.code === 200 && res?.result) {
        const records = res.result.records || res.result.list || [];
        setFigures(records);
      }
    } catch (error) {
      console.error('Avatar: 加载形象列表失败:', error);
    }
  };

  const loadBackgrounds = async () => {
    try {
      const res = await GetBackgroundList({ tab: 'system' }) as any;
      if (res?.code === 200 && res?.result) {
        const records = res.result.records || res.result.list || [];
        setBackgrounds(records);
      }
    } catch (error) {
      console.error('Avatar: 加载背景列表失败:', error);
    }
  };

  const loadVoices = async () => {
    try {
      const res = await GetVoiceList({ tab: 'system' }) as any;
      if (res?.code === 200 && res?.result) {
        const records = res.result.records || res.result.list || [];
        setVoices(records);
      }
    } catch (error) {
      console.error('Avatar: 加载声音列表失败:', error);
    }
  };

  const validateField = (field: keyof FormData, value: any) => {
    switch (field) {
      case 'name':
        if (!value.trim()) {
          show('请输入数字人名称', { type: 'error' });
          return false;
        }
        break;
      case 'figure':
      case 'background':
      case 'voice':
        if (!value) {
          const fieldNames = {
            figure: '形象',
            background: '背景',
            voice: '声音'
          };
          show(`请选择${fieldNames[field]}`, { type: 'error' });
          return false;
        }
        break;
    }
    return true;
  };

  const validateAll = (): boolean => {
    // 验证名称
    if (!formData.name.trim()) {
      show('请输入数字人名称', { type: 'error' });
      const nameInput = document.getElementById('name-input');
      if (nameInput) {
        nameInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
        nameInput.focus();
      }
      return false;
    }

    // 验证形象、背景、声音
    if (!formData.figure || !formData.background || !formData.voice) {
      show('请完整选择形象、背景和声音', { type: 'error' });
      const appearanceSection = document.getElementById('appearance-section');
      if (appearanceSection) {
        appearanceSection.scrollIntoView({ behavior: 'smooth' });
      }
      return false;
    }

    return true;
  };

  const updateField = (field: keyof FormData, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async () => {
    // 添加统一验证
    if (!validateAll()) {
      return;
    }

    setLoading(true);
    try {
      // 转换数组为JSON字符串
      const greetings = formData.openingWords.length > 0 ? JSON.stringify(formData.openingWords) : undefined;
      const waitWords = formData.waitingWords.length > 0 ? JSON.stringify(formData.waitingWords) : undefined;
      const knowledgeIds = formData.knowledgeBases.length > 0 ? JSON.stringify(formData.knowledgeBases) : undefined;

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
        greetings,
        waitWords,
        knowledgeIds,
      };

      if (isEdit) {
        // 编辑模式
        payload.id = id;
        payload.status = formData.enabled ? 1 : 2;
        const res = await UpdateDigitalHuman(payload) as any;
        if (res?.code === 200) {
          show('保存成功', { type: 'success' });
          setTimeout(() => {
            navigate('/figure?t=' + Date.now());
          }, 1000);
        } else {
          show(res?.message || '保存失败', { type: 'error' });
        }
      } else {
        // 新增模式
        if (ownerType === 'system') {
          payload.userId = '';
        } else if (ownerType === 'user') {
          if (!selectedUserId) {
            show('请选择用户', { type: 'error' });
            setLoading(false);
            return;
          }
          payload.userId = selectedUserId;
        }

        const res = await SaveDigitalHuman(payload) as any;
        if (res?.code === 200) {
          show('创建成功', { type: 'success' });
          setTimeout(() => {
            navigate('/figure?t=' + Date.now());
          }, 1500);
        } else {
          show(res?.message || '创建失败', { type: 'error' });
        }
      }
    } catch (error: any) {
      console.error(isEdit ? '保存失败:' : '创建失败:', error);
      show(error.message || (isEdit ? '保存失败' : '创建失败'), { type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const getFigureName = (value: string) => {
    const figure = figures.find(f => f.id === value);
    return figure?.name || '请选择形象';
  };

  const getBackgroundName = (value: string) => {
    const bg = backgrounds.find(b => b.id === value);
    return bg?.name || '请选择背景';
  };

  const getBackgroundOptionText = (bg: any) => {
    const orientation = bg.orientation ? BACKGROUND_ORIENTATION_TEXT[bg.orientation] || '' : '';
    const owner = bg.userId == null
      ? (isAdminUser ? '系统' : '公共')
      : (isAdminUser ? '用户' : '我的');
    const tags = [orientation, owner].filter(Boolean).join(' · ');
    return tags ? `${bg.name}（${tags}）` : bg.name;
  };

  const getVoiceName = (value: string) => {
    const voice = voices.find(v => v.id === value);
    return voice?.name || '请选择声音';
  };

  const toggleKnowledgeBase = (kb: string) => {
    setFormData(prev => ({
      ...prev,
      knowledgeBases: prev.knowledgeBases.includes(kb)
        ? prev.knowledgeBases.filter(id => id !== kb)
        : [...prev.knowledgeBases, kb]
    }));
  };

  const addWordItem = (field: 'openingWords' | 'waitingWords') => {
    setFormData(prev => ({
      ...prev,
      [field]: [...prev[field], '']
    }));
  };

  const updateWordItem = (field: 'openingWords' | 'waitingWords', index: number, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: prev[field].map((item, i) => i === index ? value : item)
    }));
  };

  const removeWordItem = (field: 'openingWords' | 'waitingWords', index: number) => {
    setFormData(prev => ({
      ...prev,
      [field]: prev[field].filter((_, i) => i !== index)
    }));
  };

  // 编辑模式下加载中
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

  return (
    <div className="avatar-add-page">
      {/* 页面标题 */}
      <div className="page-header">
        <div className="header-left">
          <Link to="/figure" className="back-btn">
            <i className="fas fa-arrow-left"></i>
          </Link>
          <h1 className="page-title">{isEdit ? '编辑数字人' : '新增数字人'}</h1>
        </div>
      </div>

      {/* 表单内容 */}
      <form onSubmit={(e) => { e.preventDefault(); handleSubmit(); }} className="avatar-form">
        {/* 资源所有者 - 仅管理员且新增模式可见 */}
        {isAdminUser && !isEdit && (
          <div className="form-section">
            <div className="section-title">资源所有者</div>
            <div className="owner-type-wrapper">
              <button
                type="button"
                className={`type-option ${ownerType === 'system' ? 'active' : ''}`}
                onClick={() => setOwnerType('system')}
              >
                <i className="fas fa-globe"></i>
                <span>公共资源</span>
              </button>
              <button
                type="button"
                className={`type-option ${ownerType === 'user' ? 'active' : ''}`}
                onClick={() => setOwnerType('user')}
              >
                <i className="fas fa-user"></i>
                <span>指定用户</span>
              </button>
            </div>
            {ownerType === 'user' && (
              <div className="form-group" style={{ marginTop: '16px' }}>
                <label className="form-label">
                  用户 <span className="required">*</span>
                </label>
                <FormSelect
                  value={selectedUserId}
                  onChange={(e) => setSelectedUserId(e.target.value)}
                >
                  <option value="">请选择用户</option>
                  {userList.map(user => (
                    <option key={user.id} value={user.id}>
                      {user.name || user.code} ({user.phone || user.email || '无联系方式'})
                    </option>
                  ))}
                </FormSelect>
              </div>
            )}
          </div>
        )}

        {/* 区块1：基本信息 */}
        <div className="form-section">
          <div className="section-title">基本信息</div>

            <div className="form-group">
              <label className="form-label">
                名称 <span className="required">*</span>
              </label>
              <input
                id="name-input"
                type="text"
                className="form-input"
                placeholder="请输入数字人名称（不超过10字）"
                value={formData.name}
                onChange={(e) => updateField('name', e.target.value)}
                onBlur={() => validateField('name', formData.name)}
                maxLength={10}
              />
              <div className="char-count">{formData.name.length}/10</div>
            </div>

            <div className="form-group">
              <label className="form-label">描述</label>
              <textarea
                className="form-textarea"
                placeholder="请输入描述（不超过50字）"
                value={formData.description}
                onChange={(e) => updateField('description', e.target.value)}
                maxLength={50}
                rows={3}
              />
              <div className="char-count">{formData.description.length}/50</div>
            </div>

            <div className="form-group">
              <label className="form-label">设定</label>
              <textarea
                className="form-textarea"
                placeholder="请输入数字人设定（不超过2000字）"
                value={formData.setting}
                onChange={(e) => updateField('setting', e.target.value)}
                maxLength={2000}
                rows={6}
              />
              <div className="char-count">{formData.setting.length}/2000</div>
            </div>

            <div className="form-group">
              <label className="form-label">自我介绍</label>
              <textarea
                className="form-textarea"
                placeholder="请输入自我介绍（不超过500字）"
                value={formData.intro}
                onChange={(e) => updateField('intro', e.target.value)}
                maxLength={500}
                rows={4}
              />
              <div className="char-count">{formData.intro.length}/500</div>
            </div>
        </div>

        {/* 区块2：形象声音 */}
        <div className="form-section" id="appearance-section">
          <div className="section-title">形象与声音</div>

          <div className="form-group">
            <label className="form-label">
              选择形象 <span className="required">*</span>
            </label>
            <FormSelect
              value={formData.figure}
              onChange={(e) => updateField('figure', e.target.value)}
            >
              <option value="">请选择形象</option>
              {figures.map(figure => (
                <option key={figure.id} value={figure.id}>
                  {figure.name}
                </option>
              ))}
            </FormSelect>
          </div>

          <div className="form-group">
            <label className="form-label">
              选择背景 <span className="required">*</span>
            </label>
            <FormSelect
              value={formData.background}
              onChange={(e) => updateField('background', e.target.value)}
            >
              <option value="">请选择背景</option>
              {backgrounds.map(bg => (
                <option key={bg.id} value={bg.id}>
                  {getBackgroundOptionText(bg)}
                </option>
              ))}
            </FormSelect>
          </div>

          <div className="form-group">
            <label className="form-label">
              选择声音 <span className="required">*</span>
            </label>
            <FormSelect
              value={formData.voice}
              onChange={(e) => updateField('voice', e.target.value)}
            >
              <option value="">请选择声音</option>
              {voices.map(voice => (
                <option key={voice.id} value={voice.id}>
                  {voice.name}
                </option>
              ))}
            </FormSelect>
          </div>

          <div className="form-row">
            <div className="form-group">
              <div className="form-label-row">
                <label className="form-label">语速</label>
                <button
                  type="button"
                  className="reset-btn"
                  onClick={() => updateField('voiceSpeed', 1.0)}
                  title="重置为默认值"
                >
                  <i className="fas fa-undo"></i>
                </button>
              </div>
              <input
                type="range"
                className="form-slider"
                min="0.5"
                max="2.0"
                step="0.1"
                value={formData.voiceSpeed}
                onChange={(e) => updateField('voiceSpeed', parseFloat(e.target.value))}
              />
              <div className="slider-labels">
                <span>0.5x</span>
                <span className="slider-value">{formData.voiceSpeed.toFixed(1)}x</span>
                <span>2.0x</span>
              </div>
            </div>

            <div className="form-group">
              <div className="form-label-row">
                <label className="form-label">音高</label>
                <button
                  type="button"
                  className="reset-btn"
                  onClick={() => updateField('voicePitch', 1.0)}
                  title="重置为默认值"
                >
                  <i className="fas fa-undo"></i>
                </button>
              </div>
              <input
                type="range"
                className="form-slider"
                min="0.5"
                max="2.0"
                step="0.1"
                value={formData.voicePitch}
                onChange={(e) => updateField('voicePitch', parseFloat(e.target.value))}
              />
              <div className="slider-labels">
                <span>0.5x</span>
                <span className="slider-value">{formData.voicePitch.toFixed(1)}x</span>
                <span>2.0x</span>
              </div>
            </div>
          </div>
        </div>

        {/* 区块3：知识库 */}
        <div className="form-section">
          <div className="section-title">知识库配置</div>

            <div className="form-group">
              <label className="form-label">关联知识库</label>
              <div className="checkbox-group">
                <label className="checkbox-item">
                  <input
                    type="checkbox"
                    checked={formData.knowledgeBases.includes('1')}
                    onChange={() => toggleKnowledgeBase('1')}
                  />
                  <span>产品介绍知识库</span>
                </label>
                <label className="checkbox-item">
                  <input
                    type="checkbox"
                    checked={formData.knowledgeBases.includes('2')}
                    onChange={() => toggleKnowledgeBase('2')}
                  />
                  <span>常见问题知识库</span>
                </label>
                <label className="checkbox-item">
                  <input
                    type="checkbox"
                    checked={formData.knowledgeBases.includes('3')}
                    onChange={() => toggleKnowledgeBase('3')}
                  />
                  <span>公司政策知识库</span>
                </label>
              </div>
            </div>

            <div className="form-group">
              <div className="form-label-row">
                <label className="form-label">开场白</label>
                <button
                  type="button"
                  className="add-item-btn"
                  onClick={() => addWordItem('openingWords')}
                >
                  <i className="fas fa-plus"></i>
                  <span>新增</span>
                </button>
              </div>
              <div className="word-items-list">
                {formData.openingWords.map((word, index) => (
                  <div key={index} className="word-item">
                    <input
                      type="text"
                      className="form-input"
                      placeholder="请输入开场白（不超过200字）"
                      value={word}
                      onChange={(e) => updateWordItem('openingWords', index, e.target.value)}
                      maxLength={200}
                    />
                    {formData.openingWords.length > 1 && (
                      <button
                        type="button"
                        className="remove-item-btn"
                        onClick={() => removeWordItem('openingWords', index)}
                        title="删除"
                      >
                        <i className="fas fa-times"></i>
                      </button>
                    )}
                  </div>
                ))}
                {formData.openingWords.length === 0 && (
                  <EmptyState
                    icon="comment-dots"
                    text="暂无开场白，点击'新增'按钮添加"
                    size="small"
                    className="word-empty-state"
                  />
                )}
              </div>
            </div>

            <div className="form-group">
              <div className="form-label-row">
                <label className="form-label">等待词</label>
                <button
                  type="button"
                  className="add-item-btn"
                  onClick={() => addWordItem('waitingWords')}
                >
                  <i className="fas fa-plus"></i>
                  <span>新增</span>
                </button>
              </div>
              <div className="word-items-list">
                {formData.waitingWords.map((word, index) => (
                  <div key={index} className="word-item">
                    <input
                      type="text"
                      className="form-input"
                      placeholder="请输入等待词（不超过20字）"
                      value={word}
                      onChange={(e) => updateWordItem('waitingWords', index, e.target.value)}
                      maxLength={20}
                    />
                    {formData.waitingWords.length > 1 && (
                      <button
                        type="button"
                        className="remove-item-btn"
                        onClick={() => removeWordItem('waitingWords', index)}
                        title="删除"
                      >
                        <i className="fas fa-times"></i>
                      </button>
                    )}
                  </div>
                ))}
                {formData.waitingWords.length === 0 && (
                  <EmptyState
                    icon="hourglass-half"
                    text="暂无等待词，点击'新增'按钮添加"
                    size="small"
                    className="word-empty-state"
                  />
                )}
              </div>
            </div>
        </div>

        {/* 区块4：状态设置 - 仅新增模式 */}
        {!isEdit && (
          <div className="form-section">
            <div className="section-title">状态设置</div>
            <label className="checkbox-item">
              <input
                type="checkbox"
                checked={formData.enabled}
                onChange={(e) => updateField('enabled', e.target.checked)}
              />
              <span>创建后立即启用</span>
            </label>
          </div>
        )}

        {/* 区块5：客户端链接 - 仅编辑模式 */}
        {isEdit && (
          <div className="form-section">
            <div className="section-title">客户端链接</div>
            <div className="client-link-card">
              <div className="client-link-row">
                <input
                  type="text"
                  value={clientLink}
                  className="client-link-input"
                  readOnly
                />
                <button
                  type="button"
                  className="client-link-btn primary"
                  onClick={() => {
                    copyToClipboard(clientLink).then((success) => {
                      show(success ? '链接已复制' : '链接复制失败', { type: success ? 'success' : 'error' });
                    });
                  }}
                >
                  <i className="fas fa-copy"></i>
                  复制
                </button>
                <button type="button" className="client-link-btn secondary">
                  <i className="fas fa-qrcode"></i>
                  二维码
                </button>
              </div>
              <div className="client-link-tip">
                <i className="fas fa-info-circle"></i>
                <span>此链接可用于客户端访问该数字人</span>
              </div>
            </div>
          </div>
        )}

        {/* 操作按钮 */}
        <div className="form-actions">
          <button
            type="submit"
            className="btn btn-success"
            disabled={loading}
          >
            {loading ? '提交中...' : (isEdit ? '保存' : '创建')}
          </button>
          <button
            type="button"
            className="btn btn-cancel"
            onClick={() => navigate('/figure')}
          >
            取消
          </button>
        </div>
      </form>
    </div>
  );
}
