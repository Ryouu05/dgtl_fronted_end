import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import FormSelect from '@/components/FormSelect';
import EmptyState from '@/components/EmptyState';
import { BACKGROUND_ORIENTATION_TEXT } from '@/config/index';
import {
  createDigitalHuman,
  fetchDigitalHumanClientConfig,
  fetchDigitalHumanFormData,
  fetchDigitalHumanResourceViewData,
  getDefaultDigitalHumanFormState,
  updateDigitalHuman,
} from '@/services/digitalHuman.service';
import { buildDigitalHumanAccessUrl } from '@/services/mappers/digitalHuman.mapper';
import { fetchUserSelectOptions } from '@/services/user.service';
import type {
  DigitalHumanBackgroundOption,
  DigitalHumanClientConfig,
  DigitalHumanFigureOption,
  DigitalHumanFormState,
  DigitalHumanKnowledgeOption,
  DigitalHumanOwnerType,
  DigitalHumanResourceOption,
  DigitalHumanSubmitFormState,
  DigitalHumanVoiceOption,
} from '@/types/digitalHuman.types';
import type { UserSelectOption } from '@/types/user.types';
import { copyToClipboard } from '@/utils/clipboard';
import { extractErrorMessage } from '@/utils/error';
import { isAdmin } from '@/utils/auth';
import { useToast } from '@/hooks/useToast';
import { useQuotaCheck } from '@/hooks/useQuotaCheck';
import './Add.scss';

