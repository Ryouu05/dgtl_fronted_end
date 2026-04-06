import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import EmptyState from '@/components/EmptyState';
import { useToast } from '@/hooks/useToast';
import {
  deleteDocKnowledgeFile,
  fetchDocKnowledgeDetailViewData,
  uploadDocKnowledgeFile,
} from '@/services/knowledge.service';
import type {
  DocKnowledgeDetailItem,
  DocKnowledgeFileItem,
} from '@/types/knowledge.types';
import { canManageResource } from '@/utils/resourcePermission';
import './DocDetail.scss';

export default function DocDetail() {
  const { id } = useParams<{ id: string }>();
  const { show } = useToast();
  const [kb, setKb] = useState<DocKnowledgeDetailItem | null>(null);
  const [docs, setDocs] = useState<DocKnowledgeFileItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchKeyword, setSearchKeyword] = useState('');
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteDocId, setDeleteDocId] = useState<string | null>(null);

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
      console.error('获取文档知识库详情失败:', error);
      setKb(null);
      setDocs([]);
    } finally {
      if (withLoading) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    loadData(true);
  }, [id]);

  const filteredDocs = docs.filter((doc) => {
    if (!searchKeyword) {
      return true;
    }

    return doc.name.toLowerCase().includes(searchKeyword.toLowerCase());
  });

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || !id) {
      return;
    }

    const allowedTypes = ['.pdf', '.doc', '.docx', '.txt', '.md'];
    let shouldRefresh = false;

    for (const file of Array.from(files)) {
      const extension = `.${file.name.split('.').pop()?.toLowerCase() || ''}`;

      if (!allowedTypes.includes(extension)) {
        show(`不支持的文件格式: ${file.name}`, { type: 'error' });
        continue;
      }

      if (file.size > 10 * 1024 * 1024) {
        show(`文件超过10MB: ${file.name}`, { type: 'error' });
        continue;
      }

      try {
        await uploadDocKnowledgeFile(id, file, (progressEvent) => {
          if (progressEvent.lengthComputable) {
            const percentComplete = Math.round(
              (progressEvent.loaded * 100) / progressEvent.total,
            );
            console.log(`上传进度: ${percentComplete}%`);
          }
        });

        shouldRefresh = true;
        show(`${file.name} 上传成功`, { type: 'success' });
      } catch (error: any) {
        console.error('上传文档失败:', error);
        show(`${file.name} 上传失败: ${error.message || '网络错误'}`, {
          type: 'error',
        });
      }
    }

    if (shouldRefresh) {
      await loadData();
    }

    e.target.value = '';
  };

  const handleDelete = (docId: string) => {
    setDeleteDocId(docId);
    setShowDeleteModal(true);
  };

  const confirmDelete = async () => {
    if (!deleteDocId) {
      return;
    }

    try {
      await deleteDocKnowledgeFile(deleteDocId);
      show('文档删除成功', { type: 'success' });
      await loadData();
    } catch (error: any) {
      console.error('删除文档失败:', error);
      show(`删除失败: ${error.message || '网络错误'}`, { type: 'error' });
    } finally {
      setShowDeleteModal(false);
      setDeleteDocId(null);
    }
  };

  const getFileIcon = (type: string) => {
    switch (type) {
      case 'PDF':
        return 'fa-file-pdf';
      case 'DOC':
      case 'DOCX':
        return 'fa-file-word';
      case 'TXT':
        return 'fa-file-alt';
      case 'MD':
        return 'fa-file-code';
      default:
        return 'fa-file';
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
          <Link to="/knowledge/doc" className="back-link">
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

  const canManageKnowledge = canManageResource(kb.userId);

  return (
    <div className="doc-detail-page">
      <div className="page-header">
        <div className="header-left">
          <Link to="/knowledge/doc" className="back-link">
            <i className="fas fa-arrow-left"></i>
            <span>返回</span>
          </Link>
          <div className="header-title-group">
            <h1 className="page-title">{kb.name}</h1>
            <p className="page-subtitle">
              <span className="kb-type-badge">
                {kb.userId ? '用户文档' : '公共文档'}
              </span>
              <span className="doc-count">共 {docs.length} 份文档</span>
            </p>
          </div>
        </div>
        {canManageKnowledge && (
          <label className="btn-primary">
            <i className="fas fa-upload"></i> 上传文档
            <input
              type="file"
              accept=".pdf,.doc,.docx,.txt,.md"
              multiple
              onChange={handleUpload}
              className="hidden-input"
            />
          </label>
        )}
      </div>

      <div className="toolbar">
        <div className="search-wrapper">
          <input
            type="text"
            placeholder="搜索文档..."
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
        <span className="result-count">
          {searchKeyword ? `找到 ${filteredDocs.length} 份` : `共 ${docs.length} 份`}
        </span>
      </div>

      <div className="doc-list">
        {filteredDocs.length === 0 ? (
          <EmptyState
            icon="folder-open"
            text={searchKeyword ? '未找到匹配的文档' : '暂无文档'}
          />
        ) : (
          filteredDocs.map((doc) => (
            <div key={doc.id} className="doc-item">
              <div className="doc-icon-wrapper">
                <i className={`fas ${getFileIcon(doc.type)} doc-icon`}></i>
              </div>
              <div className="doc-info">
                <div className="doc-name">{doc.name}</div>
                <div className="doc-meta">
                  <span className="doc-type-badge">{doc.type}</span>
                  <span>{doc.size}</span>
                  <span>{doc.uploadTime}</span>
                </div>
              </div>
              <div className="doc-status">
                {doc.status === 'parsing' ? (
                  <span className="status-badge status-parsing">
                    <i className="fas fa-spinner fa-spin"></i> 解析中
                  </span>
                ) : (
                  <span className="status-badge status-completed">已解析</span>
                )}
              </div>
              {canManageKnowledge && (
                <div className="doc-actions">
                  <button
                    className="action-btn delete-btn"
                    onClick={() => handleDelete(doc.id)}
                    title="删除"
                  >
                    <i className="fas fa-trash"></i>
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {showDeleteModal && (
        <div className="modal-backdrop" onClick={() => setShowDeleteModal(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-title-row">
              <i className="fas fa-exclamation-triangle warning-icon"></i>
              <h3 className="modal-title">确认删除</h3>
            </div>
            <p className="modal-text">确定要删除该文档吗？此操作不可恢复。</p>
            <div className="modal-buttons">
              <button className="btn-cancel" onClick={() => setShowDeleteModal(false)}>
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
