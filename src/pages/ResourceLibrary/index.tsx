import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import EmptyState from '@/components/EmptyState';
import { GetLibraryList } from '@/api/resourceLibrary';
import { LibrarySource, LibraryType, type BaseLibrary } from '@/types/resourceLibrary';
import { isAdmin } from '@/utils/auth';
import './index.scss';

interface ResourceItem extends BaseLibrary {
  type: 'video' | 'doc';
  contentCount: number;
  contentUnit: string;
  updateTimeDisplay: string;
  updateTimeValue: number;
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

const normalizeLibraryItem = (item: any, type: 'video' | 'doc'): ResourceItem => {
  const id = item?.Id || item?.id || item?.baseEntity?.id || '';
  const name = item?.Name || item?.name || item?.baseEntity?.name || '';
  const fileCount = Number(item?.FileCount ?? item?.fileCount ?? 0) || 0;
  const status = Number(item?.Status ?? item?.status ?? 2) || 2;
  const updateTimeRaw =
    item?.UpdateAt ||
    item?.updateAt ||
    item?.UpdateTime ||
    item?.updateTime ||
    item?.CreateAt ||
    item?.createAt ||
    item?.CreateTime ||
    item?.createTime ||
    item?.baseEntity?.updateAt ||
    item?.baseEntity?.updateTime ||
    item?.baseEntity?.createAt ||
    item?.baseEntity?.createTime;

  const updateTimeNum = Number(updateTimeRaw);
  const updateTimeValue = Number.isNaN(updateTimeNum) ? 0 : updateTimeNum;

  return {
    ...item,
    id,
    name,
    type,
    fileCount,
    status,
    updateTime: updateTimeValue,
    contentCount: fileCount,
    contentUnit: type === 'video' ? '个视频' : '份文档',
    updateTimeDisplay: formatDateTime(updateTimeRaw),
  } as ResourceItem;
};

export default function ResourceLibraryList() {
  const [currentTab, setCurrentTab] = useState<'system' | 'mine'>('system');
  const [resourceList, setResourceList] = useState<ResourceItem[]>([]);
  const [loading, setLoading] = useState(false);

  const tabLabels = isAdmin()
    ? { system: '系统资源库', mine: '用户资源库' }
    : { system: '公共资源库', mine: '我的资源库' };

  useEffect(() => {
    const fetchResourceList = async () => {
      setLoading(true);
      try {
        const source = currentTab === 'system' ? LibrarySource.SYSTEM : LibrarySource.USER;
        const [videoRes, docRes] = await Promise.all([
          GetLibraryList({ source, page: 1, pageSize: 100 }, LibraryType.VIDEO, isAdmin) as any,
          GetLibraryList({ source, page: 1, pageSize: 100 }, LibraryType.DOC, isAdmin) as any
        ]);

        const mergedList: ResourceItem[] = [];
        if (videoRes?.code === 200) {
          mergedList.push(...(videoRes?.result?.records || []).map((item: any) => normalizeLibraryItem(item, 'video')));
        }
        if (docRes?.code === 200) {
          mergedList.push(...(docRes?.result?.records || []).map((item: any) => normalizeLibraryItem(item, 'doc')));
        }
        setResourceList(mergedList);
      } catch (error) {
        console.error('fetch resource list failed', error);
        setResourceList([]);
      } finally {
        setLoading(false);
      }
    };
    fetchResourceList();
  }, [currentTab]);

  const videoList = resourceList.filter((r) => r.type === 'video');
  const docList = resourceList.filter((r) => r.type === 'doc');
  const recentList = [...resourceList].sort((a, b) => (b.updateTimeValue || 0) - (a.updateTimeValue || 0)).slice(0, 5);

  return (
    <div className="resource-library-page">
      <div className="page-header">
        <div className="header-title-group">
          <h1 className="page-title">资源库管理</h1>
          <p className="page-subtitle">管理视频资源和文档资源</p>
        </div>
        <Link to="/resource-library/add" className="btn-primary">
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
            <div className="stat-item"><span className="stat-label">视频数量</span><span className="stat-value video-color">{videoList.reduce((sum, r) => sum + (r.fileCount || 0), 0)}</span></div>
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
            <div className="stat-item"><span className="stat-label">文档数量</span><span className="stat-value doc-color">{docList.reduce((sum, r) => sum + (r.fileCount || 0), 0)}</span></div>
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
                    <td><span className={`status-badge ${item.status === 1 ? 'status-enabled' : 'status-disabled'}`}>{item.status === 1 ? '启用' : '禁用'}</span></td>
                    <td>{item.updateTimeDisplay}</td>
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
