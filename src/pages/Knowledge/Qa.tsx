import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import FormSelect from '@/components/FormSelect';
import EmptyState from '@/components/EmptyState';
import { useToast } from '@/hooks/useToast';
import {
  deleteQaKnowledge,
  fetchQaKnowledgeListViewData,
  toggleQaKnowledgeEnabled,
} from '@/services/knowledge.service';
import type {
  KnowledgeTab,
  QaKnowledgeListItem,
} from '@/types/knowledge.types';
import { isAdmin } from '@/utils/auth';
import { canManageResource } from '@/utils/resourcePermission';
import './Qa.scss';

const parseTab = (value: string | null): KnowledgeTab => {
  return value === 'mine' ? 'mine' : 'system';
};

export default function QaKnowledge() {
  const navigate = useNavigate();
  const { show } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const [currentTab, setCurrentTab] = useState<KnowledgeTab>(
    parseTab(searchParams.get('from')),
  );
  const [searchKeyword, setSearchKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteKbId, setDeleteKbId] = useState<string | null>(null);
  const [knowledgeList, setKnowledgeList] = useState<QaKnowledgeListItem[]>([]);
  const [loading, setLoading] = useState(false);
  const backToOverview = `/knowledge?from=${currentTab}`;

  const tabLabels = isAdmin()
    ? { system: '系统知识库', mine: '用户知识库' }
    : { system: '公共知识库', mine: '我的知识库' };

  const pageTitle = isAdmin()
    ? '问答知识库管理'
    : currentTab === 'system'
      ? '公共问答知识库'
      : '我的问答知识库';
  const pageSubtitle = isAdmin()
    ? '管理系统和用户创建的问答知识库'
    : currentTab === 'system'
      ? '查看公共问答知识库'
      : '管理我的问答知识库';

  const fetchKnowledgeList = async () => {
    setLoading(true);
    try {
      const data = await fetchQaKnowledgeListViewData(currentTab);
      setKnowledgeList(data.items);
    } catch (error) {
      console.error('获取问答知识库列表失败', error);
      setKnowledgeList([]);
      show('获取问答知识库列表失败', { type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchKnowledgeList();
  }, [currentTab]);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void fetchKnowledgeList();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [currentTab]);

  const filteredKnowledge = useMemo(() => knowledgeList.filter((kb) => {
    const matchKeyword =
      !searchKeyword || kb.name.toLowerCase().includes(searchKeyword.toLowerCase());
    const matchStatus = !statusFilter || kb.status === statusFilter;
    return matchKeyword && matchStatus;
  }), [knowledgeList, searchKeyword, statusFilter]);

  const handleDelete = (id: string) => {
    setDeleteKbId(id);
    setShowDeleteModal(true);
  };

  const handleEdit = (kb: QaKnowledgeListItem) => {
    navigate(`/knowledge/edit/${kb.id}?from=${currentTab}&type=qa`);
  };

  const confirmDelete = async () => {
    if (!deleteKbId) {
      return;
    }

    try {
      await deleteQaKnowledge(deleteKbId);
      show('知识库删除成功', { type: 'success' });
      await fetchKnowledgeList();
    } catch (error) {
      console.error('删除问答知识库失败', error);
      show('删除失败，请重试', { type: 'error' });
    } finally {
      setShowDeleteModal(false);
      setDeleteKbId(null);
    }
  };

  const handleToggleStatus = async (kb: QaKnowledgeListItem) => {
    try {
      await toggleQaKnowledgeEnabled(kb.id, kb.statusCode);
      await fetchKnowledgeList();
    } catch (error) {
      console.error('切换问答知识库状态失败', error);
      show('切换状态失败，请重试', { type: 'error' });
    }
  };

  return (
    <div className="qa-kb-page">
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
          to={`/knowledge/add?type=qa&from=${currentTab}`}
          className="btn-primary"
        >
          <i className="fas fa-plus"></i> 新建知识库
        </Link>
      </div>

      <div className="tab-container">
        <button
          className={`tab-button ${currentTab === 'system' ? 'active' : ''}`}
          onClick={() => {
            setSearchParams({ from: 'system' });
            setCurrentTab('system');
          }}
        >
          {tabLabels.system}
        </button>
        <button
          className={`tab-button ${currentTab === 'mine' ? 'active' : ''}`}
          onClick={() => {
            setSearchParams({ from: 'mine' });
            setCurrentTab('mine');
          }}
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

      {loading ? (
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>加载中...</p>
        </div>
      ) : filteredKnowledge.length === 0 ? (
        <EmptyState
          icon="comments"
          text={searchKeyword || statusFilter ? '未找到匹配的问答知识库' : '暂无问答知识库'}
          hint={searchKeyword || statusFilter ? '' : '点击上方“新建知识库”按钮创建第一个问答知识库'}
        />
      ) : (
        <div className="kb-list">
          <div className="kb-list-header">
            <span className="col-name">知识库名称</span>
            <span className="col-count">问答数</span>
            <span className="col-time">更新时间</span>
            <span className="col-status">状态</span>
            <span className="col-actions">操作</span>
          </div>

          {filteredKnowledge.map((kb) => {
            const canManageKnowledge = canManageResource(kb.userId);

            return (
              <div key={kb.id} className="kb-list-row">
                <div className="kb-primary col-name">
                  <div className="kb-icon">
                    <i className="fas fa-comments"></i>
                  </div>
                  <div className="kb-name-block">
                    <h3 className="kb-name" title={kb.name}>
                      {kb.name}
                    </h3>
                    <p className="kb-desc" title={kb.description || ''}>
                      {kb.description || '暂无描述'}
                    </p>
                  </div>
                </div>

                <div className="kb-data col-count">{kb.qaCount}</div>
                <div className="kb-data col-time">{kb.updateTime}</div>

                <div className="col-status">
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

                <div className="kb-list-actions col-actions">
                  <Link
                    to={`/knowledge/qa/${kb.id}?from=${currentTab}`}
                    className="action-btn view-btn"
                  >
                    <i className="fas fa-list-ul"></i> 查看问答
                  </Link>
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
                    <>
                      <button
                        type="button"
                        onClick={() => handleEdit(kb)}
                        className="action-btn icon-btn"
                        title="编辑知识库"
                      >
                        <i className="fas fa-edit"></i>
                      </button>
                      <button
                        onClick={() => handleDelete(kb.id)}
                        className="action-btn icon-btn delete-btn"
                        title="删除知识库"
                      >
                        <i className="fas fa-trash"></i>
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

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
