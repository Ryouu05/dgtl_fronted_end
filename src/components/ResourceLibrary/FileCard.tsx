import BaseImage from '@/components/BaseImage';
import { getDocFileIconUrl } from '@/utils/fileIcon';
import { getFullImageUrl } from '@/utils/image';
import { getDeviceOptimalVideoUrl } from '@/utils/videoHelper';
import type {
  DocFile,
  DocFileConfig,
  VideoFile,
  VideoFileConfig
} from '@/types/resourceLibrary';
import { LibraryStatus, LibraryType } from '@/types/resourceLibrary';
import './FileCard.scss';

interface FileCardProps {
  libraryType: LibraryType;
  file: VideoFile | DocFile;
  isAdmin: boolean;
  canEdit: boolean;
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
  canEdit,
  onRename,
  onPreview,
  onDownload,
  onToggleStatus,
  onDelete,
  onConfig
}: FileCardProps) {
  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${Math.round((bytes / Math.pow(k, i)) * 100) / 100} ${sizes[i]}`;
  };

  const formatDuration = (seconds?: number) => {
    if (!seconds) return '-';
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const isVideo = libraryType === LibraryType.VIDEO;
  const videoFile = isVideo ? (file as VideoFile) : null;
  const docFile = !isVideo ? (file as DocFile) : null;
  const docIconUrl = !isVideo ? getDocFileIconUrl(docFile?.originalName, docFile?.fileUrl) : '';
  const triggerWords = (
    isVideo
      ? (videoFile?.config as VideoFileConfig | undefined)?.triggerWords
      : (docFile?.config as DocFileConfig | undefined)?.triggerWords
  ) || '';

  return (
    <div className="file-card">
      <div className="file-thumb">
        {isVideo && videoFile?.fileUrl ? (
          <video
            src={getFullImageUrl(getDeviceOptimalVideoUrl(videoFile.fileUrl, (videoFile as any).movUrl))}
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

        {file.status === LibraryStatus.DISABLED && (
          <div className="status-overlay">
            <span className="status-text">已禁用</span>
          </div>
        )}
      </div>

      <div className="file-main">
        <div className="file-title-row">
          <h3 className="file-name" title={file.name}>
            {file.name}
          </h3>
          <span className={`file-status-badge ${file.status === LibraryStatus.ENABLED ? 'enabled' : 'disabled'}`}>
            {file.status === LibraryStatus.ENABLED ? '已启用' : '已禁用'}
          </span>
        </div>

        <div className="file-meta-row">
          <span className="meta-item">{formatFileSize(file.fileSize)}</span>
          {isVideo && videoFile?.duration ? (
            <span className="meta-item">时长 {formatDuration(videoFile.duration)}</span>
          ) : null}
          {docFile?.pageCount ? (
            <span className="meta-item">{docFile.pageCount} 页</span>
          ) : null}
          {file.originalName && file.originalName !== file.name ? (
            <span className="meta-item file-original-name" title={file.originalName}>
              原文件 {file.originalName}
            </span>
          ) : null}
        </div>

        {triggerWords && (
          <div className="file-tags">
            {triggerWords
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

      <div className="file-actions">
        {canEdit && (
          <button className="action-btn config-btn" onClick={() => onConfig(file)} title="配置">
            <i className="fas fa-cog"></i>
          </button>
        )}
        <button className="action-btn preview-btn" onClick={() => onPreview(file)} title="预览">
          <i className="fas fa-eye"></i>
        </button>
        <button className="action-btn download-btn" onClick={() => onDownload(file)} title="下载">
          <i className="fas fa-download"></i>
        </button>
        {isAdmin && canEdit && (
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
        {canEdit && (
          <button className="action-btn rename-btn" onClick={() => onRename(file)} title="重命名">
            <i className="fas fa-edit"></i>
          </button>
        )}
        {canEdit && (
          <button className="action-btn delete-btn" onClick={() => onDelete(file)} title="删除">
            <i className="fas fa-trash"></i>
          </button>
        )}
      </div>
    </div>
  );
}
