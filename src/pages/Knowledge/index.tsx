import { useState } from 'react';
import { Link } from 'react-router-dom';
import './Knowledge.scss';

interface KnowledgeItem {
  id: number;
  name: string;
  type: 'doc' | 'qa';
  contentCount: number;
  contentUnit: string;
  status: 'enabled' | 'disabled';
  updateTime: string;
  isSystem: boolean;
}

// 模拟数据（后续改用接口获取）
const systemKnowledgeList: KnowledgeItem[] = [
  { id: 1, name: '产品介绍知识库', type: 'doc', contentCount: 8, contentUnit: '份文档', status: 'enabled', updateTime: '2026-03-15', isSystem: true },
  { id: 2, name: '公司政策知识库', type: 'doc', contentCount: 12, contentUnit: '份文档', status: 'disabled', updateTime: '2026-03-10', isSystem: true },
  { id: 3, name: '技术文档知识库', type: 'doc', contentCount: 24, contentUnit: '份文档', status: 'enabled', updateTime: '2026-03-08', isSystem: true },
  { id: 4, name: '常见问题知识库', type: 'qa', contentCount: 86, contentUnit: '条问答', status: 'enabled', updateTime: '2026-03-14', isSystem: true },
  { id: 5, name: '产品问答知识库', type: 'qa', contentCount: 156, contentUnit: '条问答', status: 'enabled', updateTime: '2026-03-12', isSystem: true },
  { id: 6, name: '技术支持知识库', type: 'qa', contentCount: 68, contentUnit: '条问答', status: 'enabled', updateTime: '2026-03-07', isSystem: true },
];

const myKnowledgeList: KnowledgeItem[] = [
  { id: 7, name: '培训资料知识库', type: 'doc', contentCount: 16, contentUnit: '份文档', status: 'enabled', updateTime: '2026-03-05', isSystem: false },
  { id: 8, name: '内部文档知识库', type: 'doc', contentCount: 5, contentUnit: '份文档', status: 'enabled', updateTime: '2026-03-03', isSystem: false },
  { id: 9, name: '服务咨询知识库', type: 'qa', contentCount: 42, contentUnit: '条问答', status: 'disabled', updateTime: '2026-03-09', isSystem: false },
];

export default function KnowledgeList() {
  const [currentTab, setCurrentTab] = useState<'system' | 'mine'>('system');

  // 获取用户角色
  const userRole = localStorage.getItem('userRole') || 'user';

  // 根据角色确定标签名称
  const tabLabels = userRole === 'admin'
    ? { system: '系统知识库', mine: '用户知识库' }
    : { system: '公共知识库', mine: '我的知识库' };

  const currentList = currentTab === 'system' ? systemKnowledgeList : myKnowledgeList;

  // 按类型统计
  const docList = currentList.filter(k => k.type === 'doc');
  const qaList = currentList.filter(k => k.type === 'qa');
  const docCount = docList.length;
  const qaCount = qaList.length;
  const docContentTotal = docList.reduce((sum, k) => sum + k.contentCount, 0);
  const qaContentTotal = qaList.reduce((sum, k) => sum + k.contentCount, 0);

  // 最近更新（按时间倒序取前5条）
  const recentList = [...currentList]
    .sort((a, b) => b.updateTime.localeCompare(a.updateTime))
    .slice(0, 5);

  return (
    <div className="knowledge-page">
      {/* 页面标题 */}
      <div className="page-header">
        <div className="header-title-group">
          <h1 className="page-title">知识库管理</h1>
          <p className="page-subtitle">管理文档知识库和问答知识库</p>
        </div>
        <Link to="/knowledge/add" className="btn-add">
          <i className="fas fa-plus"></i> 新增知识库
        </Link>
      </div>

      {/* 标签页切换 */}
      <div className="tab-container">
        <button
          className={`tab-button ${currentTab === 'system' ? 'active' : ''}`}
          onClick={() => setCurrentTab('system')}
        >
          {tabLabels.system}
        </button>
        <button
          className={`tab-button ${currentTab === 'mine' ? 'active' : ''}`}
          onClick={() => setCurrentTab('mine')}
        >
          {tabLabels.mine}
        </button>
      </div>

      {/* 知识库类型选择 */}
      <div className="kb-type-selector">
        <Link to={`/knowledge/doc?from=${currentTab}`} className="kb-type-card">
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
              <span className="stat-value doc-color">{docCount}</span>
            </div>
            <div className="stat-item">
              <span className="stat-label">文档数量</span>
              <span className="stat-value doc-color">{docContentTotal}</span>
            </div>
          </div>
        </Link>

        <Link to={`/knowledge/qa?from=${currentTab}`} className="kb-type-card">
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
              <span className="stat-value qa-color">{qaCount}</span>
            </div>
            <div className="stat-item">
              <span className="stat-label">问答数量</span>
              <span className="stat-value qa-color">{qaContentTotal}</span>
            </div>
          </div>
        </Link>
      </div>

      {/* 知识库 */}
      <div className="recent-updates">
        <div className="section-header">
          <h2 className="section-title">知识库</h2>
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
              {recentList.map(item => (
                <tr key={item.id}>
                  <td>{item.name}</td>
                  <td>
                    <span className={`badge badge-${item.type}`}>
                      {item.type === 'doc' ? '文档' : '问答'}
                    </span>
                  </td>
                  <td>{item.contentCount} {item.contentUnit}</td>
                  <td>
                    <span className={`status-badge ${item.status === 'enabled' ? 'status-enabled' : 'status-disabled'}`}>
                      {item.status === 'enabled' ? '启用' : '禁用'}
                    </span>
                  </td>
                  <td>{item.updateTime}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
