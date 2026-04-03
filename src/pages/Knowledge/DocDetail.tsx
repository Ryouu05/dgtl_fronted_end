import { useState, useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { GetDocKnowledge, GetDocKnowledgeFileList, UploadDocKnowledgeFile, RemoveDocKnowledgeFile } from '@/api/knowledge';
import { useToast } from '@/hooks/useToast';
import EmptyState from '@/components/EmptyState';
import { canManageResource } from '@/utils/resourcePermission';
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
  userId?: string | null;
}

export default function DocDetail() {
  const { id } = useParams<{ id: string }>();
  const { show } = useToast();
  const [kb, setKb] = useState<DocKnowledge | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchKeyword, setSearchKeyword] = useState('');

  const normalizeFileList = (result: any): any[] => {
    if (Array.isArray(result)) {
      return result;
    }
    if (Array.isArray(result?.records)) {
      return result.records;
    }
    if (Array.isArray(result?.list)) {
      return result.list;
    }
    return [];
  };

  const normalizeFileStatus = (status: any): 'completed' | 'parsing' => {
    if (status === 'parsing' || status === 'completed') {
      return status;
    }
    if (status === 0 || status === '0') {
      return 'parsing';
    }
    return 'completed';
  };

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
          GetDocKnowledgeFileList({ kbId: id }) as any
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
            userId: data.UserId || data.userId || null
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
          const fileList = normalizeFileList(filesRes.result);

          const formattedFiles = fileList.map((file: any) => {
            const fileSize = file.fileSize || file.FileSize || 0;
            const fileName = file.fileName || file.FileName || file.name || file.Name || file.originalName || '';
            return {
              id: file.id || file.Id || '',
              name: fileName,
              size: formatFileSize(fileSize),
              type: file.fileType || file.FileType || file.type || file.Type || getFileTypeFromName(fileName),
              uploadTime: file.uploadTime || file.UploadTime || file.createTime || file.CreateTime || '-',
              status: normalizeFileStatus(file.status ?? file.Status)
            };
          });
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

  // 格式化文件大小
  const formatFileSize = (size: number | string): string => {
    const bytes = typeof size === 'string' ? parseInt(size) : size;
    if (isNaN(bytes) || bytes === 0) return '0 B';

    const units = ['B', 'KB', 'MB', 'GB'];
    const k = 1024;
    const i = Math.floor(Math.log(bytes) / Math.log(k));

    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + units[i];
  };

  // 文档列表
  const [docs, setDocs] = useState<DocFile[]>([]);

  // 删除确认弹窗
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteDocId, setDeleteDocId] = useState<string | null>(null);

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
        show(`不支持的文件格式: ${file.name}`, { type: 'error' });
        continue;
      }

      if (file.size > 10 * 1024 * 1024) {
        show(`文件超过10MB: ${file.name}`, { type: 'error' });
        continue;
      }

      try {
        // 创建FormData
        const formData = new FormData();
        formData.append('file', file);
        formData.append('kbId', id);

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
          show(`${file.name} 上传成功`, { type: 'success' });

          // 重新加载文件列表
          const filesRes = await GetDocKnowledgeFileList({ kbId: id }) as any;
          if (filesRes?.code === 200 && filesRes?.result) {
            const fileList = normalizeFileList(filesRes.result);
            const formattedFiles = fileList.map((file: any) => ({
              id: file.id || file.Id || '',
              name: file.fileName || file.FileName || file.name || file.Name || file.originalName || '',
              size: formatFileSize(file.fileSize || file.FileSize || file.size || file.Size || 0),
              type: file.fileType || file.FileType || file.type || file.Type || getFileTypeFromName(file.fileName || file.FileName || file.name || file.Name || ''),
              uploadTime: file.uploadTime || file.UploadTime || file.createTime || file.CreateTime || '-',
              status: normalizeFileStatus(file.status ?? file.Status)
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
          show(`${file.name} 上传失败: ${res?.message || '未知错误'}`, { type: 'error' });
        }
      } catch (error: any) {
        console.error('上传文档异常:', error);
        show(`${file.name} 上传失败: ${error.message || '网络错误'}`, { type: 'error' });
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

      const res = await RemoveDocKnowledgeFile({ id: deleteDocId }) as any;
      console.log('删除响应:', res);

      if (res?.code === 200) {
        show('文档删除成功', { type: 'success' });

        // 重新加载文件列表
        const filesRes = await GetDocKnowledgeFileList({ kbId: id }) as any;
        if (filesRes?.code === 200 && filesRes?.result) {
          const fileList = normalizeFileList(filesRes.result);
          const formattedFiles = fileList.map((file: any) => {
            const fileSize = file.fileSize || file.FileSize || 0;
            const fileName = file.fileName || file.FileName || file.name || file.Name || file.originalName || '';
            return {
              id: file.id || file.Id || '',
              name: fileName,
              size: formatFileSize(fileSize),
              type: file.fileType || file.FileType || file.type || file.Type || getFileTypeFromName(fileName),
              uploadTime: file.uploadTime || file.UploadTime || file.createTime || file.CreateTime || '-',
              status: normalizeFileStatus(file.status ?? file.Status)
            };
          });
          setDocs(formattedFiles);
        }

        // 更新知识库详情
        const kbRes = await GetDocKnowledge({ id }) as any;
        if (kbRes?.code === 200 && kbRes?.result) {
          const data = kbRes.result;
          setKb(prev => prev ? { ...prev, docCount: data.FileCount || data.fileCount || 0 } : null);
        }
      } else {
        show(`删除失败: ${res?.message || '未知错误'}`, { type: 'error' });
      }
    } catch (error: any) {
      console.error('删除文档异常:', error);
      show(`删除失败: ${error.message || '网络错误'}`, { type: 'error' });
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

  const canManageKnowledge = canManageResource(kb.userId);

  return (
    <div className="doc-detail-page">
      {/* 页面标题 */}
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
          <EmptyState
            icon="folder-open"
            text={searchKeyword ? '未找到匹配的文档' : '暂无文档'}
          />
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
