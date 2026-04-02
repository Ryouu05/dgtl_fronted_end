/**
 * 文件卡片组件
 * 用于显示视频/文档文件的卡片
 */

import { useState } from 'react';
import BaseImage from '@/components/BaseImage';
import { getFullImageUrl } from '@/utils/image';
import { getDocFileIconUrl } from '@/utils/fileIcon';
import type {
  VideoFile,
  DocFile,
  VideoFileConfig,
  DocFileConfig
} from '@/types/resourceLibrary';
import {
  LibraryType,
  LibraryStatus
} from '@/types/resourceLibrary';
import './FileCard.scss';

interface FileCardProps {
  libraryType: LibraryType;
  file: VideoFile | DocFile;
  isAdmin: boolean;
  onRename: (file: VideoFile | DocFile) => void;
  onPreview: (file: VideoFile | DocFile) => void;
  onDownload: (file: VideoFile | DocFile) => void;
  onToggleStatus: (file: VideoFile | DocFile) => void;
  onDelete: (file: VideoFile | DocFile) => void;
  onConfig: (file: VideoFile | DocFile) => void;
}

export default function FileCard({
  libraryType,
  file,
  isAdmin,
  onRename,
  onPreview,
  onDownload,
  onToggleStatus,
  onDelete,
  onConfig
}: FileCardProps) {
  const [isDragging, setIsDragging] = useState(false);

  // 格式化文件大小
  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  // 格式化时长
  const formatDuration = (seconds?: number) => {
    if (!seconds) return '-';
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // 判断是否为视频文件
  const isVideo = libraryType === LibraryType.VIDEO;
  const videoFile = isVideo ? (file as VideoFile) : null;
  const docFile = !isVideo ? (file as DocFile) : null;
  const docIconUrl = !isVideo ? getDocFileIconUrl(docFile?.originalName, docFile?.fileUrl) : '';

  return (
    <div
      className={`file-card ${isDragging ? 'dragging' : ''}`}
      draggable
      onDragStart={() => setIsDragging(true)}
      onDragEnd={() => setIsDragging(false)}
    >
      {/* 预览图 */}
      <div className="file-preview">
        {isVideo && videoFile?.fileUrl ? (
          <video
            src={getFullImageUrl(videoFile.fileUrl)}
            className="preview-video"
            muted
            playsInline
            preload="metadata"
          />
        ) : (
          <BaseImage
            src={(file as any).thumbnailUrl || videoFile?.thumbnailUrl || docIconUrl}
            alt={file.name}
            className={`preview-image ${!isVideo ? 'doc-icon-image' : ''}`}
            containerClassName="preview-image-container"
            placeholderIcon={`fas fa-${isVideo ? 'video' : 'file-pdf'}`}
            showLoading={false}
          />
        )}

        {/* 状态标识 */}
        {file.status === LibraryStatus.DISABLED && (
          <div className="status-overlay">
            <span className="status-text">已禁用</span>
          </div>
        )}
      </div>

      {/* 文件信息 */}
      <div className="file-info">
        <h3 className="file-name" title={file.name}>
          {file.name}
        </h3>
        <div className="file-meta">
          <span className="file-size">{formatFileSize(file.fileSize)}</span>
          {isVideo && videoFile?.duration && (
            <>
              <span className="separator">•</span>
              <span className="file-duration">{formatDuration(videoFile.duration)}</span>
            </>
          )}
          {docFile?.pageCount && (
            <>
              <span className="separator">•</span>
              <span className="file-pages">{docFile.pageCount} 页</span>
            </>
          )}
        </div>

        {/* 配置信息 */}
        {((isVideo && (videoFile?.config as VideoFileConfig)?.triggerWords) ||
          (!isVideo && (docFile?.config as DocFileConfig)?.triggerWords)) && (
          <div className="file-tags">
            <i className="fas fa-tags"></i>
            {((isVideo ? (videoFile?.config as VideoFileConfig)?.triggerWords : (docFile?.config as DocFileConfig)?.triggerWords) || '')
              .split(',')
              .filter(Boolean)
              .map((tag, index) => (
                <span key={index} className="tag-item">
                  {tag.trim()}
                </span>
              ))}
          </div>
        )}
      </div>

      {/* 操作按钮 */}
      <div className="file-actions">
        <button
          className="action-btn config-btn"
          onClick={() => onConfig(file)}
          title="配置"
        >
          <i className="fas fa-cog"></i>
        </button>
        <button
          className="action-btn preview-btn"
          onClick={() => onPreview(file)}
          title="预览"
        >
          <i className="fas fa-eye"></i>
        </button>
        <button
          className="action-btn download-btn"
          onClick={() => onDownload(file)}
          title="下载"
        >
          <i className="fas fa-download"></i>
        </button>
        {isAdmin && (
          <button
            className={`action-btn toggle-btn ${
              file.status === LibraryStatus.ENABLED ? 'toggle-enabled' : 'toggle-disabled'
            }`}
            onClick={() => onToggleStatus(file)}
            title={file.status === LibraryStatus.ENABLED ? '禁用' : '启用'}
          >
            <i className={`fas fa-${file.status === LibraryStatus.ENABLED ? 'ban' : 'check'}`}></i>
          </button>
        )}
        <button
          className="action-btn rename-btn"
          onClick={() => onRename(file)}
          title="重命名"
        >
          <i className="fas fa-edit"></i>
        </button>
        <button
          className="action-btn delete-btn"
          onClick={() => onDelete(file)}
          title="删除"
        >
          <i className="fas fa-trash"></i>
        </button>
      </div>
    </div>
  );
}
