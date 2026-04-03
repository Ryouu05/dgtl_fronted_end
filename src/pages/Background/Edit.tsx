import { useState, useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import FileUpload, { type FileInfo } from '@/components/FileUpload';
import FormSelect from '@/components/FormSelect';
import ReadOnlyWrapper from '@/components/ReadOnlyWrapper';
import { GetBackground, UpdateBackground, UploadBackgroundImage } from '@/api/background';
import { useToast } from '@/hooks/useToast';
import './Add.scss';

interface BackgroundData {
  name: string;
  description: string;
  type: number;
  status: number;
  orientation?: string;
}

export default function BackgroundEdit() {
  const navigate = useNavigate();
  const { id } = useParams();
  const apiBaseUrl = import.meta.env.VITE_API_URL || 'http://192.168.0.203:10002/api/v1';
  const apiOrigin = apiBaseUrl.replace(/\/api\/v\d+$/, '');
  const { show } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState<BackgroundData>({
    name: '',
    description: '',
    type: 1,
    status: 1,
    orientation: 'horizontal'
  });
  const [uploadedFiles, setUploadedFiles] = useState<FileInfo[]>([]);
  const [resourceOwnerId, setResourceOwnerId] = useState<string | null>(null);

  useEffect(() => {
    if (id) {
      loadBackgroundData(id);
    }
  }, [id]);

  const loadBackgroundData = async (bgId: string) => {
    setLoading(true);
    try {
      const res = await GetBackground({ id: bgId }) as any;
      console.log('背景数据响应:', res);

      if (res?.code === 200 && res?.result) {
        const data = res.result;
        setFormData({
          name: data.name || '',
          description: data.description || '',
          type: data.type || 1,
          status: data.status || 1,
          orientation: data.orientation || 'horizontal'
        });

        // 通过 FileUpload 的 url 属性回显已上传图片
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
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!id) {
      show('背景ID不存在', { type: 'error' });
      return;
    }

    setSaving(true);
    try {
      // 如果上传了新图片，先上传图片；否则使用已有图片URL
      const existingUrl = uploadedFiles[0]?.url || '';
      let imageUrl = existingUrl;
      if (uploadedFiles.length > 0 && uploadedFiles[0].file) {
        const formDataUpload = new FormData();
        formDataUpload.append('file', uploadedFiles[0].file);

        const uploadRes = await UploadBackgroundImage(formDataUpload) as any;
        console.log('图片上传响应:', uploadRes);

        if (uploadRes?.code === 200 && uploadRes?.result) {
          // result可能是字符串（URL）或对象（{url: "..."}）
          imageUrl = typeof uploadRes.result === 'string'
            ? uploadRes.result
            : uploadRes.result?.url || uploadRes.result?.Url;
        }
      }

      // 更新背景信息
      const payload: Record<string, unknown> = {
        id,
        name: formData.name,
        description: formData.description,
        type: formData.type,
        status: formData.status,
        orientation: formData.orientation
      };

      if (imageUrl) {
        payload.imageUrl = imageUrl;
      }

      console.log('更新背景数据:', payload);
      const res = await UpdateBackground(payload) as any;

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
      setSaving(false);
    }
  };

  const handleInputChange = (field: string, value: string | number) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleFilesChange = (files: FileInfo[]) => {
    setUploadedFiles(files);
  };

  if (loading) {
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
        <h1 className="page-title">编辑背景</h1>
      </div>

      <ReadOnlyWrapper ownerId={resourceOwnerId}>
        <form onSubmit={handleSubmit} className="bg-form">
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
            <div className="form-group">
              <label className="form-label">方向</label>
              <FormSelect
                value={formData.orientation?.toString() || 'horizontal'}
                onChange={(e) => handleInputChange('orientation', e.target.value)}
              >
                <option value="horizontal">横版（推荐比例16:9，分辨率不低于1K）</option>
                <option value="vertical">竖版（推荐比例3:4，分辨率不低于1K）</option>
              </FormSelect>
            </div>
            <div className="form-group">
              <label className="form-label">类型</label>
              <FormSelect
                value={formData.type.toString()}
                onChange={(e) => handleInputChange('type', Number(e.target.value))}
              >
                <option value="1">图片</option>
                <option value="2">视频</option>
              </FormSelect>
            </div>
            <div className="form-group">
              <label className="form-label">状态</label>
              <FormSelect
                value={formData.status.toString()}
                onChange={(e) => handleInputChange('status', Number(e.target.value))}
              >
                <option value="1">启用</option>
                <option value="2">禁用</option>
              </FormSelect>
            </div>
          </div>

          {/* 背景图片 */}
          <div className="form-section">
            <div className="section-title">背景图片</div>
            <div className="form-group">
              <FileUpload
                className="background-image-upload"
                accept="image/*"
                maxFiles={1}
                maxImageCount={1}
                showImagePreview
                imageOrientation={formData.orientation === 'vertical' ? 'vertical' : 'horizontal'}
                maxSize={5 * 1024 * 1024}
                files={uploadedFiles}
                onFilesChange={handleFilesChange}
                uploadText="点击或拖拽上传图片"
                uploadHint="支持 JPG、JPEG、PNG 格式，不超过5MB"
                icon={<i className="fas fa-image"></i>}
              />
            </div>
          </div>

          {/* 操作按钮 */}
          <div className="form-actions">
            <button type="submit" className="btn-submit" disabled={saving}>
              {saving ? (
                <>
                  <i className="fas fa-spinner fa-spin"></i>
                  保存中...
                </>
              ) : (
                <>
                  <i className="fas fa-save"></i>
                  保存修改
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
