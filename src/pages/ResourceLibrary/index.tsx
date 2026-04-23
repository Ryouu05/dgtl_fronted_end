import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import EmptyState from '@/components/EmptyState';
import { fetchResourceLibraryOverviewViewData } from '@/services/resourceLibrary.service';
import type {
  ResourceLibraryOverviewItem,
  ResourceLibraryTab,
} from '@/types/resourceLibrary.types';
import { isAdmin } from '@/utils/auth';
import './index.scss';

export default function ResourceLibraryList() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = useMemo<ResourceLibraryTab>(() => {
    const fromParam = searchParams.get('from');
    return fromParam === 'mine' || fromParam === 'user' ? 'mine' : 'system';
  }, [searchParams]);
  const [currentTab, setCurrentTab] = useState<ResourceLibraryTab>(initialTab);
  const [resourceList, setResourceList] = useState<ResourceLibraryOverviewItem[]>(
    [],
  );
  const [loading, setLoading] = useState(false);
  const isAdminUser = isAdmin();

  const tabLabels = isAdminUser
    ? { system: '系统资源库', mine: '用户资源库' }
    : { system: '公共资源库', mine: '我的资源库' };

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

    const fetchResourceList = async () => {
      setLoading(true);
      try {
        const data = await fetchResourceLibraryOverviewViewData(currentTab);
        if (!mounted) {
          return;
        }

        setResourceList(data.items);
      } catch (error) {
        console.error('获取资源库列表失败:', error);
        if (mounted) {
          setResourceList([]);
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    fetchResourceList();

    return () => {
      mounted = false;
    };
  }, [currentTab]);

  const videoList = resourceList.filter((r) => r.type === 'video');
  const docList = resourceList.filter((r) => r.type === 'doc');
  const recentList = [...resourceList]
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .slice(0, 5);

  return (
    <div className="resource-library-page">
      <div className="page-header">
        <div className="header-title-group">
          <h1 className="page-title">资源库管理</h1>
          <p className="page-subtitle">管理视频资源和文档资源</p>
        </div>
        <Link to={`/resource-library/add?from=${currentTab}`} className="btn-primary">
          <i className="fas fa-plus"></i> 新增资源库
        </Link>
      </div>

      <div className="tab-container">
        <button className={`tab-button ${currentTab === 'system' ? 'active' : ''}`} onClick={() => setCurrentTab('system')}>
          {tabLabels.system}
        </button>
        <button className={`tab-button ${currentTab === 'mine' ? 'active' : ''}`} onClick={() => setCurrentTab('mine')}>
          {tabLabels.mine}
        </button>
      </div>

      <div className="resource-type-selector">
        <Link to={`/resource-library/video?from=${currentTab}`} className="resource-type-card">
          <div className="resource-type-icon video-type"><i className="fas fa-video"></i></div>
          <div className="resource-type-content">
            <h3 className="resource-type-title">视频资源</h3>
            <p className="resource-type-desc">管理视频资源库及视频文件</p>
          </div>
          <div className="resource-type-stats">
            <div className="stat-item"><span className="stat-label">资源库数量</span><span className="stat-value video-color">{videoList.length}</span></div>
            <div className="stat-item"><span className="stat-label">视频数量</span><span className="stat-value video-color">{videoList.reduce((sum, r) => sum + r.contentCount, 0)}</span></div>
          </div>
        </Link>

        <Link to={`/resource-library/doc?from=${currentTab}`} className="resource-type-card">
          <div className="resource-type-icon doc-type"><i className="fas fa-file-pdf"></i></div>
          <div className="resource-type-content">
            <h3 className="resource-type-title">文档资源</h3>
            <p className="resource-type-desc">管理文档资源库及文档文件</p>
          </div>
          <div className="resource-type-stats">
            <div className="stat-item"><span className="stat-label">资源库数量</span><span className="stat-value doc-color">{docList.length}</span></div>
            <div className="stat-item"><span className="stat-label">文档数量</span><span className="stat-value doc-color">{docList.reduce((sum, r) => sum + r.contentCount, 0)}</span></div>
          </div>
        </Link>
      </div>

      <div className="recent-updates">
        <div className="section-header"><h2 className="section-title">资源库</h2></div>

        {loading ? (
          <div className="loading-container"><div className="loading-spinner"></div><p>加载中...</p></div>
        ) : resourceList.length === 0 ? (
          <EmptyState icon="inbox" text="暂无资源库数据" />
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
                    <td><span className={`badge badge-${item.type}`}>{item.type === 'video' ? '视频' : '文档'}</span></td>
                    <td>{item.contentCount} {item.contentUnit}</td>
                    <td><span className={`status-badge ${item.status === 'enabled' ? 'status-enabled' : 'status-disabled'}`}>{item.status === 'enabled' ? '启用' : '禁用'}</span></td>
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
