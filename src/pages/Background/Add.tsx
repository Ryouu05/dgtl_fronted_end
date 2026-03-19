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
  const [isDragging, setIsDragging] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState<Array<{ name: string; size: number; file: File }>>([]);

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

    // 添加到文件列表
    if (file) {
      setUploadedFiles(prev => [...prev, {
        name: file.name,
        size: file.size,
        file: file
      }]);
    }
  };

  const handleDeleteFile = (index: number) => {
    setUploadedFiles(prev => {
      const newFiles = prev.filter((_, i) => i !== index);
      // 如果删除后没有文件了，清空formData中的image
      if (newFiles.length === 0) {
        setFormData(prev => ({ ...prev, image: null }));
      }
      return newFiles;
    });
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  // 拖拽事件处理
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      const file = files[0];
      if (file.type.startsWith('image/')) {
        handleFileUpload(file);
      }
    }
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
            <div
              className={`upload-area ${isDragging ? 'dragging' : ''}`}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
            >
              <div className="upload-icon">
                <i className="fas fa-image"></i>
              </div>
              <p className="upload-text">拖拽背景图片到此处或点击上传</p>
              <p className="upload-hint">支持 JPG、JPEG、PNG 格式，不超过5MB</p>
              <input
                type="file"
                accept="image/*"
                className="file-input"
                onChange={(e) => handleFileUpload(e.target.files?.[0] || null)}
                required
              />
            </div>

            {/* 已上传文件列表 */}
            {uploadedFiles.length > 0 && (
              <div className="uploaded-files-list">
                <div className="files-list-header">
                  <span className="files-count">已上传 {uploadedFiles.length} 个文件</span>
                </div>
                {uploadedFiles.map((file, index) => (
                  <div key={index} className="file-item">
                    <div className="file-info">
                      <i className="fas fa-image file-icon"></i>
                      <div className="file-details">
                        <div className="file-name">{file.name}</div>
                        <div className="file-size">{formatFileSize(file.size)}</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="file-delete-btn"
                      onClick={() => handleDeleteFile(index)}
                    >
                      <i className="fas fa-times"></i>
                    </button>
                  </div>
                ))}
              </div>
            )}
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
