import { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import TypeSelect from '@/components/TypeSelect';
import UserSelect from '@/components/UserSelect';
import FormSelect from '@/components/FormSelect';
import { GetUserList } from '@/api/user';
import { isAdmin } from '@/utils/auth';
import {
  SaveDocKnowledge,
  SaveQAKnowledge,
  UploadDocKnowledgeFile,
  ImportQAItems,
  SaveQAItem
} from '@/api/knowledge';
import { useToast } from '@/hooks/useToast';
import './Add.scss';

type KbType = 'doc' | 'qa';
type QaInputType = 'upload' | 'manual';

export default function KnowledgeAdd() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { show } = useToast();
  const isAdminUser = isAdmin();
  const typeParam = searchParams.get('type') as KbType | null;
  const fromParam = searchParams.get('from') || 'system';
  const [kbType, setKbType] = useState<KbType>(typeParam || 'doc');
  const [qaInputType, setQaInputType] = useState<QaInputType>('upload');
  const [qaFiles, setQaFiles] = useState<File[]>([]);
  const [ownerType, setOwnerType] = useState<'system' | 'user'>(fromParam === 'mine' ? 'user' : 'system');
  const [userList, setUserList] = useState<any[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    files: [] as File[]
  });
  const [qaPairs, setQaPairs] = useState<Array<{ question: string; answer: string }>>([
    { question: '', answer: '' }
  ]);
  const [isDocDragging, setIsDocDragging] = useState(false);
  const [isQaDragging, setIsQaDragging] = useState(false);

  useEffect(() => {
    loadUserList();
  }, []);

  const loadUserList = async () => {
    try {
      const res = await GetUserList({ page: 1, pageSize: 1000 }) as any;
      if (res?.code === 200 && res?.result?.records) {
        setUserList(res.result.records);
      }
    } catch (error) {
      console.error('加载用户列表失败:', error);
    }
  };

  // 判断是否有 type 参数，有则不显示类型选择
  const hasTypeParam = typeParam !== null;

  const validateForm = () => {
    if (ownerType === 'user' && !selectedUserId) {
      show('请选择用户', { type: 'error' });
      return false;
    }

    if (!formData.name.trim()) {
      show('请输入知识库名称', { type: 'error' });
      return false;
    }

    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setLoading(true);

    try {
      console.log('===== 开始保存知识库 =====');
      console.log('知识库类型:', kbType);
      console.log('资源所有者类型:', ownerType);
      console.log('选中用户ID:', selectedUserId);

      // 构建保存数据
      const payload: Record<string, unknown> = {
        name: formData.name,
        description: formData.description,
        userId: '',
      };

      // 资源所有者信息
      // 后端通过userId判断资源类型：
      // - 公共资源：完全不传userId字段（字段不存在）
      // - 私有资源：userId为用户ID
      if (ownerType === 'user') {
        // 私有资源：需要指定用户
        if (!selectedUserId) {
          show('请选择用户', { type: 'error' });
          setLoading(false);
          return;
        }
        payload.userId = selectedUserId;
        console.log('✓ 创建私人知识库：userId =', selectedUserId);
      } else {
        // 公共资源：完全不传userId字段
        console.log('✓ 创建公共知识库：不传userId字段');
      }

      let kbId = '';

      if (kbType === 'doc') {
        // 文档知识库：先创建知识库
        const res = await SaveDocKnowledge(payload) as any;
        if (res?.code === 200 && res?.result) {
          kbId = res.result.id || res.result;
        } else {
          show(res?.message || '创建知识库失败', { type: 'error' });
          setLoading(false);
          return;
        }

        // 上传文档文件
        if (formData.files.length > 0) {
          for (const file of formData.files) {
            const formDataUpload = new FormData();
            formDataUpload.append('file', file);
            formDataUpload.append('kbId', kbId);

            console.log('上传文件，kbId:', kbId, '文件名:', file.name);

            const uploadRes = await UploadDocKnowledgeFile(formDataUpload) as any;
            console.log('上传响应:', uploadRes);
            if (uploadRes?.code !== 200) {
              console.error('文件上传失败:', file.name, uploadRes);
            }
          }
        }
      } else {
        // 问答知识库：先创建知识库
        const res = await SaveQAKnowledge(payload) as any;
        if (res?.code === 200 && res?.result) {
          kbId = res.result.id || res.result;
        } else {
          show(res?.message || '创建知识库失败', { type: 'error' });
          setLoading(false);
          return;
        }

        // 如果是批量导入，上传问答文件
        if (qaInputType === 'upload' && qaFiles.length > 0) {
          for (const file of qaFiles) {
            const formDataUpload = new FormData();
            formDataUpload.append('file', file);
            formDataUpload.append('kbId', kbId);

            const importRes = await ImportQAItems(formDataUpload) as any;
            if (importRes?.code !== 200) {
              console.error('问答文件导入失败:', file.name, importRes);
            }
          }
        }

        // 如果是手动添加，添加问答对
        if (qaInputType === 'manual') {
          for (const pair of qaPairs) {
            if (pair.question.trim() && pair.answer.trim()) {
              const qaPayload = {
                kbId: kbId,
                question: pair.question,
                answer: pair.answer,
              };
              const saveRes = await SaveQAItem(qaPayload) as any;
              if (saveRes?.code !== 200) {
                console.error('问答对保存失败:', pair, saveRes);
              }
            }
          }
        }
      }

      show('保存成功', { type: 'success' });
      navigate(kbType === 'doc' ? `/knowledge/doc?from=${fromParam}` : `/knowledge/qa?from=${fromParam}`);
    } catch (error: any) {
      console.error('保存失败:', error);
      show(error.message || '保存失败，请稍后重试', { type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleFileUpload = (files: FileList | null) => {
    if (files) {
      setFormData(prev => ({ ...prev, files: [...prev.files, ...Array.from(files)] }));
    }
  };

  const addQaPair = () => {
    setQaPairs(prev => [...prev, { question: '', answer: '' }]);
  };

  const removeQaPair = (index: number) => {
    setQaPairs(prev => prev.filter((_, i) => i !== index));
  };

  const updateQaPair = (index: number, field: 'question' | 'answer', value: string) => {
    setQaPairs(prev => prev.map((pair, i) =>
      i === index ? { ...pair, [field]: value } : pair
    ));
  };

  // 下载模板处理函数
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
  };

  // 问答文件上传处理
  const handleQaFileUpload = (files: FileList | null) => {
    if (files) {
      setQaFiles(prev => [...prev, ...Array.from(files)]);
    }
  };

  // 删除已上传的问答文件
  const removeQaFile = (index: number) => {
    setQaFiles(prev => prev.filter((_, i) => i !== index));
  };

  // 格式化文件大小
  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  // 文档知识库拖拽事件处理
  const handleDocDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDocDragging(true);
  };

  const handleDocDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDocDragging(false);
  };

  const handleDocDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDocDragging(false);

    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      handleFileUpload(files);
    }
  };

  // 问答知识库拖拽事件处理
  const handleQaDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsQaDragging(true);
  };

  const handleQaDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsQaDragging(false);
  };

  const handleQaDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsQaDragging(false);

    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      handleQaFileUpload(files);
    }
  };

  return (
    <div className="kb-add-page">
      {/* 页面标题 */}
      <div className="page-header">
        <div className="header-left">
          <Link to="/knowledge" className="back-btn">
            <i className="fas fa-arrow-left"></i>
          </Link>
          <h1 className="page-title">新增知识库</h1>
        </div>
      </div>

      {/* 表单内容 */}
      <form onSubmit={handleSubmit} className="kb-form">
        {/* 知识库类型选择 - 仅在无 type 参数时显示 */}
        {!hasTypeParam && (
          <div className="form-section">
            <h2 className="section-title">知识库类型</h2>
            <div className="kb-type-wrapper">
              <button
                type="button"
                className={`type-option ${kbType === 'doc' ? 'active' : ''}`}
                onClick={() => setKbType('doc')}
              >
                <i className="fas fa-file-alt"></i>
                <span>文档知识库</span>
              </button>
              <button
                type="button"
                className={`type-option ${kbType === 'qa' ? 'active' : ''}`}
                onClick={() => setKbType('qa')}
              >
                <i className="fas fa-comments"></i>
                <span>问答知识库</span>
              </button>
            </div>
          </div>
        )}

        {/* 资源所有者 - 仅管理员可见 */}
        {isAdminUser && (
        <div className="form-section">
          <h2 className="section-title">资源所有者</h2>
          <div className="owner-type-wrapper">
            <button
              type="button"
              className={`type-option ${ownerType === 'system' ? 'active' : ''}`}
              onClick={() => {
                setOwnerType('system');
                setSelectedUserId('');
              }}
            >
              <i className="fas fa-globe"></i>
              <span>公共资源</span>
            </button>
            <button
              type="button"
              className={`type-option ${ownerType === 'user' ? 'active' : ''}`}
              onClick={() => setOwnerType('user')}
            >
              <i className="fas fa-user"></i>
              <span>指定用户</span>
            </button>
          </div>
          {ownerType === 'user' && (
            <div className="form-group" style={{ marginTop: '16px' }}>
              <label className="form-label">
                用户 <span className="required">*</span>
              </label>
              <FormSelect
                value={selectedUserId}
                onChange={(e) => {
                  setSelectedUserId(e.target.value);
                }}
              >
                <option value="">请选择用户</option>
                {userList.map(user => (
                  <option key={user.id} value={user.id}>
                    {user.name || user.code} ({user.phone || user.email || '无联系方式'})
                  </option>
                ))}
              </FormSelect>
            </div>
          )}
        </div>
        )}

        {/* 基本信息 */}
        <div className="form-section">
          <h2 className="section-title">基本信息</h2>
          <div className="form-group">
            <label className="form-label">
              知识库名称 <span className="required">*</span>
            </label>
            <input
              type="text"
              className="form-input"
              placeholder="请输入知识库名称"
              value={formData.name}
              onChange={(e) => handleInputChange('name', e.target.value)}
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
              onChange={(e) => handleInputChange('description', e.target.value)}
            />
          </div>
        </div>

        {/* 文档上传区域 */}
        {kbType === 'doc' && (
          <div className="form-section">
            <div className="section-title">上传文档</div>
            <div
              className={`upload-area ${isDocDragging ? 'dragging' : ''}`}
              onDragOver={handleDocDragOver}
              onDragLeave={handleDocDragLeave}
              onDrop={handleDocDrop}
            >
              <div className="upload-icon">
                <i className="fas fa-cloud-upload-alt"></i>
              </div>
              <p className="upload-text">拖拽文件到此处或点击上传</p>
              <p className="upload-hint">支持 PDF、DOC、DOCX、TXT、MD 格式，单个文件不超过10MB</p>
              <input
                type="file"
                accept=".pdf,.doc,.docx,.txt,.md"
                className="file-input"
                multiple
                onChange={(e) => handleFileUpload(e.target.files)}
              />
            </div>
            {formData.files.length > 0 && (
              <div className="uploaded-files-list">
                <div className="files-list-header">
                  <span className="files-count">已上传 {formData.files.length} 个文件</span>
                </div>
                {formData.files.map((file, index) => (
                  <div key={index} className="file-item">
                    <div className="file-info">
                      <i className="fas fa-file-alt file-icon"></i>
                      <div className="file-details">
                        <div className="file-name">{file.name}</div>
                        <div className="file-size">{formatFileSize(file.size)}</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="file-delete-btn"
                      onClick={() => {
                        setFormData(prev => ({
                          ...prev,
                          files: prev.files.filter((_, i) => i !== index)
                        }));
                      }}
                    >
                      <i className="fas fa-times"></i>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 问答上传区域 */}
        {kbType === 'qa' && (
          <div className="form-section">
            <div className="section-title">
              <span>问答对</span>
              <button
                type="button"
                className="download-template-btn"
                onClick={handleDownloadTemplate}
              >
                <i className="fas fa-download"></i>
                下载模板
              </button>
            </div>

            {/* Tab切换按钮 */}
            <div className="qa-input-type-wrapper">
              <button
                type="button"
                className={`type-option ${qaInputType === 'upload' ? 'active' : ''}`}
                onClick={() => setQaInputType('upload')}
              >
                <i className="fas fa-file-import"></i>
                <span>批量导入</span>
              </button>
              <button
                type="button"
                className={`type-option ${qaInputType === 'manual' ? 'active' : ''}`}
                onClick={() => setQaInputType('manual')}
              >
                <i className="fas fa-edit"></i>
                <span>手动添加</span>
              </button>
            </div>

            {/* 批量导入区域 */}
            {qaInputType === 'upload' && (
              <div className="qa-upload-section">
                <div
                  className={`upload-area ${isQaDragging ? 'dragging' : ''}`}
                  onDragOver={handleQaDragOver}
                  onDragLeave={handleQaDragLeave}
                  onDrop={handleQaDrop}
                >
                  <div className="upload-icon">
                    <i className="fas fa-file-excel"></i>
                  </div>
                  <p className="upload-text">拖拽Excel文件到此处或点击上传</p>
                  <p className="upload-hint">支持 .xlsx、.csv 格式，单个文件不超过10MB</p>
                  <p className="upload-tips">
                    <i className="fas fa-lightbulb"></i>
                    请先下载模板，按模板格式填写后上传
                  </p>
                  <input
                    type="file"
                    accept=".xlsx,.csv"
                    className="file-input"
                    multiple
                    onChange={(e) => handleQaFileUpload(e.target.files)}
                  />
                </div>
                {qaFiles.length > 0 && (
                  <div className="uploaded-files-list">
                    <div className="files-list-header">
                      <span className="files-count">已上传 {qaFiles.length} 个文件</span>
                    </div>
                    {qaFiles.map((file, index) => (
                      <div key={index} className="file-item">
                        <div className="file-info">
                          <i className="fas fa-file-excel file-icon"></i>
                          <div className="file-details">
                            <div className="file-name">{file.name}</div>
                            <div className="file-size">{formatFileSize(file.size)}</div>
                          </div>
                        </div>
                        <button
                          type="button"
                          className="file-delete-btn"
                          onClick={() => removeQaFile(index)}
                        >
                          <i className="fas fa-times"></i>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* 手动添加区域 */}
            {qaInputType === 'manual' && (
              <div className="qa-manual-section">
                <div className="qa-pairs">
                  {qaPairs.map((pair, index) => (
                    <div key={index} className="qa-pair-item">
                      <div className="qa-pair-header">
                        <span className="qa-pair-number">问答 {index + 1}</span>
                        {qaPairs.length > 1 && (
                          <button
                            type="button"
                            className="qa-remove-btn"
                            onClick={() => removeQaPair(index)}
                          >
                            <i className="fas fa-trash"></i>
                          </button>
                        )}
                      </div>
                      <div className="qa-input-group">
                        <input
                          type="text"
                          className="qa-input"
                          placeholder="问题"
                          value={pair.question}
                          onChange={(e) => updateQaPair(index, 'question', e.target.value)}
                        />
                        <textarea
                          className="qa-textarea"
                          placeholder="答案"
                          rows={3}
                          value={pair.answer}
                          onChange={(e) => updateQaPair(index, 'answer', e.target.value)}
                        />
                      </div>
                    </div>
                  ))}
                  <button
                    type="button"
                    className="btn-add-qa"
                    onClick={addQaPair}
                  >
                    <i className="fas fa-plus"></i> 添加问答
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* 操作按钮 */}
        <div className="form-actions">
          <button type="submit" className="btn-submit" disabled={loading}>
            {loading ? (
              <>
                <i className="fas fa-spinner fa-spin"></i> 保存中...
              </>
            ) : (
              <>
                <i className="fas fa-save"></i>
                保存
              </>
            )}
          </button>
          <Link to="/knowledge" className="btn-cancel">
            取消
          </Link>
        </div>
      </form>
    </div>
  );
}
