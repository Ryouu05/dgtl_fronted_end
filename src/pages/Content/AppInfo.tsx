import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import FileUpload, { type FileInfo } from '@/components/FileUpload';
import { GetApplication, GetApplicationList, SaveApplication, UpdateApplication, UploadAppIcon, UploadDemoVideo, UploadWechatQr } from '@/api/application';
import { useToast } from '@/hooks/useToast';
import './AppInfo.scss';

export default function AppInfo() {
  const { show } = useToast();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [appInfo, setAppInfo] = useState({
    id: '',
    appName: '琥珀AI数字人',
    appVersion: '1.0.0',
    clientLink: 'https://example.com/client',
    appIconUrl: '',
    demoVideoUrl: '',
    wechatQrUrl: '',
    updateTime: 0
  });

  const [appIcon, setAppIcon] = useState<File | null>(null);
  const [demoVideo, setDemoVideo] = useState<File | null>(null);
  const [wechatQr, setWechatQr] = useState<File | null>(null);
  const [copySuccess, setCopySuccess] = useState(false);
  const [isVideoDragging, setIsVideoDragging] = useState(false);
  const [appIconFiles, setAppIconFiles] = useState<FileInfo[]>([]);
  const [wechatQrFiles, setWechatQrFiles] = useState<FileInfo[]>([]);

  // 视频预览URL
  const demoVideoUrl = useMemo(() => {
    if (demoVideo) {
      return URL.createObjectURL(demoVideo);
    }
    return appInfo.demoVideoUrl || '';
  }, [demoVideo, appInfo.demoVideoUrl]);

  // 加载应用信息
  useEffect(() => {
    loadAppInfo();
  }, []);

  const loadAppInfo = async () => {
    setLoading(true);
    try {
      console.log('===== 开始加载应用信息 =====');
      const listRes = await GetApplicationList({ pageNum: 1, pageSize: 1 }) as any;
      console.log('应用信息列表响应:', listRes);

      if (listRes?.code === 200 && listRes?.result?.records?.length > 0) {
        const record = listRes.result.records[0];
        console.log('应用信息记录:', record);
        console.log('所有字段名:', Object.keys(record));
        console.log('解析字段:');
        console.log('- id:', record.id);
        console.log('- appName:', record.appName);
        console.log('- appVersion:', record.appVersion);
        console.log('- callbackUrl:', record.callbackUrl);
        console.log('- clientLink:', record.clientLink);
        console.log('- appLogo:', record.appLogo);
        console.log('- appIconUrl:', record.appIconUrl);
        console.log('- demoVideoUrl:', record.demoVideoUrl);
        console.log('- wechatQrUrl:', record.wechatQrUrl);
        console.log('- demoVideoUrl (大写):', record.DemoVideoUrl);
        console.log('- wechatQrUrl (大写):', record.WechatQrUrl);

        const appIconUrl = record.appLogo || record.appIconUrl || '';
        const demoVideoUrl = record.demoVideoUrl || record.DemoVideoUrl || '';
        const wechatQrUrl = record.wechatQrUrl || record.WechatQrUrl || '';

        const appInfoData = {
          id: record.id || '',
          appName: record.appName || '琥珀AI数字人',
          appVersion: record.appVersion || '1.0.0',
          clientLink: record.callbackUrl || record.clientLink || 'https://example.com/client',
          appIconUrl,
          demoVideoUrl,
          wechatQrUrl,
          updateTime: record.updateTime || record.UpdateTime || record.createTime || record.CreateTime || 0
        };

        console.log('设置应用信息:', appInfoData);
        setAppInfo(appInfoData);

        // 设置图片预览（从URL创建FileInfo对象）
        if (appIconUrl) {
          setAppIconFiles([{ url: appIconUrl, name: '应用图标', size: 0 }]);
          console.log('设置应用图标预览:', appIconUrl);
        }

        if (wechatQrUrl) {
          setWechatQrFiles([{ url: wechatQrUrl, name: '微信二维码', size: 0 }]);
          console.log('设置微信二维码预览:', wechatQrUrl);
        }
      } else {
        console.log('没有找到应用信息记录，使用默认值');
      }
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
      console.log('===== 开始保存应用信息 =====');
      console.log('当前状态:', {
        hasAppIcon: !!appIcon,
        hasDemoVideo: !!demoVideo,
        hasWechatQr: !!wechatQr,
        currentUrls: {
          appIconUrl: appInfo.appIconUrl,
          demoVideoUrl: appInfo.demoVideoUrl,
          wechatQrUrl: appInfo.wechatQrUrl
        }
      });

      // 上传文件（如果有）
      let appIconUrl = appInfo.appIconUrl;
      let demoVideoUrl = appInfo.demoVideoUrl;
      let wechatQrUrl = appInfo.wechatQrUrl;

      // 上传应用图标
      if (appIcon) {
        console.log('正在上传应用图标...');
        const formData = new FormData();
        formData.append('file', appIcon);
        const uploadRes = await UploadAppIcon(formData) as any;
        console.log('应用图标上传响应:', uploadRes);

        if (uploadRes?.code === 200) {
          // 尝试从多种可能的字段名中提取URL
          const result = uploadRes.result;
          if (typeof result === 'string') {
            appIconUrl = result;
          } else if (result) {
            appIconUrl = result.url || result.Url || result.data || result.fileUrl || result.file_url || '';
          }
          console.log('应用图标上传成功:', appIconUrl);

          if (!appIconUrl) {
            console.error('无法从响应中提取URL:', result);
            show('应用图标上传失败：未返回文件地址', { type: 'error' });
            setSaving(false);
            return;
          }
        } else {
          console.error('应用图标上传失败:', uploadRes?.message);
          show('应用图标上传失败', { type: 'error' });
          setSaving(false);
          return;
        }
      }

      // 上传演示视频
      if (demoVideo) {
        console.log('正在上传演示视频...');
        const formData = new FormData();
        formData.append('file', demoVideo);
        const uploadRes = await UploadDemoVideo(formData) as any;
        console.log('演示视频上传响应:', uploadRes);

        if (uploadRes?.code === 200) {
          // 尝试从多种可能的字段名中提取URL
          const result = uploadRes.result;
          if (typeof result === 'string') {
            demoVideoUrl = result;
          } else if (result) {
            demoVideoUrl = result.url || result.Url || result.data || result.fileUrl || result.file_url || '';
          }
          console.log('演示视频上传成功:', demoVideoUrl);

          if (!demoVideoUrl) {
            console.error('无法从响应中提取URL:', result);
            show('演示视频上传失败：未返回文件地址', { type: 'error' });
            setSaving(false);
            return;
          }
        } else {
          console.error('演示视频上传失败:', uploadRes?.message);
          show('演示视频上传失败', { type: 'error' });
          setSaving(false);
          return;
        }
      }

      // 上传微信二维码
      if (wechatQr) {
        console.log('正在上传微信二维码...');
        const formData = new FormData();
        formData.append('file', wechatQr);
        const uploadRes = await UploadWechatQr(formData) as any;
        console.log('微信二维码上传响应:', uploadRes);

        if (uploadRes?.code === 200) {
          // 尝试从多种可能的字段名中提取URL
          const result = uploadRes.result;
          if (typeof result === 'string') {
            wechatQrUrl = result;
          } else if (result) {
            wechatQrUrl = result.url || result.Url || result.data || result.fileUrl || result.file_url || '';
          }
          console.log('微信二维码上传成功:', wechatQrUrl);

          if (!wechatQrUrl) {
            console.error('无法从响应中提取URL:', result);
            show('微信二维码上传失败：未返回文件地址', { type: 'error' });
            setSaving(false);
            return;
          }
        } else {
          console.error('微信二维码上传失败:', uploadRes?.message);
          show('微信二维码上传失败', { type: 'error' });
          setSaving(false);
          return;
        }
      }

      // 保存应用信息（匹配后端 DTO 字段名）
      const payload: Record<string, unknown> = {
        appName: appInfo.appName,
        appVersion: appInfo.appVersion,
        callbackUrl: appInfo.clientLink,
        appLogo: appIconUrl,
        demoVideoUrl,
        wechatQrUrl
      };

      console.log('准备保存的应用信息:', payload);
      console.log('appLogo字段值:', payload.appLogo);
      console.log('appLogo类型:', typeof payload.appLogo);

      let response;
      if (appInfo.id) {
        console.log('更新应用信息，ID:', appInfo.id);
        response = await UpdateApplication({ id: appInfo.id, ...payload }) as any;
      } else {
        console.log('保存新应用信息');
        response = await SaveApplication(payload) as any;
      }

      console.log('保存响应:', response);

      if (response.code === 200) {
        console.log('✓ 保存成功！');
        show('应用信息保存成功！', { type: 'success' });

        // 清空待上传的文件对象
        setAppIcon(null);
        setDemoVideo(null);
        setWechatQr(null);

        // 重新加载应用信息，确保显示的是最新保存的数据
        console.log('重新加载应用信息以确认保存...');
        await loadAppInfo();
      } else {
        console.error('保存失败:', response.message);
        show(response.message || '保存失败', { type: 'error' });
      }
    } catch (error: any) {
      console.error('保存异常:', error);
      show(error.message || '保存失败', { type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleInputChange = (field: string, value: string) => {
    setAppInfo(prev => ({ ...prev, [field]: value }));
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
