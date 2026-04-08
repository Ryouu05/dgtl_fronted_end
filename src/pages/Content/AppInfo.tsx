import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import FileUpload, { type FileInfo } from '@/components/FileUpload';
import {
  createDefaultApplicationManagementData,
  fetchApplicationManagementData,
  saveApplicationManagementData,
} from '@/services/application.service';
import { useToast } from '@/hooks/useToast';
import type { ApplicationInfoState } from '@/types/application.types';
import { getFullImageUrl } from '@/utils/image';
import './AppInfo.scss';

export default function AppInfo() {
  const { show } = useToast();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [appInfo, setAppInfo] = useState<ApplicationInfoState>(() =>
    createDefaultApplicationManagementData().appInfo,
  );

  const [appIcon, setAppIcon] = useState<File | null>(null);
  const [demoVideo, setDemoVideo] = useState<File | null>(null);
  const [wechatQr, setWechatQr] = useState<File | null>(null);
  const [copySuccess, setCopySuccess] = useState(false);
  const [isVideoDragging, setIsVideoDragging] = useState(false);
  const [appIconFiles, setAppIconFiles] = useState<FileInfo[]>(() =>
    createDefaultApplicationManagementData().appIconFiles,
  );
  const [wechatQrFiles, setWechatQrFiles] = useState<FileInfo[]>(() =>
    createDefaultApplicationManagementData().wechatQrFiles,
  );

  // 视频预览URL
  const demoVideoUrl = useMemo(() => {
    if (demoVideo) {
      return URL.createObjectURL(demoVideo);
    }
    return getFullImageUrl(appInfo.demoVideoUrl) || '';
  }, [demoVideo, appInfo.demoVideoUrl]);

  // 加载应用信息
  useEffect(() => {
    void loadAppInfo();
  }, []);

  useEffect(() => {
    if (!demoVideo || !demoVideoUrl) {
      return;
    }

    return () => {
      URL.revokeObjectURL(demoVideoUrl);
    };
  }, [demoVideo, demoVideoUrl]);

  const loadAppInfo = async () => {
    setLoading(true);
    try {
      const data = await fetchApplicationManagementData();
      setAppInfo(data.appInfo);
      setAppIconFiles(data.appIconFiles);
      setWechatQrFiles(data.wechatQrFiles);
    } catch (error) {
      console.error('加载应用信息失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!appInfo.appName.trim()) {
      show('请输入应用名称', { type: 'error' });
      return;
    }

    if (appInfo.appName.trim().length < 5) {
      show('应用名称至少需要5个字符', { type: 'error' });
      return;
    }

    setSaving(true);
    try {
      const data = await saveApplicationManagementData(appInfo, {
        appIcon,
        demoVideo,
        wechatQr,
      });

      setAppInfo(data.appInfo);
      setAppIconFiles(data.appIconFiles);
      setWechatQrFiles(data.wechatQrFiles);
      setAppIcon(null);
      setDemoVideo(null);
      setWechatQr(null);
      show('应用信息保存成功！', { type: 'success' });
    } catch (error) {
      console.error('保存异常:', error);
      const message = error instanceof Error ? error.message : '保存失败';
      show(message, { type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleInputChange = (
    field: 'appName' | 'appVersion' | 'clientLink',
    value: string,
  ) => {
    setAppInfo((prev) => ({ ...prev, [field]: value }));
  };

  const copyClientLink = async () => {
    try {
      await navigator.clipboard.writeText(appInfo.clientLink);
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 1500);
    } catch (error) {
      console.error('复制失败:', error);
    }
  };

  const handleVideoUpload = (files: FileList | null) => {
    if (!files || files.length === 0) {
      return;
    }
    const file = files[0];
    setDemoVideo(file);
  };

  const handleVideoDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsVideoDragging(true);
  };

  const handleVideoDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsVideoDragging(false);
  };

  const handleVideoDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsVideoDragging(false);
    handleVideoUpload(e.dataTransfer.files);
  };

  const handleAppIconFilesChange = (files: FileInfo[]) => {
    setAppIconFiles(files);
    setAppIcon(files[0]?.file ?? null);
  };

  const handleWechatQrFilesChange = (files: FileInfo[]) => {
    setWechatQrFiles(files);
    setWechatQr(files[0]?.file ?? null);
  };

  if (loading) {
    return (
      <div className="app-info-page">
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>加载中...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="app-info-page">
      <div className="page-header">
        <div className="header-left">
          <Link to="/content" className="back-link">
            <i className="fas fa-arrow-left"></i>
            <span>返回</span>
          </Link>
          <div className="header-title-group">
            <h1 className="page-title">应用信息</h1>
            <p className="page-subtitle">配置应用基础资料、展示素材与体验入口</p>
            {appInfo.updateTime > 0 && (
              <p className="page-meta">
                <i className="fas fa-clock"></i>
                最后更新：{new Date(appInfo.updateTime).toLocaleString('zh-CN')}
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="config-form">
        {/* 基本信息 */}
        <section className="form-section">
          <div className="section-title">基本信息</div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">
                应用名称 <span className="required">*</span>
              </label>
              <input
                type="text"
                className="form-input"
                value={appInfo.appName}
                onChange={(e) => handleInputChange('appName', e.target.value)}
                placeholder="请输入应用名称（至少5个字符）"
                minLength={5}
              />
              <div className="char-count">{appInfo.appName.length}/50</div>
              {appInfo.appName.length > 0 && appInfo.appName.length < 5 && (
                <div className="field-error">应用名称至少需要5个字符</div>
              )}
            </div>
            <div className="form-group">
              <label className="form-label">版本号</label>
              <input
                type="text"
                className="form-input"
                value={appInfo.appVersion}
                onChange={(e) => handleInputChange('appVersion', e.target.value)}
                placeholder="请输入版本号，如 1.0.0"
              />
            </div>
          </div>
        </section>

        {/* 应用图标 */}
        <section className="form-section">
          <div className="section-title">应用图标</div>
          <div className="upload-controls">
            <FileUpload
              accept="image/*"
              maxFiles={1}
              maxImageCount={1}
              maxSize={5 * 1024 * 1024}
              files={appIconFiles}
              onFilesChange={handleAppIconFilesChange}
              uploadText="拖拽图片到此处或点击上传"
              uploadHint="支持 JPG、PNG、WEBP 格式，建议尺寸 512x512px"
              icon={<i className="fas fa-image"></i>}
              showImagePreview
            />
          </div>
        </section>

        {/* 体验链接 */}
        <section className="form-section">
          <div className="section-title">体验链接</div>
          <div className="form-group">
            <label className="form-label">客户端访问链接</label>
            <div className="link-input-group">
              <input
                type="text"
                className="form-input"
                value={appInfo.clientLink}
                onChange={(e) => handleInputChange('clientLink', e.target.value)}
                placeholder="请输入客户端访问链接"
              />
              <button className="btn-copy" onClick={copyClientLink} type="button">
                <i className="fas fa-copy"></i>
                {copySuccess ? '已复制' : '复制'}
              </button>
            </div>
          </div>
        </section>

        {/* 演示视频 */}
        <section className="form-section">
          <div className="section-title">演示视频</div>
          <div className="form-group">
            <label className="form-label">上传演示视频</label>
            <div
              className={`upload-area ${isVideoDragging ? 'dragging' : ''}`}
              onDragOver={handleVideoDragOver}
              onDragLeave={handleVideoDragLeave}
              onDrop={handleVideoDrop}
            >
              <div className="upload-icon">
                <i className="fas fa-cloud-upload-alt"></i>
              </div>
              <p className="upload-text">拖拽视频到此处或点击上传</p>
              <p className="upload-hint">支持 MP4/WEBM/OGG 格式，建议大小不超过100MB</p>
              <input
                type="file"
                accept="video/mp4,video/webm,video/ogg"
                className="file-input"
                onChange={(e) => handleVideoUpload(e.target.files)}
              />
            </div>
          </div>

          <div className="video-preview">
            {demoVideoUrl ? (
              <video src={demoVideoUrl} controls preload="metadata" />
            ) : (
              <div className="video-placeholder">
                <i className="fas fa-video"></i>
                <p>演示视频预览区域</p>
              </div>
            )}
          </div>
        </section>

        {/* 企业微信二维码 */}
        <section className="form-section">
          <div className="section-title">企业微信二维码</div>
          <div className="upload-controls">
            <FileUpload
              accept="image/*"
              maxFiles={1}
              maxImageCount={1}
              maxSize={5 * 1024 * 1024}
              files={wechatQrFiles}
              onFilesChange={handleWechatQrFilesChange}
              uploadText="拖拽图片到此处或点击上传"
              uploadHint="用户可通过扫码添加企业微信咨询"
              icon={<i className="fas fa-qrcode"></i>}
              showImagePreview
            />
          </div>
        </section>

        {/* 操作按钮 */}
        <div className="form-actions">
          <button onClick={handleSave} className="btn-submit" disabled={saving}>
            {saving ? (
              <>
                <i className="fas fa-spinner fa-spin"></i>
                保存中...
              </>
            ) : (
              <>
                <i className="fas fa-save"></i>
                保存更改
              </>
            )}
          </button>
          <Link to="/content" className="btn-cancel">取消</Link>
        </div>
      </div>
    </div>
  );
}
