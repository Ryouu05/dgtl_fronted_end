import { useState } from 'react';
import { Link } from 'react-router-dom';
import FormSelect from '@/components/FormSelect';
import './Qa.scss';

interface QaKnowledge {
  id: number;
  name: string;
  qaCount: number;
  status: 'enabled' | 'disabled';
  updateTime: string;
}

export default function QaKnowledge() {
  const [searchKeyword, setSearchKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteKbId, setDeleteKbId] = useState<number | null>(null);

  // 获取用户角色
  const userRole = localStorage.getItem('userRole') || 'user';

  const qaKnowledgeList: QaKnowledge[] = [
    { id: 1, name: '常见问题知识库', qaCount: 86, status: 'enabled', updateTime: '2026-03-14' },
    { id: 2, name: '产品问答知识库', qaCount: 156, status: 'enabled', updateTime: '2026-03-12' },
    { id: 3, name: '服务咨询知识库', qaCount: 42, status: 'disabled', updateTime: '2026-03-09' },
    { id: 4, name: '技术支持知识库', qaCount: 68, status: 'enabled', updateTime: '2026-03-07' },
  ];

  const getFilteredKnowledge = (): QaKnowledge[] => {
    return qaKnowledgeList.filter(kb => {
      const matchKeyword = !searchKeyword ||
        kb.name.toLowerCase().includes(searchKeyword.toLowerCase());
      const matchStatus = !statusFilter || kb.status === statusFilter;
      return matchKeyword && matchStatus;
    });
  };

  const handleDelete = (id: number) => {
    setDeleteKbId(id);
    setShowDeleteModal(true);
  };

  const confirmDelete = () => {
    setShowDeleteModal(false);
    setDeleteKbId(null);
  };

  const handleToggleStatus = (id: number) => {
    // 切换启用/禁用状态（仅管理员可操作）
    const item = qaKnowledgeList.find(kb => kb.id === id);
    if (item) {
      item.status = item.status === 'enabled' ? 'disabled' : 'enabled';
      // 这里可以添加实际的API调用和toast提示
      console.log(`问答知识库 ${id} 状态已更新为: ${item.status}`);
    }
  };

  return (
    <div className="qa-kb-page">
      {/* 页面标题 */}
      <div className="page-header">
        <div className="header-left">
          <Link to="/knowledge" className="back-link">
            <i className="fas fa-arrow-left"></i>
            <span>返回</span>
          </Link>
          <div className="header-title-group">
            <h1 className="page-title">问答知识库</h1>
            <p className="page-subtitle">管理问答对类型的知识库</p>
          </div>
        </div>
        <Link to="/knowledge/add?type=qa" className="btn-primary">
          <i className="fas fa-plus"></i> 新增知识库
        </Link>
      </div>

      {/* 操作栏 */}
      <div className="toolbar">
        <div className="search-wrapper">
          <input
            type="text"
            placeholder="搜索知识库..."
            value={searchKeyword}
            onChange={(e) => setSearchKeyword(e.target.value)}
            className="search-input"
          />
          {searchKeyword && (
            <button
              type="button"
              className="search-clear-btn"
              onClick={() => setSearchKeyword('')}
              aria-label="清空搜索"
              title="清空"
            >
              <i className="fas fa-times"></i>
            </button>
          )}
          <button className="search-btn">
            <i className="fas fa-search"></i>
          </button>
        </div>
        <FormSelect
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="toolbar-filter-select"
        >
          <option value="">全部状态</option>
          <option value="enabled">已启用</option>
          <option value="disabled">已禁用</option>
        </FormSelect>
      </div>

      {/* 知识库卡片网格 */}
      <div className="kb-grid">
        {getFilteredKnowledge().map(kb => (
          <div key={kb.id} className="kb-card">
            <div className="kb-card-header">
              <div className="kb-icon">
                <i className="fas fa-comments"></i>
              </div>
              <div className="kb-header-info">
                <h3 className="kb-name">{kb.name}</h3>
                <span className={`kb-status-badge ${kb.status === 'enabled' ? 'status-enabled' : 'status-disabled'}`}>
                  {kb.status === 'enabled' ? '已启用' : '已禁用'}
                </span>
              </div>
            </div>
            <div className="kb-card-body">
              <div className="kb-stats">
                <div className="kb-stat">
                  <span className="stat-icon">
                    <i className="fas fa-question-circle"></i>
                  </span>
                  <div className="stat-info">
                    <span className="stat-value">{kb.qaCount}</span>
                    <span className="stat-label">问答</span>
                  </div>
                </div>
                <div className="kb-stat">
                  <span className="stat-icon">
                    <i className="fas fa-clock"></i>
                  </span>
                  <div className="stat-info">
                    <span className="stat-value">{kb.updateTime}</span>
                    <span className="stat-label">更新时间</span>
                  </div>
                </div>
              </div>
            </div>
            <div className="kb-card-actions">
              <Link to={`/knowledge/qa/${kb.id}`} className="action-btn view-btn">
                <i className="fas fa-list-ul"></i> 查看问答
              </Link>
              <div className="action-group">
                {/* 管理员专属：启用/禁用切换按钮 */}
                {userRole === 'admin' && (
                  <button
                    onClick={() => handleToggleStatus(kb.id)}
                    className={`action-btn icon-btn toggle-btn ${kb.status === 'enabled' ? 'toggle-enabled' : 'toggle-disabled'}`}
                    title={kb.status === 'enabled' ? '点击禁用' : '点击启用'}
                  >
                    <i className={`fas fa-${kb.status === 'enabled' ? 'toggle-on' : 'toggle-off'}`}></i>
                  </button>
                )}
                <Link to={`/knowledge/edit/${kb.id}`} className="action-btn icon-btn">
                  <i className="fas fa-edit"></i>
                </Link>
                <button
                  onClick={() => handleDelete(kb.id)}
                  className="action-btn icon-btn delete-btn"
                >
                  <i className="fas fa-trash"></i>
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* 删除确认弹窗 */}
      {showDeleteModal && (
        <div className="modal-backdrop" onClick={() => setShowDeleteModal(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-title-row">
              <i className="fas fa-exclamation-triangle warning-icon"></i>
              <h3 className="modal-title">确认删除</h3>
            </div>
            <p className="modal-text">确定要删除该知识库吗？此操作不可恢复。</p>
            <div className="modal-buttons">
              <button
                className="btn-cancel"
                onClick={() => setShowDeleteModal(false)}
              >
                取消
              </button>
              <button className="btn-danger" onClick={confirmDelete}>
                确认删除
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
