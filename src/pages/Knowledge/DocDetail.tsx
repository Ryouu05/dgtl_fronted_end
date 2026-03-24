import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import './DocDetail.scss';

interface DocFile {
  id: number;
  name: string;
  size: string;
  type: string;
  uploadTime: string;
  status: 'completed' | 'parsing';
}

interface DocKnowledge {
  id: number;
  name: string;
  docCount: number;
  status: 'enabled' | 'disabled';
  updateTime: string;
}

// 模拟知识库数据（暂时复制，后续改用接口获取）
const docKnowledgeList: DocKnowledge[] = [
  { id: 5, name: '产品介绍知识库', docCount: 8, status: 'enabled', updateTime: '2026-03-15' },
  { id: 6, name: '公司政策知识库', docCount: 12, status: 'disabled', updateTime: '2026-03-10' },
  { id: 7, name: '技术文档知识库', docCount: 24, status: 'enabled', updateTime: '2026-03-08' },
  { id: 8, name: '培训资料知识库', docCount: 16, status: 'enabled', updateTime: '2026-03-05' },
];

export default function DocDetail() {
  const { id } = useParams<{ id: string }>();
  const kb = docKnowledgeList.find(k => k.id === Number(id));

  const [searchKeyword, setSearchKeyword] = useState('');
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastType, setToastType] = useState<'success' | 'error' | 'info'>('success');

  // 模拟文档列表
  const [docs, setDocs] = useState<DocFile[]>([
    { id: 1, name: '产品功能说明书.pdf', size: '2.4MB', type: 'PDF', uploadTime: '2026-03-15', status: 'completed' },
    { id: 2, name: '使用手册V2.0.docx', size: '1.8MB', type: 'DOCX', uploadTime: '2026-03-14', status: 'completed' },
    { id: 3, name: '常见问题汇总.txt', size: '156KB', type: 'TXT', uploadTime: '2026-03-12', status: 'completed' },
    { id: 4, name: '技术架构文档.md', size: '89KB', type: 'MD', uploadTime: '2026-03-10', status: 'completed' },
    { id: 5, name: '更新日志.pdf', size: '520KB', type: 'PDF', uploadTime: '2026-03-08', status: 'parsing' },
  ]);

  // 删除确认弹窗
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteDocId, setDeleteDocId] = useState<number | null>(null);

  const showToastMessage = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToastMessage(message);
    setToastType(type);
    setShowToast(true);
    setTimeout(() => setShowToast(false), 3000);
  };

  const filteredDocs = docs.filter(doc => {
    if (!searchKeyword) return true;
    return doc.name.toLowerCase().includes(searchKeyword.toLowerCase());
  });

  // 上传文档
  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    const allowedTypes = ['.pdf', '.doc', '.docx', '.txt', '.md'];

    Array.from(files).forEach(file => {
      const ext = '.' + file.name.split('.').pop()?.toLowerCase();
      if (!allowedTypes.includes(ext)) {
        showToastMessage(`不支持的文件格式: ${file.name}`, 'error');
        return;
      }

      if (file.size > 10 * 1024 * 1024) {
        showToastMessage(`文件超过10MB: ${file.name}`, 'error');
        return;
      }

      const formatSize = (bytes: number): string => {
        if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)}KB`;
        return `${(bytes / (1024 * 1024)).toFixed(1)}MB`;
      };

      const newDoc: DocFile = {
        id: Date.now() + Math.random(),
        name: file.name,
        size: formatSize(file.size),
        type: ext.replace('.', '').toUpperCase(),
        uploadTime: new Date().toISOString().split('T')[0],
        status: 'parsing',
      };

      setDocs(prev => [...prev, newDoc]);
      showToastMessage(`${file.name} 上传成功`, 'success');
    });

    e.target.value = '';
  };

  // 删除文档
  const handleDelete = (id: number) => {
    setDeleteDocId(id);
    setShowDeleteModal(true);
  };

  const confirmDelete = () => {
    if (deleteDocId !== null) {
      setDocs(prev => prev.filter(d => d.id !== deleteDocId));
      showToastMessage('文档删除成功', 'success');
    }
    setShowDeleteModal(false);
    setDeleteDocId(null);
  };

  // 文件类型图标
  const getFileIcon = (type: string) => {
    switch (type) {
      case 'PDF': return 'fa-file-pdf';
      case 'DOC':
      case 'DOCX': return 'fa-file-word';
      case 'TXT': return 'fa-file-alt';
      case 'MD': return 'fa-file-code';
      default: return 'fa-file';
    }
  };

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

  return (
    <div className="doc-detail-page">
      {/* Toast */}
      {showToast && (
        <div className={`toast toast-${toastType}`}>{toastMessage}</div>
      )}

      {/* 页面标题 */}
      <div className="page-header">
        <div className="header-left">
          <Link to="/knowledge/doc" className="back-link">
            <i className="fas fa-arrow-left"></i>
            <span>返回</span>
          </Link>
          <div className="header-title-group">
            <h1 className="page-title">{kb.name}</h1>
            <p className="page-subtitle">共 {docs.length} 份文档 · 更新于 {kb.updateTime}</p>
          </div>
        </div>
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
      </div>

      {/* 搜索栏 */}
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

      {/* 文档列表 */}
      <div className="doc-list">
        {filteredDocs.length === 0 ? (
          <div className="empty-state">
            <i className="fas fa-folder-open empty-icon"></i>
            <p className="empty-text">{searchKeyword ? '未找到匹配的文档' : '暂无文档'}</p>
          </div>
        ) : (
          filteredDocs.map(doc => (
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
              <div className="doc-actions">
                <button
                  className="action-btn delete-btn"
                  onClick={() => handleDelete(doc.id)}
                  title="删除"
                >
                  <i className="fas fa-trash"></i>
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* 删除确认弹窗 */}
      {showDeleteModal && (
        <div className="modal-backdrop" onClick={() => setShowDeleteModal(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-title-row">
              <i className="fas fa-exclamation-triangle warning-icon"></i>
              <h3 className="modal-title">确认删除</h3>
            </div>
            <p className="modal-text">确定要删除该文档吗？此操作不可恢复。</p>
            <div className="modal-buttons">
              <button className="btn-cancel" onClick={() => setShowDeleteModal(false)}>取消</button>
              <button className="btn-danger" onClick={confirmDelete}>确认删除</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
