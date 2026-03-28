import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import FileUpload, { type FileInfo } from '@/components/FileUpload';
import FormSelect from '@/components/FormSelect';
import { SaveBackground, UploadBackgroundImage } from '@/api/background';
import { GetUserList } from '@/api/user';
import { isAdmin } from '@/utils/auth';
import './Add.scss';

export default function BackgroundAdd() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    image: null as File | null,
    orientation: 'horizontal' as 'horizontal' | 'vertical'
  });
  const [uploadedFiles, setUploadedFiles] = useState<FileInfo[]>([]);
  const [ownerType, setOwnerType] = useState<'system' | 'user'>('system');
  const [userList, setUserList] = useState<any[]>([]);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [loading, setLoading] = useState(false);

  // 检查是否是管理员
  const isAdminUser = isAdmin();

  useEffect(() => {
    loadUserList();
  }, []);

  const loadUserList = async () => {
    try {
      console.log('Background: 开始加载用户列表...');
      const res = await GetUserList({ page: 1, pageSize: 1000 }) as any;
      console.log('Background: 用户列表响应:', res);
      console.log('Background: 响应码:', res?.code);
      console.log('Background: 响应结果:', res?.result);

      if (res?.code === 200) {
        const records = res?.result?.records || res?.result?.list || [];
        console.log('Background: 用户列表数据:', records);
        console.log('Background: 用户数量:', records.length);
        setUserList(records);
      } else {
        console.error('Background: 获取用户列表失败，响应码:', res?.code);
      }
    } catch (error) {
      console.error('Background: 加载用户列表异常:', error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.image) {
      alert('请上传背景图片');
      return;
    }

    setLoading(true);
    try {
      // 先上传图片文件获取 URL
      console.log('正在上传背景图片...');
      const formDataUpload = new FormData();
      formDataUpload.append('file', formData.image);

      const uploadRes = await UploadBackgroundImage(formDataUpload) as any;
      console.log('图片上传响应:', uploadRes);

      if (uploadRes?.code !== 200 || !uploadRes?.result) {
        alert('图片上传失败，请重试');
        setLoading(false);
        return;
      }

      // result可能是字符串（URL）或对象（{url: "..."}）
      const imageUrl = typeof uploadRes.result === 'string'
        ? uploadRes.result
        : uploadRes.result?.url;
      console.log('图片上传成功，URL:', imageUrl);

      // 构建保存数据
      const payload: Record<string, unknown> = {
        name: formData.name,
        description: formData.description,
        url: imageUrl,
        type: 1, // 图片类型
        orientation: formData.orientation // 横版/竖版
      };

      // 资源所有者信息
      if (ownerType === 'system') {
        // 公共资源：userId 为空字符串
        payload.userId = '';
      } else if (ownerType === 'user') {
        if (!selectedUserId) {
          alert('请选择用户');
          setLoading(false);
          return;
        }
        payload.userId = selectedUserId;
      }

      console.log('提交背景数据:', payload);
      const res = await SaveBackground(payload) as any;
      if (res?.code === 200) {
        alert('保存成功');
        navigate('/background?t=' + Date.now());
      } else {
        alert(res?.message || '保存失败');
      }
    } catch (error: any) {
      console.error('保存失败:', error);
      alert(error.message || '保存失败');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleFilesChange = (files: FileInfo[]) => {
    setUploadedFiles(files);
    setFormData(prev => ({
      ...prev,
      image: files[0]?.file ?? null
    }));
  };

  return (
    <div className="bg-add-page">
      <div className="add-header">
        <Link to="/background" className="back-btn">
          <i className="fas fa-arrow-left"></i>
        </Link>
        <h1 className="page-title">新增背景</h1>
      </div>

      <form onSubmit={handleSubmit} className="bg-form">
        <div className="form-card">
          {/* 资源所有者 - 仅管理员可见 */}
          {isAdminUser && (
            <div className="form-group">
              <label className="form-label">资源所有者</label>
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
            </div>
          )}

          {isAdminUser && ownerType === 'user' && (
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

          <div className="form-group">
            <label className="form-label">方向</label>
            <FormSelect
              value={formData.orientation}
              onChange={(e) => handleInputChange('orientation', e.target.value)}
            >
              <option value="horizontal">横版</option>
              <option value="vertical">竖版</option>
            </FormSelect>
          </div>

          <div className="form-group">
            <label className="form-label">
              背景图片 <span className="required">*</span>
            </label>
            <FileUpload
              accept="image/*"
              maxFiles={1}
              maxSize={5 * 1024 * 1024}
              files={uploadedFiles}
              onFilesChange={handleFilesChange}
              uploadText="拖拽背景图片到此处或点击上传"
              uploadHint="支持 JPG、JPEG、PNG 格式，不超过5MB"
              icon={<i className="fas fa-image"></i>}
            />
          </div>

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
                  保存
                </>
              )}
            </button>
            <Link to="/background" className="btn-cancel">
              取消
            </Link>
          </div>
        </div>
      </form>
    </div>
  );
}
