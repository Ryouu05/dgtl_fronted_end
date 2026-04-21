import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import FileUpload from '@/components/FileUpload';
import Confirm from '@/components/Confirm';
import DriveModeSelect from './DriveModeSelect';
import TriggerWordInput from './TriggerWordInput';
import VideoPreview from './VideoPreview';
import FileCard from './FileCard';
import type { VideoFile, DocFile, VideoFileConfig, DocFileConfig } from '@/types/resourceLibrary';
import { LibraryType, VideoDriveMode, LibraryStatus } from '@/types/resourceLibrary';
import {
  GetVideoFileList,
  UploadVideoFile,
  UpdateVideoFile,
  DeleteVideoFile,
  GetDocFileList,
  UploadDocFile,
  UpdateDocFile,
  DeleteDocFile
} from '@/api/resourceLibrary';
import EmptyState from '@/components/EmptyState';
import { useToast } from '@/hooks/useToast';
import { getFullImageUrl } from '@/utils/image';
import type { FileInfo } from '@/components/FileUpload';
import './FileManager.scss';

interface FileManagerProps {
  libraryId: string;
  libraryName: string;
  libraryType: LibraryType;
  isAdmin: boolean;
}

type ConfigState = {
  triggerWords: string;
  enableNarrator: boolean;
  driveMode?: VideoDriveMode;
  narrationContent?: string;
};

const allowedDocExts = ['.pdf', '.doc', '.docx', '.txt', '.xls', '.xlsx'];
const allowedDocAccept =
  '.pdf,.doc,.docx,.txt,.xls,.xlsx,text/plain,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const inlinePreviewDocExts = ['pdf', 'txt'];

function getConfigFromFile(file: VideoFile | DocFile): ConfigState {
  const rawConfig = (file as VideoFile).config || (file as DocFile).config;
  if (rawConfig) {
    return {
      triggerWords: rawConfig.triggerWords || '',
      enableNarrator: !!rawConfig.enableNarrator,
      driveMode: (rawConfig as VideoFileConfig).driveMode || VideoDriveMode.TEXT,
      narrationContent: rawConfig.narrationContent || ''
    };
  }
  return {
    triggerWords: (file as any).triggerWords || '',
    enableNarrator: Number((file as any).enableNarrator) === 1,
    driveMode: Number((file as any).driveMode) === 2 ? VideoDriveMode.AUDIO : VideoDriveMode.TEXT,
    narrationContent: (file as any).narrationContent || ''
  };
}

