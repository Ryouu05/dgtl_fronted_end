import { useState, useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import './Add.scss';

type GetType = 'upload' | 'record';

export default function VoiceEdit() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [getType, setGetType] = useState<GetType>('upload');
  const [formData, setFormData] = useState({
    name: '温柔女声',
    gender: 'female',
    description: '温柔亲切的女声，适合客服场景',
    control: '',
    previewImage: null,
    auditionText: '您好，很高兴为您服务。'
  });
  const [isRecording, setIsRecording] = useState(false);
  const [recordTime, setRecordTime] = useState(0);

  useEffect(() => {
    // 模拟加载声音数据
    console.log('加载声音 ID:', id);
    // 这里应该调用实际的API获取数据
  }, [id]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    console.log('更新声音数据:', formData);
    // 这里应该调用实际的API
    navigate('/voice');
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleFileUpload = (field: string, file: File | null) => {
    setFormData(prev => ({ ...prev, [field]: file }));
  };

  const toggleRecord = () => {
    setIsRecording(!isRecording);
    if (!isRecording) {
      setRecordTime(0);
    }
  };

  return (
    <div className="voice-add-page">
      <div className="add-header">
        <Link to="/voice" className="back-btn">
          <i className="fas fa-arrow-left"></i>
        </Link>
        <h1 className="page-title">编辑声音</h1>
      </div>

      <form onSubmit={handleSubmit} className="voice-form">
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

        {/* 可选字段 */}
        <div className="form-section">
          <div className="section-title">
            可选
            <span className="section-hint">预览图、试听文本</span>
          </div>
          <div className="form-group">
            <label className="form-label">预览图</label>
            <input
              type="file"
              accept="image/*"
              className="file-input"
              onChange={(e) => handleFileUpload('previewImage', e.target.files?.[0] || null)}
            />
          </div>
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
            <i className="fas fa-save"></i>
            保存修改
          </button>
          <Link to="/voice" className="btn-cancel">
            取消
          </Link>
        </div>
      </form>
    </div>
  );
}
