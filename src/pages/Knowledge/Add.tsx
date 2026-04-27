import { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import FormSelect from '@/components/FormSelect';
import { isAdmin } from '@/utils/auth';
import {
  createDocKnowledge,
  createQaKnowledge,
} from '@/services/knowledge.service';
import { fetchUserSelectOptions } from '@/services/user.service';
import { getCurrentUserId } from '@/utils/resourcePermission';
import type {
  KnowledgeQaInputType,
} from '@/types/knowledge.types';
import type { UserSelectOption } from '@/types/user.types';
import { useToast } from '@/hooks/useToast';
import { extractErrorMessage } from '@/utils/error';
import * as XLSX from 'xlsx';
import './Add.scss';

type KbType = 'doc' | 'qa';
type QaInputType = KnowledgeQaInputType;

const MAX_DOC_FILE_SIZE = 15 * 1024 * 1024;
const DOC_ALLOWED_EXTS = new Set(['pdf', 'doc', 'docx', 'txt', 'md']);

const parseKnowledgeType = (value: string | null): KbType | null => {
  if (value === 'doc' || value === 'qa') {
    return value;
  }

  return null;
};

export default function KnowledgeAdd() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { show } = useToast();
  const isAdminUser = isAdmin();
  const currentUserId = getCurrentUserId();
  const typeParam = parseKnowledgeType(searchParams.get('type'));
  const fromParam = searchParams.get('from') === 'mine' ? 'mine' : 'system';
  const backToOverview = `/knowledge?from=${fromParam}`;
  const [kbType, setKbType] = useState<KbType>(typeParam || 'doc');
  const [qaInputType, setQaInputType] = useState<QaInputType>('upload');
  const [qaFiles, setQaFiles] = useState<File[]>([]);
  const [ownerType, setOwnerType] = useState<'system' | 'user'>(fromParam === 'mine' ? 'user' : 'system');
  const [userList, setUserList] = useState<UserSelectOption[]>([]);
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
      const users = await fetchUserSelectOptions('', 1000);
      setUserList(users);
    } catch (error) {
      console.error('加载用户列表失败:', error);
    }
  };

  // 判断是否有 type 参数，有则不显示类型选择
  const hasTypeParam = typeParam !== null;

  const validateForm = () => {
    if (isAdminUser && ownerType === 'user' && !selectedUserId) {
      show('请选择用户', { type: 'error' });
      return false;
    }

    // 文档知识库名称可为空（会自动使用文件名），问答知识库必须填写
    if (!formData.name.trim()) {
      show('请输入知识库名称', { type: 'error' });
      return false;
    }

    return true;
  };

  const resolveOwnerId = (): string | undefined => {
    if (isAdminUser) {
      if (ownerType === 'system') {
        return undefined;
      }

      if (!selectedUserId) {
        throw new Error('请选择用户');
      }

      return selectedUserId;
    }

    if (!currentUserId) {
      throw new Error('用户信息获取失败，请重新登录');
    }

    return currentUserId;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setLoading(true);

    try {
      const ownerId = resolveOwnerId();
      const basePayload = {
        name: formData.name.trim(),
        description: formData.description.trim(),
        ...(ownerId !== undefined ? { userId: ownerId } : {}),
      };

      if (kbType === 'doc') {
        await createDocKnowledge({
          ...basePayload,
          files: formData.files,
        });
        show('知识库已创建，文档正在后台上传', { type: 'success' });
      } else {
        await createQaKnowledge({
          ...basePayload,
          inputType: qaInputType,
          files: qaFiles,
          pairs: qaPairs,
        });
        show('保存成功', { type: 'success' });
      }

      show('保存成功', { type: 'success' });
      navigate(
        kbType === 'doc'
          ? `/knowledge/doc?from=${fromParam}`
          : `/knowledge/qa?from=${fromParam}`,
      );
    } catch (error) {
      console.error('保存失败:', error);
      show(extractErrorMessage(error, '保存失败，请稍后重试'), { type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleFileUpload = (files: FileList | null) => {
    if (files) {
      const acceptedFiles: File[] = [];
      Array.from(files).forEach((file) => {
        const ext = file.name.split('.').pop()?.toLowerCase() || '';
        if (!DOC_ALLOWED_EXTS.has(ext)) {
          show(`不支持的文件格式：${file.name}`, { type: 'error' });
          return;
        }
        if (file.size > MAX_DOC_FILE_SIZE) {
          show(`文件不能超过15MB：${file.name}`, { type: 'error' });
          return;
        }
        acceptedFiles.push(file);
      });

      if (acceptedFiles.length > 0) {
        setFormData(prev => ({ ...prev, files: [...prev.files, ...acceptedFiles] }));
      }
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
    // 使用 xlsx 库生成 Excel 文件
    // 创建模板数据
    const templateData = [
      { '问题': '什么是琥珀AI数字人？', '答案': '琥珀AI数字人是一个智能交互系统' },
      { '问题': '如何使用？', '答案': '请参考用户手册' }
    ];

    // 创建工作表
    const worksheet = XLSX.utils.json_to_sheet(templateData);

    // 创建工作簿
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, '问答知识库');

    // 生成 Excel 文件并下载
    XLSX.writeFile(workbook, '问答知识库模板.xlsx');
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
          <Link to={backToOverview} className="back-btn">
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
                    {user.name || user.username} ({user.phone || user.email || '无联系方式'})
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
          {kbType === 'doc' ? (
            <div className="form-group">
              <label className="form-label">知识库名称</label>
              <input
                type="text"
                className="form-input"
                placeholder="留空则自动使用上传文档的文件名"
                value={formData.name}
                onChange={(e) => handleInputChange('name', e.target.value)}
                required
              />
              <p className="form-hint">留空时将自动使用第一个上传文档的文件名作为知识库名称</p>
            </div>
          ) : (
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
          )}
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
              <p className="upload-hint">支持 PDF、DOC、DOCX、TXT、MD 格式，单个文件不超过15MB</p>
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
              <span>问答对话</span>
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
                  <p className="upload-hint">支持 .xlsx 格式，单个文件不超过15MB</p>
                  <p className="upload-tips">
                    <i className="fas fa-lightbulb"></i>
                    请先下载模板，按模板格式填写后上传
                  </p>
                  <input
                    type="file"
                    accept=".xlsx"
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
          <Link to={backToOverview} className="btn-cancel">
            取消
          </Link>
        </div>
      </form>
    </div>
  );
}
