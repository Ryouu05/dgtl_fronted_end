import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import FormSelect from '@/components/FormSelect';
import { SaveDigitalHuman } from '@/api/digitalHuman';
import { GetUserList } from '@/api/user';
import { GetFigureList } from '@/api/figure';
import { GetBackgroundList } from '@/api/background';
import { GetVoiceList } from '@/api/voice';
import './Add.scss';
import { copyToClipboard } from '../../../utils/clipboard';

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
  const [currentStep, setCurrentStep] = useState(1);
  const totalSteps = 4;
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastType, setToastType] = useState<'success' | 'error' | 'info'>('success');
  const [ownerType, setOwnerType] = useState<'system' | 'user'>('system');
  const [userList, setUserList] = useState<any[]>([]);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [loading, setLoading] = useState(false);
  const [figures, setFigures] = useState<any[]>([]);
  const [backgrounds, setBackgrounds] = useState<any[]>([]);
  const [voices, setVoices] = useState<any[]>([]);

  useEffect(() => {
    loadUserList();
    loadFigures();
    loadBackgrounds();
    loadVoices();
  }, []);

  const loadUserList = async () => {
    try {
      console.log('Avatar: 开始加载用户列表...');
      const res = await GetUserList({ page: 1, pageSize: 1000 }) as any;
      console.log('Avatar: 用户列表响应:', res);
      console.log('Avatar: 响应码:', res?.code);
      console.log('Avatar: 响应结果:', res?.result);

      if (res?.code === 200) {
        const records = res?.result?.records || res?.result?.list || [];
        console.log('Avatar: 用户列表数据:', records);
        console.log('Avatar: 用户数量:', records.length);
        setUserList(records);
      } else {
        console.error('Avatar: 获取用户列表失败，响应码:', res?.code);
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

  const showToastMessage = (
    message: string,
    type: 'success' | 'error' | 'info' = 'success'
  ) => {
    setToastMessage(message);
    setToastType(type);
    setShowToast(true);
    setTimeout(() => setShowToast(false), 3000);
  };

  const updateField = (field: keyof FormData, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const validateStep = (step: number): boolean => {
    if (step === 1) {
      if (!formData.name.trim()) {
        showToastMessage('请输入数字人名称', 'error');
        return false;
      }
    } else if (step === 2) {
      if (!formData.figure || !formData.background || !formData.voice) {
        showToastMessage('请完整选择形象、背景和声音', 'error');
        return false;
      }
    }
    return true;
  };

  const changeStep = (direction: number) => {
    const newStep = currentStep + direction;
    if (direction > 0 && !validateStep(currentStep)) {
      return;
    }
    if (newStep >= 1 && newStep <= totalSteps) {
      setCurrentStep(newStep);
    }
  };

  const handleSubmit = async () => {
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

      if (ownerType === 'system') {
        // 公共资源：userId 为空字符串
        payload.userId = '';
      } else if (ownerType === 'user') {
        if (!selectedUserId) {
          showToastMessage('请选择用户', 'error');
          setLoading(false);
          return;
        }
        payload.userId = selectedUserId;
      }

      console.log('提交数字人数据:', payload);
      const res = await SaveDigitalHuman(payload) as any;
      if (res?.code === 200) {
        showToastMessage('创建成功', 'success');
        setTimeout(() => {
          navigate('/avatar?t=' + Date.now());
        }, 1500);
      } else {
        showToastMessage(res?.message || '创建失败', 'error');
      }
    } catch (error: any) {
      console.error('创建失败:', error);
      showToastMessage(error.message || '创建失败', 'error');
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

  return (
    <div className="avatar-add-page">
      {/* Toast 提示 */}
      {showToast && (
        <div className={`toast toast-${toastType}`}>{toastMessage}</div>
      )}

      {/* 页面标题 */}
      <div className="page-header">
        <div className="header-left">
          <Link to="/avatar" className="back-btn">
            <i className="fas fa-arrow-left"></i>
          </Link>
          <h1 className="page-title">新增数字人</h1>
        </div>
      </div>

      {/* 进度步骤 */}
      <div className="steps-container">
        <div className={`step-item ${currentStep >= 1 ? 'active' : ''}`}>
          <div className="step-number">1</div>
          <div className="step-label">基本信息</div>
        </div>
        <div className={`step-line ${currentStep >= 2 ? 'active' : ''}`}></div>
        <div className={`step-item ${currentStep >= 2 ? 'active' : ''}`}>
          <div className="step-number">2</div>
          <div className="step-label">形象声音</div>
        </div>
        <div className={`step-line ${currentStep >= 3 ? 'active' : ''}`}></div>
        <div className={`step-item ${currentStep >= 3 ? 'active' : ''}`}>
          <div className="step-number">3</div>
          <div className="step-label">知识库</div>
        </div>
        <div className={`step-line ${currentStep >= 4 ? 'active' : ''}`}></div>
        <div className={`step-item ${currentStep >= 4 ? 'active' : ''}`}>
          <div className="step-number">4</div>
          <div className="step-label">确认</div>
        </div>
      </div>

      {/* 表单内容 */}
      <div className="form-container">
        {/* 步骤1: 基本信息 */}
        {currentStep === 1 && (
          <div className="step-content">
            <h2 className="section-title">基本信息</h2>

            <div className="form-group">
              <label className="form-label">
                名称 <span className="required">*</span>
              </label>
              <input
                type="text"
                className="form-input"
                placeholder="请输入数字人名称（不超过10字）"
                value={formData.name}
                onChange={(e) => updateField('name', e.target.value)}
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

            <div className="form-group">
              <label className="form-label">资源所有者</label>
              <div className="radio-group" style={{ display: 'flex', gap: '20px' }}>
                <label className="radio-item">
                  <input
                    type="radio"
                    name="ownerType"
                    value="system"
                    checked={ownerType === 'system'}
                    onChange={(e) => setOwnerType(e.target.value as 'system' | 'user')}
                  />
                  <span>公共资源</span>
                </label>
                <label className="radio-item">
                  <input
                    type="radio"
                    name="ownerType"
                    value="user"
                    checked={ownerType === 'user'}
                    onChange={(e) => setOwnerType(e.target.value as 'system' | 'user')}
                  />
                  <span>指定用户</span>
                </label>
              </div>
            </div>

            {ownerType === 'user' && (
              <div className="form-group">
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

        {/* 步骤2: 形象声音 */}
        {currentStep === 2 && (
          <div className="step-content">
            <h2 className="section-title">形象与声音</h2>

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
                    {bg.name}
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
        )}

        {/* 步骤3: 知识库 */}
        {currentStep === 3 && (
          <div className="step-content">
            <h2 className="section-title">知识库配置</h2>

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
                  <div className="empty-state">暂无开场白，点击"新增"按钮添加</div>
                )}
              </div>
            </div>

            <div className="form-group">
              <div className="form-label-row">
                <label className="form-label">等待词</label>
                <button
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
                  <div className="empty-state">暂无等待词，点击"新增"按钮添加</div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* 步骤4: 确认 */}
        {currentStep === 4 && (
          <div className="step-content">
            <h2 className="section-title">确认信息</h2>

            <div className="confirm-section">
              <div className="confirm-title">基本信息</div>
              <div className="confirm-content">
                <div className="confirm-item">
                  <span className="confirm-label">名称：</span>
                  <span className="confirm-value">{formData.name || '-'}</span>
                </div>
                <div className="confirm-item">
                  <span className="confirm-label">描述：</span>
                  <span className="confirm-value">{formData.description || '-'}</span>
                </div>
              </div>
            </div>

            <div className="confirm-section">
              <div className="confirm-title">形象声音</div>
              <div className="confirm-content">
                <div className="confirm-item">
                  <span className="confirm-label">形象：</span>
                  <span className="confirm-value">{getFigureName(formData.figure)}</span>
                </div>
                <div className="confirm-item">
                  <span className="confirm-label">背景：</span>
                  <span className="confirm-value">{getBackgroundName(formData.background)}</span>
                </div>
                <div className="confirm-item">
                  <span className="confirm-label">声音：</span>
                  <span className="confirm-value">{getVoiceName(formData.voice)}</span>
                </div>
              </div>
            </div>

            <div className="confirm-section">
              <div className="confirm-title">开场白与等待词</div>
              <div className="confirm-content">
                <div className="confirm-item">
                  <span className="confirm-label">开场白：</span>
                  <span className="confirm-value">
                    {formData.openingWords.length > 0 ? formData.openingWords.join('、') : '-'}
                  </span>
                </div>
                <div className="confirm-item">
                  <span className="confirm-label">等待词：</span>
                  <span className="confirm-value">
                    {formData.waitingWords.length > 0 ? formData.waitingWords.join('、') : '-'}
                  </span>
                </div>
              </div>
            </div>

            <div className="confirm-section">
              <div className="confirm-title">状态设置</div>
              <label className="checkbox-item">
                <input
                  type="checkbox"
                  checked={formData.enabled}
                  onChange={(e) => updateField('enabled', e.target.checked)}
                />
                <span>创建后立即启用</span>
              </label>
            </div>
          </div>
        )}

        {/* 操作按钮 */}
        <div className="form-actions">
          <button
            className="btn btn-secondary"
            onClick={() => changeStep(-1)}
            disabled={currentStep === 1}
          >
            上一步
          </button>
          {currentStep < totalSteps ? (
            <button
              className="btn btn-primary"
              onClick={() => changeStep(1)}
            >
              下一步
            </button>
          ) : (
            <button
              className="btn btn-success"
              onClick={handleSubmit}
            >
              创建
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
