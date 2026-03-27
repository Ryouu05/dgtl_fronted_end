import { Link } from 'react-router-dom';
import './Content.scss';

export default function ContentManagement() {
  return (
    <div className="content-page">
      {/* 页面标题 */}
      <div className="page-header">
        <div className="header-title-group">
          <h1 className="page-title">内容管理</h1>
          <p className="page-subtitle">管理系统内容配置和设置</p>
        </div>
      </div>

      {/* 配置项卡片 */}
      <div className="config-grid">
          <Link to="/content/script" className="config-card">
              <div className="config-icon script">
                  <i className="fas fa-file-alt"></i>
              </div>
              <div className="config-content">
                  <h3 className="config-title">文案管理</h3>
                  <p className="config-desc">管理声音录制文案、试听文案、形象生成提示词等</p>
              </div>
              <i className="fas fa-chevron-right config-arrow"></i>
          </Link>

        <Link to="/content/ai-config" className="config-card">
          <div className="config-icon ai-config">
            <i className="fas fa-robot"></i>
          </div>
          <div className="config-content">
            <h3 className="config-title">AI助手配置</h3>
            <p className="config-desc">配置AI助手、预设问题、知识库</p>
          </div>
          <i className="fas fa-chevron-right config-arrow"></i>
        </Link>

        <Link to="/content/agreement" className="config-card">
          <div className="config-icon agreement">
            <i className="fas fa-file-contract"></i>
          </div>
          <div className="config-content">
            <h3 className="config-title">协议管理</h3>
            <p className="config-desc">编辑用户协议、隐私政策</p>
          </div>
          <i className="fas fa-chevron-right config-arrow"></i>
        </Link>

        <Link to="/content/app-info" className="config-card">
          <div className="config-icon app-info">
            <i className="fas fa-mobile-alt"></i>
          </div>
          <div className="config-content">
            <h3 className="config-title">应用信息</h3>
            <p className="config-desc">配置应用图标、名称、版本号等</p>
          </div>
          <i className="fas fa-chevron-right config-arrow"></i>
        </Link>

        <Link to="/content/operation-log" className="config-card">
          <div className="config-icon operation-log">
            <i className="fas fa-history"></i>
          </div>
          <div className="config-content">
            <h3 className="config-title">操作日志</h3>
            <p className="config-desc">查看系统操作记录和统计分析</p>
          </div>
          <i className="fas fa-chevron-right config-arrow"></i>
        </Link>

        <Link to="/content/user-quota" className="config-card">
          <div className="config-icon user-quota">
            <i className="fas fa-gift"></i>
          </div>
          <div className="config-content">
            <h3 className="config-title">新用户额度</h3>
            <p className="config-desc">配置新用户注册后的免费使用额度</p>
          </div>
          <i className="fas fa-chevron-right config-arrow"></i>
        </Link>
      </div>
    </div>
  );
}
