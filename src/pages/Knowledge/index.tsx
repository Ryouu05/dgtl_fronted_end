import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import EmptyState from '@/components/EmptyState';
import { fetchKnowledgeOverviewViewData } from '@/services/knowledge.service';
import type {
  KnowledgeOverviewItem,
  KnowledgeTab,
} from '@/types/knowledge.types';
import { isAdmin } from '@/utils/auth';
import './Knowledge.scss';

export default function KnowledgeList() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = useMemo<KnowledgeTab>(() => {
    const from = searchParams.get('from');
    return from === 'mine' || from === 'user' ? 'mine' : 'system';
  }, [searchParams]);
  const [currentTab, setCurrentTab] = useState<KnowledgeTab>(initialTab);
  const [knowledgeList, setKnowledgeList] = useState<KnowledgeOverviewItem[]>([]);
  const [loading, setLoading] = useState(false);

  const tabLabels = isAdmin()
    ? { system: '系统知识库', mine: '用户知识库' }
    : { system: '公共知识库', mine: '我的知识库' };

  useEffect(() => {
    setCurrentTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    const nextFrom = currentTab === 'mine' ? 'mine' : 'system';
    if (searchParams.get('from') === nextFrom) {
      return;
    }

    const nextParams = new URLSearchParams(searchParams);
    nextParams.set('from', nextFrom);
    setSearchParams(nextParams, { replace: true });
  }, [currentTab, searchParams, setSearchParams]);

  useEffect(() => {
    let mounted = true;

    const fetchKnowledgeList = async () => {
      setLoading(true);
      try {
        const data = await fetchKnowledgeOverviewViewData(currentTab);
        if (!mounted) {
          return;
        }

        setKnowledgeList(data.items);
      } catch (error) {
        console.error('获取知识库列表失败:', error);
        if (mounted) {
          setKnowledgeList([]);
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    fetchKnowledgeList();

    return () => {
      mounted = false;
    };
  }, [currentTab]);

  const currentList = knowledgeList;
  const docList = currentList.filter((item) => item.type === 'doc');
  const qaList = currentList.filter((item) => item.type === 'qa');
  const docCount = docList.length;
  const qaCount = qaList.length;
  const docContentTotal = docList.reduce((sum, item) => sum + item.contentCount, 0);
  const qaContentTotal = qaList.reduce((sum, item) => sum + item.contentCount, 0);
  const recentList = [...currentList]
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .slice(0, 5);

  return (
    <div className="knowledge-page">
      <div className="page-header">
        <div className="header-title-group">
          <h1 className="page-title">知识库管理</h1>
          <p className="page-subtitle">管理文档知识库和问答知识库</p>
        </div>
        <Link to={`/knowledge/add?from=${currentTab}`} className="btn-primary">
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
            <p className="kb-type-desc">问答对话管理，支持批量导入</p>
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

      <div className="recent-updates">
        <div className="section-header">
          <h2 className="section-title">知识库</h2>
        </div>

        {loading ? (
          <div className="loading-container">
            <div className="loading-spinner"></div>
            <p>加载中...</p>
          </div>
        ) : currentList.length === 0 ? (
          <EmptyState icon="inbox" text="暂无知识库数据" />
        ) : (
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
                {recentList.map((item) => (
                  <tr key={item.id}>
                    <td>{item.name}</td>
                    <td>
                      <span className={`badge badge-${item.type}`}>
                        {item.type === 'doc' ? '文档' : '问答'}
                      </span>
                    </td>
                    <td>
                      {item.contentCount} {item.contentUnit}
                    </td>
                    <td>
                      <span
                        className={`status-badge ${
                          item.status === 'enabled'
                            ? 'status-enabled'
                            : 'status-disabled'
                        }`}
                      >
                        {item.status === 'enabled' ? '启用' : '禁用'}
                      </span>
                    </td>
                    <td>{item.updateTime}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
