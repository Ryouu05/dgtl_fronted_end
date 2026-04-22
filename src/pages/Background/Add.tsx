import { useState, useEffect } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import FileUpload, { type FileInfo } from '@/components/FileUpload';
import FormSelect from '@/components/FormSelect';
import ReadOnlyWrapper from '@/components/ReadOnlyWrapper';
import {
  createBackground,
  fetchBackgroundFormData,
  updateBackground,
} from '@/services/background.service';
import { fetchUserSelectOptions } from '@/services/user.service';
import type {
  BackgroundFormState,
  BackgroundOwnerType,
} from '@/types/background.types';
import type { UserSelectOption } from '@/types/user.types';
import { useToast } from '@/hooks/useToast';
import { isAdmin, getCurrentUserId } from '@/utils/auth';
import { extractErrorMessage } from '@/utils/error';
import './Add.scss';

const backgroundAddRequestCache = new Map<string, Promise<unknown>>();

const runBackgroundAddRequest = <T,>(
  key: string,
  factory: () => Promise<T>,
): Promise<T> => {
  const currentRequest = backgroundAddRequestCache.get(key) as Promise<T> | undefined;
  if (currentRequest) {
    return currentRequest;
  }

  const request = factory().finally(() => {
    backgroundAddRequestCache.delete(key);
  });

  backgroundAddRequestCache.set(key, request);
  return request;
};

const createDefaultFormData = (): BackgroundFormState => ({
  name: '',
  description: '',
  image: null,
  orientation: 'horizontal',
  type: 1,
  status: 1,
});

