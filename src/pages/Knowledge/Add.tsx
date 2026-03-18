import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import './Add.scss';

type KbType = 'doc' | 'qa';

export default function KnowledgeAdd() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const typeParam = searchParams.get('type') as KbType | null;
  const [kbType, setKbType] = useState<KbType>(typeParam || 'doc');
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    files: [] as File[]
  });
  const [qaPairs, setQaPairs] = useState<Array<{ question: string; answer: string }>>([
    { question: '', answer: '' }
  ]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    console.log('提交知识库数据:', { kbType, formData, qaPairs });
    navigate(kbType === 'doc' ? '/knowledge/doc' : '/knowledge/qa');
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

  return (
    <div className="kb-add-page">
      <div className="add-header">
        <Link to="/knowledge" className="back-btn">
          <i className="fas fa-arrow-left"></i>
        </Link>
        <h1 className="page-title">新增知识库</h1>
      </div>

      <form onSubmit={handleSubmit} className="kb-form">
        {/* 知识库类型选择 */}
        <div className="form-section">
          <div className="section-title">知识库类型</div>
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
            <div className="upload-area">
              <div className="upload-icon">
                <i className="fas fa-cloud-upload-alt"></i>
              </div>
              <p className="upload-text">点击或拖拽文件到此处上传</p>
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
              <div className="file-list">
                {formData.files.map((file, index) => (
                  <div key={index} className="file-item">
                    <i className="fas fa-file file-icon"></i>
                    <span className="file-name">{file.name}</span>
                    <button
                      type="button"
                      className="file-remove"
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
            <div className="section-title">问答对</div>
            <div className="upload-area">
              <div className="upload-icon">
                <i className="fas fa-file-import"></i>
              </div>
              <p className="upload-text">批量导入问答对</p>
              <p className="upload-hint">支持 Excel、CSV 格式导入</p>
              <input
                type="file"
                accept=".xlsx,.csv"
                className="file-input"
              />
            </div>
            <div className="qa-manual-title">或手动添加问答</div>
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

        {/* 操作按钮 */}
        <div className="form-actions">
          <button type="submit" className="btn-submit">
            <i className="fas fa-save"></i>
            保存
          </button>
          <Link to="/knowledge" className="btn-cancel">
            取消
          </Link>
        </div>
      </form>
    </div>
  );
}
