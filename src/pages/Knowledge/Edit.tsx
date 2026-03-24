import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import './Edit.scss';

interface KnowledgeBase {
  id: number;
  name: string;
  description: string;
  type: 'doc' | 'qa';
  status: 'enabled' | 'disabled';
  updateTime: string;
}

interface QaPair {
  id: number;
  question: string;
  answer: string;
}

interface DocFile {
  id: number;
  name: string;
  size: string;
  type: string;
  uploadTime: string;
  status: 'completed' | 'parsing';
}

// 模拟数据（暂时复制，后续改用接口获取）
const allKnowledgeBases: KnowledgeBase[] = [
  { id: 1, name: '常见问题知识库', description: '收录用户常见问题及解答', type: 'qa', status: 'enabled', updateTime: '2026-03-14' },
  { id: 2, name: '产品问答知识库', description: '产品相关问答知识', type: 'qa', status: 'enabled', updateTime: '2026-03-12' },
  { id: 3, name: '服务咨询知识库', description: '服务咨询相关内容', type: 'qa', status: 'disabled', updateTime: '2026-03-09' },
  { id: 4, name: '技术支持知识库', description: '技术支持问答合集', type: 'qa', status: 'enabled', updateTime: '2026-03-07' },
  { id: 5, name: '产品介绍知识库', description: '产品功能和使用说明文档', type: 'doc', status: 'enabled', updateTime: '2026-03-15' },
  { id: 6, name: '公司政策知识库', description: '公司内部制度与规范', type: 'doc', status: 'disabled', updateTime: '2026-03-10' },
  { id: 7, name: '技术文档知识库', description: '技术架构与开发文档', type: 'doc', status: 'enabled', updateTime: '2026-03-08' },
  { id: 8, name: '培训资料知识库', description: '员工培训教材资料', type: 'doc', status: 'enabled', updateTime: '2026-03-05' },
];

// 模拟问答对数据
const mockQaPairs: QaPair[] = [
  { id: 1, question: '你们的工作时间是什么？', answer: '我们的工作时间为周一至周五 9:00-18:00。' },
  { id: 2, question: '如何联系客服？', answer: '您可以通过在线聊天、电话 400-xxx-xxxx 或邮件 support@example.com 联系我们。' },
  { id: 3, question: '产品支持哪些平台？', answer: '目前支持 Web、iOS 和 Android 平台。' },
  { id: 4, question: '如何修改密码？', answer: '请进入"个人设置"页面，点击"修改密码"按钮即可。' },
  { id: 5, question: '忘记密码怎么办？', answer: '请在登录页面点击"忘记密码"，通过绑定的手机号重置密码。' },
];

// 模拟文档数据
const mockDocFiles: DocFile[] = [
  { id: 1, name: '产品功能说明书.pdf', size: '2.4MB', type: 'PDF', uploadTime: '2026-03-15', status: 'completed' },
  { id: 2, name: '使用手册V2.0.docx', size: '1.8MB', type: 'DOCX', uploadTime: '2026-03-14', status: 'completed' },
  { id: 3, name: '常见问题汇总.txt', size: '156KB', type: 'TXT', uploadTime: '2026-03-12', status: 'completed' },
  { id: 4, name: '技术架构文档.md', size: '89KB', type: 'MD', uploadTime: '2026-03-10', status: 'completed' },
  { id: 5, name: '更新日志.pdf', size: '520KB', type: 'PDF', uploadTime: '2026-03-08', status: 'parsing' },
];

