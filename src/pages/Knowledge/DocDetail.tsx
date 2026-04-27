import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import EmptyState from '@/components/EmptyState';
import { useToast } from '@/hooks/useToast';
import {
  deleteDocKnowledgeFile,
  fetchDocKnowledgeDetailViewData,
  subscribeDocKnowledgeUploadFinished,
  uploadDocKnowledgeFile,
} from '@/services/knowledge.service';
import type {
  DocKnowledgeDetailItem,
  DocKnowledgeFileItem,
} from '@/types/knowledge.types';
import { canManageResource } from '@/utils/resourcePermission';
import './DocDetail.scss';

type UploadTask = {
  id: string;
  name: string;
  progress: number;
  status: 'uploading' | 'success' | 'error';
  message?: string;
};

export default function DocDetail() {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const { show } = useToast();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [kb, setKb] = useState<DocKnowledgeDetailItem | null>(null);
  const [docs, setDocs] = useState<DocKnowledgeFileItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchKeyword, setSearchKeyword] = useState('');
  const [expandedFiles, setExpandedFiles] = useState<Set<string>>(new Set());
  const [selectedFileIds, setSelectedFileIds] = useState<Set<string>>(new Set());
  const [uploadTasks, setUploadTasks] = useState<UploadTask[]>([]);
  const [deleteFileId, setDeleteFileId] = useState<string | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showBatchDeleteModal, setShowBatchDeleteModal] = useState(false);

  const fromParam = searchParams.get('from') === 'mine' ? 'mine' : 'system';
  const backToList = `/knowledge/doc?from=${fromParam}`;

  const loadData = async (withLoading = false) => {
    if (!id) {
      setKb(null);
      setDocs([]);
      setLoading(false);
      return;
    }

    if (withLoading) {
      setLoading(true);
    }

    try {
      const data = await fetchDocKnowledgeDetailViewData(id);
      setKb(data.knowledge);
      setDocs(data.files);
    } catch (error) {
      console.error('获取文档知识库详情失败', error);
      setKb(null);
      setDocs([]);
    } finally {
      if (withLoading) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    void loadData(true);
  }, [id]);

  useEffect(() => (
    subscribeDocKnowledgeUploadFinished((kbId) => {
      if (kbId === id) {
        void loadData(false);
      }
    })
  ), [id]);

  const filteredDocs = useMemo(
    () => docs.filter((doc) => {
      if (!searchKeyword) {
        return true;
      }

      const keyword = searchKeyword.toLowerCase();
      return (
        doc.name.toLowerCase().includes(keyword) ||
        (doc.content || '').toLowerCase().includes(keyword)
      );
    }),
    [docs, searchKeyword],
  );

  const toggleFileExpand = (fileId: string) => {
    setExpandedFiles((prev) => {
      const next = new Set(prev);
      if (next.has(fileId)) {
        next.delete(fileId);
      } else {
        next.add(fileId);
      }
      return next;
    });
  };

  const expandAll = () => {
    setExpandedFiles(new Set(filteredDocs.map((doc) => doc.id)));
  };

  const collapseAll = () => {
    setExpandedFiles(new Set());
  };

  const canManageKnowledge = kb ? canManageResource(kb.userId) : false;
  const activeUploadCount = uploadTasks.filter((task) => task.status === 'uploading').length;
  const isAllSelected = filteredDocs.length > 0 && selectedFileIds.size === filteredDocs.length;

  const clearUploadTaskLater = (taskId: string) => {
    window.setTimeout(() => {
      setUploadTasks((prev) => prev.filter((task) => task.id !== taskId));
    }, 1500);
  };

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleFilesSelected = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = '';

    if (!id || files.length === 0) {
      return;
    }

    const nextTasks = files.map((file, index) => ({
      id: `${Date.now()}-${index}-${file.name}`,
      name: file.name,
      progress: 0,
      status: 'uploading' as const,
    }));

    setUploadTasks((prev) => [...nextTasks, ...prev]);
    show(`开始上传 ${files.length} 个文件，处理中可继续浏览页面`, { type: 'info' });

    await Promise.allSettled(
      files.map((file, index) => (
        uploadDocKnowledgeFile(id, file, (progressEvent) => {
          const total = progressEvent.total || file.size || 1;
          const progress = Math.min(100, Math.round((progressEvent.loaded / total) * 100));
          setUploadTasks((prev) => prev.map((task) => (
            task.id === nextTasks[index].id ? { ...task, progress } : task
          )));
        })
          .then(() => {
            setUploadTasks((prev) => prev.map((task) => (
              task.id === nextTasks[index].id
                ? { ...task, status: 'success', progress: 100, message: '上传完成' }
                : task
            )));
            clearUploadTaskLater(nextTasks[index].id);
          })
          .catch((error: unknown) => {
            const message = error instanceof Error ? error.message : '上传失败';
            setUploadTasks((prev) => prev.map((task) => (
              task.id === nextTasks[index].id
                ? { ...task, status: 'error', message }
                : task
            )));
          })
      )),
    );

    await loadData(false);
  };

  const handleSelectFile = (fileId: string) => {
    setSelectedFileIds((prev) => {
      const next = new Set(prev);
      if (next.has(fileId)) {
        next.delete(fileId);
      } else {
        next.add(fileId);
      }
      return next;
    });
  };

  const handleSelectAllFiles = () => {
    if (isAllSelected) {
      setSelectedFileIds(new Set());
      return;
    }
    setSelectedFileIds(new Set(filteredDocs.map((doc) => doc.id)));
  };

  const openDeleteFileModal = (fileId: string) => {
    setDeleteFileId(fileId);
    setShowDeleteModal(true);
  };

  const confirmDeleteFile = async () => {
    if (!deleteFileId) {
      return;
    }

    try {
      await deleteDocKnowledgeFile(deleteFileId);
      show('文档删除成功', { type: 'success' });
      setSelectedFileIds((prev) => {
        const next = new Set(prev);
        next.delete(deleteFileId);
        return next;
      });
      await loadData(false);
    } catch (error) {
      console.error('删除文档失败', error);
      show('删除文档失败，请重试', { type: 'error' });
    } finally {
      setShowDeleteModal(false);
      setDeleteFileId(null);
    }
  };

  const confirmBatchDeleteFiles = async () => {
    if (selectedFileIds.size === 0) {
      return;
    }

    try {
      await Promise.all(Array.from(selectedFileIds).map((fileId) => deleteDocKnowledgeFile(fileId)));
      show(`成功删除 ${selectedFileIds.size} 个文档`, { type: 'success' });
      setSelectedFileIds(new Set());
      await loadData(false);
    } catch (error) {
      console.error('批量删除文档失败', error);
      show('批量删除失败，请重试', { type: 'error' });
    } finally {
      setShowBatchDeleteModal(false);
    }
  };

  if (loading) {
    return (
      <div className="doc-detail-page">
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>加载中...</p>
        </div>
      </div>
    );
  }

  if (!kb) {
    return (
      <div className="doc-detail-page">
        <div className="page-header">
          <Link to={backToList} className="back-link">
            <i className="fas fa-arrow-left"></i>
            <span>返回</span>
          </Link>
          <div className="header-title-group">
            <h1 className="page-title">知识库不存在</h1>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="doc-detail-page">
      <div className="page-header">
        <div className="header-left">
          <Link to={backToList} className="back-link">
            <i className="fas fa-arrow-left"></i>
            <span>返回</span>
          </Link>
          <div className="header-title-group">
            <h1 className="page-title">{kb.name}</h1>
            <p className="page-subtitle">
              <span className="kb-type-badge">
                {kb.userId ? '用户文档' : '公共文档'}
              </span>
              <span className="doc-count">共 {docs.length} 个文件</span>
            </p>
          </div>
        </div>
        {canManageKnowledge && (
          <div className="header-actions">
            <button type="button" className="btn-primary" onClick={handleUploadClick}>
              <i className="fas fa-upload"></i> 上传文档
            </button>
          </div>
        )}
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.doc,.docx,.txt,.md"
          multiple
          className="hidden-input"
          onChange={handleFilesSelected}
        />
      </div>

      <div className="toolbar">
        <div className="search-wrapper">
          <input
            type="text"
            placeholder="搜索文件名或文件内容..."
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

        <div className="toolbar-actions">
          <button type="button" className="action-link" onClick={expandAll} title="展开全部">
            <i className="fas fa-expand-alt"></i> 展开全部
          </button>
          <button type="button" className="action-link" onClick={collapseAll} title="收起全部">
            <i className="fas fa-compress-alt"></i> 收起全部
          </button>
          {canManageKnowledge && filteredDocs.length > 0 && (
            <>
              <button type="button" className="action-link" onClick={handleSelectAllFiles} title="全选文档">
                <i className={`fas ${isAllSelected ? 'fa-check-square' : 'fa-square'}`}></i>
                {isAllSelected ? '取消全选' : '全选'}
              </button>
              <button
                type="button"
                className="action-link danger-link"
                onClick={() => setShowBatchDeleteModal(true)}
                disabled={selectedFileIds.size === 0}
                title="批量删除文档"
              >
                <i className="fas fa-trash"></i> 批量删除
              </button>
            </>
          )}
          <span className="result-count">
            {searchKeyword ? `找到 ${filteredDocs.length} 个文件` : `共 ${docs.length} 个文件`}
          </span>
          {activeUploadCount > 0 && (
            <span className="uploading-hint">后台上传中 {activeUploadCount}</span>
          )}
        </div>
      </div>

      {uploadTasks.length > 0 && (
        <div className="upload-task-list">
          {uploadTasks.map((task) => (
            <div key={task.id} className={`upload-task-item ${task.status}`}>
              <div className="upload-task-main">
                <span className="upload-task-name" title={task.name}>{task.name}</span>
                <span className="upload-task-text">
                  {task.status === 'uploading'
                    ? `上传中 ${task.progress}%`
                    : task.status === 'success'
                      ? '上传完成'
                      : task.message || '上传失败'}
                </span>
              </div>
              <div className="upload-task-progress">
                <div className="upload-task-progress-bar" style={{ width: `${task.progress}%` }}></div>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="chunk-list">
        {filteredDocs.length === 0 ? (
          <EmptyState
            icon="folder-open"
            text={searchKeyword ? '未找到匹配文件' : '暂无文件'}
          />
        ) : (
          filteredDocs.map((doc, index) => {
            const isExpanded = expandedFiles.has(doc.id);
            const hasContent = Boolean(doc.content && doc.content.trim());

            return (
              <div key={doc.id} className="chunk-item">
                <div
                  className={`chunk-header ${isExpanded ? 'expanded' : ''}`}
                  onClick={() => hasContent && toggleFileExpand(doc.id)}
                >
                  {canManageKnowledge && (
                    <label className="chunk-select" onClick={(event) => event.stopPropagation()}>
                      <input
                        type="checkbox"
                        checked={selectedFileIds.has(doc.id)}
                        onChange={() => handleSelectFile(doc.id)}
                      />
                    </label>
                  )}
                  <div className="chunk-number">{index + 1}</div>
                  <div className="chunk-info">
                    <div className="chunk-name">{doc.name}</div>
                    <div className="chunk-meta">
                      <span className="chunk-type-badge">{doc.type}</span>
                      <span>{doc.size}</span>
                      <span>{doc.uploadTime}</span>
                    </div>
                  </div>
                  <div className="chunk-status">
                    {doc.status === 'parsing' ? (
                      <span className="status-badge status-parsing">
                        <i className="fas fa-spinner fa-spin"></i> 解析中
                      </span>
                    ) : (
                      <span className="status-badge status-completed">已完成</span>
                    )}
                  </div>
                  {canManageKnowledge && (
                    <button
                      type="button"
                      className="doc-action-btn delete-btn"
                      title="删除文档"
                      onClick={(event) => {
                        event.stopPropagation();
                        openDeleteFileModal(doc.id);
                      }}
                    >
                      <i className="fas fa-trash"></i>
                    </button>
                  )}
                  {hasContent && (
                    <button
                      type="button"
                      className="expand-toggle-btn"
                      onClick={(event) => event.stopPropagation()}
                    >
                      <i className={`fas ${isExpanded ? 'fa-chevron-up' : 'fa-chevron-down'}`}></i>
                    </button>
                  )}
                </div>

                {hasContent && isExpanded && (
                  <div className="chunk-content">
                    <div className="chunk-content-text">{doc.content}</div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {showDeleteModal && (
        <div className="modal-backdrop" onClick={() => setShowDeleteModal(false)}>
          <div className="modal-box" onClick={(event) => event.stopPropagation()}>
            <div className="modal-title-row">
              <i className="fas fa-exclamation-triangle warning-icon"></i>
              <h3 className="modal-title">确认删除</h3>
            </div>
            <p className="modal-text">确认删除这个文档吗？此操作不可恢复。</p>
            <div className="modal-buttons">
              <button type="button" className="btn-cancel" onClick={() => setShowDeleteModal(false)}>
                取消
              </button>
              <button type="button" className="btn-danger" onClick={confirmDeleteFile}>
                确认删除
              </button>
            </div>
          </div>
        </div>
      )}

      {showBatchDeleteModal && (
        <div className="modal-backdrop" onClick={() => setShowBatchDeleteModal(false)}>
          <div className="modal-box" onClick={(event) => event.stopPropagation()}>
            <div className="modal-title-row">
              <i className="fas fa-exclamation-triangle warning-icon"></i>
              <h3 className="modal-title">批量删除确认</h3>
            </div>
            <p className="modal-text">
              确认删除选中的 <strong>{selectedFileIds.size}</strong> 个文档吗？此操作不可恢复。
            </p>
            <div className="modal-buttons">
              <button type="button" className="btn-cancel" onClick={() => setShowBatchDeleteModal(false)}>
                取消
              </button>
              <button type="button" className="btn-danger" onClick={confirmBatchDeleteFiles}>
                确认删除
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
