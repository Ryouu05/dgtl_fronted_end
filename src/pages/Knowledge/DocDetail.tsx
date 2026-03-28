import { useState, useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { GetDocKnowledge, GetDocKnowledgeFileList, UploadDocKnowledgeFile, RemoveDocKnowledgeFile } from '@/api/knowledge';
import './DocDetail.scss';

interface DocFile {
  id: string;
  name: string;
  size: string;
  type: string;
  uploadTime: string;
  status: 'completed' | 'parsing';
}

interface DocKnowledge {
  id: string;
  name: string;
  docCount: number;
  status: 'enabled' | 'disabled';
  updateTime: string;
  description?: string;
  isSystem?: boolean;
}

export default function DocDetail() {
  const { id } = useParams<{ id: string }>();
  const [kb, setKb] = useState<DocKnowledge | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchKeyword, setSearchKeyword] = useState('');
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastType, setToastType] = useState<'success' | 'error' | 'info'>('success');

  // 从API获取知识库详情
  useEffect(() => {
    const fetchKbDetail = async () => {
      if (!id) return;

      setLoading(true);
      try {
        console.log('===== 获取文档知识库详情 =====');
        console.log('知识库ID:', id);
        console.log('知识库ID类型:', typeof id);

        const [kbRes, filesRes] = await Promise.all([
          GetDocKnowledge({ id }) as any,
          GetDocKnowledgeFileList({ id }) as any
        ]);

        console.log('知识库详情响应:', kbRes);
        console.log('知识库详情响应码:', kbRes?.code);
        console.log('知识库详情消息:', kbRes?.message);
        console.log('知识库详情结果:', kbRes?.result);

        console.log('文件列表响应:', filesRes);
        console.log('文件列表响应码:', filesRes?.code);
        console.log('文件列表消息:', filesRes?.message);
        console.log('文件列表结果:', filesRes?.result);

        console.log('知识库详情响应:', kbRes);
        console.log('文件列表响应:', filesRes);

        if (kbRes?.code === 200 && kbRes?.result) {
          const data = kbRes.result;
          const kbDetail: DocKnowledge = {
            id: data.id || data.Id || '',
            name: data.name || data.Name || '',
            docCount: data.FileCount || data.fileCount || 0,
            status: (data.Status === 1 || data.status === 1) ? 'enabled' : 'disabled',
            updateTime: data.CreateAt || data.createAt || data.updateTime || '-',
            description: data.description || data.Description || '',
            isSystem: data.isSystem === true || data.isSystem === 1
          };

          console.log('知识库详情:', kbDetail);
          setKb(kbDetail);
        } else {
          console.error('获取知识库详情失败:', kbRes?.message);
          console.error('完整响应:', kbRes);
          setKb(null); // 设置为null，触发"知识库不存在"提示
        }

        // 处理文件列表
        if (filesRes?.code === 200 && filesRes?.result) {
          let fileList = filesRes.result;
          // 如果result是数组，直接使用
          if (Array.isArray(fileList)) {
            // 是数组
          } else if (fileList.records && Array.isArray(fileList.records)) {
            fileList = fileList.records;
          } else if (fileList.list && Array.isArray(fileList.list)) {
            fileList = fileList.list;
          } else {
            fileList = [];
          }

          const formattedFiles = fileList.map((file: any) => ({
            id: file.id || file.Id || '',
            name: file.name || file.Name || file.originalName || '',
            size: file.size || file.Size || '0KB',
            type: file.type || file.Type || getFileTypeFromName(file.name || file.Name || ''),
            uploadTime: file.uploadTime || file.UploadTime || file.createTime || file.CreateTime || '-',
            status: file.status === 'parsing' ? 'parsing' : 'completed'
          }));
          setDocs(formattedFiles);
          console.log('文档列表:', formattedFiles);
        }
      } catch (error) {
        console.error('获取知识库详情异常:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchKbDetail();
  }, [id]);

  // 从文件名获取类型
  const getFileTypeFromName = (fileName: string): string => {
    const ext = fileName.split('.').pop()?.toLowerCase() || '';
    const typeMap: Record<string, string> = {
      'pdf': 'PDF',
      'doc': 'DOC',
      'docx': 'DOCX',
      'txt': 'TXT',
      'md': 'MD'
    };
    return typeMap[ext] || 'FILE';
  };

  // 文档列表
  const [docs, setDocs] = useState<DocFile[]>([]);

  // 删除确认弹窗
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteDocId, setDeleteDocId] = useState<string | null>(null);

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
  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || !id) return;

    const allowedTypes = ['.pdf', '.doc', '.docx', '.txt', '.md'];

    for (const file of Array.from(files)) {
      const ext = '.' + file.name.split('.').pop()?.toLowerCase();
      if (!allowedTypes.includes(ext)) {
        showToastMessage(`不支持的文件格式: ${file.name}`, 'error');
        continue;
      }

      if (file.size > 10 * 1024 * 1024) {
        showToastMessage(`文件超过10MB: ${file.name}`, 'error');
        continue;
      }

      try {
        // 创建FormData
        const formData = new FormData();
        formData.append('file', file);
        formData.append('knowledgeId', id);

        console.log('===== 开始上传文档 =====');
        console.log('文件名:', file.name);
        console.log('文件大小:', file.size);

        // 调用上传API
        const res = await UploadDocKnowledgeFile(formData, (progressEvent) => {
          if (progressEvent.lengthComputable) {
            const percentComplete = Math.round((progressEvent.loaded * 100) / progressEvent.total);
            console.log(`上传进度: ${percentComplete}%`);
          }
        }) as any;

        console.log('上传响应:', res);

        if (res?.code === 200) {
          showToastMessage(`${file.name} 上传成功`, 'success');

          // 重新加载文件列表
          const filesRes = await GetDocKnowledgeFileList({ id }) as any;
          if (filesRes?.code === 200 && filesRes?.result) {
            const fileList = Array.isArray(filesRes.result) ? filesRes.result : [];
            const formattedFiles = fileList.map((file: any) => ({
              id: file.id || file.Id || '',
              name: file.name || file.Name || file.originalName || '',
              size: file.size || file.Size || '0KB',
              type: file.type || file.Type || getFileTypeFromName(file.name || file.Name || ''),
              uploadTime: file.uploadTime || file.UploadTime || file.createTime || file.CreateTime || '-',
              status: file.status === 'parsing' ? 'parsing' : 'completed'
            }));
            setDocs(formattedFiles);
          }

          // 更新知识库详情
          const kbRes = await GetDocKnowledge({ id }) as any;
          if (kbRes?.code === 200 && kbRes?.result) {
            const data = kbRes.result;
            setKb(prev => prev ? { ...prev, docCount: data.FileCount || data.fileCount || 0 } : null);
          }
        } else {
          showToastMessage(`${file.name} 上传失败: ${res?.message || '未知错误'}`, 'error');
        }
      } catch (error: any) {
        console.error('上传文档异常:', error);
        showToastMessage(`${file.name} 上传失败: ${error.message || '网络错误'}`, 'error');
      }
    }

    e.target.value = '';
  };

  // 删除文档
  const handleDelete = (id: string) => {
    setDeleteDocId(id);
    setShowDeleteModal(true);
  };

  const confirmDelete = async () => {
    if (deleteDocId === null || !id) return;

    try {
      console.log('===== 删除文档 =====');
      console.log('文档ID:', deleteDocId);

      const res = await RemoveDocKnowledgeFile({ id, fileId: deleteDocId }) as any;
      console.log('删除响应:', res);

      if (res?.code === 200) {
        showToastMessage('文档删除成功', 'success');

        // 重新加载文件列表
        const filesRes = await GetDocKnowledgeFileList({ id }) as any;
        if (filesRes?.code === 200 && filesRes?.result) {
          const fileList = Array.isArray(filesRes.result) ? filesRes.result : [];
          const formattedFiles = fileList.map((file: any) => ({
            id: file.id || file.Id || '',
            name: file.name || file.Name || file.originalName || '',
            size: file.size || file.Size || '0KB',
            type: file.type || file.Type || getFileTypeFromName(file.name || file.Name || ''),
            uploadTime: file.uploadTime || file.UploadTime || file.createTime || file.CreateTime || '-',
            status: file.status === 'parsing' ? 'parsing' : 'completed'
          }));
          setDocs(formattedFiles);
        }

        // 更新知识库详情
        const kbRes = await GetDocKnowledge({ id }) as any;
        if (kbRes?.code === 200 && kbRes?.result) {
          const data = kbRes.result;
          setKb(prev => prev ? { ...prev, docCount: data.FileCount || data.fileCount || 0 } : null);
        }
      } else {
        showToastMessage(`删除失败: ${res?.message || '未知错误'}`, 'error');
      }
    } catch (error: any) {
      console.error('删除文档异常:', error);
      showToastMessage(`删除失败: ${error.message || '网络错误'}`, 'error');
    } finally {
      setShowDeleteModal(false);
      setDeleteDocId(null);
    }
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
