import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { GetLibraryList } from '@/api/resourceLibrary';
import { LibraryType, LibrarySource, type BaseLibrary } from '@/types/resourceLibrary';
import './index.scss';

interface ResourceItem extends BaseLibrary {
  type: 'video' | 'doc';
}

export default function ResourceLibraryList() {
  const [currentTab, setCurrentTab] = useState<'system' | 'mine'>('system');
  const [resourceList, setResourceList] = useState<ResourceItem[]>([]);
  const [loading, setLoading] = useState(false);

  // 获取用户角色
  const userRole = localStorage.getItem('userRole') || 'user';
  const isAdmin = userRole === '0' || userRole === 'admin';

  // 根据角色确定标签名称
  const tabLabels = isAdmin
    ? { system: '系统资源库', mine: '用户资源库' }
    : { system: '公共资源库', mine: '我的资源库' };

  // 加载资源库列表
  useEffect(() => {
    const fetchResourceList = async () => {
      setLoading(true);
      try {
        console.log('===== 获取资源库列表 =====');
        console.log('当前标签:', currentTab);

        const source = currentTab === 'system' ? LibrarySource.SYSTEM : LibrarySource.USER;

        // 同时获取视频和文档资源库
        const [videoRes, docRes] = await Promise.all([
          GetLibraryList({ source, page: 1, pageSize: 100 }, LibraryType.VIDEO, isAdmin),
          GetLibraryList({ source, page: 1, pageSize: 100 }, LibraryType.DOC, isAdmin)
        ]);

        console.log('视频资源库响应:', videoRes);
        console.log('文档资源库响应:', docRes);

        const mergedList: ResourceItem[] = [];

        // 处理视频资源库
        if (videoRes?.code === 200) {
          const videoItems = videoRes.result.records.map((item: BaseLibrary) => ({
            ...item,
            type: 'video' as const
          }));
          mergedList.push(...videoItems);
        }

        // 处理文档资源库
        if (docRes?.code === 200) {
          const docItems = docRes.result.records.map((item: BaseLibrary) => ({
            ...item,
            type: 'doc' as const
          }));
          mergedList.push(...docItems);
        }

        console.log('合并后的资源库列表:', mergedList);
        setResourceList(mergedList);
      } catch (error) {
        console.error('获取资源库列表失败:', error);
        setResourceList([]);
      } finally {
        setLoading(false);
      }
    };

    fetchResourceList();
  }, [currentTab, isAdmin]);

  // 按类型统计
  const videoList = resourceList.filter(r => r.type === 'video');
  const docList = resourceList.filter(r => r.type === 'doc');
  const videoCount = videoList.length;
  const docCount = docList.length;
  const videoFileTotal = videoList.reduce((sum, r) => sum + r.fileCount, 0);
  const docFileTotal = docList.reduce((sum, r) => sum + r.fileCount, 0);

  // 最近更新（按时间倒序取前5条）
  const recentList = [...resourceList]
    .sort((a, b) => b.updateTime - a.updateTime)
    .slice(0, 5);

  return (
    <div className="resource-library-page">
      {/* 页面标题 */}
      <div className="page-header">
        <div className="header-title-group">
          <h1 className="page-title">资源库管理</h1>
          <p className="page-subtitle">管理视频资源和文档资源</p>
        </div>
        <Link to="/resource-library/add" className="btn-primary">
          <i className="fas fa-plus"></i> 新增资源库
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

      {/* 资源库类型选择 */}
      <div className="resource-type-selector">
        <Link to={`/resource-library/video?from=${currentTab}`} className="resource-type-card">
          <div className="resource-type-icon video-type">
            <i className="fas fa-video"></i>
          </div>
          <div className="resource-type-content">
            <h3 className="resource-type-title">视频资源</h3>
            <p className="resource-type-desc">管理视频资源库及视频文件</p>
          </div>
          <div className="resource-type-stats">
            <div className="stat-item">
              <span className="stat-label">资源库数量</span>
              <span className="stat-value video-color">{videoCount}</span>
            </div>
            <div className="stat-item">
              <span className="stat-label">视频数量</span>
              <span className="stat-value video-color">{videoFileTotal}</span>
            </div>
          </div>
        </Link>

        <Link to={`/resource-library/doc?from=${currentTab}`} className="resource-type-card">
          <div className="resource-type-icon doc-type">
            <i className="fas fa-file-pdf"></i>
          </div>
          <div className="resource-type-content">
            <h3 className="resource-type-title">文档资源</h3>
            <p className="resource-type-desc">管理文档资源库及文档文件</p>
          </div>
          <div className="resource-type-stats">
            <div className="stat-item">
              <span className="stat-label">资源库数量</span>
              <span className="stat-value doc-color">{docCount}</span>
            </div>
            <div className="stat-item">
              <span className="stat-label">文档数量</span>
              <span className="stat-value doc-color">{docFileTotal}</span>
            </div>
          </div>
        </Link>
      </div>

      {/* 资源库列表 */}
      <div className="recent-updates">
        <div className="section-header">
          <h2 className="section-title">资源库（下方需要显示全部的list）</h2>
        </div>

        {loading ? (
          <div className="loading-container">
            <div className="loading-spinner"></div>
            <p>加载中...</p>
          </div>
        ) : resourceList.length === 0 ? (
          <div className="empty-state">
            <i className="fas fa-inbox"></i>
            <p>暂无资源库数据</p>
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>名称</th>
                  <th>类型</th>
                  <th>文件数量</th>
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
                        {item.type === 'video' ? '视频' : '文档'}
                      </span>
                    </td>
                    <td>{item.fileCount} 个文件</td>
                    <td>
                      <span className={`status-badge ${item.status === 1 ? 'status-enabled' : 'status-disabled'}`}>
                        {item.status === 1 ? '启用' : '禁用'}
                      </span>
                    </td>
                    <td>{new Date(item.updateTime).toLocaleString('zh-CN')}</td>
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
