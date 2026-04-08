import { useEffect, useMemo, useState, useRef } from 'react';
import { useToast } from '@/hooks/useToast';
import { withoutUploadSubdir } from '@/utils/upload-url';
import { getFullImageUrl } from '@/utils/image';
import './index.scss';

/**
 * 文件信息接口
 */
export interface FileInfo {
  name: string;
  size: number;
  file?: File;
  /** 已上传文件的URL（用于显示已保存的图片） */
  url?: string;
}

/**
 * FileUpload 组件 Props
 */
export interface FileUploadProps {
  /** 文件类型限制（如 'image/*', '.pdf,.doc' 等） */
  accept?: string;
  /** 是否支持多文件上传 */
  multiple?: boolean;
  /** 最大文件数量 */
  maxFiles?: number;
  /** 图片最大上传数量（仅图片模式生效） */
  maxImageCount?: number;
  /** 单个文件最大大小（字节） */
  maxSize?: number;
  /** 当前文件列表（受控） */
  files?: FileInfo[];
  /** 文件变化回调 */
  onFilesChange?: (files: FileInfo[]) => void;
  /** 文件删除回调 */
  onFileDelete?: (index: number) => void;
  /** 文件上传成功回调 */
  onFileUploaded?: (file: File) => void;
  /** 上传区域图标 */
  icon?: React.ReactNode;
  /** 上传提示文字 */
  uploadText?: string;
  /** 上传提示详情 */
  uploadHint?: string;
  /** 额外提示内容（如提示下载模板等） */
  extraTip?: React.ReactNode;
  /** 是否禁用 */
  disabled?: boolean;
  /** 自定义类名 */
  className?: string;
  /** 是否显示图片缩略图预览 */
  showImagePreview?: boolean;
  /** 图片方向：'horizontal'(16:9) | 'vertical'(3:4) | undefined(默认) */
  imageOrientation?: 'horizontal' | 'vertical';
}

/**
 * 通用文件上传组件
 *
 * @example
 * ```tsx
 * <FileUpload
 *   accept="image/*"
 *   uploadText="拖拽图片到此处或点击上传"
 *   uploadHint="支持 JPG、PNG 格式，建议尺寸 200x200px"
 *   files={uploadedFiles}
 *   onFilesChange={setUploadedFiles}
 * />
 * ```
 */