export default function FileManager({ libraryId, libraryName, libraryType, isAdmin }: FileManagerProps) {
  const { show } = useToast();
  const [files, setFiles] = useState<(VideoFile | DocFile)[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploadFiles, setUploadFiles] = useState<FileInfo[]>([]);
  const [showConfigModal, setShowConfigModal] = useState(false);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showRenameModal, setShowRenameModal] = useState(false);
  const [currentFile, setCurrentFile] = useState<VideoFile | DocFile | null>(null);
  const [newFileName, setNewFileName] = useState('');
  const [configForm, setConfigForm] = useState<ConfigState>({
    triggerWords: '',
    enableNarrator: false,
    driveMode: VideoDriveMode.TEXT,
    narrationContent: ''
  });

  const isVideo = libraryType === LibraryType.VIDEO;
  const isNewFile = (currentFile as any)?.isNew;

  const loadFiles = useCallback(async () => {
    setLoading(true);
    try {
      const res = isVideo
        ? await GetVideoFileList({ libraryId })
        : await GetDocFileList({ libraryId });
      if (res?.code === 200) {
        const records = Array.isArray(res?.result?.records) ? res.result.records : [];
        setFiles(records as (VideoFile | DocFile)[]);
      } else {
        setFiles([]);
      }
    } catch (error) {
      console.error('加载文件列表失败', error);
      setFiles([]);
    } finally {
      setLoading(false);
    }
  }, [isVideo, libraryId]);

  useEffect(() => {
    loadFiles();
  }, [loadFiles]);

  const handleFileUpload = async (newFiles: FileInfo[]) => {
    if (newFiles.length === 0 || !newFiles[0].file) return;
    const file = newFiles[0].file;

    if (isVideo) {
      if (!file.name.toLowerCase().endsWith('.mp4')) {
        show('请上传 MP4 格式的视频文件', { type: 'error' });
        return;
      }
      if (file.size > 500 * 1024 * 1024) {
        show('视频文件不能超过 500MB', { type: 'error' });
        return;
      }
    } else {
      const fileNameLower = file.name.toLowerCase();
      const isAllowedDoc = allowedDocExts.some((ext) => fileNameLower.endsWith(ext));
      if (!isAllowedDoc) {
        show(`不支持该格式，仅支持 ${allowedDocExts.join('/')}`, { type: 'error' });
        return;
      }
      if (file.size > 200 * 1024 * 1024) {
        show('文档文件不能超过 200MB', { type: 'error' });
        return;
      }
    }

    setConfigForm({
      triggerWords: '',
      enableNarrator: false,
      driveMode: VideoDriveMode.TEXT,
      narrationContent: ''
    });
    setCurrentFile({ file, isNew: true } as any);
    setUploadFiles(newFiles);
    setShowConfigModal(true);
  };

  const handleConfigSubmit = async () => {
    const fileToUpload = (currentFile as any)?.file as File | undefined;
    if (!fileToUpload) return;
    try {
      let uploadRes: any;
      if (isVideo) {
        const videoConfig: VideoFileConfig = {
          triggerWords: configForm.triggerWords,
          enableNarrator: configForm.enableNarrator,
          driveMode: configForm.driveMode || VideoDriveMode.TEXT,
          narrationContent:
            configForm.enableNarrator && configForm.driveMode === VideoDriveMode.TEXT
              ? configForm.narrationContent
              : undefined
        };
        uploadRes = await UploadVideoFile({ libraryId, file: fileToUpload, config: videoConfig });
      } else {
        const docConfig: DocFileConfig = {
          triggerWords: configForm.triggerWords,
          enableNarrator: configForm.enableNarrator,
          narrationContent: configForm.enableNarrator ? configForm.narrationContent : undefined
        };
        uploadRes = await UploadDocFile({ libraryId, file: fileToUpload, config: docConfig });
      }

      if (!uploadRes || uploadRes.code !== 200) {
        const errMsg = uploadRes?.message || '上传失败，请检查资源库权限或文件格式';
        show(errMsg, { type: 'error' });
        return;
      }

      setUploadFiles([]);
      setShowConfigModal(false);
      setCurrentFile(null);
      await loadFiles();
      show('上传成功', { type: 'success' });
    } catch (error) {
      console.error('上传失败', error);
      show('上传失败，请重试', { type: 'error' });
    }
  };

  const handleConfig = (file: VideoFile | DocFile) => {
    const conf = getConfigFromFile(file);
    setConfigForm(conf);
    setCurrentFile(file);
    setShowConfigModal(true);
  };

  const handleUpdateConfig = async () => {
    if (!currentFile || isNewFile) return;
    try {
      if (isVideo) {
        await UpdateVideoFile({
          id: currentFile.id,
          config: {
            triggerWords: configForm.triggerWords,
            enableNarrator: configForm.enableNarrator,
            driveMode: configForm.driveMode || VideoDriveMode.TEXT,
            narrationContent:
              configForm.enableNarrator && configForm.driveMode === VideoDriveMode.TEXT
                ? configForm.narrationContent
                : undefined
          }
        });
      } else {
        await UpdateDocFile({
          id: currentFile.id,
          config: {
            triggerWords: configForm.triggerWords,
            enableNarrator: configForm.enableNarrator,
            narrationContent: configForm.enableNarrator ? configForm.narrationContent : undefined
          }
        });
      }
      setShowConfigModal(false);
      setCurrentFile(null);
      await loadFiles();
    } catch (error) {
      console.error('更新配置失败', error);
      show('更新失败，请重试', { type: 'error' });
    }
  };

  const handlePreview = (file: VideoFile | DocFile) => {
    setCurrentFile(file);
    if (isVideo) {
      setShowPreviewModal(true);
    } else {
      const fileName = `${file.originalName || file.name || file.fileUrl || ''}`.toLowerCase();
      const pureName = fileName.split('?')[0];
      const ext = pureName.includes('.') ? pureName.substring(pureName.lastIndexOf('.') + 1) : '';
      if (ext && !inlinePreviewDocExts.includes(ext)) {
        show(`${ext.toUpperCase()} 格式不支持在线预览，正在下载文件...`, { type: 'info' });
        handleDownload(file);
        return;
      }

      const previewUrl = getFullImageUrl(file.fileUrl);
      if (!previewUrl) {
        show('未找到可预览链接', { type: 'error' });
        return;
      }

      // 优先走新标签预览；若被浏览器拦截则降级到当前页打开，避免“点击无反应”
      const opened = window.open(previewUrl, '_blank', 'noopener,noreferrer');
      if (opened) {
        return;
      }

      try {
        const link = document.createElement('a');
        link.href = previewUrl;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        show('浏览器拦截了弹窗，已尝试新标签打开', { type: 'info' });
      } catch (error) {
        show('无法打开预览窗口，请检查浏览器弹窗设置', { type: 'error' });
      }
    }
  };

  const handleDownload = async (file: VideoFile | DocFile) => {
    try {
      const fileUrl = getFullImageUrl(file.fileUrl);

      if (isVideo) {
        // 视频文件用 fetch+blob 确保触发下载而非播放
        try {
          const response = await fetch(fileUrl);
          if (!response.ok) {
            throw new Error('下载失败');
          }
          const blob = await response.blob();
          const blobUrl = window.URL.createObjectURL(blob);

          const a = document.createElement('a');
          a.href = blobUrl;
          a.download = file.originalName || file.name;
          a.click();

          window.URL.revokeObjectURL(blobUrl);
        } catch (fetchError) {
          console.warn('fetch 下载失败，尝试直接下载:', fetchError);
          const a = document.createElement('a');
          a.href = fileUrl;
          a.download = file.originalName || file.name;
          a.target = '_blank';
          a.click();
        }
      } else {
        // 文档文件：后端已设置 Content-Disposition: attachment，直接打开链接即可触发下载
        // 避免 fetch+blob 将整个文件载入浏览器内存（大文件会卡顿/OOM）
        const a = document.createElement('a');
        a.href = fileUrl;
        a.download = file.originalName || file.name;
        a.target = '_blank';
        a.click();
      }
    } catch (error) {
      console.error('下载失败:', error);
      show('下载失败，请稍后重试', { type: 'error' });
    }
  };

  const handleToggleStatus = async (file: VideoFile | DocFile) => {
    try {
      const newStatus =
        file.status === LibraryStatus.ENABLED ? LibraryStatus.DISABLED : LibraryStatus.ENABLED;
      if (isVideo) {
        await UpdateVideoFile({ id: file.id, status: newStatus });
      } else {
        await UpdateDocFile({ id: file.id, status: newStatus });
      }
      await loadFiles();
      show(newStatus === LibraryStatus.ENABLED ? '已启用' : '已禁用', { type: 'success' });
    } catch (error) {
      console.error('切换状态失败', error);
      show('操作失败，请重试', { type: 'error' });
    }
  };

  const handleDelete = (file: VideoFile | DocFile) => {
    setCurrentFile(file);
    setShowDeleteModal(true);
  };

  const confirmDelete = async () => {
    if (!currentFile) return;
    try {
      if (isVideo) {
        await DeleteVideoFile({ id: currentFile.id, libraryId });
      } else {
        await DeleteDocFile({ id: currentFile.id, libraryId });
      }
      setShowDeleteModal(false);
      setCurrentFile(null);
      await loadFiles();
    } catch (error) {
      console.error('删除失败', error);
      show('删除失败，请重试', { type: 'error' });
    }
  };

  const handleRename = (file: VideoFile | DocFile) => {
    setCurrentFile(file);
    setNewFileName(file.name);
    setShowRenameModal(true);
  };

  const confirmRename = async () => {
    if (!currentFile || !newFileName.trim()) return;
    if (newFileName.length > 50) {
      show('文件名不能超过 50 个字符', { type: 'error' });
      return;
    }
    try {
      if (isVideo) {
        await UpdateVideoFile({ id: currentFile.id, name: newFileName.trim() });
      } else {
        await UpdateDocFile({ id: currentFile.id, name: newFileName.trim() });
      }
      setShowRenameModal(false);
      setCurrentFile(null);
      setNewFileName('');
      await loadFiles();
    } catch (error) {
      console.error('重命名失败', error);
      show('重命名失败，请重试', { type: 'error' });
    }
  };

  return (
    <div className="file-manager-page">
      <div className="page-header">
        <div className="header-left">
          <Link
            to={libraryType === LibraryType.VIDEO ? '/resource-library/video' : '/resource-library/doc'}
            className="back-btn"
          >
            <i className="fas fa-arrow-left"></i>
          </Link>
          <div className="header-title-group">
            <h1 className="page-title">{libraryName}</h1>
            <p className="page-subtitle">管理{isVideo ? '视频' : '文档'}文件 | 共 {files.length} 个文件</p>
          </div>
        </div>
      </div>

      <div className="upload-section">
        <FileUpload
          accept={isVideo ? 'video/mp4' : allowedDocAccept}
          maxFiles={1}
          maxSize={isVideo ? 500 * 1024 * 1024 : 200 * 1024 * 1024}
          files={uploadFiles}
          onFilesChange={handleFileUpload}
          uploadText={`点击或拖拽上传${isVideo ? '视频' : '文档'}文件`}
          uploadHint={`支持 ${isVideo ? 'MP4' : 'PDF/DOC/DOCX/TXT/XLS/XLSX'}，单个文件不超过 ${isVideo ? '500MB' : '200MB'}`}
          icon={<i className={`fas fa-${isVideo ? 'video' : 'file-pdf'}`}></i>}
        />
      </div>

      <div className="files-section">
        {loading ? (
          <div className="loading-state">
            <i className="fas fa-spinner fa-spin"></i>
            <span>加载中...</span>
          </div>
        ) : files.length === 0 ? (
          <EmptyState icon={isVideo ? 'video' : 'file-pdf'} text={`暂无文件，请上传${isVideo ? '视频' : '文档'}`} />
        ) : (
          <div className="files-grid">
            {files.map((file) => (
              <FileCard
                key={file.id}
                libraryType={libraryType}
                file={file}
                isAdmin={isAdmin}
                onRename={handleRename}
                onPreview={handlePreview}
                onDownload={handleDownload}
                onToggleStatus={handleToggleStatus}
                onDelete={handleDelete}
                onConfig={handleConfig}
              />
            ))}
          </div>
        )}
      </div>

      {showConfigModal && (
        <div className="config-overlay" onClick={() => setShowConfigModal(false)}>
          <div className="config-modal" onClick={(e) => e.stopPropagation()}>
            <div className="config-header">
              <h3 className="config-title">{isNewFile ? '文件配置' : '编辑配置'}</h3>
              <button className="close-btn" onClick={() => setShowConfigModal(false)}>
                <i className="fas fa-times"></i>
              </button>
            </div>

            <div className="config-body">
              <div className="form-group">
                <label className="form-label">触发词</label>
                <TriggerWordInput
                  value={configForm.triggerWords}
                  onChange={(value) => setConfigForm({ ...configForm, triggerWords: value })}
                  placeholder="输入触发词后回车添加"
                />
              </div>

              <div className="form-group">
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={configForm.enableNarrator}
                    onChange={(e) => setConfigForm({ ...configForm, enableNarrator: e.target.checked })}
                  />
                  <span>启用数字人讲解</span>
                </label>
              </div>

              {isVideo && configForm.enableNarrator && (
                <div className="form-group">
                  <label className="form-label">驱动方式</label>
                  <DriveModeSelect
                    value={configForm.driveMode || VideoDriveMode.TEXT}
                    onChange={(mode) => setConfigForm({ ...configForm, driveMode: mode })}
                  />
                </div>
              )}

              {configForm.enableNarrator && (
                <div className="form-group">
                  <label className="form-label">
                    讲解内容
                    {isVideo && configForm.driveMode === VideoDriveMode.TEXT && <span className="required">*</span>}
                  </label>
                  <textarea
                    className="form-textarea"
                    placeholder="请输入讲解内容"
                    rows={5}
                    value={configForm.narrationContent || ''}
                    onChange={(e) => setConfigForm({ ...configForm, narrationContent: e.target.value })}
                    maxLength={5000}
                  />
                  <div className="char-count">{(configForm.narrationContent || '').length} / 5000</div>
                </div>
              )}
            </div>

            <div className="config-footer">
              <button className="btn-cancel" onClick={() => setShowConfigModal(false)}>
                取消
              </button>
              <button className="btn-submit" onClick={isNewFile ? handleConfigSubmit : handleUpdateConfig}>
                {isNewFile ? '确定上传' : '保存'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showPreviewModal && currentFile && (
        <VideoPreview
          file={currentFile as VideoFile}
          onClose={() => {
            setShowPreviewModal(false);
            setCurrentFile(null);
          }}
        />
      )}

      <Confirm
        open={showDeleteModal}
        title="确认删除"
        description="确定要删除该文件吗？此操作不可恢复。"
        cancelText="取消"
        confirmText="确认删除"
        variant="danger"
        onCancel={() => {
          setShowDeleteModal(false);
          setCurrentFile(null);
        }}
        onConfirm={confirmDelete}
      />

      <Confirm
        open={showRenameModal}
        title="重命名"
        content={
          <div className="rename-input-wrapper">
            <input
              type="text"
              className="form-input"
              value={newFileName}
              onChange={(e) => setNewFileName(e.target.value)}
              placeholder="请输入新文件名"
              maxLength={50}
              autoFocus
              onKeyDown={(e) => {
                if (e.key === 'Enter') confirmRename();
              }}
            />
          </div>
        }
        cancelText="取消"
        confirmText="确定"
        variant="danger"
        onCancel={() => {
          setShowRenameModal(false);
          setCurrentFile(null);
          setNewFileName('');
        }}
        onConfirm={confirmRename}
      />
    </div>
  );
}
