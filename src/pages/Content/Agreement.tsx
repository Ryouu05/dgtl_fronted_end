import { useState } from 'react';
import { Link } from 'react-router-dom';
import './Agreement.scss';

export default function AgreementManagement() {
  const [agreements, setAgreements] = useState({
    userAgreement: `欢迎使用琥珀AI数字人系统！

本协议是您与琥珀AI数字人系统之间就使用本服务所订立的协议。

一、服务内容
1. 本系统提供数字人创建、管理等相关服务
2. 用户应遵守相关法律法规，不得利用本系统从事违法活动

二、用户权利与义务
1. 用户有权使用本系统提供的各项功能
2. 用户应妥善保管账号信息，不得转借他人使用

三、隐私保护
1. 我们重视用户隐私保护
2. 未经用户同意，不会向第三方泄露用户信息`,
    privacyPolicy: `隐私政策

一、信息收集
1. 我们收集您主动提供的信息（如注册信息）
2. 我们收集使用服务过程中产生的信息

二、信息使用
1. 用于提供服务、改进产品质量
2. 用于安全防范、欺诈检测

三、信息保护
1. 我们采取合理的安全措施保护您的信息
2. 但互联网环境并非绝对安全`
  });

  const [activeTab, setActiveTab] = useState<'user' | 'privacy'>('user');

  const handleSave = () => {
    console.log('保存协议:', agreements);
  };

  return (
    <div className="agreement-page">
      <div className="page-header">
        <div className="header-left">
          <Link to="/content" className="back-link">
            <i className="fas fa-arrow-left"></i>
            <span>返回</span>
          </Link>
          <div className="header-title-group">
            <h1 className="page-title">协议管理</h1>
            <p className="page-subtitle">编辑用户协议和隐私政策</p>
          </div>
        </div>
      </div>

      <div className="agreement-container">
        {/* 标签切换 */}
        <div className="tab-container">
          <button
            className={`tab-button ${activeTab === 'user' ? 'active' : ''}`}
            onClick={() => setActiveTab('user')}
          >
            用户协议
          </button>
          <button
            className={`tab-button ${activeTab === 'privacy' ? 'active' : ''}`}
            onClick={() => setActiveTab('privacy')}
          >
            隐私政策
          </button>
        </div>

        {/* 编辑器 */}
        <div className="editor-section">
          {activeTab === 'user' ? (
            <div className="agreement-editor">
              <h2 className="editor-title">用户协议</h2>
              <textarea
                className="agreement-textarea"
                value={agreements.userAgreement}
                onChange={(e) => setAgreements(prev => ({ ...prev, userAgreement: e.target.value }))}
                placeholder="请输入用户协议内容..."
              />
            </div>
          ) : (
            <div className="agreement-editor">
              <h2 className="editor-title">隐私政策</h2>
              <textarea
                className="agreement-textarea"
                value={agreements.privacyPolicy}
                onChange={(e) => setAgreements(prev => ({ ...prev, privacyPolicy: e.target.value }))}
                placeholder="请输入隐私政策内容..."
              />
            </div>
          )}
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