export default function FileUpload({
  accept = '*',
  multiple = false,
  maxFiles = 10,
  maxImageCount = 10,
  maxSize = 10 * 1024 * 1024, // 默认10MB
  files = [],
  onFilesChange,
  onFileDelete,
  onFileUploaded,
  icon,
  uploadText = '点击或拖拽文件到此处上传',
  uploadHint,
  extraTip,
  disabled = false,
  className = '',
  showImagePreview = false,
  imageOrientation,
}: FileUploadProps) {
  const { show } = useToast();
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [urlFallbackMap, setUrlFallbackMap] = useState<Record<number, string>>({});

  const previewUrls = useMemo(
    () =>
      files.map((fileInfo, index) => {
        if (urlFallbackMap[index]) {
          return urlFallbackMap[index];
        }
        // 如果有 url 属性（已上传的文件），直接使用
        if (fileInfo.url) {
          return getFullImageUrl(fileInfo.url);
        }
        // 否则从 File 对象创建预览URL
        if (fileInfo.file && fileInfo.file.type.startsWith('image/')) {
          return URL.createObjectURL(fileInfo.file);
        }
        return '';
      }),
    [files, urlFallbackMap]
  );

  const isSingleImageMode = showImagePreview && maxImageCount === 1;
  const singlePreviewUrl = isSingleImageMode ? previewUrls[0] : '';

  useEffect(() => {
    setUrlFallbackMap({});
  }, [files]);

  useEffect(() => {
    return () => {
      // 只释放从 File 对象创建的 URL，不释放外部传入的 URL
      previewUrls.forEach((url, index) => {
        if (url && !files[index]?.url) {
          try {
            URL.revokeObjectURL(url);
          } catch (e) {
            // 忽略错误
          }
        }
      });
    };
  }, [previewUrls, files]);

  /**
   * 格式化文件大小
   */
  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  /**
   * 验证文件类型
   */
  const validateFileType = (file: File): boolean => {
    if (accept === '*') return true;

    // 处理扩展名（如 '.pdf,.doc', '.webm', '.mp3'）
    const extensions = accept.split(',').map(ext => ext.trim().toLowerCase());
    const fileName = file.name.toLowerCase();

    // 先检查扩展名匹配（优先级更高，因为更准确）
    for (const ext of extensions) {
      if (ext.startsWith('.')) {
        // 扩展名匹配
        if (fileName.endsWith(ext)) {
          return true;
        }
      } else if (ext.includes('/*')) {
        // 带通配符的 MIME 类型（如 'image/*', 'audio/*'）
        const mimeType = ext.split('/*')[0];
        if (file.type.startsWith(mimeType)) {
          return true;
        }
      } else {
        // 具体的 MIME 类型（如 'video/webm', 'image/jpeg', 'audio/mpeg'）
        // 或者非标准类型如 'audio/mp3'，需要特殊处理
        const mimeCheck = ext === 'audio/mp3'
          ? file.type === 'audio/mpeg' || file.type === 'audio/mp3'
          : file.type === ext || file.type.includes(ext);
        if (mimeCheck) {
          return true;
        }
      }
    }

    return false;
  };

  /**
   * 验证文件大小
   */
  const validateFileSize = (file: File): boolean => {
    return file.size <= maxSize;
  };

  /**
   * 处理文件上传
   */
  const handleFileUpload = (newFiles: FileList | null) => {
    if (!newFiles || newFiles.length === 0) return;

    const filesArray = Array.from(newFiles);
    const validFiles: File[] = [];
    const errorMessages: string[] = [];
    const isReplaceMode = maxImageCount === 1;
    const resetInput = () => {
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    };

    // 检查文件数量限制
    if (!multiple && filesArray.length > 1) {
      show('只能上传一个文件', { type: 'error' });
      resetInput();
      return;
    }

    if (!isReplaceMode && files.length + filesArray.length > maxFiles) {
      show(`最多只能上传 ${maxFiles} 个文件`, { type: 'error' });
      resetInput();
      return;
    }

    // 验证每个文件
    filesArray.forEach(file => {
      if (!validateFileType(file)) {
        errorMessages.push(`"${file.name}" 文件类型不支持`);
        return;
      }

      if (!validateFileSize(file)) {
        errorMessages.push(`"${file.name}" 文件大小超过限制 (${formatFileSize(maxSize)})`);
        return;
      }

      validFiles.push(file);
    });

    // 图片数量限制校验（替换模式不报错，直接替换）
    if (typeof maxImageCount === 'number' && maxImageCount !== 1) {
      const currentImageCount = files.filter((item) => item.file && item.file.type.startsWith('image/')).length;
      const newImageCount = validFiles.filter((item) => item.type.startsWith('image/')).length;

      if (currentImageCount + newImageCount > maxImageCount) {
        errorMessages.push(`图片最多只能上传 ${maxImageCount} 张`);
      }
    }

    // 显示错误信息
    if (errorMessages.length > 0) {
      show(errorMessages.join('\n'), { type: 'error' });
    }

    // 如果没有有效文件，直接返回
    if (validFiles.length === 0) {
      resetInput();
      return;
    }

    // 转换为 FileInfo 格式
    const newFileInfos: FileInfo[] = validFiles.map(file => ({
      name: file.name,
      size: file.size,
      file: file,
    }));

    // 合并文件列表
    let updatedFiles: FileInfo[];
    if (isReplaceMode) {
      updatedFiles = [newFileInfos[0]];
    } else if (multiple || maxImageCount > 1) {
      updatedFiles = [...files, ...newFileInfos];
    } else {
      updatedFiles = newFileInfos;
    }

    // 触发回调
    onFilesChange?.(updatedFiles);
    newFileInfos.forEach(fileInfo => {
      onFileUploaded?.(fileInfo.file);
    });
    resetInput();
  };

  /**
   * 处理文件删除
   */
  const handleDeleteFile = (index: number) => {
    const updatedFiles = files.filter((_, i) => i !== index);
    onFilesChange?.(updatedFiles);
    onFileDelete?.(index);
    setUrlFallbackMap((prev) => {
      if (!(index in prev)) {
        return prev;
      }
      const next = { ...prev };
      delete next[index];
      return next;
    });

    // 重置input的值，确保可以重新选择相同文件
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  /**
   * 拖拽事件处理
   */
  const handleDragOver = (e: React.DragEvent) => {
    if (disabled) return;
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    if (disabled) return;
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    if (disabled) return;
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const droppedFiles = e.dataTransfer.files;
    handleFileUpload(droppedFiles);
  };

  /**
   * 渲染上传区域图标
   */
  const renderIcon = () => {
    if (icon) return icon;
    return <i className="fas fa-cloud-upload-alt"></i>;
  };

  const handleImagePreviewError = (index: number) => {
    const originalUrl = files[index]?.url;
    if (!originalUrl) {
      return;
    }

    const fallbackUrl = withoutUploadSubdir(originalUrl);
    if (!fallbackUrl || fallbackUrl === originalUrl) {
      return;
    }

    setUrlFallbackMap((prev) => {
      if (prev[index] === fallbackUrl) {
        return prev;
      }
      return {
        ...prev,
        [index]: fallbackUrl,
      };
    });
  };

  return (
    <div className={`file-upload-wrapper ${className}`}>
      {/* 上传区域 */}
      <div
        className={`upload-area ${isDragging ? 'dragging' : ''} ${disabled ? 'disabled' : ''} ${isSingleImageMode && singlePreviewUrl ? 'has-preview' : ''} ${imageOrientation ? `orientation-${imageOrientation}` : ''}`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        {isSingleImageMode && singlePreviewUrl ? (
          <>
            <img
              src={singlePreviewUrl}
              alt={files[0]?.name || '图片预览'}
              className="upload-preview-image"
              onError={() => handleImagePreviewError(0)}
            />
            <div className="upload-preview-mask">
              <p className="upload-preview-text">点击或拖拽替换图片</p>
            </div>
          </>
        ) : (
          <>
            <div className="upload-icon">
              {renderIcon()}
            </div>
            <p className="upload-text">{uploadText}</p>
            {uploadHint && <p className="upload-hint">{uploadHint}</p>}
            {extraTip && <div className="upload-extra-tip">{extraTip}</div>}
          </>
        )}
        <input
          ref={fileInputRef}
          type="file"
          accept={accept}
          className="file-input"
          multiple={multiple}
          disabled={disabled}
          onChange={(e) => handleFileUpload(e.target.files)}
        />
      </div>

      {/* 文件列表 */}
      {files.length > 0 && !(isSingleImageMode && singlePreviewUrl) && (
        <div className="uploaded-files-list">
          <div className="files-list-header">
            <span className="files-count">已上传 {files.length} 个文件</span>
          </div>
          {files.map((fileInfo, index) => {
            const previewUrl = previewUrls[index];
            const shouldShowPreview = showImagePreview && Boolean(previewUrl);

            return (
            <div key={index} className="file-item">
              <div className="file-info">
                {shouldShowPreview ? (
                  <img
                    src={previewUrl}
                    alt={fileInfo.name}
                    className="file-preview-image"
                    onError={() => handleImagePreviewError(index)}
                  />
                ) : (
                  <i className="fas fa-file file-icon"></i>
                )}
                <div className="file-details">
                  <div className="file-name">{fileInfo.name}</div>
                  <div className="file-size">{formatFileSize(fileInfo.size)}</div>
                </div>
              </div>
              <button
                type="button"
                className="file-delete-btn"
                onClick={() => handleDeleteFile(index)}
                disabled={disabled}
              >
                <i className="fas fa-times"></i>
              </button>
            </div>
          )})}
        </div>
      )}
    </div>
  );
}
