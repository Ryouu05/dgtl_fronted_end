/**
 * 文件管理组件
 * 用于管理视频/文档资源库中的文件
 * 功能：上传、配置、排序、预览、下载、删除等
 */

import { useState, useCallback, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import FileUpload from '@/components/FileUpload';
import Confirm from '@/components/Confirm';
import DriveModeSelect from './DriveModeSelect';
import TriggerWordInput from './TriggerWordInput';
import VideoPreview from './VideoPreview';
import FileCard from './FileCard';
import type {
  VideoFile,
  DocFile,
  VideoFileConfig,
  DocFileConfig
} from '@/types/resourceLibrary';
import {
  LibraryType,
  VideoDriveMode,
  LibraryStatus
} from '@/types/resourceLibrary';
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
import type { FileInfo } from '@/components/FileUpload';
import './FileManager.scss';

interface FileManagerProps {
  libraryId: string;
  libraryName: string;
  libraryType: LibraryType;
  isAdmin: boolean;
}

export default function FileManager({
  libraryId,
  libraryName,
  libraryType,
  isAdmin
}: FileManagerProps) {
  const navigate = useNavigate();
  const { show } = useToast();
  const [files, setFiles] = useState<(VideoFile | DocFile)[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploadFiles, setUploadFiles] = useState<FileInfo[]>([]);
  const [showConfigModal, setShowConfigModal] = useState(false);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showRenameModal, setShowRenameModal] = useState(false);
  const [currentFile, setCurrentFile] = useState<VideoFile | DocFile | null>(null);

  // 配置表单状态
  const [configForm, setConfigForm] = useState<{
    triggerWords: string;
    enableNarrator: boolean;
    driveMode?: VideoDriveMode;
    narrationContent?: string;
  }>({
    triggerWords: '',
    enableNarrator: false,
    driveMode: VideoDriveMode.TEXT,
    narrationContent: ''
  });

  // 重命名状态
  const [newFileName, setNewFileName] = useState('');

  // 加载文件列表
  const loadFiles = useCallback(async () => {
    setLoading(true);
    try {
      if (libraryType === LibraryType.VIDEO) {
        const res = await GetVideoFileList({ libraryId });
        if (res?.code === 200) {
          setFiles(res.result.records);
        }
      } else {
        const res = await GetDocFileList({ libraryId });
        if (res?.code === 200) {
          setFiles(res.result.records);
        }
      }
    } catch (error) {
      console.error('加载文件列表失败:', error);
    } finally {
      setLoading(false);
    }
  }, [libraryId, libraryType]);

  useEffect(() => {
    loadFiles();
  }, [loadFiles]);

  // 处理文件上传
  const handleFileUpload = async (newFiles: FileInfo[]) => {
    if (newFiles.length === 0) return;

    const file = newFiles[0].file;
    if (!file) return;

    // 验证文件类型
    if (libraryType === LibraryType.VIDEO) {
      if (!file.name.toLowerCase().endsWith('.mp4')) {
        show('请上传 MP4 格式的视频文件', { type: 'error' });
        return;
      }
      if (file.size > 500 * 1024 * 1024) {
        show('视频文件不能超过 500MB', { type: 'error' });
        return;
      }
    } else {
      if (!file.name.toLowerCase().endsWith('.pdf')) {
        show('请上传 PDF 格式的文档文件', { type: 'error' });
        return;
      }
      if (file.size > 200 * 1024 * 1024) {
        show('文档文件不能超过 200MB', { type: 'error' });
        return;
      }
    }

    // 打开配置弹窗
    const defaultConfig = {
      triggerWords: '',
      enableNarrator: false,
      driveMode: VideoDriveMode.TEXT,
      narrationContent: ''
    };

    setConfigForm(defaultConfig);
    setCurrentFile({ file: file, isNew: true } as any);
    setShowConfigModal(true);
    setUploadFiles(newFiles);
  };

  // 提交配置并上传
  const handleConfigSubmit = async () => {
    const fileToUpload = (currentFile as any)?.file;
    if (!fileToUpload) return;

    try {
      if (libraryType === LibraryType.VIDEO) {
        const videoConfig: VideoFileConfig = {
          triggerWords: configForm.triggerWords,
          enableNarrator: configForm.enableNarrator,
          driveMode: configForm.driveMode || VideoDriveMode.TEXT,
          narrationContent: configForm.enableNarrator && configForm.driveMode === VideoDriveMode.TEXT
            ? configForm.narrationContent
            : undefined
        };

        await UploadVideoFile({
          libraryId,
          file: fileToUpload,
          config: videoConfig
        });
      } else {
        const docConfig: DocFileConfig = {
          triggerWords: configForm.triggerWords,
          enableNarrator: configForm.enableNarrator,
          narrationContent: configForm.enableNarrator ? configForm.narrationContent : undefined
        };

        await UploadDocFile({
          libraryId,
          file: fileToUpload,
          config: docConfig
        });
      }

      // 重置状态
      setUploadFiles([]);
      setShowConfigModal(false);
      setCurrentFile(null);
      loadFiles();
    } catch (error) {
      console.error('上传失败:', error);
      show('上传失败，请重试', { type: 'error' });
    }
  };

  // 打开配置弹窗
  const handleConfig = (file: VideoFile | DocFile) => {
    const config = (file as VideoFile).config || (file as DocFile).config;

    setConfigForm({
      triggerWords: config.triggerWords || '',
      enableNarrator: config.enableNarrator || false,
      driveMode: (file as VideoFile).config?.driveMode || VideoDriveMode.TEXT,
      narrationContent: (file as VideoFile).config?.narrationContent ||
                      (file as DocFile).config?.narrationContent || ''
    });

    setCurrentFile(file);
    setShowConfigModal(true);
  };

  // 更新文件配置
  const handleUpdateConfig = async () => {
    if (!currentFile || (currentFile as any).isNew) return;

    try {
      if (libraryType === LibraryType.VIDEO) {
        const videoConfig: VideoFileConfig = {
          triggerWords: configForm.triggerWords,
          enableNarrator: configForm.enableNarrator,
          driveMode: configForm.driveMode || VideoDriveMode.TEXT,
          narrationContent: configForm.enableNarrator && configForm.driveMode === VideoDriveMode.TEXT
            ? configForm.narrationContent
            : undefined
        };

        await UpdateVideoFile({
          id: currentFile.id,
          config: videoConfig
        });
      } else {
        const docConfig: DocFileConfig = {
          triggerWords: configForm.triggerWords,
          enableNarrator: configForm.enableNarrator,
          narrationContent: configForm.enableNarrator ? configForm.narrationContent : undefined
        };

        await UpdateDocFile({
          id: currentFile.id,
          config: docConfig
        });
      }

      setShowConfigModal(false);
      setCurrentFile(null);
      loadFiles();
    } catch (error) {
      console.error('更新配置失败:', error);
      show('更新失败，请重试', { type: 'error' });
    }
  };

  // 预览文件
  const handlePreview = (file: VideoFile | DocFile) => {
    setCurrentFile(file);
    if (libraryType === LibraryType.VIDEO) {
      setShowPreviewModal(true);
    } else {
      // 文档预览：新窗口打开
      window.open(file.fileUrl, '_blank');
    }
  };

  // 下载文件
  const handleDownload = (file: VideoFile | DocFile) => {
    const a = document.createElement('a');
    a.href = file.fileUrl;
    a.download = file.originalName;
    a.click();
  };

  // 切换文件状态
  const handleToggleStatus = async (file: VideoFile | DocFile) => {
    try {
      const newStatus = file.status === LibraryStatus.ENABLED
        ? LibraryStatus.DISABLED
        : LibraryStatus.ENABLED;

      if (libraryType === LibraryType.VIDEO) {
        await UpdateVideoFile({ id: file.id, status: newStatus });
      } else {
        await UpdateDocFile({ id: file.id, status: newStatus });
      }

      loadFiles();
    } catch (error) {
      console.error('切换状态失败:', error);
    }
  };

  // 删除文件
  const handleDelete = (file: VideoFile | DocFile) => {
    setCurrentFile(file);
    setShowDeleteModal(true);
  };

  const confirmDelete = async () => {
    if (!currentFile) return;

    try {
      if (libraryType === LibraryType.VIDEO) {
        await DeleteVideoFile({ id: currentFile.id, libraryId });
      } else {
        await DeleteDocFile({ id: currentFile.id, libraryId });
      }

      setShowDeleteModal(false);
      setCurrentFile(null);
      loadFiles();
    } catch (error) {
      console.error('删除失败:', error);
      show('删除失败，请重试', { type: 'error' });
    }
  };

  // 重命名文件
  const handleRename = (file: VideoFile | DocFile) => {
    setCurrentFile(file);
    setNewFileName(file.name);
    setShowRenameModal(true);
  };

  const confirmRename = async () => {
    if (!currentFile || !newFileName.trim()) return;

    if (newFileName.length > 50) {
      show('文件名不能超过50个字符', { type: 'error' });
      return;
    }

    try {
      if (libraryType === LibraryType.VIDEO) {
        await UpdateVideoFile({ id: currentFile.id, name: newFileName.trim() });
      } else {
        await UpdateDocFile({ id: currentFile.id, name: newFileName.trim() });
      }

      setShowRenameModal(false);
      setCurrentFile(null);
      setNewFileName('');
      loadFiles();
    } catch (error) {
      console.error('重命名失败:', error);
      show('重命名失败，请重试', { type: 'error' });
    }
  };

  const isVideo = libraryType === LibraryType.VIDEO;
  const isNewFile = (currentFile as any)?.isNew;

  return (
    <div className="file-manager-page">
      {/* 页面头部 */}
      <div className="page-header">
        <div className="header-left">
          <Link to={libraryType === LibraryType.VIDEO ? '/resource-library/video' : '/resource-library/doc'} className="back-btn">
            <i className="fas fa-arrow-left"></i>
          </Link>
          <div className="header-title-group">
            <h1 className="page-title">{libraryName}</h1>
            <p className="page-subtitle">
              管理{isVideo ? '视频' : '文档'}文件 · 共 {files.length} 个文件
            </p>
          </div>
        </div>
      </div>

      {/* 上传区域 */}
      <div className="upload-section">
        <FileUpload
          accept={isVideo ? 'video/mp4' : 'application/pdf'}
          maxFiles={10}
          maxSize={isVideo ? 500 * 1024 * 1024 : 200 * 1024 * 1024}
          files={uploadFiles}
          onFilesChange={handleFileUpload}
          uploadText={`点击或拖拽上传${isVideo ? '视频' : '文档'}文件`}
          uploadHint={`支持 ${isVideo ? 'MP4' : 'PDF'} 格式，单个文件不超过 ${isVideo ? '500MB' : '200MB'}`}
          icon={<i className={`fas fa-${isVideo ? 'video' : 'file-pdf'}`}></i>}
        />
      </div>

      {/* 文件列表 */}
      <div className="files-section">
        {loading ? (
          <div className="loading-state">
            <i className="fas fa-spinner fa-spin"></i>
            <span>加载中...</span>
          </div>
        ) : files.length === 0 ? (
          <EmptyState
            icon={isVideo ? 'video' : 'file-pdf'}
            text={`暂无文件，请上传${isVideo ? '视频' : '文档'}`}
          />
        ) : (
          <div className="files-grid">
            {files.map(file => (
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

      {/* 配置弹窗 */}
      {showConfigModal && (
        <div className="config-overlay" onClick={() => setShowConfigModal(false)}>
          <div className="config-modal" onClick={(e) => e.stopPropagation()}>
            <div className="config-header">
              <h3 className="config-title">
                {isNewFile ? '文件配置' : '编辑配置'}
              </h3>
              <button className="close-btn" onClick={() => setShowConfigModal(false)}>
                <i className="fas fa-times"></i>
              </button>
            </div>

            <div className="config-body">
              {/* 触发词 */}
              <div className="form-group">
                <label className="form-label">触发词</label>
                <TriggerWordInput
                  value={configForm.triggerWords}
                  onChange={(value) => setConfigForm({ ...configForm, triggerWords: value })}
                  placeholder="输入触发词后按回车添加"
                />
              </div>

              {/* 数字人讲解开关 */}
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

              {/* 驱动方式（仅视频） */}
              {isVideo && configForm.enableNarrator && (
                <div className="form-group">
                  <label className="form-label">驱动方式</label>
                  <DriveModeSelect
                    value={configForm.driveMode || VideoDriveMode.TEXT}
                    onChange={(mode) => setConfigForm({ ...configForm, driveMode: mode })}
                  />
                </div>
              )}

              {/* 讲解内容 */}
              {configForm.enableNarrator && (
                <div className="form-group">
                  <label className="form-label">
                    讲解内容
                    {isVideo && configForm.driveMode === VideoDriveMode.TEXT && (
                      <span className="required">*</span>
                    )}
                  </label>
                  <textarea
                    className="form-textarea"
                    placeholder="请输入讲解内容"
                    rows={5}
                    value={configForm.narrationContent || ''}
                    onChange={(e) => setConfigForm({ ...configForm, narrationContent: e.target.value })}
                    maxLength={5000}
                  />
                  <div className="char-count">
                    {(configForm.narrationContent || '').length} / 5000
                  </div>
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

      {/* 视频预览弹窗 */}
      {showPreviewModal && currentFile && (
        <VideoPreview
          file={currentFile as VideoFile}
          onClose={() => {
            setShowPreviewModal(false);
            setCurrentFile(null);
          }}
        />
      )}

      {/* 删除确认弹窗 */}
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

      {/* 重命名弹窗 */}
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
