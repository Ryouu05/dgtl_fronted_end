import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import EmptyState from '@/components/EmptyState';
import FormSelect from '@/components/FormSelect';
import { useToast } from '@/hooks/useToast';
import {
  deleteDocKnowledge,
  fetchDocKnowledgeListViewData,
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

const tabLabels = (admin: boolean) => {
  return admin
    ? { system: '系统知识库', mine: '用户知识库' }
    : { system: '公共知识库', mine: '我的知识库' };
};

export default function DocKnowledge() {
  const [searchParams] = useSearchParams();
  const { show } = useToast();
  const admin = isAdmin();

  const [currentTab, setCurrentTab] = useState<KnowledgeTab>(
    parseTab(searchParams.get('from')),
  );
  const [searchKeyword, setSearchKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [knowledgeList, setKnowledgeList] = useState<DocKnowledgeListItem[]>([]);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteKbId, setDeleteKbId] = useState<string | null>(null);

  const labels = tabLabels(admin);
  const backToOverview = `/knowledge?from=${currentTab}`;
  const pageTitle = admin
    ? '文档知识库管理'
    : currentTab === 'system'
      ? '公共文档知识库'
      : '我的文档知识库';
  const pageSubtitle = admin
    ? '管理系统和用户创建的文档知识库'
    : currentTab === 'system'
      ? '查看公共文档知识库'
      : '管理我的文档知识库';

  const fetchKnowledgeList = async (withLoading = true) => {
    if (withLoading) {
      setLoading(true);
    }

    try {
      const data = await fetchDocKnowledgeListViewData(currentTab);
      setKnowledgeList(data.items);
    } catch (error) {
      console.error('获取文档知识库列表失败:', error);
      setKnowledgeList([]);
      show('获取文档知识库列表失败', { type: 'error' });
    } finally {
      if (withLoading) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    void fetchKnowledgeList(true);
  }, [currentTab]);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void fetchKnowledgeList(false);
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [currentTab]);

  const filteredKnowledge = knowledgeList.filter((kb) => {
    const matchKeyword =
      !searchKeyword || kb.name.toLowerCase().includes(searchKeyword.toLowerCase());
    const matchStatus = !statusFilter || kb.status === statusFilter;
    return matchKeyword && matchStatus;
  });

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
      show('知识库删除成功', { type: 'success' });
      await fetchKnowledgeList(false);
    } catch (error) {
      console.error('删除文档知识库失败:', error);
      show('删除文档知识库失败', { type: 'error' });
    } finally {
      setShowDeleteModal(false);
      setDeleteKbId(null);
    }
  };

  return (
    <div className="doc-kb-page">
      <div className="page-header">
        <div className="header-left">
          <Link to={backToOverview} className="back-link">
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
          <i className="fas fa-plus"></i> 新建知识库
        </Link>
      </div>

      <div className="tab-container">
        <button
          className={`tab-button ${currentTab === 'system' ? 'active' : ''}`}
          onClick={() => setCurrentTab('system')}
        >
          {labels.system}
        </button>
        <button
          className={`tab-button ${currentTab === 'mine' ? 'active' : ''}`}
          onClick={() => setCurrentTab('mine')}
        >
          {labels.mine}
        </button>
      </div>

      <div className="toolbar">
        <div className="search-wrapper">
          <input
            type="text"
            placeholder="搜索知识库..."
            value={searchKeyword}
            onChange={(event) => setSearchKeyword(event.target.value)}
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
          onChange={(event) => setStatusFilter(event.target.value)}
          className="toolbar-filter-select"
        >
          <option value="">全部状态</option>
          <option value="enabled">已启用</option>
          <option value="disabled">已禁用</option>
        </FormSelect>
      </div>

      {loading ? (
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>加载中...</p>
        </div>
      ) : filteredKnowledge.length === 0 ? (
        <EmptyState
          icon="file-alt"
          text={searchKeyword || statusFilter ? '未找到匹配的文档知识库' : '暂无文档知识库'}
          hint={
            searchKeyword || statusFilter
              ? ''
              : '点击上方“新建知识库”按钮创建第一个文档知识库'
          }
        />
      ) : (
        <div className="kb-grid">
          {filteredKnowledge.map((kb) => {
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
                        kb.status === 'enabled' ? 'status-enabled' : 'status-disabled'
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
                        <span className="stat-label">文档数</span>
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
                  <Link
                    to={`/knowledge/doc/${kb.id}?from=${currentTab}`}
                    className="action-btn view-btn"
                  >
                    <i className="fas fa-folder-open"></i> 查看文档
                  </Link>
                  {canManageKnowledge && (
                    <div className="action-group">
                      <button
                        type="button"
                        onClick={() => handleDelete(kb.id)}
                        className="action-btn icon-btn delete-btn"
                        title="删除知识库"
                      >
                        <i className="fas fa-trash"></i>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showDeleteModal && (
        <div className="modal-backdrop" onClick={() => setShowDeleteModal(false)}>
          <div className="modal-box" onClick={(event) => event.stopPropagation()}>
            <div className="modal-title-row">
              <i className="fas fa-exclamation-triangle warning-icon"></i>
              <h3 className="modal-title">确认删除</h3>
            </div>
            <p className="modal-text">确认删除该知识库吗？此操作不可恢复。</p>
            <div className="modal-buttons">
              <button
                type="button"
                className="btn-cancel"
                onClick={() => setShowDeleteModal(false)}
              >
                取消
              </button>
              <button type="button" className="btn-danger" onClick={confirmDelete}>
                确认删除
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
