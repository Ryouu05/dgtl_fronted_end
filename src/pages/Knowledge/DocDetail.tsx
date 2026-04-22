import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import EmptyState from '@/components/EmptyState';
import {
  fetchDocKnowledgeDetailViewData,
} from '@/services/knowledge.service';
import type {
  DocKnowledgeDetailItem,
  DocKnowledgeFileItem,
} from '@/types/knowledge.types';
import './DocDetail.scss';

export default function DocDetail() {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const [kb, setKb] = useState<DocKnowledgeDetailItem | null>(null);
  const [docs, setDocs] = useState<DocKnowledgeFileItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchKeyword, setSearchKeyword] = useState('');
  const [expandedChunks, setExpandedChunks] = useState<Set<string>>(new Set());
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
    loadData(true);
  }, [id]);

  const filteredDocs = docs.filter((doc) => {
    if (!searchKeyword) {
      return true;
    }

    const contentLower = (doc.content || '').toLowerCase();
    return (
      doc.name.toLowerCase().includes(searchKeyword.toLowerCase()) ||
      contentLower.includes(searchKeyword.toLowerCase())
    );
  });

  const toggleChunkExpand = (chunkId: string) => {
    setExpandedChunks((prev) => {
      const next = new Set(prev);
      if (next.has(chunkId)) {
        next.delete(chunkId);
      } else {
        next.add(chunkId);
      }
      return next;
    });
  };

  const expandAll = () => {
    setExpandedChunks(new Set(filteredDocs.map((doc) => doc.id)));
  };

  const collapseAll = () => {
    setExpandedChunks(new Set());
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
              <span className="doc-count">共 {docs.length} 条分块</span>
            </p>
          </div>
        </div>
      </div>

      <div className="toolbar">
        <div className="search-wrapper">
          <input
            type="text"
            placeholder="搜索文档内容..."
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
        <div className="toolbar-actions">
          <button
            type="button"
            className="action-link"
            onClick={expandAll}
            title="展开所有"
          >
            <i className="fas fa-expand-alt"></i> 展开所有
          </button>
          <button
            type="button"
            className="action-link"
            onClick={collapseAll}
            title="收起所有"
          >
            <i className="fas fa-compress-alt"></i> 收起所有
          </button>
          <span className="result-count">
            {searchKeyword ? `找到 ${filteredDocs.length} 条` : `共 ${docs.length} 条`}
          </span>
        </div>
      </div>

      <div className="chunk-list">
        {filteredDocs.length === 0 ? (
          <EmptyState
            icon="folder-open"
            text={searchKeyword ? '未找到匹配内容' : '暂无文档'}
          />
        ) : (
          filteredDocs.map((doc, index) => {
            const isExpanded = expandedChunks.has(doc.id);
            const hasContent = doc.content && doc.content.trim().length > 0;

            return (
              <div key={doc.id} className="chunk-item">
                <div
                  className={`chunk-header ${isExpanded ? 'expanded' : ''}`}
                  onClick={() => hasContent && toggleChunkExpand(doc.id)}
                >
                  <div className="chunk-number">{index + 1}</div>
                  <div className="chunk-info">
                    <div className="chunk-name">{doc.name}</div>
                    <div className="chunk-meta">
                      <span className="chunk-type-badge">{doc.type}</span>
                      <span>{doc.size}</span>
                      <span>{doc.uploadTime}</span>
                      {doc.tokenCount !== undefined && doc.tokenCount > 0 && (
                        <span>{doc.tokenCount} tokens</span>
                      )}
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
                  {hasContent && (
                    <button className="expand-toggle-btn">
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
    </div>
  );
}
