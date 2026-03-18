import { Link } from 'react-router-dom';
import './Knowledge.scss';

export default function KnowledgeList() {
  return (
    <div className="knowledge-page">
      {/* 页面标题 */}
      <div className="page-header">
        <div className="header-title-group">
          <h1 className="page-title">知识库管理</h1>
          <p className="page-subtitle">管理文档和问答知识库</p>
        </div>
      </div>

      {/* 知识库类型选择 */}
      <div className="kb-type-selector">
        <Link to="/knowledge/doc" className="kb-type-card">
          <div className="kb-type-icon doc-type">
            <i className="fas fa-file-alt"></i>
          </div>
          <div className="kb-type-content">
            <h3 className="kb-type-title">文档知识库</h3>
            <p className="kb-type-desc">上传文档资料，自动解析内容</p>
          </div>
          <div className="kb-type-stats">
            <div className="stat-item">
              <span className="stat-label">知识库数量</span>
              <span className="stat-value doc-color">6</span>
            </div>
            <div className="stat-item">
              <span className="stat-label">文档数量</span>
              <span className="stat-value doc-color">24</span>
            </div>
          </div>
        </Link>

        <Link to="/knowledge/qa" className="kb-type-card">
          <div className="kb-type-icon qa-type">
            <i className="fas fa-comments"></i>
          </div>
          <div className="kb-type-content">
            <h3 className="kb-type-title">问答知识库</h3>
            <p className="kb-type-desc">问答对管理，支持批量导入</p>
          </div>
          <div className="kb-type-stats">
            <div className="stat-item">
              <span className="stat-label">知识库数量</span>
              <span className="stat-value qa-color">4</span>
            </div>
            <div className="stat-item">
              <span className="stat-label">问答数量</span>
              <span className="stat-value qa-color">156</span>
            </div>
          </div>
        </Link>
      </div>

      {/* 最近更新 */}
      <div className="recent-updates">
        <div className="section-header">
          <h2 className="section-title">最近更新</h2>
          <Link to="/knowledge/add" className="btn-add">
            <i className="fas fa-plus"></i> 新增知识库
          </Link>
        </div>

        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>名称</th>
                <th>类型</th>
                <th>内容数量</th>
                <th>状态</th>
                <th>更新时间</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>产品介绍知识库</td>
                <td><span className="badge badge-doc">文档</span></td>
                <td>8 份文档</td>
                <td><span className="status-badge status-enabled">启用</span></td>
                <td>2026-03-15</td>
              </tr>
              <tr>
                <td>常见问题知识库</td>
                <td><span className="badge badge-qa">问答</span></td>
                <td>86 条问答</td>
                <td><span className="status-badge status-enabled">启用</span></td>
                <td>2026-03-14</td>
              </tr>
              <tr>
                <td>公司政策知识库</td>
                <td><span className="badge badge-doc">文档</span></td>
                <td>12 份文档</td>
                <td><span className="status-badge status-disabled">禁用</span></td>
                <td>2026-03-10</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
