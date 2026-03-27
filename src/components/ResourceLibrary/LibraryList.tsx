/**
 * 资源库列表组件
 * 用于视频资源库和文档资源库的列表展示（表格模式）
 * 参考 src/pages/User/index.tsx 的表格模式
 */

import { useState, useCallback, useEffect } from 'react';
import { Link } from 'react-router-dom';
import FormSelect from '@/components/FormSelect';
import Confirm from '@/components/Confirm';
import type {
  BaseLibrary,
  LibraryListParams,
  LibraryListResponse
} from '@/types/resourceLibrary';
import {
  LibraryType,
  LibrarySource,
  LibraryStatus
} from '@/types/resourceLibrary';
import {
  GetLibraryList,
  ToggleLibraryStatus,
  DeleteLibrary
} from '@/api/resourceLibrary';
import './LibraryList.scss';

interface LibraryListProps {
  libraryType: LibraryType;
  isAdmin: boolean;
  onManage: (library: BaseLibrary) => void;
  onEdit: (library: BaseLibrary) => void;
}

export default function LibraryList({
  libraryType,
  isAdmin,
  onManage,
  onEdit
}: LibraryListProps) {
  const [searchKeyword, setSearchKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [currentTab, setCurrentTab] = useState<LibrarySource>(
    isAdmin ? LibrarySource.SYSTEM : LibrarySource.SYSTEM
  );
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize] = useState(10);
  const [total, setTotal] = useState(0);
  const [libraries, setLibraries] = useState<BaseLibrary[]>([]);
  const [loading, setLoading] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteLibraryId, setDeleteLibraryId] = useState<string | null>(null);

  // 获取资源库列表
  const fetchLibraries = useCallback(async () => {
    setLoading(true);
    try {
      const params: LibraryListParams = {
        page: currentPage,
        pageSize,
        keyword: searchKeyword || undefined,
        status: statusFilter ? Number(statusFilter) as LibraryStatus : undefined,
        source: currentTab
      };

      const res = await GetLibraryList(params, libraryType, isAdmin);
      if (res?.code === 200 && res?.result) {
        setLibraries(res.result.records);
        setTotal(res.result.total);
      }
    } catch (error) {
      console.error('获取资源库列表失败:', error);
    } finally {
      setLoading(false);
    }
  }, [currentPage, pageSize, searchKeyword, statusFilter, currentTab, libraryType, isAdmin]);

  // 初始加载和依赖变化时重新加载
  useEffect(() => {
    fetchLibraries();
  }, [fetchLibraries]);

  // 删除资源库
  const handleDelete = (id: string) => {
    setDeleteLibraryId(id);
    setShowDeleteModal(true);
  };

  const confirmDelete = async () => {
    if (!deleteLibraryId) return;
    try {
      await DeleteLibrary({ id: deleteLibraryId });
      fetchLibraries();
    } catch (error) {
      console.error('删除失败:', error);
    }
    setShowDeleteModal(false);
    setDeleteLibraryId(null);
  };

  // 切换状态
  const toggleStatus = async (library: BaseLibrary) => {
    try {
      const newStatus = library.status === LibraryStatus.ENABLED
        ? LibraryStatus.DISABLED
        : LibraryStatus.ENABLED;
      await ToggleLibraryStatus({ id: library.id, status: newStatus });
      fetchLibraries();
    } catch (error) {
      console.error('切换状态失败:', error);
    }
  };

  // 格式化时间
  const formatTime = (ts: number) => {
    if (!ts) return '-';
    return new Date(ts).toLocaleString('zh-CN');
  };

  // 格式化文件大小
  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  // 标签配置
  const tabConfig = isAdmin
    ? [
        { value: LibrarySource.SYSTEM, label: '系统资源库' },
        { value: LibrarySource.USER, label: '用户资源库' }
      ]
    : [
        { value: LibrarySource.SYSTEM, label: '公共资源库' },
        { value: LibrarySource.USER, label: '我的资源库' }
      ];

  const totalPages = Math.ceil(total / pageSize);

  return (
    <div className="library-list-page">
      {/* 页面标题 */}
      <div className="page-header">
        <div className="header-title-group">
          <h1 className="page-title">
            {libraryType === LibraryType.VIDEO ? '视频' : '文档'}资源库
          </h1>
          <p className="page-subtitle">
            管理{libraryType === LibraryType.VIDEO ? '视频' : '文档'}类资源
          </p>
        </div>
        <div className="header-actions">
          <Link to={`/${libraryType}-library/add`} className="btn-primary">
            <i className="fas fa-plus"></i> 添加资源库
          </Link>
        </div>
      </div>

      {/* 标签切换 */}
      <div className="tab-container">
        {tabConfig.map(tab => (
          <button
            key={tab.value}
            className={`tab-button ${currentTab === tab.value ? 'active' : ''}`}
            onClick={() => {
              setCurrentTab(tab.value);
              setCurrentPage(1);
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* 操作栏 */}
      <div className="toolbar">
        <div className="search-wrapper">
          <input
            type="text"
            placeholder={`搜索资源库名称、${libraryType === LibraryType.VIDEO ? '视频' : '文档'}名称${isAdmin ? '、用户名' : ''}...`}
            value={searchKeyword}
            onChange={(e) => {
              setSearchKeyword(e.target.value);
              setCurrentPage(1);
            }}
            className="search-input"
          />
          {searchKeyword && (
            <button
              type="button"
              className="search-clear-btn"
              onClick={() => {
                setSearchKeyword('');
                setCurrentPage(1);
              }}
              aria-label="清空搜索"
              title="清空"
            >
              <i className="fas fa-times"></i>
            </button>
          )}
          <button className="search-btn" onClick={() => setCurrentPage(1)}>
            <i className="fas fa-search"></i>
          </button>
        </div>
        <FormSelect
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setCurrentPage(1);
          }}
          className="toolbar-filter-select"
        >
          <option value="">全部状态</option>
          <option value="1">已启用</option>
          <option value="2">已禁用</option>
        </FormSelect>
      </div>

      {/* 资源库列表 */}
      <div className="table-container">
        {loading ? (
          <div style={{ textAlign: 'center', padding: '40px', color: 'rgba(255,255,255,0.4)' }}>
            <i className="fas fa-spinner fa-spin"></i> 加载中...
          </div>
        ) : (
          <table className="library-table">
            <thead>
              <tr>
                <th>预览图</th>
                <th>资源库名称</th>
                <th>文件数量</th>
                {isAdmin && <th>用户名</th>}
                {!isAdmin && <th>来源</th>}
                <th>状态</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {libraries.map(library => (
                <tr key={library.id}>
                  <td>
                    <div className="preview-cell">
                      {library.previewUrl ? (
                        <img src={library.previewUrl} alt={library.name} />
                      ) : (
                        <div className="preview-placeholder">
                          <i className={`fas fa-${libraryType === LibraryType.VIDEO ? 'video' : 'file-pdf'}`}></i>
                        </div>
                      )}
                    </div>
                  </td>
                  <td>
                    <div className="name-cell">
                      <div className="library-name">{library.name}</div>
                      {library.description && (
                        <div className="library-description">{library.description}</div>
                      )}
                    </div>
                  </td>
                  <td>
                    <span className="file-count">{library.fileCount}</span>
                  </td>
                  {isAdmin && (
                    <td>
                      {library.userName || (
                        <span className="system-badge">系统</span>
                      )}
                    </td>
                  )}
                  {!isAdmin && (
                    <td>
                      {library.isSystem ? (
                        <span className="system-badge">系统</span>
                      ) : (
                        <span className="user-badge">我的</span>
                      )}
                    </td>
                  )}
                  <td>
                    <span
                      className={`status-badge ${
                        library.status === LibraryStatus.ENABLED ? 'status-enabled' : 'status-disabled'
                      }`}
                    >
                      {library.status === LibraryStatus.ENABLED ? '已启用' : '已禁用'}
                    </span>
                  </td>
                  <td>
                    <div className="action-group">
                      <button
                        className="action-btn view-btn"
                        onClick={() => onManage(library)}
                        title={`管理${libraryType === LibraryType.VIDEO ? '视频' : '文档'}`}
                      >
                        <i className="fas fa-folder-open"></i>
                      </button>
                      <button
                        className="action-btn edit-btn"
                        onClick={() => onEdit(library)}
                        title="编辑"
                        disabled={library.isSystem && !isAdmin}
                      >
                        <i className="fas fa-edit"></i>
                      </button>
                      {isAdmin && (
                        <button
                          className={`action-btn toggle-btn ${
                            library.status === LibraryStatus.ENABLED ? 'toggle-disabled' : 'toggle-enabled'
                          }`}
                          onClick={() => toggleStatus(library)}
                          title={library.status === LibraryStatus.ENABLED ? '禁用' : '启用'}
                        >
                          <i className={`fas fa-${library.status === LibraryStatus.ENABLED ? 'ban' : 'check'}`}></i>
                        </button>
                      )}
                      <button
                        className="action-btn delete-btn"
                        onClick={() => handleDelete(library.id)}
                        title="删除"
                        disabled={library.isSystem && !isAdmin}
                      >
                        <i className="fas fa-trash"></i>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {/* 空状态 */}
        {!loading && libraries.length === 0 && (
          <div className="empty-state">
            <div className="empty-icon">
              <i className={`fas fa-${libraryType === LibraryType.VIDEO ? 'video' : 'file-pdf'}`}></i>
            </div>
            <p className="empty-text">
              {searchKeyword || statusFilter
                ? '没有找到匹配的资源库'
                : '暂无资源库，点击上方按钮添加'}
            </p>
          </div>
        )}

        {/* 分页 */}
        {!loading && libraries.length > 0 && (
          <div className="pagination">
            <div className="pagination-info">
              共 <span className="count-number">{total}</span> 条记录
            </div>
            <div className="pagination-controls">
              <button
                className="page-btn"
                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
              >
                <i className="fas fa-chevron-left"></i>
              </button>
              <span className="page-info">{currentPage} / {totalPages || 1}</span>
              <button
                className="page-btn"
                onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                disabled={currentPage >= totalPages}
              >
                <i className="fas fa-chevron-right"></i>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 删除确认弹窗 */}
      <Confirm
        open={showDeleteModal}
        title="确认删除"
        description="确定要删除该资源库吗？此操作不可恢复。"
        cancelText="取消"
        confirmText="确认删除"
        variant="danger"
        onCancel={() => {
          setShowDeleteModal(false);
          setDeleteLibraryId(null);
        }}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
