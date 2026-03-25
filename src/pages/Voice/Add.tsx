import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import FileUpload, { type FileInfo } from '@/components/FileUpload';
import FormSelect from '@/components/FormSelect';
import { SaveVoice } from '@/api/voice';
import { GetUserList } from '@/api/user';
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
  const [uploadedFiles, setUploadedFiles] = useState<FileInfo[]>([]);
  const [ownerType, setOwnerType] = useState<'system' | 'user'>('system');
  const [userList, setUserList] = useState<any[]>([]);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadUserList();
  }, []);

  const loadUserList = async () => {
    try {
      console.log('Voice: 开始加载用户列表...');
      const res = await GetUserList({ page: 1, pageSize: 1000 }) as any;
      console.log('Voice: 用户列表响应:', res);
      console.log('Voice: 响应码:', res?.code);
      console.log('Voice: 响应结果:', res?.result);

      if (res?.code === 200) {
        const records = res?.result?.records || res?.result?.list || [];
        console.log('Voice: 用户列表数据:', records);
        console.log('Voice: 用户数量:', records.length);
        setUserList(records);
      } else {
        console.error('Voice: 获取用户列表失败，响应码:', res?.code);
      }
    } catch (error) {
      console.error('Voice: 加载用户列表异常:', error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    setLoading(true);
    try {
      const payload: Record<string, unknown> = {
        name: formData.name,
        gender: formData.gender === 'male' ? '男' : '女',
        description: formData.description,
      };

      if (ownerType === 'system') {
        payload.isSystem = true;
        payload.userId = 'system';
      } else if (ownerType === 'user') {
        if (!selectedUserId) {
          alert('请选择用户');
          return;
        }
        payload.isSystem = false;
        payload.userId = selectedUserId;
      }

      console.log('提交声音数据:', payload);
      const res = await SaveVoice(payload) as any;
      if (res?.code === 200) {
        alert('保存成功');
        navigate('/voice?t=' + Date.now());
      } else {
        alert(res?.message || '保存失败');
      }
    } catch (error: any) {
      console.error('保存失败:', error);
      alert(error.message || '保存失败');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleFileUpload = (field: string, file: File | null) => {
    setFormData(prev => ({ ...prev, [field]: file }));
  };

  const handlePreviewFilesChange = (files: FileInfo[]) => {
    setUploadedFiles(files);
    setFormData(prev => ({
      ...prev,
      previewImage: files[0]?.file ?? null
    }));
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
            <FileUpload
              accept="image/*"
              maxFiles={1}
              maxSize={5 * 1024 * 1024}
              files={uploadedFiles}
              onFilesChange={handlePreviewFilesChange}
              uploadText="点击或拖拽上传预览图"
              uploadHint="支持 JPG、PNG 格式，建议尺寸 200x200px"
              icon={<i className="fas fa-image"></i>}
            />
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
              <FormSelect
                value={formData.gender}
                onChange={(e) => handleInputChange('gender', e.target.value)}
              >
                <option value="female">女性</option>
                <option value="male">男性</option>
              </FormSelect>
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
            <FormSelect
              value={formData.control}
              onChange={(e) => handleInputChange('control', e.target.value)}
            >
              <option value="">不使用预设指令</option>
              <option value="mandarin">请用普通话表达</option>
              <option value="calm">请用平静的语调</option>
              <option value="cheerful">请用欢快的语调</option>
            </FormSelect>
          </div>

          <div className="form-group">
            <label className="form-label">资源所有者</label>
            <div className="radio-group" style={{ display: 'flex', gap: '20px' }}>
              <label className="radio-item">
                <input
                  type="radio"
                  name="ownerType"
                  value="system"
                  checked={ownerType === 'system'}
                  onChange={(e) => setOwnerType(e.target.value as 'system' | 'user')}
                />
                <span>公共资源</span>
              </label>
              <label className="radio-item">
                <input
                  type="radio"
                  name="ownerType"
                  value="user"
                  checked={ownerType === 'user'}
                  onChange={(e) => setOwnerType(e.target.value as 'system' | 'user')}
                />
                <span>指定用户</span>
              </label>
            </div>
          </div>

          {ownerType === 'user' && (
            <div className="form-group">
              <label className="form-label">
                用户 <span className="required">*</span>
              </label>
              <FormSelect
                value={selectedUserId}
                onChange={(e) => setSelectedUserId(e.target.value)}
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
          <button type="submit" className="btn-submit" disabled={loading}>
            {loading ? (
              <>
                <i className="fas fa-spinner fa-spin"></i>
                保存中...
              </>
            ) : (
              <>
                <i className="fas fa-magic"></i>
                开始克隆
              </>
            )}
          </button>
          <Link to="/voice" className="btn-cancel">
            取消
          </Link>
        </div>
      </form>
    </div>
  );
}
