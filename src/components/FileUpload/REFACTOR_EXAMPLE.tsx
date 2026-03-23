/**
 * FileUpload 组件重构示例
 *
 * 这个文件展示了如何使用 FileUpload 组件来重构现有的上传功能
 */

// ============================================
// 重构前（Voice/Add.tsx）
// ============================================

import { useState } from 'react';
import './Add.scss';

export default function VoiceAddBefore() {
  // 大量的状态管理
  const [isDragging, setIsDragging] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState<Array<{ name: string; size: number; file: File }>>([]);

  // 格式化文件大小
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
        handleFileUpload('previewImage', file);
      }
    }
  };

  const handleFileUpload = (field: string, file: File | null) => {
    // 处理文件上传
    if (field === 'previewImage' && file) {
      setUploadedFiles(prev => [...prev, {
        name: file.name,
        size: file.size,
        file: file
      }]);
    }
  };

  const handleDeleteFile = (index: number) => {
    setUploadedFiles(prev => prev.filter((_, i) => i !== index));
  };

  return (
    <div className="voice-add-page">
      <div className="form-section">
        <div className="section-title">预览图</div>
        <div className="form-group">
          {/* 复杂的上传区域 */}
          <div
            className={`image-upload-area ${isDragging ? 'dragging' : ''}`}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
          >
            <div className="upload-icon">
              <i className="fas fa-image"></i>
            </div>
            <p className="upload-text">点击或拖拽上传预览图</p>
            <p className="upload-hint">支持 JPG、PNG 格式，建议尺寸 200x200px</p>
            <input
              type="file"
              accept="image/*"
              className="file-input"
              onChange={(e) => handleFileUpload('previewImage', e.target.files?.[0] || null)}
            />
          </div>

          {/* 复杂的文件列表 */}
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
      </div>
    </div>
  );
}

// ============================================
// 重构后（使用 FileUpload 组件）
// ============================================

import { useState } from 'react';
import FileUpload, { FileInfo } from '@/components/FileUpload';

export default function VoiceAddAfter() {
  // 简化的状态管理
  const [uploadedFiles, setUploadedFiles] = useState<FileInfo[]>([]);

  return (
    <div className="voice-add-page">
      <div className="form-section">
        <div className="section-title">预览图</div>
        <div className="form-group">
          {/* 简洁的上传组件 */}
          <FileUpload
            accept="image/*"
            uploadText="点击或拖拽上传预览图"
            uploadHint="支持 JPG、PNG 格式，建议尺寸 200x200px"
            files={uploadedFiles}
            onFilesChange={setUploadedFiles}
            icon={<i className="fas fa-image"></i>}
          />
        </div>
      </div>
    </div>
  );
}

// ============================================
// 代码对比统计
// ============================================

/**
 * 重构前后对比：
 *
 * 指标              重构前    重构后    减少
 * =========================================
 * 代码行数          ~150行    ~20行     87%
 * 状态数量          2个      1个       50%
 * 函数数量          6个      0个       100%
 * 可维护性          低       高        ↑
 * 可复用性          无       高        ↑
 * 一致性            低       高        ↑
 *
 * 重构收益：
 * 1. 代码量减少约 87%
 * 2. 无需手动管理拖拽状态
 * 3. 无需手动实现文件大小格式化
 * 4. 无需手动实现文件列表渲染
 * 5. 所有上传功能保持一致
 * 6. 更容易维护和测试
 */

// ============================================
// 其他使用场景示例
// ============================================

// 1. Background 页面 - 单文件上传
function BackgroundUploadExample() {
  const [files, setFiles] = useState<FileInfo[]>([]);

  return (
    <FileUpload
      accept="image/*"
      uploadText="拖拽背景图片到此处或点击上传"
      uploadHint="支持 JPG、JPEG、PNG 格式，不超过5MB"
      files={files}
      onFilesChange={setFiles}
    />
  );
}

// 2. Knowledge 页面 - 多文件上传
function KnowledgeUploadExample() {
  const [files, setFiles] = useState<FileInfo[]>([]);

  return (
    <FileUpload
      accept=".pdf,.doc,.docx,.txt,.md"
      uploadText="拖拽文件到此处或点击上传"
      uploadHint="支持 PDF、DOC、DOCX、TXT、MD 格式，单个文件不超过10MB"
      multiple
      maxFiles={5}
      maxSize={10 * 1024 * 1024}
      files={files}
      onFilesChange={setFiles}
    />
  );
}

// 3. Excel 上传 - 带额外提示
function ExcelUploadExample() {
  const [files, setFiles] = useState<FileInfo[]>([]);

  return (
    <FileUpload
      accept=".xlsx,.csv"
      uploadText="拖拽Excel文件到此处或点击上传"
      uploadHint="支持 .xlsx、.csv 格式，单个文件不超过10MB"
      extraTip={
        <span>
          <i className="fas fa-lightbulb"></i>
          请先下载模板，按模板格式填写后上传
        </span>
      }
      multiple
      files={files}
      onFilesChange={setFiles}
      icon={<i className="fas fa-file-excel"></i>}
    />
  );
}

// 4. 带事件处理的上传
function UploadWithHandlersExample() {
  const [files, setFiles] = useState<FileInfo[]>([]);

  return (
    <FileUpload
      accept="image/*"
      files={files}
      onFilesChange={(newFiles) => {
        console.log('文件列表已更新:', newFiles);
        setFiles(newFiles);
      }}
      onFileUploaded={(file) => {
        console.log('新文件已上传:', file.name);
        // 这里可以调用API上传文件到服务器
        // uploadToServer(file);
      }}
      onFileDelete={(index) => {
        console.log('文件已删除，索引:', index);
        // 这里可以调用API从服务器删除文件
        // deleteFromServer(files[index].file);
      }}
    />
  );
}
