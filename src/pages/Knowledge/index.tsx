import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { GetDocKnowledgeList, GetQAKnowledgeList } from '@/api/knowledge';
import EmptyState from '@/components/EmptyState';
import './Knowledge.scss';

interface KnowledgeItem {
  id: string;
  name: string;
  type: 'doc' | 'qa';
  contentCount: number;
  contentUnit: string;
  status: 'enabled' | 'disabled';
  updateTime: string;
  userId?: string | null;
}

const formatDateTime = (raw: unknown): string => {
  if (raw === null || raw === undefined || raw === '') {
    return '-';
  }
  const num = Number(raw);
  if (!Number.isNaN(num) && num > 0) {
    return new Date(num).toLocaleString('zh-CN');
  }
  if (typeof raw === 'string') {
    return raw;
  }
  return '-';
};

export default function KnowledgeList() {
  const [currentTab, setCurrentTab] = useState<'system' | 'mine'>('system');
  const [knowledgeList, setKnowledgeList] = useState<KnowledgeItem[]>([]);
  const [loading, setLoading] = useState(false);

  // 获取用户角色
  const userRole = localStorage.getItem('userRole') || 'user';

  // 根据角色确定标签名称
  const tabLabels = userRole === 'admin'
    ? { system: '系统知识库', mine: '用户知识库' }
    : { system: '公共知识库', mine: '我的知识库' };

  // 加载知识库列表
  useEffect(() => {
    const fetchKnowledgeList = async () => {
      setLoading(true);
      try {
        console.log('===== 获取知识库列表 =====');
        console.log('当前标签:', currentTab);

        // 同时获取文档知识库和问答知识库
        const [docRes, qaRes] = await Promise.all([
          GetDocKnowledgeList({ tab: currentTab }) as any,
          GetQAKnowledgeList({ tab: currentTab }) as any
        ]);

        console.log('文档知识库响应:', docRes);
        console.log('问答知识库响应:', qaRes);

        const mergedList: KnowledgeItem[] = [];

        // 处理文档知识库
        if (docRes?.code === 200) {
          let records = docRes?.result?.records || docRes?.result?.list || docRes?.result || [];
          if (!Array.isArray(records)) {
            records = [];
          }

          const docItems = records.map((item: any) => {
            const id = item.Id || item.id || item.baseEntity?.id || '';
            const name = item.Name || item.name || item.baseEntity?.name || '';
            const updateTimeRaw =
              item.UpdateAt ||
              item.updateAt ||
              item.UpdateTime ||
              item.updateTime ||
              item.CreateAt ||
              item.createAt ||
              item.CreateTime ||
              item.createTime ||
              item.baseEntity?.updateAt ||
              item.baseEntity?.updateTime ||
              item.baseEntity?.createAt ||
              item.baseEntity?.createTime;
            const userId = item.UserId || item.userId || null;

            return {
              id,
              name,
              type: 'doc' as const,
              contentCount: item.FileCount || item.fileCount || 0,
              contentUnit: '份文档',
              status: (item.Status === 1 || item.status === 1) ? 'enabled' : 'disabled',
              updateTime: formatDateTime(updateTimeRaw),
              userId
            };
          });

          mergedList.push(...docItems);
        }

        // 处理问答知识库
        if (qaRes?.code === 200) {
          let records = qaRes?.result?.records || qaRes?.result?.list || qaRes?.result || [];
          if (!Array.isArray(records)) {
            records = [];
          }

          const qaItems = records.map((item: any) => {
            const id = item.Id || item.id || item.baseEntity?.id || '';
            const name = item.Name || item.name || item.baseEntity?.name || '';
            const updateTimeRaw =
              item.UpdateAt ||
              item.updateAt ||
              item.UpdateTime ||
              item.updateTime ||
              item.CreateAt ||
              item.createAt ||
              item.CreateTime ||
              item.createTime ||
              item.baseEntity?.updateAt ||
              item.baseEntity?.updateTime ||
              item.baseEntity?.createAt ||
              item.baseEntity?.createTime;
            const userId = item.UserId || item.userId || null;
            const qaCount = item.QaCount ?? item.qaCount ?? item.ItemCount ?? item.itemCount ?? 0;

            return {
              id,
              name,
              type: 'qa' as const,
              contentCount: Number(qaCount) || 0,
              contentUnit: '条问答',
              status: (item.Status === 1 || item.status === 1) ? 'enabled' : 'disabled',
              updateTime: formatDateTime(updateTimeRaw),
              userId
            };
          });

          mergedList.push(...qaItems);
        }

        console.log('合并后的知识库列表:', mergedList);
        setKnowledgeList(mergedList);
      } catch (error) {
        console.error('获取知识库列表失败:', error);
        setKnowledgeList([]);
      } finally {
        setLoading(false);
      }
    };

    fetchKnowledgeList();
  }, [currentTab]);

  // 根据当前tab筛选：system显示userId为空的公共资源，mine显示userId非空的用户资源
  const currentList = knowledgeList.filter((item) => {
    if (currentTab === 'system') {
      return !item.userId;
    } else {
      return !!item.userId;
    }
  });

  // 按类型统计
  const docList = currentList.filter(k => k.type === 'doc');
  const qaList = currentList.filter(k => k.type === 'qa');
  const docCount = docList.length;
  const qaCount = qaList.length;
  const docContentTotal = docList.reduce((sum, k) => sum + k.contentCount, 0);
  const qaContentTotal = qaList.reduce((sum, k) => sum + k.contentCount, 0);

  // 最近更新（按时间倒序取前5条）
  const recentList = [...currentList]
    .sort((a, b) => (new Date(b.updateTime).getTime() || 0) - (new Date(a.updateTime).getTime() || 0))
    .slice(0, 5);

  return (
    <div className="knowledge-page">
      {/* 页面标题 */}
      <div className="page-header">
        <div className="header-title-group">
          <h1 className="page-title">知识库管理</h1>
          <p className="page-subtitle">管理文档知识库和问答知识库</p>
        </div>
        <Link to="/knowledge/add" className="btn-primary">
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
        )}
      </div>
    </div>
  );
}
