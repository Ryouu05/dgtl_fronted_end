import { useState, Fragment, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import FormSelect from '@/components/FormSelect';
import FileUpload from '@/components/FileUpload';
import { CREATE_TYPE, ACTION_TYPE, ACTION_TYPE_LABELS, type CreateType, type ActionType } from '@/utils/constants';
import type { FileInfo } from '@/components/FileUpload';
import { isAdmin } from '@/utils/auth';
import { updateVideoFiles, updateVideoTriggers, validateTriggers, type UploadVideosMap } from './helpers';
import { SaveFigure, SaveFigureByAI, UploadFigureImage, UploadFigureVideo } from '@/api/figure';
import { GetUserList } from '@/api/user';
import { useQuotaCheck } from '@/hooks/useQuotaCheck';
import { useToast } from '@/hooks/useToast';
import './Add.scss';

/**
 * 表单数据接口
 */
interface FormData {
  name: string;
  gender: string;
  description: string;
  aiPrompt: string;
  imageFile: File | null;
  autoGenerateVideo: boolean;
  removeBackground: boolean;
  createType: CreateType;
  uploadVideos: UploadVideosMap;
  targetUserType: 'system' | 'user';
  selectedUserId: string;
  enabled: boolean;
}

export default function FigureAdd() {
  const navigate = useNavigate();
  const apiBaseUrl = import.meta.env.VITE_API_URL || 'http://192.168.0.203:10002/api/v1';
  const apiOrigin = apiBaseUrl.replace(/\/api\/v\d+$/, '');

  // 获取用户角色
  const isAdminUser = isAdmin();

  // 权限判断辅助变量
  const showUploadOption = isAdminUser;
  const showTriggerFields = isAdminUser;
  const showUserSelector = isAdminUser;

  // Toast
  const toast = useToast();

  // 提交状态
  const [isSubmitting, setIsSubmitting] = useState(false);

  // 用户列表（通过 UserSelect 组件加载）
  const [userList, setUserList] = useState<any[]>([]);

  const [formData, setFormData] = useState<FormData>({
    name: '',
    gender: 'female',
    description: '',
    aiPrompt: '',
    imageFile: null,
    autoGenerateVideo: true,
    removeBackground: false,
    createType: CREATE_TYPE.AI,
    uploadVideos: {},
    targetUserType: 'system',
    selectedUserId: '',
    enabled: true
  });

  const actionTypeCodeMap: Record<ActionType, number> = {
    [ACTION_TYPE.IDLE]: 1,
    [ACTION_TYPE.GREETING]: 2,
    [ACTION_TYPE.EXPLAINING]: 3,
    [ACTION_TYPE.CUSTOM]: 4
  };

  // 额度检查 hook
  const { canCreateFigure, hasStorageSpace } = useQuotaCheck();

  // 加载用户列表
  useEffect(() => {
    if (showUserSelector) {
      const loadUserList = async () => {
        try {
          const res = await GetUserList({ page: 1, pageSize: 1000 }) as any;
          if (res?.code === 200) {
            const records = res?.result?.records || res?.result?.list || [];
            setUserList(records);
          }
        } catch (error) {
          console.error('加载用户列表失败:', error);
        }
      };
      loadUserList();
    }
  }, [showUserSelector]);

  const updateField = (field: keyof FormData, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  // 验证所有必填项（带滚动聚焦）
  const validateAllFields = (): boolean => {
    // 1. 管理员添加用户形象：必须选择用户
    if (showUserSelector && formData.targetUserType === 'user' && !formData.selectedUserId) {
      toast.show('请选择要添加形象的用户', 'error');
      const userSelector = document.getElementById('user-selector');
      if (userSelector) {
        userSelector.scrollIntoView({ behavior: 'smooth', block: 'center' });
        userSelector.focus();
      }
      return false;
    }

    // 2. 基本信息：名称必填
    if (!formData.name.trim()) {
      toast.show('请输入形象名称', 'error');
      const nameInput = document.getElementById('name-input');
      if (nameInput) {
        nameInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
        nameInput.focus();
      }
      return false;
    }

    // 3. 形象图片必填
    if (!formData.imageFile) {
      toast.show('请上传形象图片', 'error');
      const createTypeSection = document.getElementById('create-type-section');
      if (createTypeSection) {
        createTypeSection.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      return false;
    }

    // 4. 仅上传方式：待机动作视频必填
    if (formData.createType === CREATE_TYPE.UPLOAD) {
      const idleVideoGroups = formData.uploadVideos[ACTION_TYPE.IDLE] || [];
      if (idleVideoGroups.length === 0 || !idleVideoGroups[0] || idleVideoGroups[0].files.length === 0) {
        toast.show('请至少上传1个待机动作视频', 'error');
        const createTypeSection = document.getElementById('create-type-section');
        if (createTypeSection) {
          createTypeSection.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        return false;
      }

      // 5. 验证所有触发词格式（管理员可见）
      if (showTriggerFields) {
        for (const actionType of Object.keys(formData.uploadVideos) as ActionType[]) {
          const groups = formData.uploadVideos[actionType] || [];
          for (const group of groups) {
            const validation = validateTriggers(group.triggers);
            if (!validation.valid) {
              toast.show(validation.error || '触发词格式错误', 'error');
              return false;
            }
          }
        }
      }
    }

    return true;
  };

  // 提交流程
  const handleSubmit = async () => {
    // 防止重复提交
    if (isSubmitting) return;

    // 1. 验证所有必填项
    if (!validateAllFields()) return;

    // 2. 额度检查（仅普通用户）
    if (!isAdminUser) {
      console.log('开始额度检查...');

      // 检查是否可以创建形象
      const canCreate = await canCreateFigure({ showLoading: true, showAlert: true });
      if (!canCreate) {
        console.log('额度检查失败：无法创建形象');
        return;
      }

      // 检查存储空间（如果有上传图片）
      if (formData.imageFile) {
        const fileSizeMB = formData.imageFile.size / (1024 * 1024);
        const hasSpace = await hasStorageSpace(fileSizeMB, { showLoading: false, showAlert: true });
        if (!hasSpace) {
          console.log('存储空间不足');
          return;
        }
      }

      console.log('✓ 额度检查通过');
    }

    setIsSubmitting(true);

    try {
      // 3. 上传图片获取URL
      let imageUrl = '';
      if (formData.imageFile) {
        console.log('开始上传图片...');
        console.log('图片文件:', formData.imageFile);
        console.log('去除背景:', formData.removeBackground);
        const imageFormData = new FormData();
        imageFormData.append('file', formData.imageFile);
        if (formData.removeBackground) {
          imageFormData.append('removeBackground', '1');
        }

        try {
          const uploadResponse = await UploadFigureImage(imageFormData) as any;

          if (uploadResponse?.code === 200 && uploadResponse?.result) {
            const rawUrl = typeof uploadResponse.result === 'string'
              ? uploadResponse.result
              : uploadResponse.result.url;
            // 统一使用当前环境配置的后端域名，避免 40/203 混用
            imageUrl = rawUrl.replace(/https?:\/\/[^/]+/, apiOrigin);
          } else {
            console.warn('图片上传失败或未返回URL，将不保存图片信息');
          }
        } catch (uploadError) {
          console.error('图片上传异常:', uploadError);
          console.warn('图片上传异常，将不保存图片信息');
        }
      }

      // 3. 构建保存数据
      const payload: Record<string, unknown> = {
        name: formData.name,
        gender: formData.gender === 'male' ? 1 : 2,
        description: formData.description,
        createType: formData.createType === CREATE_TYPE.AI ? 1 : 2,
      };

      // 添加图片URL
      if (imageUrl) {
        payload.previewUrl = imageUrl;
        payload.sourceImageUrl = imageUrl;
      }

      // 添加资源所有者信息
      if (formData.targetUserType === 'system') {
        payload.userId = '';
      } else if (formData.targetUserType === 'user') {
        payload.userId = formData.selectedUserId;
      }

      console.log('发送保存请求，数据:', payload);

      // 4. 调用真实 API
      const response = await (formData.createType === CREATE_TYPE.AI
        ? SaveFigureByAI(payload)
        : SaveFigure(payload)) as any;

      if (response && response.code === 200) {
        const avatarId = response?.result?.id || response?.result?.Id || response?.result;

        if (formData.createType === CREATE_TYPE.UPLOAD && avatarId) {
          let uploadedCount = 0;
          for (const actionType of Object.keys(formData.uploadVideos) as ActionType[]) {
            const groups = formData.uploadVideos[actionType] || [];
            for (const group of groups) {
              for (let i = 0; i < group.files.length; i++) {
                const videoFile = group.files[i]?.file;
                if (!videoFile) continue;

                const videoFormData = new FormData();
                videoFormData.append('avatarId', String(avatarId));
                videoFormData.append('actionType', String(actionTypeCodeMap[actionType]));
                videoFormData.append('sort', String(i + 1));
                videoFormData.append('file', videoFile);
                videoFormData.append('triggerWords', group.triggers || '');
                videoFormData.append('processVideo', 'true');

                const uploadVideoRes = await UploadFigureVideo(videoFormData) as any;
                if (!uploadVideoRes || uploadVideoRes.code !== 200) {
                  throw new Error(uploadVideoRes?.message || `视频上传失败: ${videoFile.name}`);
                }
                uploadedCount += 1;
              }
            }
          }
          console.log('动作视频上传完成，数量:', uploadedCount);
        }
        // 5. 根据创建方式显示不同的成功提示
        if (formData.createType === CREATE_TYPE.AI) {
          toast.show('创建成功！视频正在后台生成中，请稍后查看消息中心...', 'success');
        } else {
          toast.show('形象创建成功！', 'success');
        }

        setTimeout(() => {
          navigate('/avatar?t=' + Date.now());
        }, 1500);
      } else {
        toast.show(response?.message || '创建失败', 'error');
      }
    } catch (error: any) {
      console.error('保存形象异常:', error);
      toast.show(error.message || error.response?.data?.message || '保存失败，请稍后重试', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  // 处理形象图片上传（通过 FileUpload 组件）
  const handleImageUpload = (files: FileInfo[]) => {
    if (files.length > 0) {
      updateField('imageFile', files[0].file);
    } else {
      updateField('imageFile', null);
    }
  };

  // 判断动作类型是否必填
  const isActionRequired = (actionType: ActionType): boolean => {
    return actionType === ACTION_TYPE.IDLE;
  };

  return (
    <div className="figure-add-page">
      {/* 页面标题 */}
      <div className="page-header">
        <div className="header-left">
          <Link to="/avatar" className="back-btn">
            <i className="fas fa-arrow-left"></i>
          </Link>
          <h1 className="page-title">新增形象</h1>
        </div>
      </div>

      {/* 表单内容 - 垂直单页布局 */}
      <form onSubmit={(e) => { e.preventDefault(); handleSubmit(); }} className="figure-form">
        {/* 区块1: 资源所有者（仅管理员可见） */}
        {showUserSelector && (
          <div className="form-section">
            <div className="section-title">资源所有者</div>
            <div className="owner-type-wrapper">
              <button
                type="button"
                className={`type-option ${formData.targetUserType === 'system' ? 'active' : ''}`}
                onClick={() => updateField('targetUserType', 'system')}
              >
                <i className="fas fa-globe"></i>
                <span>公共资源</span>
              </button>
              <button
                type="button"
                className={`type-option ${formData.targetUserType === 'user' ? 'active' : ''}`}
                onClick={() => updateField('targetUserType', 'user')}
              >
                <i className="fas fa-user"></i>
                <span>指定用户</span>
              </button>
            </div>

            {formData.targetUserType === 'user' && (
              <div className="form-group" style={{ marginTop: '16px' }}>
                <label className="form-label">
                  选择用户 <span className="required">*</span>
                </label>
                <FormSelect
                  id="user-selector"
                  value={formData.selectedUserId}
                  onChange={(e) => updateField('selectedUserId', e.target.value)}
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

        {/* 区块2: 基本信息 */}
        <div className="form-section" id="basic-info-section">
          <div className="section-title">基本信息</div>

          <div className="form-group">
            <label className="form-label">
              名称 <span className="required">*</span>
            </label>
            <input
              id="name-input"
              type="text"
              className="form-input"
              placeholder="请输入形象名称（不超过20字）"
              value={formData.name}
              onChange={(e) => updateField('name', e.target.value)}
              maxLength={20}
            />
            <div className="char-count">{formData.name.length}/20</div>
          </div>

          <div className="form-group">
            <label className="form-label">描述</label>
            <textarea
              className="form-textarea"
              placeholder="请输入形象描述（不超过100字）"
              value={formData.description}
              onChange={(e) => updateField('description', e.target.value)}
              maxLength={100}
              rows={3}
            />
            <div className="char-count">{formData.description.length}/100</div>
          </div>
        </div>

        {/* 区块3: 创建方式 */}
        <div className="form-section" id="create-type-section">
          <div className="section-title">创建方式</div>

          {/* 方式标签切换 */}
          <div className="tab-container">
            <button
              type="button"
              className={`tab-button ${formData.createType === CREATE_TYPE.AI ? 'active' : ''}`}
              onClick={() => setFormData(prev => ({ ...prev, createType: CREATE_TYPE.AI }))}
            >
              <i className="fas fa-robot"></i>
              AI生成
            </button>
            {showUploadOption && (
              <button
                type="button"
                className={`tab-button ${formData.createType === CREATE_TYPE.UPLOAD ? 'active' : ''}`}
                onClick={() => setFormData(prev => ({ ...prev, createType: CREATE_TYPE.UPLOAD }))}
              >
                <i className="fas fa-upload"></i>
                上传文件
              </button>
            )}
          </div>

          {/* AI 提示词输入（仅 AI 生成方式，仅管理员可见） */}
          {showUploadOption && formData.createType === CREATE_TYPE.AI && (
            <div className="form-group">
              <label htmlFor="ai-prompt" className="form-label">AI 提示词</label>
              <textarea
                id="ai-prompt"
                className="form-textarea"
                placeholder="请输入 AI 生成提示词，如：专业主播风格、友好亲切..."
                value={formData.aiPrompt}
                onChange={(e) => updateField('aiPrompt', e.target.value)}
                rows={3}
                maxLength={500}
              />
              <div className="form-hint">
                提示词将用于指导 AI 生成动作视频的风格和效果
                <span className="char-count">{formData.aiPrompt.length}/500</span>
              </div>
            </div>
          )}

          {/* 形象图片上传（AI和上传都需要） */}
          <div className="form-group">
            <label className="form-label">
              形象图片 <span className="required">*</span>
            </label>
            <FileUpload
              accept="image/jpeg,image/jpg,image/png"
              maxSize={10 * 1024 * 1024}
              maxImageCount={1}
              showImagePreview={true}
              uploadText="拖拽图片到此处或点击上传"
              uploadHint="支持 JPG、JPEG、PNG 格式，推荐9:16竖屏尺寸，绿幕背景，不超过10MB"
              files={formData.imageFile ? [{
                name: formData.imageFile.name,
                size: formData.imageFile.size,
                file: formData.imageFile
              }] : []}
              onFilesChange={handleImageUpload}
            />
          </div>

          {/* 去除背景选项（保留 combine 独有功能） */}
          {formData.imageFile && (
            <div className="form-group" style={{ marginTop: '16px' }}>
              <label className="form-label">去除背景</label>
              <div className="remove-background-options">
                <label className={`radio-option ${!formData.removeBackground ? 'active' : ''}`}>
                  <input
                    type="radio"
                    name="removeBackground"
                    checked={!formData.removeBackground}
                    onChange={() => updateField('removeBackground', false)}
                  />
                  <span className="radio-label">否</span>
                  <span className="radio-desc">数字人使用原图背景，更换背景功能受限</span>
                </label>
                <label className={`radio-option ${formData.removeBackground ? 'active' : ''}`}>
                  <input
                    type="radio"
                    name="removeBackground"
                    checked={formData.removeBackground}
                    onChange={() => updateField('removeBackground', true)}
                  />
                  <span className="radio-label">是</span>
                  <span className="radio-desc">去除背景后，配置数字人时可更换背景</span>
                </label>
              </div>
            </div>
          )}

          {/* 上传文件方式：动作视频上传区域 */}
          {formData.createType === CREATE_TYPE.UPLOAD && (
            <div className="action-videos-section">
              {[ACTION_TYPE.IDLE, ACTION_TYPE.GREETING, ACTION_TYPE.EXPLAINING, ACTION_TYPE.CUSTOM].map(actionType => {
                const videoGroups = formData.uploadVideos[actionType] || [];
                const isRequired = isActionRequired(actionType);
                const actionName = ACTION_TYPE_LABELS[actionType];

                return (
                  <div key={actionType} className="action-video-section">
                    <div className="action-section-title">
                      {actionName}
                      {isRequired && <span className="required"> *</span>}
                    </div>

                    {videoGroups.length === 0 ? (
                      <>
                        <FileUpload
                          accept="video/webm"
                          maxSize={30 * 1024 * 1024}
                          maxFiles={3}
                          multiple={true}
                          uploadText={`上传${actionName}视频`}
                          uploadHint="支持 WebM 格式，单个视频不超过30MB，最多3个"
                          files={[]}
                          onFilesChange={(files) => {
                            setFormData(prev => ({
                              ...prev,
                              uploadVideos: updateVideoFiles(prev.uploadVideos, actionType, 0, files)
                            }));
                          }}
                        />

                        {showTriggerFields && (
                          <div className="form-group">
                            <label className="form-label">触发词</label>
                            <input
                              type="text"
                              className="form-input"
                              placeholder="多个关键词用逗号分隔，如：你好,嗨,hello"
                              onChange={(e) => {
                                setFormData(prev => ({
                                  ...prev,
                                  uploadVideos: updateVideoTriggers(prev.uploadVideos, actionType, 0, e.target.value)
                                }));
                              }}
                            />
                            <div className="form-hint">触发词用于激活该动作视频，可输入多个关键词用逗号分隔</div>
                          </div>
                        )}
                      </>
                    ) : (
                      videoGroups.map((group, groupIndex) => (
                        <Fragment key={groupIndex}>
                          <FileUpload
                            accept="video/webm"
                            maxSize={30 * 1024 * 1024}
                            maxFiles={3}
                            multiple={true}
                            uploadText={`上传${actionName}视频`}
                            uploadHint="支持 WebM 格式，单个视频不超过30MB，最多3个"
                            files={group.files}
                            onFilesChange={(files) => {
                              setFormData(prev => ({
                                ...prev,
                                uploadVideos: updateVideoFiles(prev.uploadVideos, actionType, groupIndex, files)
                              }));
                            }}
                          />

                          {showTriggerFields && (
                            <div className="form-group">
                              <label className="form-label">触发词</label>
                              <input
                                type="text"
                                className="form-input"
                                placeholder="多个关键词用逗号分隔，如：你好,嗨,hello"
                                value={group.triggers}
                                onChange={(e) => {
                                  setFormData(prev => ({
                                    ...prev,
                                    uploadVideos: updateVideoTriggers(prev.uploadVideos, actionType, groupIndex, e.target.value)
                                  }));
                                }}
                              />
                              <div className="form-hint">触发词用于激活该动作视频，可输入多个关键词用逗号分隔</div>
                            </div>
                          )}
                        </Fragment>
                      ))
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* 区块4：状态设置 */}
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

        {/* 操作按钮 */}
        <div className="form-actions">
          <button
            type="submit"
            className="btn-submit"
            disabled={isSubmitting}
          >
            {isSubmitting ? '创建中...' : '创建'}
          </button>
          <button
            type="button"
            className="btn-cancel"
            onClick={() => navigate('/avatar')}
          >
            取消
          </button>
        </div>
      </form>
    </div>
  );
}
