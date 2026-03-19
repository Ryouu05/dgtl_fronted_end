import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import './Add.scss';

type GetType = 'upload' | 'record';

// 示例文本库
const SAMPLE_TEXTS = [
  '您好，欢迎使用琥珀AI数字人系统。我是一名智能助手，可以为您提供专业的咨询和服务。如果您有任何问题，请随时告诉我。',
  '人工智能技术正在改变我们的生活。通过深度学习和自然语言处理，我们创造了更加智能、更加人性化的交互体验。',
  '在这春暖花开的季节里，愿您心情愉快，万事如意。让我们一起迎接美好的明天，创造更加精彩的未来。',
  '科技的发展离不开创新与探索。我们始终致力于为用户提供最优质的服务，让科技真正服务于人类的生活。',
  '数字人技术是人工智能与虚拟现实的完美结合。通过语音合成、面部表情模拟等技术，让虚拟角色更加真实生动。'
];

export default function VoiceAdd() {
  const navigate = useNavigate();
  const [getType, setGetType] = useState<GetType>('upload');
  const [formData, setFormData] = useState({
    name: '',
    gender: 'female',
    description: '',
    control: '',
    previewImage: null,
    auditionText: '您好，很高兴为您服务。'
  });
  const [isRecording, setIsRecording] = useState(false);
  const [recordTime, setRecordTime] = useState(0);
  const [currentSampleIndex, setCurrentSampleIndex] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState<Array<{ name: string; size: number; file: File }>>([]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // 模拟提交
    console.log('提交声音数据:', formData);
    // 这里应该调用实际的API
    navigate('/voice');
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleFileUpload = (field: string, file: File | null) => {
    setFormData(prev => ({ ...prev, [field]: file }));

    // 如果是预览图，添加到文件列表
    if (field === 'previewImage' && file) {
      setUploadedFiles(prev => [...prev, {
        name: file.name,
        size: file.size,
        file: file
      }]);
    }
  };

  const toggleRecord = () => {
    setIsRecording(!isRecording);
    if (!isRecording) {
      setRecordTime(0);
      // 开始录制逻辑
    }
    // 停止录制逻辑
  };

  const changeSampleText = () => {
    setCurrentSampleIndex((prev) => (prev + 1) % SAMPLE_TEXTS.length);
  };

  const handleDeleteFile = (index: number) => {
    setUploadedFiles(prev => {
      const newFiles = prev.filter((_, i) => i !== index);
      // 如果删除后没有文件了，清空formData中的previewImage
      if (newFiles.length === 0) {
        setFormData(prev => ({ ...prev, previewImage: null }));
      }
      return newFiles;
    });
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  // 拖拽事件处理
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      const file = files[0];
      if (file.type.startsWith('image/')) {
        handleFileUpload('previewImage', file);
      }
    }
  };

  return (
    <div className="voice-add-page">
      <div className="add-header">
        <Link to="/voice" className="back-btn">
          <i className="fas fa-arrow-left"></i>
        </Link>
        <h1 className="page-title">新增声音</h1>
      </div>

      <form onSubmit={handleSubmit} className="voice-form">
        {/* 获取方式 */}
        <div className="form-section">
          <div className="section-title">获取方式</div>
          <div className="get-type-wrapper">
            <button
              type="button"
              className={`type-option ${getType === 'upload' ? 'active' : ''}`}
              onClick={() => setGetType('upload')}
            >
              <i className="fas fa-cloud-upload-alt"></i>
              <span>上传音频</span>
            </button>
            <button
              type="button"
              className={`type-option ${getType === 'record' ? 'active' : ''}`}
              onClick={() => setGetType('record')}
            >
              <i className="fas fa-microphone"></i>
              <span>录制音频</span>
            </button>
          </div>
        </div>

        {/* 预览图 */}
        <div className="form-section">
          <div className="section-title">预览图</div>
          <div className="form-group">
            <div
              className={`image-upload-area ${isDragging ? 'dragging' : ''}`}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
            >
              <div className="upload-icon">
                <i className="fas fa-image"></i>
              </div>
              <p className="upload-text">点击或拖拽上传预览图</p>
              <p className="upload-hint">支持 JPG、PNG 格式，建议尺寸 200x200px</p>
              <input
                type="file"
                accept="image/*"
                className="file-input"
                onChange={(e) => handleFileUpload('previewImage', e.target.files?.[0] || null)}
              />
            </div>

            {/* 已上传文件列表 */}
            {uploadedFiles.length > 0 && (
              <div className="uploaded-files-list">
                <div className="files-list-header">
                  <span className="files-count">已上传 {uploadedFiles.length} 个文件</span>
                </div>
                {uploadedFiles.map((file, index) => (
                  <div key={index} className="file-item">
                    <div className="file-info">
                      <i className="fas fa-image file-icon"></i>
                      <div className="file-details">
                        <div className="file-name">{file.name}</div>
                        <div className="file-size">{formatFileSize(file.size)}</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="file-delete-btn"
                      onClick={() => handleDeleteFile(index)}
                    >
                      <i className="fas fa-times"></i>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* 基本信息 */}
        <div className="form-section">
          <div className="section-title">基本信息</div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">
                名称 <span className="required">*</span>
              </label>
              <input
                type="text"
                className="form-input"
                placeholder="请输入声音名称"
                value={formData.name}
                onChange={(e) => handleInputChange('name', e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">性别</label>
              <select
                className="form-select"
                value={formData.gender}
                onChange={(e) => handleInputChange('gender', e.target.value)}
              >
                <option value="female">女性</option>
                <option value="male">男性</option>
              </select>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">描述</label>
            <textarea
              className="form-textarea"
              placeholder="请输入声音描述"
              rows={3}
              value={formData.description}
              onChange={(e) => handleInputChange('description', e.target.value)}
            />
          </div>
          <div className="form-group">
            <label className="form-label">控制指令</label>
            <select
              className="form-select"
              value={formData.control}
              onChange={(e) => handleInputChange('control', e.target.value)}
            >
              <option value="">不使用预设指令</option>
              <option value="mandarin">请用普通话表达</option>
              <option value="calm">请用平静的语调</option>
              <option value="cheerful">请用欢快的语调</option>
            </select>
          </div>
        </div>

        {/* 上传音频区域 */}
        {getType === 'upload' && (
          <div className="form-section">
            <div className="section-title">音频上传</div>
            <div className="upload-area">
              <div className="upload-icon">
                <i className="fas fa-file-audio"></i>
              </div>
              <p className="upload-text">拖拽音频文件到此处或点击上传</p>
              <p className="upload-hint">支持 MP3、WAV 格式，不超过30MB，时长3-60秒</p>
              <input
                type="file"
                accept="audio/mp3,audio/wav"
                className="file-input"
                onChange={(e) => handleFileUpload('audio', e.target.files?.[0] || null)}
              />
            </div>
            <div className="recognition-box">
              <div className="recognition-title">自动识别文本</div>
              <div className="recognition-hint">上传后系统将自动解析音频内容</div>
              <textarea
                className="form-textarea"
                placeholder="识别后的文本将显示在这里，您可以手动校验..."
                rows={3}
              />
            </div>
          </div>
        )}

        {/* 录制音频区域 */}
        {getType === 'record' && (
          <div className="form-section">
            <div className="section-title">音频录制</div>
            <div className="sample-text">
              <div className="sample-header">
                <p className="sample-label">请朗读以下文本：</p>
                <button
                  type="button"
                  className="change-sample-btn"
                  onClick={changeSampleText}
                >
                  <i className="fas fa-sync-alt"></i>
                  更换
                </button>
              </div>
              <p className="sample-content">"{SAMPLE_TEXTS[currentSampleIndex]}"</p>
            </div>
            <div className="record-section">
              <button
                type="button"
                className={`record-btn ${isRecording ? 'recording' : ''}`}
                onClick={toggleRecord}
              >
                <i className={`fas fa-${isRecording ? 'stop' : 'microphone'}`}></i>
              </button>
              <div className="record-info">
                <div className="record-status">
                  {isRecording ? '正在录制...' : '点击麦克风开始录制'}
                </div>
                <div className="record-time">
                  {Math.floor(recordTime / 60).toString().padStart(2, '0')}:
                  {(recordTime % 60).toString().padStart(2, '0')} / 01:00
                </div>
              </div>
            </div>
            <div className="progress-bar">
              <div
                className="progress-fill"
                style={{ width: `${(recordTime / 60) * 100}%` }}
              />
            </div>
            <div className="record-actions">
              <button type="button" className="action-btn" disabled>
                <i className="fas fa-play"></i> 播放
              </button>
              <button type="button" className="action-btn">
                <i className="fas fa-redo"></i> 重新录制
              </button>
            </div>
          </div>
        )}

        {/* 可选字段 */}
        <div className="form-section">
          <div className="section-title">试听文本</div>
          <div className="form-group">
            <label className="form-label">试听文本</label>
            <textarea
              className="form-textarea"
              placeholder="用于生成试听音频的文本"
              rows={2}
              value={formData.auditionText}
              onChange={(e) => handleInputChange('auditionText', e.target.value)}
            />
          </div>
        </div>

        {/* 操作按钮 */}
        <div className="form-actions">
          <button type="submit" className="btn-submit">
            <i className="fas fa-magic"></i>
            开始克隆
          </button>
          <Link to="/voice" className="btn-cancel">
            取消
          </Link>
        </div>
      </form>
    </div>
  );
}
