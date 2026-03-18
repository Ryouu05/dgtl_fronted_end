import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import './Add.css';

interface FormData {
  name: string;
  gender: string;
  description: string;
  style: string;
  aiPrompt: string;
  imageFile: File | null;
  autoGenerateVideo: boolean;
}

export default function FigureAdd() {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(1);
  const totalSteps = 4;
  const [createType, setCreateType] = useState<'ai' | 'upload'>('ai');
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastType, setToastType] = useState<'success' | 'error' | 'info'>('success');

  const [formData, setFormData] = useState<FormData>({
    name: '',
    gender: 'female',
    description: '',
    style: 'modern',
    aiPrompt: '',
    imageFile: null,
    autoGenerateVideo: true
  });

  const showToastMessage = (
    message: string,
    type: 'success' | 'error' | 'info' = 'success'
  ) => {
    setToastMessage(message);
    setToastType(type);
    setShowToast(true);
    setTimeout(() => setShowToast(false), 3000);
  };

  const updateField = (field: keyof FormData, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const validateStep = (step: number): boolean => {
    if (step === 1) {
      if (!formData.name.trim()) {
        showToastMessage('请输入形象名称', 'error');
        return false;
      }
    } else if (step === 2) {
      if (createType === 'ai' && !formData.aiPrompt.trim()) {
        showToastMessage('请输入AI生成描述', 'error');
        return false;
      }
      if (createType === 'upload' && !formData.imageFile) {
        showToastMessage('请上传形象图片', 'error');
        return false;
      }
    }
    return true;
  };

  const changeStep = (direction: number) => {
    const newStep = currentStep + direction;
    if (direction > 0 && !validateStep(currentStep)) {
      return;
    }
    if (newStep >= 1 && newStep <= totalSteps) {
      setCurrentStep(newStep);
    }
  };

  const handleSubmit = () => {
    console.log('提交数据:', { ...formData, createType });

    const dummyLink = `https://example.com/figure/${Date.now()}`;
    navigator.clipboard.writeText(dummyLink).then(() => {
      showToastMessage('创建成功，链接已复制！', 'success');
    }).catch(() => {
      showToastMessage('创建成功，链接已复制！', 'success');
    });

    setTimeout(() => {
      navigate('/figure');
    }, 1500);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        showToastMessage('图片大小不能超过10MB', 'error');
        return;
      }
      if (!file.type.match(/image\/(jpeg|jpg|png)/)) {
        showToastMessage('仅支持JPG、JPEG、PNG格式', 'error');
        return;
      }
      updateField('imageFile', file);
    }
  };

  return (
    <div className="figure-add-page">
      {/* Toast 提示 */}
      {showToast && (
        <div className={`toast toast-${toastType}`}>{toastMessage}</div>
      )}

      {/* 页面标题 */}
      <div className="page-header">
        <div className="header-left">
          <Link to="/figure" className="back-btn">
            <i className="fas fa-arrow-left"></i>
          </Link>
          <h1 className="page-title">新增形象</h1>
        </div>
      </div>

      {/* 进度步骤 */}
      <div className="steps-container">
        <div className={`step-item ${currentStep >= 1 ? 'active' : ''}`}>
          <div className="step-number">1</div>
          <div className="step-label">基本信息</div>
        </div>
        <div className={`step-line ${currentStep >= 2 ? 'active' : ''}`}></div>
        <div className={`step-item ${currentStep >= 2 ? 'active' : ''}`}>
          <div className="step-number">2</div>
          <div className="step-label">创建方式</div>
        </div>
        <div className={`step-line ${currentStep >= 3 ? 'active' : ''}`}></div>
        <div className={`step-item ${currentStep >= 3 ? 'active' : ''}`}>
          <div className="step-number">3</div>
          <div className="step-label">预览</div>
        </div>
        <div className={`step-line ${currentStep >= 4 ? 'active' : ''}`}></div>
        <div className={`step-item ${currentStep >= 4 ? 'active' : ''}`}>
          <div className="step-number">4</div>
          <div className="step-label">确认</div>
        </div>
      </div>

      {/* 表单内容 */}
      <div className="form-container">
        {/* 步骤1: 基本信息 */}
        {currentStep === 1 && (
          <div className="step-content">
            <h2 className="section-title">基本信息</h2>

            <div className="form-group">
              <label className="form-label">
                名称 <span className="required">*</span>
              </label>
              <input
                type="text"
                className="form-input"
                placeholder="请输入形象名称（不超过20字）"
                value={formData.name}
                onChange={(e) => updateField('name', e.target.value)}
                maxLength={20}
              />
              <div className="char-count">{formData.name.length}/20</div>
            </div>

            <div className="form-group">
              <label className="form-label">性别</label>
              <select
                className="form-select"
                value={formData.gender}
                onChange={(e) => updateField('gender', e.target.value)}
              >
                <option value="female">女性</option>
                <option value="male">男性</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">描述</label>
              <textarea
                className="form-textarea"
                placeholder="请输入形象描述（不超过100字）"
                value={formData.description}
                onChange={(e) => updateField('description', e.target.value)}
                maxLength={100}
                rows={3}
              />
              <div className="char-count">{formData.description.length}/100</div>
            </div>
          </div>
        )}

        {/* 步骤2: 创建方式 */}
        {currentStep === 2 && (
          <div className="step-content">
            <h2 className="section-title">创建方式</h2>

            <div className="create-type-tabs">
              <button
                className={`type-tab ${createType === 'ai' ? 'active' : ''}`}
                onClick={() => setCreateType('ai')}
              >
                <i className="fas fa-robot"></i>
                AI生成
              </button>
              <button
                className={`type-tab ${createType === 'upload' ? 'active' : ''}`}
                onClick={() => setCreateType('upload')}
              >
                <i className="fas fa-upload"></i>
                上传图片
              </button>
            </div>

            {createType === 'ai' ? (
              <>
                <div className="form-group">
                  <label className="form-label">
                    AI描述 <span className="required">*</span>
                  </label>
                  <textarea
                    className="form-textarea"
                    placeholder="请描述您想要的数字人形象，如：一位穿着职业装的年轻女性，面带微笑，发型时尚..."
                    value={formData.aiPrompt}
                    onChange={(e) => updateField('aiPrompt', e.target.value)}
                    rows={5}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">风格选择</label>
                  <div className="style-options">
                    <label className={`style-option ${formData.style === 'modern' ? 'active' : ''}`}>
                      <input
                        type="radio"
                        name="style"
                        value="modern"
                        checked={formData.style === 'modern'}
                        onChange={(e) => updateField('style', e.target.value)}
                      />
                      <span className="style-icon">👔</span>
                      <span className="style-name">现代风格</span>
                    </label>
                    <label className={`style-option ${formData.style === 'ancient' ? 'active' : ''}`}>
                      <input
                        type="radio"
                        name="style"
                        value="ancient"
                        checked={formData.style === 'ancient'}
                        onChange={(e) => updateField('style', e.target.value)}
                      />
                      <span className="style-icon">🎎</span>
                      <span className="style-name">古风风格</span>
                    </label>
                    <label className={`style-option ${formData.style === 'cartoon' ? 'active' : ''}`}>
                      <input
                        type="radio"
                        name="style"
                        value="cartoon"
                        checked={formData.style === 'cartoon'}
                        onChange={(e) => updateField('style', e.target.value)}
                      />
                      <span className="style-icon">🎨</span>
                      <span className="style-name">卡通风格</span>
                    </label>
                  </div>
                </div>
              </>
            ) : (
              <div className="form-group">
                <label className="form-label">
                  上传图片 <span className="required">*</span>
                </label>
                <div className="upload-area">
                  <input
                    type="file"
                    accept="image/jpeg,image/jpg,image/png"
                    onChange={handleFileUpload}
                    className="file-input"
                  />
                  <div className="upload-content">
                    <i className="fas fa-cloud-upload-alt upload-icon"></i>
                    <p className="upload-text">拖拽图片到此处或点击上传</p>
                    <p className="upload-hint">支持 JPG、JPEG、PNG 格式，不超过10MB</p>
                    <p className="upload-recommend">推荐比例 9:16 竖屏，绿幕背景更佳</p>
                  </div>
                  {formData.imageFile && (
                    <div className="file-info">
                      <i className="fas fa-check-circle"></i>
                      <span>{formData.imageFile.name}</span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* 步骤3: 预览 */}
        {currentStep === 3 && (
          <div className="step-content">
            <h2 className="section-title">预览</h2>
            <div className="preview-section">
              <div className="preview-card">
                <div className="preview-image">
                  <i className="fas fa-user preview-icon"></i>
                </div>
                <div className="preview-info">
                  <h3 className="preview-name">{formData.name || '未命名形象'}</h3>
                  <p className="preview-meta">
                    <span className="preview-gender">{formData.gender === 'female' ? '女性' : '男性'}</span>
                    {formData.description && <span> · {formData.description}</span>}
                  </p>
                  <p className="preview-type">
                    <span className="type-badge">{createType === 'ai' ? 'AI生成' : '上传图片'}</span>
                    {createType === 'ai' && (
                      <span className="style-badge">
                        {formData.style === 'modern' ? '现代风格' :
                         formData.style === 'ancient' ? '古风风格' : '卡通风格'}
                      </span>
                    )}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 步骤4: 确认 */}
        {currentStep === 4 && (
          <div className="step-content">
            <h2 className="section-title">确认信息</h2>

            <div className="confirm-section">
              <div className="confirm-title">基本信息</div>
              <div className="confirm-content">
                <div className="confirm-item">
                  <span className="confirm-label">名称：</span>
                  <span className="confirm-value">{formData.name || '-'}</span>
                </div>
                <div className="confirm-item">
                  <span className="confirm-label">性别：</span>
                  <span className="confirm-value">{formData.gender === 'female' ? '女性' : '男性'}</span>
                </div>
                <div className="confirm-item">
                  <span className="confirm-label">描述：</span>
                  <span className="confirm-value">{formData.description || '-'}</span>
                </div>
              </div>
            </div>

            <div className="confirm-section">
              <div className="confirm-title">创建方式</div>
              <div className="confirm-content">
                <div className="confirm-item">
                  <span className="confirm-label">方式：</span>
                  <span className="confirm-value">{createType === 'ai' ? 'AI生成' : '上传图片'}</span>
                </div>
                {createType === 'ai' && (
                  <>
                    <div className="confirm-item">
                      <span className="confirm-label">描述：</span>
                      <span className="confirm-value">{formData.aiPrompt || '-'}</span>
                    </div>
                    <div className="confirm-item">
                      <span className="confirm-label">风格：</span>
                      <span className="confirm-value">
                        {formData.style === 'modern' ? '现代风格' :
                         formData.style === 'ancient' ? '古风风格' : '卡通风格'}
                      </span>
                    </div>
                  </>
                )}
                {createType === 'upload' && formData.imageFile && (
                  <div className="confirm-item">
                    <span className="confirm-label">文件：</span>
                    <span className="confirm-value">{formData.imageFile.name}</span>
                  </div>
                )}
              </div>
            </div>

            <div className="confirm-section">
              <div className="confirm-title">附加设置</div>
              <label className="checkbox-item">
                <input
                  type="checkbox"
                  checked={formData.autoGenerateVideo}
                  onChange={(e) => updateField('autoGenerateVideo', e.target.checked)}
                />
                <span>创建后自动生成动作视频</span>
              </label>
            </div>
          </div>
        )}

        {/* 操作按钮 */}
        <div className="form-actions">
          <button
            className="btn btn-secondary"
            onClick={() => changeStep(-1)}
            disabled={currentStep === 1}
          >
            上一步
          </button>
          {currentStep < totalSteps ? (
            <button
              className="btn btn-primary"
              onClick={() => changeStep(1)}
            >
              下一步
            </button>
          ) : (
            <button
              className="btn btn-success"
              onClick={handleSubmit}
            >
              创建
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
