import { useState } from 'react';
import { Link } from 'react-router-dom';
import './AppInfo.scss';

export default function AppInfo() {
  const [appInfo, setAppInfo] = useState({
    appName: '琥珀AI数字人',
    appVersion: '1.0.0',
    companyName: '琥珀科技',
    companyWebsite: 'https://example.com',
    supportEmail: 'support@example.com',
    supportPhone: '400-123-4567',
    appIcon: null as File | null
  });

  const handleSave = () => {
    console.log('保存应用信息:', appInfo);
  };

  const handleInputChange = (field: string, value: string) => {
    setAppInfo(prev => ({ ...prev, [field]: value }));
  };

  const handleFileUpload = (file: File | null) => {
    setAppInfo(prev => ({ ...prev, appIcon: file }));
  };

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
            <p className="page-subtitle">配置应用的基本信息</p>
          </div>
        </div>
      </div>

      <div className="config-form">
        {/* 基本信息 */}
        <div className="form-section">
          <div className="section-title">基本信息</div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">应用名称</label>
              <input
                type="text"
                className="form-input"
                value={appInfo.appName}
                onChange={(e) => handleInputChange('appName', e.target.value)}
                placeholder="请输入应用名称"
              />
            </div>
            <div className="form-group">
              <label className="form-label">应用版本</label>
              <input
                type="text"
                className="form-input"
                value={appInfo.appVersion}
                onChange={(e) => handleInputChange('appVersion', e.target.value)}
                placeholder="请输入版本号，如 1.0.0"
              />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">公司名称</label>
            <input
              type="text"
              className="form-input"
              value={appInfo.companyName}
              onChange={(e) => handleInputChange('companyName', e.target.value)}
              placeholder="请输入公司名称"
            />
          </div>
        </div>

        {/* 联系信息 */}
        <div className="form-section">
          <div className="section-title">联系信息</div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">公司网站</label>
              <input
                type="url"
                className="form-input"
                value={appInfo.companyWebsite}
                onChange={(e) => handleInputChange('companyWebsite', e.target.value)}
                placeholder="请输入公司网站"
              />
            </div>
            <div className="form-group">
              <label className="form-label">支持邮箱</label>
              <input
                type="email"
                className="form-input"
                value={appInfo.supportEmail}
                onChange={(e) => handleInputChange('supportEmail', e.target.value)}
                placeholder="请输入客服邮箱"
              />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">客服电话</label>
            <input
              type="tel"
              className="form-input"
              value={appInfo.supportPhone}
              onChange={(e) => handleInputChange('supportPhone', e.target.value)}
              placeholder="请输入客服电话"
            />
          </div>
        </div>

        {/* 应用图标 */}
        <div className="form-section">
          <div className="section-title">应用图标</div>
          <div className="icon-upload-area">
            <div className="icon-preview">
              <i className="fas fa-gem"></i>
            </div>
            <div className="upload-controls">
              <input
                type="file"
                accept="image/*"
                className="file-input"
                onChange={(e) => handleFileUpload(e.target.files?.[0] || null)}
              />
              <p className="upload-hint">建议尺寸：512x512px，支持 PNG、JPG 格式</p>
            </div>
          </div>
        </div>

        {/* 操作按钮 */}
        <div className="form-actions">
          <button onClick={handleSave} className="btn-submit">
            <i className="fas fa-save"></i>
            保存更改
          </button>
        </div>
      </div>
    </div>
  );
}
