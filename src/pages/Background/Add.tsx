import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import './Add.scss';

export default function BackgroundAdd() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    image: null as File | null
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    console.log('提交背景数据:', formData);
    navigate('/background');
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleFileUpload = (file: File | null) => {
    setFormData(prev => ({ ...prev, image: file }));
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
            <label className="form-label">
              背景图片 <span className="required">*</span>
            </label>
            <div className="upload-area">
              <div className="upload-icon">
                <i className="fas fa-image"></i>
              </div>
              <p className="upload-text">点击上传背景图片</p>
              <p className="upload-hint">支持 JPG、JPEG、PNG 格式，不超过5MB</p>
              <input
                type="file"
                accept="image/*"
                className="file-input"
                onChange={(e) => handleFileUpload(e.target.files?.[0] || null)}
                required
              />
            </div>
          </div>

          <div className="form-actions">
            <button type="submit" className="btn-submit">
              <i className="fas fa-save"></i>
              保存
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
