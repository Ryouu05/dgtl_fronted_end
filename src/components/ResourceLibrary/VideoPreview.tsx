/**
 * 视频预览组件
 * 用于预览视频文件
 */

import { useState } from 'react';
import type { VideoFile } from '@/types/resourceLibrary';
import { getFullImageUrl } from '@/utils/image';
import { getDeviceOptimalVideoUrl } from '@/utils/videoHelper';
import './VideoPreview.scss';

interface VideoPreviewProps {
  file: VideoFile;
  onClose: () => void;
}

export default function VideoPreview({ file, onClose }: VideoPreviewProps) {
  const [isPlaying, setIsPlaying] = useState(false);

  return (
    <div className="video-preview-overlay" onClick={onClose}>
      <div className="video-preview-modal" onClick={(e) => e.stopPropagation()}>
        {/* 头部 */}
        <div className="preview-header">
          <h3 className="preview-title">{file.name}</h3>
          <button className="close-btn" onClick={onClose}>
            <i className="fas fa-times"></i>
          </button>
        </div>

        {/* 视频播放器 */}
        <div className="preview-player">
          <video
            src={getFullImageUrl(getDeviceOptimalVideoUrl(file.fileUrl, (file as any).movUrl))}
            controls
            autoPlay
            playsInline
            webkit-playsinline="true"
            className="video-element"
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
          />
        </div>

        {/* 文件信息 */}
        <div className="preview-info">
          <div className="info-row">
            <span className="info-label">文件名：</span>
            <span className="info-value">{file.originalName}</span>
          </div>
          <div className="info-row">
            <span className="info-label">文件大小：</span>
            <span className="info-value">
              {(file.fileSize / 1024 / 1024).toFixed(2)} MB
            </span>
          </div>
          {file.duration && (
            <div className="info-row">
              <span className="info-label">时长：</span>
              <span className="info-value">
                {Math.floor(file.duration / 60)}:{(file.duration % 60).toString().padStart(2, '0')}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
