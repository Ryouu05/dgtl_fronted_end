import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { GetApplication, GetApplicationList, SaveApplication, UpdateApplication } from '@/api/application';
import './AppInfo.scss';

export default function AppInfo() {
  const [loading, setLoading] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastType, setToastType] = useState<'success' | 'error' | 'info'>('info');

  const [appInfo, setAppInfo] = useState({
    id: '',
    appName: '琥珀AI数字人',
    appVersion: '1.0.0',
    companyName: '琥珀科技',
    companyWebsite: 'https://example.com',
    supportEmail: 'support@example.com',
    supportPhone: '400-123-4567',
    appIcon: null as File | null
  });

  useEffect(() => {
    loadAppInfo();
  }, []);

  const showToastMessage = (message: string, type: 'success' | 'error' | 'info') => {
    setToastMessage(message);
    setToastType(type);
    setShowToast(true);
    setTimeout(() => setShowToast(false), 3000);
  };

  const loadAppInfo = async () => {
    try {
      console.log('开始加载应用信息...');

      // 先查询列表，获取第一条记录
      const listRes = await GetApplicationList({ page: 1, pageSize: 1 }) as any;
      console.log('应用信息列表响应:', listRes);

      if (listRes?.code === 200 && listRes?.result?.records?.length > 0) {
        // 有记录，加载第一条
        const firstRecord = listRes.result.records[0];
        console.log('找到已保存的应用信息:', firstRecord);

        setAppInfo({
          id: firstRecord.id || '',
          appName: firstRecord.name || firstRecord.appName || '琥珀AI数字人',
          appVersion: firstRecord.appVersion || '1.0.0',
          companyName: firstRecord.companyName || '琥珀科技',
          companyWebsite: firstRecord.companyWebsite || 'https://example.com',
          supportEmail: firstRecord.supportEmail || 'support@example.com',
          supportPhone: firstRecord.supportPhone || '400-123-4567',
          appIcon: null
        });
      } else {
        console.log('没有找到已保存的应用信息，使用默认值');
      }
    } catch (error) {
      console.error('加载应用信息失败:', error);
    }
  };

  const handleSave = async () => {
    // 验证应用名称最小长度
    if (!appInfo.appName.trim()) {
      showToastMessage('请输入应用名称', 'error');
      setLoading(false);
      return;
    }

    if (appInfo.appName.trim().length < 5) {
      showToastMessage('应用名称至少需要5个字符', 'error');
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const payload = {
        name: appInfo.appName,  // 后端字段是 name，不是 appName
        appVersion: appInfo.appVersion,
        companyName: appInfo.companyName,
        companyWebsite: appInfo.companyWebsite,
        supportEmail: appInfo.supportEmail,
        supportPhone: appInfo.supportPhone
      };

      console.log('开始保存应用信息，当前ID:', appInfo.id);
      console.log('保存数据:', payload);

      let response;
      if (appInfo.id) {
        console.log('更新应用信息，ID:', appInfo.id);
        response = await UpdateApplication({ id: appInfo.id, ...payload }) as any;
      } else {
        console.log('创建新应用信息');
        response = await SaveApplication(payload) as any;
      }

      console.log('应用信息保存响应:', response);

      if (response.code === 200) {
        showToastMessage('应用信息保存成功！', 'success');
        if (!appInfo.id && response.result?.id) {
          console.log('保存成功，设置ID:', response.result.id);
          setAppInfo(prev => ({ ...prev, id: response.result.id }));
        }
      } else {
        console.error('保存失败，响应码:', response.code, '消息:', response.message);
        showToastMessage(response.message || '保存失败', 'error');
      }
    } catch (error: any) {
      console.error('保存应用信息异常:', error);
      showToastMessage(error.message || '保存失败，请稍后重试', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (field: string, value: string) => {
    setAppInfo(prev => ({ ...prev, [field]: value }));
  };

  const handleFileUpload = (file: File | null) => {
    setAppInfo(prev => ({ ...prev, appIcon: file }));
  };

  return (
    <div className="app-info-page">
      {showToast && (
        <div className={`toast toast-${toastType}`}>{toastMessage}</div>
      )}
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
          <button onClick={handleSave} className="btn-submit" disabled={loading}>
            {loading ? (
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
        </div>
      </div>
    </div>
  );
}
