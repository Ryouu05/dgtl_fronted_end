import { useState, useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import FileUpload, { type FileInfo } from '@/components/FileUpload';
import FormSelect from '@/components/FormSelect';
import ReadOnlyWrapper from '@/components/ReadOnlyWrapper';
import { GetBackground, SaveBackground, UpdateBackground, UploadBackgroundImage } from '@/api/background';
import { GetUserList } from '@/api/user';
import { useToast } from '@/hooks/useToast';
import { isAdmin } from '@/utils/auth';
import './Add.scss';

export default function BackgroundAdd() {
  const navigate = useNavigate();
  const { id } = useParams();
  const { show } = useToast();
  const apiBaseUrl = import.meta.env.VITE_API_URL || 'http://192.168.0.203:10002/api/v1';
  const apiOrigin = apiBaseUrl.replace(/\/api\/v\d+$/, '');

  // 是否为编辑模式
  const isEdit = !!id;
  const isAdminUser = isAdmin();
  const currentUserId = localStorage.getItem('userId') || '';

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    image: null as File | null,
    orientation: 'horizontal' as 'horizontal' | 'vertical',
    type: 1 as number,
    status: 1 as number
  });
  const [uploadedFiles, setUploadedFiles] = useState<FileInfo[]>([]);
  const [ownerType, setOwnerType] = useState<'system' | 'user'>('system');
  const [userList, setUserList] = useState<any[]>([]);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [loading, setLoading] = useState(false);
  const [pageLoading, setPageLoading] = useState(false);
  const [resourceOwnerId, setResourceOwnerId] = useState<string | null>(null);
  const readOnlyOwnerId = isEdit ? resourceOwnerId : currentUserId;

  useEffect(() => {
    if (isAdminUser) {
      loadUserList();
    }
  }, []);

  useEffect(() => {
    if (id) {
      loadBackgroundData(id);
    }
  }, [id]);

  const loadUserList = async () => {
    try {
      const res = await GetUserList({ page: 1, pageSize: 1000 }) as any;
      if (res?.code === 200) {
        const records = res?.result?.records || res?.result?.list || [];
        setUserList(records);
      }
    } catch (error) {
      console.error('Background: 加载用户列表异常:', error);
    }
  };

  const loadBackgroundData = async (bgId: string) => {
    setPageLoading(true);
    try {
      const res = await GetBackground({ id: bgId }) as any;
      if (res?.code === 200 && res?.result) {
        const data = res.result;
        setFormData({
          name: data.name || '',
          description: data.description || '',
          image: null,
          orientation: data.orientation || 'horizontal',
          type: data.type || 1,
          status: data.status || 1
        });

        // 回显已上传图片
        const imageUrl = data.previewUrl || data.url || data.imageUrl || '';
        if (imageUrl) {
          setUploadedFiles([{
            name: data.name || '背景图片',
            size: 0,
            url: imageUrl.replace(/https?:\/\/[^/]+/, apiOrigin)
          }]);
        }

        // 记录资源所属用户ID，用于只读判断
        const resourceUserId = data.userId || data.UserId || data.user_id || '';
        if (resourceUserId) {
          setResourceOwnerId(String(resourceUserId));
        }
      }
    } catch (error) {
      console.error('加载背景数据失败:', error);
    } finally {
      setPageLoading(false);
    }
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
      // 处理图片上传：新增模式必须上传；编辑模式有新文件才上传
      let imageUrl = '';
      if (isEdit) {
        // 编辑模式：优先使用已有URL
        imageUrl = uploadedFiles[0]?.url || '';
        if (uploadedFiles.length > 0 && uploadedFiles[0].file) {
          const formDataUpload = new FormData();
          formDataUpload.append('file', uploadedFiles[0].file);
          const uploadRes = await UploadBackgroundImage(formDataUpload) as any;
          if (uploadRes?.code === 200 && uploadRes?.result) {
            imageUrl = typeof uploadRes.result === 'string'
              ? uploadRes.result
              : uploadRes.result?.url || uploadRes.result?.Url;
          }
        }
      } else {
        // 新增模式：必须上传图片
        const formDataUpload = new FormData();
        formDataUpload.append('file', formData.image!);
        const uploadRes = await UploadBackgroundImage(formDataUpload) as any;
        if (uploadRes?.code !== 200 || !uploadRes?.result) {
          show('图片上传失败，请重试', { type: 'error' });
          setLoading(false);
          return;
        }
        imageUrl = typeof uploadRes.result === 'string'
          ? uploadRes.result
          : uploadRes.result?.url;
      }

      // 构建保存数据
      const payload: Record<string, unknown> = {
        name: formData.name,
        description: formData.description,
        type: formData.type,
        status: formData.status
      };

      if (isEdit) {
        payload.id = id;
        payload.orientation = formData.orientation;
        if (imageUrl) payload.imageUrl = imageUrl;
      } else {
        payload.url = imageUrl;
        // 管理员可设置横版/竖版
        if (isAdminUser) {
          payload.orientation = formData.orientation;
        }

        // 资源所有者信息
        if (isAdminUser) {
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
        } else {
          const currentUserId = localStorage.getItem('userId') || '';
          if (!currentUserId) {
            show('用户信息获取失败，请重新登录', { type: 'error' });
            setLoading(false);
            return;
          }
          payload.userId = currentUserId;
        }
      }

      const res = isEdit
        ? await UpdateBackground(payload) as any
        : await SaveBackground(payload) as any;

      if (res?.code === 200) {
        show('保存成功', { type: 'success' });
        navigate('/background?t=' + Date.now());
      } else {
        show(res?.message || '保存失败', { type: 'error' });
      }
    } catch (error: any) {
      console.error('保存失败:', error);
      show(error.message || '保存失败', { type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (field: string, value: string | number) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleFilesChange = (files: FileInfo[]) => {
    setUploadedFiles(files);
    if (!isEdit) {
      setFormData(prev => ({
        ...prev,
        image: files[0]?.file ?? null
      }));
    }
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
        <Link to="/background" className="back-btn">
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
                        {user.name || user.code} ({user.phone || user.email || '无联系方式'})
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
            <Link to="/background" className="btn-cancel">
              取消
            </Link>
          </div>
        </form>
      </ReadOnlyWrapper>
    </div>
  );
}
