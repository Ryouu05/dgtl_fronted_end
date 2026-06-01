import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import EmptyState from '@/components/EmptyState';
import { BACKGROUND_ORIENTATION_TEXT } from '@/config/index';
import AppearanceSection from './components/AppearanceSection';
import BasicInfoSection from './components/BasicInfoSection';
import OwnerSection from './components/OwnerSection';
import ResourceConfigSection from './components/ResourceConfigSection';
import type { DigitalHumanWordField } from './addShared';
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

    // 管理员新建时，资源归属切换会直接驱动可选资源 tab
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

    // 编辑态初始化由 service 完成旧字段兼容和 accessUrl 归一化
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
      // 新增与编辑复用同一页面结构，只在提交入口处分流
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
    field: DigitalHumanWordField,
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
          <OwnerSection
            ownerType={ownerType}
            selectedUserId={selectedUserId}
            userList={userList}
            onSelectSystem={() => {
              setOwnerType('system');
              setSelectedUserId('');
              setFormData((prev) => ({
                ...prev,
                figure: '',
                background: '',
                voice: '',
                knowledgeBases: [],
                resourceLibraries: [],
              }));
            }}
            onSelectUserOwner={() => {
              setOwnerType('user');
              setSelectedUserId('');
              setFormData((prev) => ({
                ...prev,
                figure: '',
                background: '',
                voice: '',
                knowledgeBases: [],
                resourceLibraries: [],
              }));
            }}
            onUserChange={(value) => {
              setSelectedUserId(value);
              setFormData((prev) => ({
                ...prev,
                figure: '',
                background: '',
                voice: '',
                knowledgeBases: [],
                resourceLibraries: [],
              }));
            }}
          />
        )}

        <BasicInfoSection
          formData={formData}
          isEdit={isEdit}
          onUpdateField={updateField}
          onUpdateTextFieldWithValidation={updateTextFieldWithValidation}
        />

        <AppearanceSection
          formData={formData}
          figures={figures}
          backgrounds={backgrounds}
          voices={voices}
          isAdminUser={isAdminUser}
          isEdit={isEdit}
          ownerType={ownerType}
          selectedUserId={selectedUserId}
          getBackgroundOptionText={getBackgroundOptionText}
          getSliderValuePosition={getSliderValuePosition}
          onUpdateField={updateField}
        />

        <ResourceConfigSection
          formData={formData}
          isAdminUser={isAdminUser}
          isEdit={isEdit}
          ownerType={ownerType}
          selectedUserId={selectedUserId}
          knowledgeOptions={knowledgeOptions}
          resourceOptions={resourceOptions}
          selectedKnowledgeOptions={selectedKnowledgeOptions}
          selectedResourceOptions={selectedResourceOptions}
          renderWordList={renderWordList}
          renderSelectedSummary={renderSelectedSummary}
          renderKnowledgeSelector={renderKnowledgeSelector}
          renderResourceSelector={renderResourceSelector}
          onUpdateField={updateField}
        />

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