export default function DigitalHumanAdd() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { show } = useToast();
  const isEdit = !!id;
  const isAdminUser = isAdmin();
  const { canCreateFigure } = useQuotaCheck();

  const [ownerType, setOwnerType] = useState<DigitalHumanOwnerType>('system');
  const [selectedUserId, setSelectedUserId] = useState('');
  const [userList, setUserList] = useState<UserSelectOption[]>([]);
  const [resourceTab, setResourceTab] = useState<DigitalHumanOwnerType>(isAdminUser ? 'system' : 'user');
  const [accessUrl, setAccessUrl] = useState('');
  const [clientConfig, setClientConfig] = useState<DigitalHumanClientConfig>({
    mobileUrl: '',
    pcUrl: '',
  });

  const [formData, setFormData] = useState<DigitalHumanFormState>(getDefaultDigitalHumanFormState());
  const [loading, setLoading] = useState(false);
  const [pageLoading, setPageLoading] = useState(isEdit);

  const [figures, setFigures] = useState<DigitalHumanFigureOption[]>([]);
  const [backgrounds, setBackgrounds] = useState<DigitalHumanBackgroundOption[]>([]);
  const [voices, setVoices] = useState<DigitalHumanVoiceOption[]>([]);
  const [knowledgeOptions, setKnowledgeOptions] = useState<DigitalHumanKnowledgeOption[]>([]);
  const [resourceOptions, setResourceOptions] = useState<DigitalHumanResourceOption[]>([]);
  const selectedKnowledgeOptions = useMemo(
    () => knowledgeOptions.filter((item) => formData.knowledgeBases.includes(item.id)),
    [formData.knowledgeBases, knowledgeOptions],
  );
  const selectedResourceOptions = useMemo(
    () => resourceOptions.filter((item) => formData.resourceLibraries.includes(item.id)),
    [formData.resourceLibraries, resourceOptions],
  );
  const clientLink = useMemo(() => {
    if (id) {
      return buildDigitalHumanAccessUrl(id, formData.terminalVersion, clientConfig);
    }
    return accessUrl;
  }, [accessUrl, clientConfig, formData.terminalVersion, id]);

  const formatTime = (timestamp?: number) => {
    if (!timestamp) {
      return '-';
    }

    return new Date(timestamp).toLocaleString('zh-CN');
  };

  const updateField = <K extends keyof DigitalHumanFormState>(
    field: K,
    value: DigitalHumanFormState[K],
  ) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const getSliderValuePosition = (value: number, min = 0.5, max = 2) => {
    const ratio = ((value - min) / (max - min)) * 100;
    const clampedRatio = Math.min(100, Math.max(0, ratio));
    return `calc(9px + (${clampedRatio} * (100% - 18px) / 100))`;
  };

  // 特殊处理设定和自我介绍字段的更新，防止编辑时完全清空
  const updateTextFieldWithValidation = (
    field: 'setting' | 'intro',
    value: string,
    fieldName: string
  ) => {
    const trimmedValue = value.trim();

    // 只在编辑模式下，如果用户试图完全清空字段，给出提示并阻止
    if (isEdit && trimmedValue === '') {
      show(`${fieldName}不能为空，您可以删除部分内容或替换全部文字，但不能完全清空`, { type: 'warning' });
      return; // 阻止清空操作
    }

    // 允许部分删除或全部替换
    updateField(field, value);
  };

  useEffect(() => {
    const loadClientConfig = async () => {
      try {
        const nextConfig = await fetchDigitalHumanClientConfig();
        setClientConfig(nextConfig);
      } catch (error) {
        console.error('load digital human client config failed', error);
      }
    };

    void loadClientConfig();
  }, []);

  useEffect(() => {
    if (!isAdminUser) {
      return;
    }

    const loadUsers = async () => {
      try {
        const users = await fetchUserSelectOptions('', 1000);
        setUserList(users);
      } catch (error) {
        console.error('load users failed', error);
      }
    };

    void loadUsers();
  }, [isAdminUser]);

  useEffect(() => {
    if (!isAdminUser || isEdit) {
      return;
    }

    // 绠＄悊鍛樻柊寤烘椂锛岃祫婧愬綊灞炲垏鎹細鐩存帴椹卞姩鍙€夎祫婧?tab
    setResourceTab(ownerType);
  }, [isAdminUser, isEdit, ownerType]);

  useEffect(() => {
    // 管理员为用户创建数字人但还没选择用户时，不加载资源
    if (isAdminUser && !isEdit && ownerType === 'user' && !selectedUserId) {
      setFigures([]);
      setBackgrounds([]);
      setVoices([]);
      setKnowledgeOptions([]);
      setResourceOptions([]);
      return;
    }

    // 合并页面所需的所有可选资源一次性由 service 返回，页面只负责展示
    const loadResources = async () => {
      try {
        const data = await fetchDigitalHumanResourceViewData(resourceTab, isAdminUser, selectedUserId);
        setFigures(data.figures);
        setBackgrounds(data.backgrounds);
        setVoices(data.voices);
        setKnowledgeOptions(data.knowledgeOptions);
        setResourceOptions(data.resourceOptions);
      } catch (error) {
        console.error('load digital human resources failed', error);
        setFigures([]);
        setBackgrounds([]);
        setVoices([]);
        setKnowledgeOptions([]);
        setResourceOptions([]);
      }
    };

    void loadResources();
  }, [isAdminUser, isEdit, ownerType, selectedUserId, resourceTab]);

  useEffect(() => {
    if (!isEdit || !id) {
      return;
    }

    // 缂栬緫鎬佸垵濮嬪寲鐢?service 瀹屾垚鏃у瓧娈靛吋瀹瑰拰 accessUrl 褰掍竴鍖?
    const loadDetail = async () => {
      setPageLoading(true);

      try {
        const data = await fetchDigitalHumanFormData(id);
        setAccessUrl(data.accessUrl);
        setOwnerType(data.ownerType);
        setSelectedUserId(data.selectedUserId);
        setResourceTab(data.ownerType);
        setFormData(data.formData);
      } catch (error) {
        console.error('load digital human failed', error);
        show('加载数据失败', { type: 'error' });
      } finally {
        setPageLoading(false);
      }
    };

    void loadDetail();
  }, [id, isEdit, show]);

  const toggleItem = (
    field: 'knowledgeBases' | 'resourceLibraries',
    value: string,
  ) => {
    setFormData((prev) => ({
      ...prev,
      [field]: prev[field].includes(value)
        ? prev[field].filter((itemId) => itemId !== value)
        : [...prev[field], value],
    }));
  };

  const addWordItem = (
    field: 'openingWords' | 'waitingWords' | 'wakeWords' | 'interruptWords',
  ) => {
    setFormData((prev) => ({ ...prev, [field]: [...prev[field], ''] }));
  };

  const updateWordItem = (
    field: 'openingWords' | 'waitingWords' | 'wakeWords' | 'interruptWords',
    index: number,
    value: string,
  ) => {
    setFormData((prev) => ({
      ...prev,
      [field]: prev[field].map((item, itemIndex) => (
        itemIndex === index ? value : item
      )),
    }));
  };

  const removeWordItem = (
    field: 'openingWords' | 'waitingWords' | 'wakeWords' | 'interruptWords',
    index: number,
  ) => {
    setFormData((prev) => ({
      ...prev,
      [field]: prev[field].filter((_, itemIndex) => itemIndex !== index),
    }));
  };

  const trimWordList = (list: string[]) => list.map((item) => item.trim()).filter(Boolean);

  const validateAll = () => {
    if (!formData.name.trim()) {
      show('请输入数字人名称', { type: 'error' });
      return false;
    }

    if (!formData.figure || !formData.background || !formData.voice) {
      show('请选择完整的形象、背景和声音', { type: 'error' });
      return false;
    }

    // 验证设定字段：编辑后不能完全清空，但可以删除部分内容或全部替换
    if (isEdit && formData.setting.trim() === '') {
      show('设定不能为空，您可以删除部分内容或替换全部文字，但不能完全清空', { type: 'error' });
      return false;
    }

    // 验证自我介绍字段：编辑后不能完全清空，但可以删除部分内容或全部替换
    if (isEdit && formData.intro.trim() === '') {
      show('自我介绍不能为空，您可以删除部分内容或替换全部文字，但不能完全清空', { type: 'error' });
      return false;
    }

    if (
      trimWordList(formData.openingWords).length === 0 ||
      trimWordList(formData.waitingWords).length === 0
    ) {
      show('请至少填写一条开场白和一条等待词', { type: 'error' });
      return false;
    }

    if (formData.terminalVersion === 'pc') {
      if (
        trimWordList(formData.wakeWords).length === 0 ||
        trimWordList(formData.interruptWords).length === 0
      ) {
        show('PC端请至少填写一条唤醒词和一条打断词', { type: 'error' });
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
    if (!validateAll()) {
      return;
    }

    const submitFormData: DigitalHumanSubmitFormState = {
      ...formData,
      knowledgeBases: selectedKnowledgeOptions
        .filter((item) => item.type === 'doc')
        .map((item) => item.id),
      qaKnowledgeIds: selectedKnowledgeOptions
        .filter((item) => item.type === 'qa')
        .map((item) => item.id),
    };

    // 如果是新建数字人，先检查额度
    if (!isEdit) {
      const hasQuota = await canCreateFigure({ showLoading: true });
      if (!hasQuota) {
        return; // 额度检查失败，阻止创建
      }
    }

    setLoading(true);

    try {
      // 鏂板涓庣紪杈戝鐢ㄥ悓涓€椤甸潰缁撴瀯锛屽彧鍦ㄦ彁浜ゅ叆鍙ｅ鍒嗘祦
      if (isEdit && id) {
        await updateDigitalHuman({
          id,
          formData: submitFormData,
        });
        show('保存成功', { type: 'success' });
      } else {
        await createDigitalHuman({
          formData: submitFormData,
          ownerType,
          selectedUserId,
          isAdminUser,
        });
        show('创建成功', { type: 'success' });
      }

      setTimeout(() => navigate(`/figure?t=${Date.now()}`), 800);
    } catch (error) {
      show(extractErrorMessage(error, '提交失败'), { type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const getBackgroundOptionText = (background: DigitalHumanBackgroundOption) => {
    // 只有管理员才显示横竖版信息，普通用户不显示
    const orientation = isAdminUser && background.orientation
      ? BACKGROUND_ORIENTATION_TEXT[background.orientation] || ''
      : '';
    const owner = background.userId
      ? (isAdminUser ? '用户' : '我的')
      : (isAdminUser ? '系统' : '公共');
    const tags = [orientation, owner].filter(Boolean).join(' & ');

    return tags ? `${background.name}（${tags}）` : background.name;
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
            {knowledgeOptions.map((item) => (
              <tr
                key={`${item.type}-${item.id}`}
                className={formData.knowledgeBases.includes(item.id) ? 'selected' : ''}
                onClick={() => toggleItem('knowledgeBases', item.id)}
              >
                <td>{item.name}</td>
                <td><span className={`type-tag ${item.type}`}>{item.type === 'doc' ? '文档' : '问答'}</span></td>
                <td>{item.count}</td>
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

  const renderWordList = (
    field: 'openingWords' | 'waitingWords' | 'wakeWords' | 'interruptWords',
    label: string,
    placeholder: string,
    maxLength: number,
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

  const renderSelectedSummary = (
    items: Array<{ id: string; name: string; type: 'doc' | 'qa' | 'video' }>,
    field: 'knowledgeBases' | 'resourceLibraries',
    emptyText: string,
  ) => (
    <div className="selected-summary">
      <div className="selected-summary-header">
        <span className="selected-summary-title">当前已选 {items.length} 项</span>
        <span className="selected-summary-tip">点击下方标签可直接取消关联</span>
      </div>
      {items.length > 0 ? (
        <div className="selected-chip-list">
          {items.map((item) => (
            <button
              key={`${field}-${item.id}`}
              type="button"
              className="selected-chip"
              onClick={() => toggleItem(field, item.id)}
              title={`取消关联：${item.name}`}
            >
              <span className={`type-tag ${item.type}`}>{item.type === 'qa' ? '问答' : item.type === 'video' ? '视频' : '文档'}</span>
              <span className="selected-chip-name">{item.name}</span>
              <i className="fas fa-times"></i>
            </button>
          ))}
        </div>
      ) : (
        <div className="selected-summary-empty">{emptyText}</div>
      )}
    </div>
  );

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
      <div className="page-header">
        <div className="header-left">
          <Link to="/figure" className="back-btn">
            <i className="fas fa-arrow-left"></i>
          </Link>
          <h1 className="page-title">{isEdit ? '编辑数字人' : '新建数字人'}</h1>
        </div>
      </div>

      <form onSubmit={(e) => { e.preventDefault(); handleSubmit(); }} className="avatar-form">
        {isAdminUser && !isEdit && (
          <div className="form-section">
            <div className="section-title">资源所有者</div>
            <div className="owner-type-wrapper">
              <button
                type="button"
                className={`type-option ${ownerType === 'system' ? 'active' : ''}`}
                onClick={() => {
                  setOwnerType('system');
                  setSelectedUserId('');
                  // 切换到系统资源时清空已选资源
                  setFormData((prev) => ({
                    ...prev,
                    figure: '',
                    background: '',
                    voice: '',
                    knowledgeBases: [],
                    resourceLibraries: [],
                  }));
                }}
              >
                <i className="fas fa-globe"></i>
                <span>公共资源</span>
              </button>
              <button
                type="button"
                className={`type-option ${ownerType === 'user' ? 'active' : ''}`}
                onClick={() => {
                  setOwnerType('user');
                  setSelectedUserId('');
                  // 切换到用户资源时清空已选资源
                  setFormData((prev) => ({
                    ...prev,
                    figure: '',
                    background: '',
                    voice: '',
                    knowledgeBases: [],
                    resourceLibraries: [],
                  }));
                }}
              >
                <i className="fas fa-user"></i>
                <span>指定用户</span>
              </button>
            </div>
            {ownerType === 'user' && (
              <div className="form-group" style={{ marginTop: '16px' }}>
                <label className="form-label">用户 <span className="required">*</span></label>
                <FormSelect
                  value={selectedUserId}
                  onChange={(e) => {
                    setSelectedUserId(e.target.value);
                    // 切换用户时清空已选资源
                    setFormData((prev) => ({
                      ...prev,
                      figure: '',
                      background: '',
                      voice: '',
                      knowledgeBases: [],
                      resourceLibraries: [],
                    }));
                  }}
                >
                  <option value="">请选择用户</option>
                  {userList.map((user) => (
                    <option key={user.id} value={user.id}>
                      {user.name || user.username} ({user.phone || user.email || '无联系方式'})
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
            <label className="form-label">设定 {isEdit && <span className="required">*</span>}</label>
            <div className="form-hint">
              {isEdit ? '编辑后不能完全清空，但可以删除部分内容或替换全部文字。' : '可在这里调整角色背景、表达风格和展示内容。'}
              即使修改或清空本项，系统的基础规则仍会继续生效。
            </div>
            <textarea
              className="form-textarea"
              placeholder="请输入数字人设定（不超过2000字）"
              value={formData.setting}
              onChange={(e) => updateTextFieldWithValidation('setting', e.target.value, '设定')}
              maxLength={2000}
              rows={6}
            />
            <div className="char-count">{formData.setting.length}/2000</div>
          </div>
          <div className="form-group">
            <label className="form-label">自我介绍 {isEdit && <span className="required">*</span>}</label>
            <div className="form-hint">
              {isEdit ? '编辑后不能完全清空，但可以删除部分内容或替换全部文字。' : '可在这里填写角色的自我介绍内容，用户在需要了解角色时会优先参考这里的表述。'}
              系统的基础规则不会因本项修改而失效。
            </div>
            <textarea
              className="form-textarea"
              placeholder="请输入自我介绍（不超过500字）"
              value={formData.intro}
              onChange={(e) => updateTextFieldWithValidation('intro', e.target.value, '自我介绍')}
              maxLength={500}
              rows={4}
            />
            <div className="char-count">{formData.intro.length}/500</div>
          </div>
        </div>

        <div className="form-section" id="appearance-section">
          <div className="section-title">形象与声音</div>
          <div className="form-group">
            <label className="form-label">选择形象 <span className="required">*</span></label>
            {figures.length === 0 && isAdminUser && !isEdit && ownerType === 'user' && !selectedUserId ? (
              <div className="form-hint" style={{ color: '#f59e0b' }}>请先选择用户</div>
            ) : figures.length === 0 && isAdminUser && !isEdit && ownerType === 'system' ? (
              <div className="form-hint" style={{ color: '#f59e0b' }}>系统数字人不显示用户私人资源</div>
            ) : (
              <FormSelect value={formData.figure} onChange={(e) => updateField('figure', e.target.value)}>
                <option value="">请选择形象</option>
                {figures.map((figure) => <option key={figure.id} value={figure.id}>{figure.name}</option>)}
              </FormSelect>
            )}
          </div>
          <div className="form-group">
            <label className="form-label">选择背景 <span className="required">*</span></label>
            {backgrounds.length === 0 && isAdminUser && !isEdit && ownerType === 'user' && !selectedUserId ? (
              <div className="form-hint" style={{ color: '#f59e0b' }}>请先选择用户</div>
            ) : backgrounds.length === 0 && isAdminUser && !isEdit && ownerType === 'system' ? (
              <div className="form-hint" style={{ color: '#f59e0b' }}>系统数字人不显示用户私人资源</div>
            ) : (
              <FormSelect value={formData.background} onChange={(e) => updateField('background', e.target.value)}>
                <option value="">请选择背景</option>
                {backgrounds.map((background) => <option key={background.id} value={background.id}>{getBackgroundOptionText(background)}</option>)}
              </FormSelect>
            )}
          </div>
          <div className="form-group">
            <label className="form-label">选择声音 <span className="required">*</span></label>
            {voices.length === 0 && isAdminUser && !isEdit && ownerType === 'user' && !selectedUserId ? (
              <div className="form-hint" style={{ color: '#f59e0b' }}>请先选择用户</div>
            ) : voices.length === 0 && isAdminUser && !isEdit && ownerType === 'system' ? (
              <div className="form-hint" style={{ color: '#f59e0b' }}>系统数字人不显示用户私人资源</div>
            ) : (
              <FormSelect value={formData.voice} onChange={(e) => updateField('voice', e.target.value)}>
                <option value="">请选择声音</option>
                {voices.map((voice) => <option key={voice.id} value={voice.id}>{voice.name}</option>)}
              </FormSelect>
            )}
          </div>
          <div className="form-group">
            <label className="form-label">语速</label>
            <div className="slider-track-group">
              <input
                type="range"
                className="form-slider"
                min="0.5"
                max="2"
                step="0.1"
                value={formData.voiceSpeed}
                onChange={(e) => updateField('voiceSpeed', parseFloat(e.target.value))}
              />
              <span
                className="slider-floating-value"
                style={{ left: getSliderValuePosition(formData.voiceSpeed) }}
              >
                {formData.voiceSpeed.toFixed(1)}
              </span>
            </div>
            <div className="slider-labels slider-labels-with-value">
              <span>0.5</span>
              <span
                className="slider-inline-value"
                style={{ left: getSliderValuePosition(formData.voiceSpeed) }}
              >
                {formData.voiceSpeed.toFixed(1)}
              </span>
              <span>2.0</span>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">音高</label>
            <div className="slider-track-group">
              <input
                type="range"
                className="form-slider"
                min="0.5"
                max="2"
                step="0.1"
                value={formData.voicePitch}
                onChange={(e) => updateField('voicePitch', parseFloat(e.target.value))}
              />
              <span
                className="slider-floating-value"
                style={{ left: getSliderValuePosition(formData.voicePitch) }}
              >
                {formData.voicePitch.toFixed(1)}
              </span>
            </div>
            <div className="slider-labels slider-labels-with-value">
              <span>0.5</span>
              <span
                className="slider-inline-value"
                style={{ left: getSliderValuePosition(formData.voicePitch) }}
              >
                {formData.voicePitch.toFixed(1)}
              </span>
              <span>2.0</span>
            </div>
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
            {knowledgeOptions.length === 0 && isAdminUser && !isEdit && ownerType === 'user' && !selectedUserId ? (
              <div className="form-hint" style={{ color: '#f59e0b' }}>请先选择用户</div>
            ) : knowledgeOptions.length === 0 && isAdminUser && !isEdit && ownerType === 'system' ? (
              <div className="form-hint" style={{ color: '#f59e0b' }}>系统数字人不显示用户私人资源</div>
            ) : (
              <div className="checkbox-group">
                {renderSelectedSummary(selectedKnowledgeOptions, 'knowledgeBases', '当前还没有关联知识库')}
                {renderKnowledgeSelector()}
              </div>
            )}
          </div>

          <div className="form-group">
            <label className="form-label">关联资源库</label>
            {resourceOptions.length === 0 && isAdminUser && !isEdit && ownerType === 'user' && !selectedUserId ? (
              <div className="form-hint" style={{ color: '#f59e0b' }}>请先选择用户</div>
            ) : resourceOptions.length === 0 && isAdminUser && !isEdit && ownerType === 'system' ? (
              <div className="form-hint" style={{ color: '#f59e0b' }}>系统数字人不显示用户私人资源</div>
            ) : (
              <div className="checkbox-group">
                {renderSelectedSummary(selectedResourceOptions, 'resourceLibraries', '当前还没有关联资源库')}
                {renderResourceSelector()}
              </div>
            )}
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

