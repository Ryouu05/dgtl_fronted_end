import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import FormSelect from '@/components/FormSelect';
import {
  deleteDocKnowledge,
  fetchDocKnowledgeListViewData,
  toggleDocKnowledgeEnabled,
} from '@/services/knowledge.service';
import type {
  DocKnowledgeListItem,
  KnowledgeTab,
} from '@/types/knowledge.types';
import { isAdmin } from '@/utils/auth';
import { canManageResource } from '@/utils/resourcePermission';
import './Doc.scss';

const parseTab = (value: string | null): KnowledgeTab => {
  return value === 'mine' ? 'mine' : 'system';
};

export default function DocKnowledge() {
  const [searchParams] = useSearchParams();
  const [currentTab, setCurrentTab] = useState<KnowledgeTab>(
    parseTab(searchParams.get('from')),
  );
  const [searchKeyword, setSearchKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteKbId, setDeleteKbId] = useState<string | null>(null);
  const [knowledgeList, setKnowledgeList] = useState<DocKnowledgeListItem[]>([]);

  const tabLabels = isAdmin()
    ? { system: '系统知识库', mine: '用户知识库' }
    : { system: '公共知识库', mine: '我的知识库' };

  const pageTitle = isAdmin()
    ? '文档知识库管理'
    : currentTab === 'system'
      ? '公共文档知识库'
      : '我的文档知识库';
  const pageSubtitle = isAdmin()
    ? '管理系统和用户创建的文档知识库'
    : currentTab === 'system'
      ? '管理公共文档知识库'
      : '管理我的文档知识库';

  const fetchKnowledgeList = async () => {
    try {
      const data = await fetchDocKnowledgeListViewData(currentTab);
      setKnowledgeList(data.items);
    } catch (error) {
      console.error('获取文档知识库列表失败:', error);
      setKnowledgeList([]);
    }
  };

  useEffect(() => {
    fetchKnowledgeList();
  }, [currentTab]);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        fetchKnowledgeList();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [currentTab]);

  const getFilteredKnowledge = (): DocKnowledgeListItem[] => {
    return knowledgeList.filter((kb) => {
      const matchKeyword =
        !searchKeyword || kb.name.toLowerCase().includes(searchKeyword.toLowerCase());
      const matchStatus = !statusFilter || kb.status === statusFilter;
      return matchKeyword && matchStatus;
    });
  };

  const handleDelete = (id: string) => {
    setDeleteKbId(id);
    setShowDeleteModal(true);
  };

  const confirmDelete = async () => {
    if (!deleteKbId) {
      return;
    }

    try {
      await deleteDocKnowledge(deleteKbId);
      await fetchKnowledgeList();
    } catch (error) {
      console.error('删除文档知识库失败:', error);
    } finally {
      setShowDeleteModal(false);
      setDeleteKbId(null);
    }
  };

  const handleToggleStatus = async (kb: DocKnowledgeListItem) => {
    try {
      await toggleDocKnowledgeEnabled(kb.id, kb.statusCode);
      await fetchKnowledgeList();
    } catch (error) {
      console.error('切换文档知识库状态失败:', error);
    }
  };

  return (
    <div className="doc-kb-page">
      <div className="page-header">
        <div className="header-left">
          <Link to="/knowledge" className="back-link">
            <i className="fas fa-arrow-left"></i>
            <span>返回</span>
          </Link>
          <div className="header-title-group">
            <h1 className="page-title">{pageTitle}</h1>
            <p className="page-subtitle">{pageSubtitle}</p>
          </div>
        </div>
        <Link
          to={`/knowledge/add?type=doc&from=${currentTab}`}
          className="btn-primary"
        >
          <i className="fas fa-plus"></i> 新增知识库
        </Link>
      </div>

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

      <div className="kb-grid">
        {getFilteredKnowledge().map((kb) => {
          const canManageKnowledge = canManageResource(kb.userId);

          return (
            <div key={kb.id} className="kb-card">
              <div className="kb-card-header">
                <div className="kb-icon">
                  <i className="fas fa-file-alt"></i>
                </div>
                <div className="kb-header-info">
                  <h3 className="kb-name">{kb.name}</h3>
                  <span
                    className={`kb-status-badge ${
                      kb.status === 'enabled'
                        ? 'status-enabled'
                        : 'status-disabled'
                    }`}
                  >
                    {kb.status === 'enabled' ? '已启用' : '已禁用'}
                  </span>
                </div>
              </div>
              <div className="kb-card-body">
                <div className="kb-stats">
                  <div className="kb-stat">
                    <span className="stat-icon">
                      <i className="fas fa-file"></i>
                    </span>
                    <div className="stat-info">
                      <span className="stat-value">{kb.docCount}</span>
                      <span className="stat-label">文档</span>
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
                <Link to={`/knowledge/doc/${kb.id}`} className="action-btn view-btn">
                  <i className="fas fa-folder-open"></i> 查看文档
                </Link>
                <div className="action-group">
                  {isAdmin() && (
                    <button
                      onClick={() => handleToggleStatus(kb)}
                      className={`action-btn icon-btn toggle-btn ${
                        kb.status === 'enabled'
                          ? 'toggle-enabled'
                          : 'toggle-disabled'
                      }`}
                      title={kb.status === 'enabled' ? '点击禁用' : '点击启用'}
                    >
                      <i
                        className={`fas fa-${
                          kb.status === 'enabled' ? 'toggle-on' : 'toggle-off'
                        }`}
                      ></i>
                    </button>
                  )}
                  {canManageKnowledge && (
                    <button
                      onClick={() => handleDelete(kb.id)}
                      className="action-btn icon-btn delete-btn"
                    >
                      <i className="fas fa-trash"></i>
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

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