export default function BackgroundAdd() {
  const navigate = useNavigate();
  const { id } = useParams();
  const { show } = useToast();
  const [searchParams] = useSearchParams();
  const from = searchParams.get('from') || 'system';

  // 是否为编辑模式
  const isEdit = !!id;
  const isAdminUser = isAdmin();
  const currentUserId = getCurrentUserId();

  const [formData, setFormData] = useState<BackgroundFormState>(createDefaultFormData);
  const [uploadedFiles, setUploadedFiles] = useState<FileInfo[]>([]);
  const [ownerType, setOwnerType] = useState<BackgroundOwnerType>('system');
  const [userList, setUserList] = useState<UserSelectOption[]>([]);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [loading, setLoading] = useState(false);
  const [pageLoading, setPageLoading] = useState(false);
  const [resourceOwnerId, setResourceOwnerId] = useState<string | null>(null);
  const readOnlyOwnerId = isEdit ? resourceOwnerId : currentUserId;

  useEffect(() => {
    if (isAdminUser) {
      void loadUserList();
    }
  }, [isAdminUser]);

  useEffect(() => {
    if (id) {
      void loadBackgroundData(id);
    }
  }, [id]);

  const loadUserList = async () => {
    try {
      const users = await runBackgroundAddRequest(
        'background:add:user-options',
        () => fetchUserSelectOptions('', 1000),
      );
      setUserList(users);
    } catch (error) {
      console.error('Background: 加载用户列表异常:', error);
      show('加载用户列表失败，请重试', { type: 'error' });
    }
  };

  const loadBackgroundData = async (bgId: string) => {
    setPageLoading(true);
    try {
      console.log('[DEBUG] Loading background data for ID:', bgId);
      console.log('[DEBUG] Current user ID:', currentUserId);
      console.log('[DEBUG] Is admin user:', isAdminUser);
      const background = await runBackgroundAddRequest(
        `background:add:form:${bgId}`,
        () => fetchBackgroundFormData(bgId),
      );

      console.log('[DEBUG] Background data loaded:', background);
      console.log('[DEBUG] Background owner ID:', background.resourceOwnerId);
      console.log('[DEBUG] Background owner type:', background.ownerType);
      setFormData(background.formData);
      setUploadedFiles(
        background.previewImageUrl
          ? [{
            name: background.formData.name || '背景图片',
            size: 0,
            url: background.previewImageUrl,
          }]
          : [],
      );
      setResourceOwnerId(background.resourceOwnerId);
      setOwnerType(background.ownerType);
      setSelectedUserId(background.selectedUserId);
    } catch (error) {
      console.error('加载背景数据失败:', error);
      console.error('Error details:', {
        message: error instanceof Error ? error.message : String(error),
        response: error instanceof Error && 'response' in error ? error.response : null,
        currentUserId,
        isAdminUser
      });
      show(error instanceof Error ? error.message : '加载背景数据失败，请重试', { type: 'error' });
    } finally {
      setPageLoading(false);
    }
  };

  const resolveOwnerId = (): string => {
    if (isAdminUser) {
      if (ownerType === 'system') {
        return '';
      }

      if (!selectedUserId) {
        throw new Error('请选择用户');
      }

      return selectedUserId;
    }

    if (!currentUserId) {
      console.error('[DEBUG] currentUserId is empty:', {
        currentUserId,
        localStorage: localStorage.getItem('userId'),
        sessionStorage: sessionStorage.getItem('userId')
      });
      throw new Error('用户信息获取失败，请重新登录');
    }

    console.log('[DEBUG] resolveOwnerId returning:', currentUserId);
    return currentUserId;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!isEdit && !formData.image) {
      show('请上传背景图片', { type: 'error' });
      return;
    }

    if (isEdit && !id) {
      show('背景ID不存在', { type: 'error' });
      return;
    }

    setLoading(true);
    try {
      if (isEdit) {
        await updateBackground(id, {
          name: formData.name,
          description: formData.description,
          type: formData.type,
          status: formData.status,
          orientation: formData.orientation,
          imageFile: uploadedFiles[0]?.file ?? null,
          imageUrl: uploadedFiles[0]?.url || '',
        });
      } else {
        const ownerId = resolveOwnerId();
        console.log('[DEBUG] Creating background with userId:', ownerId);
        console.log('[DEBUG] Form data:', formData);

        await createBackground({
          name: formData.name,
          description: formData.description,
          type: formData.type,
          status: formData.status,
          orientation: isAdminUser ? formData.orientation : undefined,
          userId: ownerId,
          imageFile: formData.image,
        });

        console.log('[DEBUG] Background created successfully for user:', ownerId);
      }

      show('保存成功', { type: 'success' });
      navigate(`/background?tab=${from}&t=` + Date.now());
    } catch (error) {
      console.error('保存失败:', error);
      show(extractErrorMessage(error, '保存失败'), { type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = <K extends keyof BackgroundFormState>(
    field: K,
    value: BackgroundFormState[K],
  ) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleFilesChange = (files: FileInfo[]) => {
    setUploadedFiles(files);
    setFormData(prev => ({
      ...prev,
      image: files[0]?.file ?? null,
    }));
  };

  // 加载已有数据时的 loading
  if (pageLoading) {
    return (
      <div className="bg-add-page">
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>加载中...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-add-page">
      <div className="add-header">
        <Link to={`/background?tab=${from}`} className="back-btn">
          <i className="fas fa-arrow-left"></i>
        </Link>
        <h1 className="page-title">{isEdit ? '编辑背景' : '新增背景'}</h1>
      </div>

      <ReadOnlyWrapper ownerId={readOnlyOwnerId}>
        <form onSubmit={handleSubmit} className="bg-form">
          {/* 资源所有者 - 仅新增模式的管理员可见 */}
          {!isEdit && isAdminUser && (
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
                        {user.name || user.realName || user.username} ({user.phone || user.email || '无联系方式'})
                      </option>
                    ))}
                  </FormSelect>
                </div>
              )}
            </div>
          )}

          {/* 预览图 */}
          <div className="form-section">
            <div className="section-title">背景图片</div>
            <div className="form-group">
              <FileUpload
                className="background-image-upload"
                accept="image/*"
                maxFiles={1}
                maxImageCount={isEdit ? 1 : undefined}
                showImagePreview={isEdit}
                maxSize={5 * 1024 * 1024}
                files={uploadedFiles}
                onFilesChange={handleFilesChange}
                imageOrientation={formData.orientation}
                uploadText="拖拽背景图片到此处或点击上传"
                uploadHint="支持 JPG、JPEG、PNG 格式，不超过5MB"
                icon={<i className="fas fa-image"></i>}
              />
              {!isAdminUser && !isEdit && (
                <div className="bg-image-specs">
                  <p>横版背景图，推荐比例16:9，分辨率不低于1K</p>
                  <p>竖版背景图，推荐比例3:4，分辨率不低于1K</p>
                </div>
              )}
            </div>
          </div>

          {/* 基本信息 */}
          <div className="form-section">
            <div className="section-title">基本信息</div>
            <div className="form-group">
              <label className="form-label">
                名称 <span className="required">*</span>
              </label>
              <input
                type="text"
                className="form-input"
                placeholder="请输入背景名称"
                value={formData.name}
                onChange={(e) => handleInputChange('name', e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">描述</label>
              <textarea
                className="form-textarea"
                placeholder="请输入背景描述"
                rows={3}
                value={formData.description}
                onChange={(e) => handleInputChange('description', e.target.value)}
              />
            </div>
            {isAdminUser && (
              <div className="form-group">
                <label className="form-label">方向</label>
                <FormSelect
                  value={formData.orientation}
                  onChange={(e) => handleInputChange('orientation', e.target.value)}
                >
                  <option value="horizontal">横版（推荐比例16:9，分辨率不低于1K）</option>
                  <option value="vertical">竖版（推荐比例3:4，分辨率不低于1K）</option>
                </FormSelect>
              </div>
            )}
          </div>

          {/* 状态设置 - 仅新增模式的管理员可见 */}
          {!isEdit && isAdminUser && (
            <div className="form-section">
              <div className="section-title">状态设置</div>
              <label className="checkbox-item">
                <input
                  type="checkbox"
                  checked={formData.status === 1}
                  onChange={(e) => handleInputChange('status', e.target.checked ? 1 : 2)}
                />
                <span>创建后立即启用</span>
              </label>
            </div>
          )}

          {/* 操作按钮 */}
          <div className="form-actions">
            <button type="submit" className="btn-submit" disabled={loading}>
              {loading ? (
                <>
                  <i className="fas fa-spinner fa-spin"></i>
                  保存中...
                </>
              ) : (
                <>
                  <i className="fas fa-save"></i>
                  {isEdit ? '保存修改' : '保存'}
                </>
              )}
            </button>
            <Link to={`/background?tab=${from}`} className="btn-cancel">
              取消
            </Link>
          </div>
        </form>
      </ReadOnlyWrapper>
    </div>
  );
}