export default function KnowledgeEdit() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const kb = allKnowledgeBases.find(k => k.id === Number(id));

  const [formData, setFormData] = useState({
    name: kb?.name ?? '',
    description: kb?.description ?? '',
    status: kb?.status === 'enabled',
  });

  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastType, setToastType] = useState<'success' | 'error' | 'info'>('success');

  // 问答管理状态
  const [qaPairs, setQaPairs] = useState<QaPair[]>(mockQaPairs);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [searchKeyword, setSearchKeyword] = useState('');

  // 编辑弹窗状态
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingPair, setEditingPair] = useState<QaPair | null>(null);
  const [modalQuestion, setModalQuestion] = useState('');
  const [modalAnswer, setModalAnswer] = useState('');

  // 删除确认弹窗
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<'single' | 'batch'>('single');
  const [deletePairId, setDeletePairId] = useState<number | null>(null);

  // 文档管理状态
  const [docFiles, setDocFiles] = useState<DocFile[]>(mockDocFiles);
  const [showDocDeleteModal, setShowDocDeleteModal] = useState(false);
  const [deleteDocId, setDeleteDocId] = useState<number | null>(null);

  const showToastMessage = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToastMessage(message);
    setToastType(type);
    setShowToast(true);
    setTimeout(() => setShowToast(false), 3000);
  };

  // 过滤问答
  const filteredPairs = qaPairs.filter(pair => {
    if (!searchKeyword) return true;
    const kw = searchKeyword.toLowerCase();
    return pair.question.toLowerCase().includes(kw) || pair.answer.toLowerCase().includes(kw);
  });

  // 全选/取消全选
  const handleSelectAll = () => {
    if (selectedIds.size === filteredPairs.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredPairs.map(p => p.id)));
    }
  };

  // 单选
  const handleSelectItem = (id: number) => {
    const next = new Set(selectedIds);
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    setSelectedIds(next);
  };

  // 编辑问答
  const handleEdit = (pair: QaPair) => {
    setEditingPair(pair);
    setModalQuestion(pair.question);
    setModalAnswer(pair.answer);
    setShowEditModal(true);
  };

  // 保存编辑
  const handleSaveEdit = () => {
    if (!modalQuestion.trim() || !modalAnswer.trim()) {
      showToastMessage('请填写完整的问题和答案', 'error');
      return;
    }
    if (editingPair) {
      setQaPairs(prev => prev.map(p =>
        p.id === editingPair.id ? { ...p, question: modalQuestion, answer: modalAnswer } : p
      ));
      showToastMessage('问答修改成功', 'success');
    }
    setShowEditModal(false);
  };

  // 单个删除
  const handleDelete = (pairId: number) => {
    setDeleteTarget('single');
    setDeletePairId(pairId);
    setShowDeleteModal(true);
  };

  // 批量删除
  const handleBatchDelete = () => {
    if (selectedIds.size === 0) {
      showToastMessage('请先勾选要删除的问答', 'error');
      return;
    }
    setDeleteTarget('batch');
    setShowDeleteModal(true);
  };

  // 确认删除
  const confirmDelete = () => {
    if (deleteTarget === 'single' && deletePairId !== null) {
      setQaPairs(prev => prev.filter(p => p.id !== deletePairId));
      setSelectedIds(prev => {
        const next = new Set(prev);
        next.delete(deletePairId);
        return next;
      });
      showToastMessage('删除成功', 'success');
    } else if (deleteTarget === 'batch') {
      setQaPairs(prev => prev.filter(p => !selectedIds.has(p.id)));
      showToastMessage(`已删除 ${selectedIds.size} 条问答`, 'success');
      setSelectedIds(new Set());
    }
    setShowDeleteModal(false);
    setDeletePairId(null);
  };

  // 下载Excel模板
  const handleDownloadTemplate = () => {
    const templateContent = '问题,答案\n什么是琥珀AI数字人？,琥珀AI数字人是一个智能交互系统\n如何使用？,请参考用户手册\n';
    const blob = new Blob(['\ufeff' + templateContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', '问答知识库模板.csv');
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToastMessage('模板下载成功', 'success');
  };

  // 批量导入上传
  const handleImportUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const ext = file.name.split('.').pop()?.toLowerCase();
    if (!['xlsx', 'csv'].includes(ext || '')) {
      showToastMessage('仅支持 .xlsx 或 .csv 格式', 'error');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      showToastMessage('文件大小不能超过10MB', 'error');
      return;
    }

    // 模拟导入：添加几条示例数据
    const importedPairs: QaPair[] = [
      { id: Date.now(), question: '（导入）你们提供售后服务吗？', answer: '是的，我们提供7x24小时售后服务。' },
      { id: Date.now() + 1, question: '（导入）如何申请退款？', answer: '请联系客服并提供订单号，我们将在3个工作日内处理。' },
      { id: Date.now() + 2, question: '（导入）支持哪些支付方式？', answer: '支持微信支付、支付宝、银行卡等主流支付方式。' },
    ];

    setQaPairs(prev => [...prev, ...importedPairs]);
    showToastMessage(`成功导入 ${importedPairs.length} 条问答`, 'success');
    e.target.value = '';
  };

  // =====================
  // 文档管理函数
  // =====================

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

  // 上传文档
  const handleDocUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    const allowedExts = ['pdf', 'doc', 'docx', 'txt', 'md'];

    Array.from(files).forEach(file => {
      const ext = file.name.split('.').pop()?.toLowerCase() || '';
      if (!allowedExts.includes(ext)) {
        showToastMessage(`不支持的格式: ${file.name}`, 'error');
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
        type: ext.toUpperCase(),
        uploadTime: new Date().toISOString().split('T')[0],
        status: 'parsing',
      };
      setDocFiles(prev => [...prev, newDoc]);
      showToastMessage(`${file.name} 上传成功`, 'success');
    });

    e.target.value = '';
  };

  // 预览文档（模拟）
  const handleDocPreview = (doc: DocFile) => {
    showToastMessage(`正在预览: ${doc.name}`, 'info');
  };

  // 下载文档（模拟）
  const handleDocDownload = (doc: DocFile) => {
    showToastMessage(`正在下载: ${doc.name}`, 'info');
  };

  // 删除文档
  const handleDocDelete = (docId: number) => {
    setDeleteDocId(docId);
    setShowDocDeleteModal(true);
  };

  const confirmDocDelete = () => {
    if (deleteDocId !== null) {
      setDocFiles(prev => prev.filter(d => d.id !== deleteDocId));
      showToastMessage('文档删除成功', 'success');
    }
    setShowDocDeleteModal(false);
    setDeleteDocId(null);
  };

  // 保存表单
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      showToastMessage('请输入知识库名称', 'error');
      return;
    }
    console.log('保存知识库:', { id, ...formData, qaPairs });
    showToastMessage('保存成功', 'success');
    setTimeout(() => {
      navigate(kb?.type === 'doc' ? '/knowledge/doc' : '/knowledge/qa');
    }, 1000);
  };

  const backPath = kb?.type === 'doc' ? '/knowledge/doc' : '/knowledge/qa';

  if (!kb) {
    return (
      <div className="kb-add-page">
        <div className="add-header">
          <Link to="/knowledge" className="back-btn">
            <i className="fas fa-arrow-left"></i>
          </Link>
          <h1 className="page-title">知识库不存在</h1>
        </div>
      </div>
    );
  }

  const isAllSelected = filteredPairs.length > 0 && selectedIds.size === filteredPairs.length;

  return (
    <div className="kb-add-page">
      {/* Toast */}
      {showToast && (
        <div className={`toast toast-${toastType}`}>{toastMessage}</div>
      )}

      {/* 页面标题 */}
      <div className="add-header">
        <Link to={backPath} className="back-btn">
          <i className="fas fa-arrow-left"></i>
        </Link>
        <h1 className="page-title">编辑知识库</h1>
      </div>

      <form onSubmit={handleSubmit} className="kb-form">
        {/* 知识库类型（只读） */}
        <div className="form-section">
          <div className="section-title">知识库类型</div>
          <div className="kb-type-wrapper">
            <div className={`type-option active ${kb.type === 'qa' ? 'type-qa' : ''}`}>
              <i className={`fas ${kb.type === 'doc' ? 'fa-file-alt' : 'fa-comments'}`}></i>
              <span>{kb.type === 'doc' ? '文档知识库' : '问答知识库'}</span>
            </div>
          </div>
          <span className="type-hint">知识库类型创建后不可修改</span>
        </div>

        {/* 基本信息 */}
        <div className="form-section">
          <div className="section-title">基本信息</div>
          <div className="form-group">
            <label className="form-label">
              知识库名称 <span className="required">*</span>
            </label>
            <input
              type="text"
              className="form-input"
              placeholder="请输入知识库名称"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label">描述</label>
            <textarea
              className="form-textarea"
              placeholder="请输入知识库描述"
              rows={3}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            />
          </div>
        </div>

        {/* 问答管理（仅问答类型显示） */}
        {kb.type === 'qa' && (
          <div className="form-section qa-management">
            <div className="section-title">
              <span>问答管理</span>
              <span className="qa-count">共 {qaPairs.length} 条</span>
            </div>

            {/* 工具栏 */}
            <div className="qa-toolbar">
              <div className="qa-search-wrapper">
                <i className="fas fa-search qa-search-icon"></i>
                <input
                  type="text"
                  className="qa-search-input"
                  placeholder="搜索问题或答案..."
                  value={searchKeyword}
                  onChange={(e) => setSearchKeyword(e.target.value)}
                />
              </div>
              <div className="qa-toolbar-actions">
                <label className="btn-import">
                  <i className="fas fa-file-import"></i>
                  批量导入
                  <input
                    type="file"
                    accept=".xlsx,.csv"
                    onChange={handleImportUpload}
                    className="hidden-input"
                  />
                </label>
                <button
                  type="button"
                  className="btn-download-tpl"
                  onClick={handleDownloadTemplate}
                >
                  <i className="fas fa-download"></i>
                  下载模板
                </button>
                {selectedIds.size > 0 && (
                  <button
                    type="button"
                    className="btn-batch-delete"
                    onClick={handleBatchDelete}
                  >
                    <i className="fas fa-trash"></i>
                    批量删除 ({selectedIds.size})
                  </button>
                )}
              </div>
            </div>

            {/* 全选栏 */}
            {filteredPairs.length > 0 && (
              <div className="qa-select-all">
                <label className="qa-checkbox-label">
                  <input
                    type="checkbox"
                    checked={isAllSelected}
                    onChange={handleSelectAll}
                    className="qa-checkbox"
                  />
                  <span>全选</span>
                </label>
                {selectedIds.size > 0 && (
                  <span className="selected-count">已选 {selectedIds.size} 条</span>
                )}
              </div>
            )}

            {/* 问答列表 */}
            <div className="qa-list">
              {filteredPairs.length === 0 ? (
                <div className="qa-empty">
                  <i className="fas fa-inbox"></i>
                  <p>{searchKeyword ? '未找到匹配的问答' : '暂无问答数据'}</p>
                </div>
              ) : (
                filteredPairs.map(pair => (
                  <div key={pair.id} className={`qa-item ${selectedIds.has(pair.id) ? 'selected' : ''}`}>
                    <label className="qa-item-checkbox">
                      <input
                        type="checkbox"
                        checked={selectedIds.has(pair.id)}
                        onChange={() => handleSelectItem(pair.id)}
                        className="qa-checkbox"
                      />
                    </label>
                    <div className="qa-item-content">
                      <div className="qa-question">
                        <span className="qa-tag">Q</span>
                        <span className="qa-text">{pair.question}</span>
                      </div>
                      <div className="qa-answer">
                        <span className="qa-tag qa-tag-a">A</span>
                        <span className="qa-text">{pair.answer}</span>
                      </div>
                    </div>
                    <div className="qa-item-actions">
                      <button type="button" className="qa-action-btn edit" onClick={() => handleEdit(pair)} title="编辑">
                        <i className="fas fa-edit"></i>
                      </button>
                      <button type="button" className="qa-action-btn delete" onClick={() => handleDelete(pair.id)} title="删除">
                        <i className="fas fa-trash"></i>
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* 文档管理（仅文档类型显示） */}
        {kb.type === 'doc' && (
          <div className="form-section doc-management">
            <div className="section-title">
              <span>文档管理</span>
              <span className="qa-count">共 {docFiles.length} 份</span>
            </div>

            {/* 上传区域 */}
            <div className="doc-upload-area">
              <input
                type="file"
                accept=".pdf,.doc,.docx,.txt,.md"
                multiple
                onChange={handleDocUpload}
                className="hidden-input"
                id="doc-upload-input"
              />
              <label htmlFor="doc-upload-input" className="doc-upload-label">
                <i className="fas fa-cloud-upload-alt doc-upload-icon"></i>
                <span className="doc-upload-text">点击或拖拽文件到此处上传</span>
                <span className="doc-upload-hint">支持 PDF、DOC、DOCX、TXT、MD 格式，单个不超过10MB</span>
              </label>
            </div>

            {/* 文档列表 */}
            <div className="doc-file-list">
              {docFiles.length === 0 ? (
                <div className="qa-empty">
                  <i className="fas fa-folder-open"></i>
                  <p>暂无文档</p>
                </div>
              ) : (
                docFiles.map(doc => (
                  <div key={doc.id} className="doc-file-item">
                    <div className="doc-file-icon-wrapper">
                      <i className={`fas ${getFileIcon(doc.type)} doc-file-icon`}></i>
                    </div>
                    <div className="doc-file-info">
                      <div className="doc-file-name">{doc.name}</div>
                      <div className="doc-file-meta">
                        <span className="doc-file-type-badge">{doc.type}</span>
                        <span>{doc.size}</span>
                        <span>{doc.uploadTime}</span>
                      </div>
                    </div>
                    <div className="doc-file-status">
                      {doc.status === 'parsing' ? (
                        <span className="doc-status-badge parsing">
                          <i className="fas fa-spinner fa-spin"></i> 解析中
                        </span>
                      ) : (
                        <span className="doc-status-badge completed">已解析</span>
                      )}
                    </div>
                    <div className="doc-file-actions">
                      {doc.status === 'completed' && (
                        <>
                          <button type="button" className="qa-action-btn edit" onClick={() => handleDocPreview(doc)} title="预览">
                            <i className="fas fa-eye"></i>
                          </button>
                          <button type="button" className="qa-action-btn edit" onClick={() => handleDocDownload(doc)} title="下载">
                            <i className="fas fa-download"></i>
                          </button>
                        </>
                      )}
                      <button type="button" className="qa-action-btn delete" onClick={() => handleDocDelete(doc.id)} title="删除">
                        <i className="fas fa-trash"></i>
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* 状态设置 */}
        <div className="form-section">
          <div className="section-title">状态设置</div>
          <label className="toggle-label">
            <div className="toggle-info">
              <span className="toggle-text">启用知识库</span>
              <span className="toggle-hint">
                {formData.status ? '知识库已启用，数字人可以使用该知识库进行回答' : '知识库已禁用，数字人将不会使用该知识库'}
              </span>
            </div>
            <div className={`toggle-switch ${formData.status ? 'active' : ''}`}
              onClick={() => setFormData({ ...formData, status: !formData.status })}
            >
              <div className="toggle-thumb"></div>
            </div>
          </label>
        </div>

        {/* 操作按钮 */}
        <div className="form-actions">
          <button type="submit" className="btn-submit">
            <i className="fas fa-save"></i>
            保存修改
          </button>
          <Link to={backPath} className="btn-cancel">
            取消
          </Link>
        </div>
      </form>

      {/* 编辑问答弹窗 */}
      {showEditModal && (
        <div className="modal-backdrop" onClick={() => setShowEditModal(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <h3 className="modal-title">编辑问答</h3>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">问题 <span className="required">*</span></label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="请输入问题"
                  value={modalQuestion}
                  onChange={(e) => setModalQuestion(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label className="form-label">答案 <span className="required">*</span></label>
                <textarea
                  className="form-textarea"
                  placeholder="请输入答案"
                  rows={4}
                  value={modalAnswer}
                  onChange={(e) => setModalAnswer(e.target.value)}
                />
              </div>
            </div>
            <div className="modal-buttons">
              <button type="button" className="btn-modal-cancel" onClick={() => setShowEditModal(false)}>取消</button>
              <button type="button" className="btn-modal-save" onClick={handleSaveEdit}>保存</button>
            </div>
          </div>
        </div>
      )}

      {/* 删除确认弹窗 */}
      {showDeleteModal && (
        <div className="modal-backdrop" onClick={() => setShowDeleteModal(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-title-row">
              <i className="fas fa-exclamation-triangle warning-icon"></i>
              <h3 className="modal-title">确认删除</h3>
            </div>
            <p className="modal-text">
              {deleteTarget === 'batch'
                ? `确定要删除选中的 ${selectedIds.size} 条问答吗？此操作不可恢复。`
                : '确定要删除该问答吗？此操作不可恢复。'
              }
            </p>
            <div className="modal-buttons">
              <button type="button" className="btn-modal-cancel" onClick={() => setShowDeleteModal(false)}>取消</button>
              <button type="button" className="btn-modal-danger" onClick={confirmDelete}>确认删除</button>
            </div>
          </div>
        </div>
      )}

      {/* 文档删除确认弹窗 */}
      {showDocDeleteModal && (
        <div className="modal-backdrop" onClick={() => setShowDocDeleteModal(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-title-row">
              <i className="fas fa-exclamation-triangle warning-icon"></i>
              <h3 className="modal-title">确认删除</h3>
            </div>
            <p className="modal-text">确定要删除该文档吗？此操作不可恢复。</p>
            <div className="modal-buttons">
              <button type="button" className="btn-modal-cancel" onClick={() => setShowDocDeleteModal(false)}>取消</button>
              <button type="button" className="btn-modal-danger" onClick={confirmDocDelete}>确认删除</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
