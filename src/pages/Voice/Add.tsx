import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import FileUpload, { type FileInfo } from '@/components/FileUpload';
import FormSelect from '@/components/FormSelect';
import { SaveVoice, UploadVoiceAudio, VoiceToText, SynthesizeSpeech } from '@/api/voice';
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

  // 录音相关状态
  const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(null);
  const [recordedChunks, setRecordedChunks] = useState<Blob[]>([]);
  const [recordedAudioUrl, setRecordedAudioUrl] = useState<string>('');
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const [audioStream, setAudioStream] = useState<MediaStream | null>(null);
  const [isRecognizing, setIsRecognizing] = useState(false); // ASR识别状态
  const [ttsAudioUrl, setTtsAudioUrl] = useState<string>(''); // TTS试听音频URL
  const [isPlayingTTS, setIsPlayingTTS] = useState(false); // TTS播放状态
  const [micAvailable, setMicAvailable] = useState<boolean | null>(null); // 麦克风可用状态
  const audioFileInputRef = useRef<HTMLInputElement>(null); // 音频文件 input ref

  // 页面加载时申请麦克风权限
  useEffect(() => {
    const initMicrophone = async () => {
      // 检查浏览器是否支持 MediaDevices API
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        console.warn('浏览器不支持 MediaDevices API 或页面未使用 HTTPS');
        setMicAvailable(false);
        return;
      }

      try {
        console.log('正在申请麦克风权限...');
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        console.log('麦克风权限已获取');
        setAudioStream(stream);
        setMicAvailable(true);
      } catch (err: any) {
        console.error('麦克风权限申请失败:', err);
        setMicAvailable(false);

        // 根据错误类型给出提示
        if (err.name === 'NotAllowedError') {
          console.warn('用户拒绝了麦克风权限');
        } else if (err.name === 'NotFoundError') {
          console.warn('未找到麦克风设备');
        }
      }
    };

    initMicrophone();

    // 加载用户列表
    loadUserList();

    // 清理函数：组件卸载时释放资源
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
      if (recordedAudioUrl) {
        URL.revokeObjectURL(recordedAudioUrl);
      }
      // 组件卸载时才释放 stream
      if (audioStream) {
        audioStream.getTracks().forEach(track => track.stop());
      }
    };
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

    // 检查是否上传了音频文件
    if (getType === 'upload' && !formData.audio) {
      alert('请上传音频文件');
      return;
    }

    // 检查是否录制了音频
    if (getType === 'record' && !recordedAudioUrl) {
      alert('请录制音频');
      return;
    }

    setLoading(true);
    try {
      // 先上传音频文件获取 URL
      let audioUrl = '';
      const audioFile = getType === 'upload' ? (formData.audio as File) : null;
      const recordedBlob = getType === 'record' && recordedChunks.length > 0
        ? new Blob(recordedChunks, { type: 'audio/webm' })
        : null;

      if (audioFile || recordedBlob) {
        const fileToUpload = audioFile || (recordedBlob
          ? new File([recordedBlob], 'recorded_audio.webm', { type: 'audio/webm' })
          : null);

        if (fileToUpload) {
          const formDataUpload = new FormData();
          formDataUpload.append('file', fileToUpload);

          console.log('正在上传音频文件...');
          const uploadRes = await UploadVoiceAudio(formDataUpload) as any;
          console.log('音频上传响应:', uploadRes);

          if (uploadRes?.code === 200 && uploadRes?.result?.url) {
            audioUrl = uploadRes.result.url;
            console.log('音频上传成功，URL:', audioUrl);
          } else {
            alert('音频上传失败，请重试');
            setLoading(false);
            return;
          }
        }
      }

      const payload: Record<string, unknown> = {
        name: formData.name,
        gender: formData.gender === 'male' ? 2 : 1, // 后端定义：1=女，2=男
        description: formData.description,
      };

      // 添加音频URL
      if (audioUrl) {
        payload.audioUrl = audioUrl;
      }

      if (ownerType === 'system') {
        // 公共资源：不传 userId
      } else if (ownerType === 'user') {
        if (!selectedUserId) {
          alert('请选择用户');
          setLoading(false);
          return;
        }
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

    // 如果移除文件，清空 file input
    if (field === 'audio' && !file && audioFileInputRef.current) {
      audioFileInputRef.current.value = '';
    }

    // 如果上传的是音频文件，调用 ASR 识别
    if (field === 'audio' && file) {
      // 异步调用 ASR，不阻塞 UI
      recognizeAudio(file);
    }
  };

  const handlePreviewFilesChange = (files: FileInfo[]) => {
    setUploadedFiles(files);
    setFormData(prev => ({
      ...prev,
      previewImage: files[0]?.file ?? null
    }));
  };

  const toggleRecord = async () => {
    if (!isRecording) {
      // 开始录制
      if (micAvailable === false) {
        alert('麦克风不可用，请确保页面使用 HTTPS 协议访问，并允许麦克风权限');
        return;
      }

      if (!audioStream) {
        // 尝试重新获取麦克风权限
        try {
          if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            alert('您的浏览器不支持麦克风访问，请使用现代浏览器并确保使用 HTTPS 协议');
            return;
          }
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          setAudioStream(stream);
          setMicAvailable(true);
        } catch (err) {
          alert('无法获取麦克风权限，请在浏览器设置中允许访问');
          return;
        }
      }

      try {
        const recorder = new MediaRecorder(audioStream);
        const chunks: Blob[] = [];

        recorder.ondataavailable = (e) => {
          if (e.data.size > 0) {
            chunks.push(e.data);
          }
        };

        recorder.onstop = async () => {
          const blob = new Blob(chunks, { type: 'audio/webm' });
          const url = URL.createObjectURL(blob);
          setRecordedChunks(chunks);
          setRecordedAudioUrl(url);
          // 将音频文件保存到 formData
          const file = new File([blob], 'recorded_audio.webm', { type: 'audio/webm' });
          setFormData(prev => ({ ...prev, audio: file }));

          // 调用 ASR 接口识别音频
          await recognizeAudio(file);
        };

        recorder.start();
        setMediaRecorder(recorder);
        setIsRecording(true);
        setRecordTime(0);

        // 开始计时
        timerRef.current = setInterval(() => {
          setRecordTime((prev) => {
            if (prev >= 60) {
              // 达到60秒自动停止
              toggleRecord();
              return prev;
            }
            return prev + 1;
          });
        }, 1000);
      } catch (err) {
        console.error('开始录制失败:', err);
        alert('开始录制失败，请重试');
      }
    } else {
      // 停止录制（不释放 stream，保留用于下次录制）
      if (mediaRecorder && mediaRecorder.state !== 'inactive') {
        mediaRecorder.stop();
      }
      setIsRecording(false);
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }
  };

  // ASR 语音识别
  const recognizeAudio = async (audioFile: File) => {
    setIsRecognizing(true);
    try {
      console.log('开始ASR识别:', audioFile.name);
      const formData = new FormData();
      formData.append('file', audioFile);

      const res = await VoiceToText(formData) as any;
      console.log('ASR识别完整响应:', JSON.stringify(res));

      // 尝试多种响应格式
      let recognizedText = '';

      if (res?.code === 200) {
        // 格式1: res.result.text
        if (res?.result?.text) {
          recognizedText = res.result.text;
        }
        // 格式2: res.result.data.text
        else if (res?.result?.data?.text) {
          recognizedText = res.result.data.text;
        }
        // 格式3: res.data.text
        else if (res?.data?.text) {
          recognizedText = res.data.text;
        }
        // 格式4: 直接在 result 中
        else if (typeof res?.result === 'string') {
          recognizedText = res.result;
        }
      }

      console.log('识别结果文本:', recognizedText);

      if (recognizedText) {
        // 将识别结果填充到试听文本
        setFormData(prev => ({ ...prev, auditionText: recognizedText }));
        console.log('已更新试听文本:', recognizedText);
      } else {
        console.warn('ASR识别未返回文本，响应:', res);
      }
    } catch (error) {
      console.error('ASR识别失败:', error);
    } finally {
      setIsRecognizing(false);
    }
  };

  // TTS 语音合成试听
  const handleTTSPlay = async (text: string) => {
    if (!text.trim()) return;

    setIsPlayingTTS(true);
    try {
      console.log('TTS合成文本:', text);

      // 调用 TTS 接口
      const res = await SynthesizeSpeech({ text }) as any;
      console.log('TTS响应:', res);

      if (res?.code === 200 && res?.result?.url) {
        const audioUrl = res.result.url;
        setTtsAudioUrl(audioUrl);

        // 自动播放
        const audio = new Audio(audioUrl);
        audio.onended = () => setIsPlayingTTS(false);
        audio.play().catch(err => console.error('播放失败:', err));
      } else {
        alert('语音合成失败，请重试');
        setIsPlayingTTS(false);
      }
    } catch (error) {
      console.error('TTS调用失败:', error);
      alert('语音合成失败，请重试');
      setIsPlayingTTS(false);
    }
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
            <div
              className={`upload-area ${formData.audio ? 'has-file' : ''}`}
              onClick={() => {
                if (formData.audio) {
                  // 点击已上传文件区域不触发 input
                  return;
                }
                audioFileInputRef.current?.click();
              }}
              style={formData.audio ? { cursor: 'default' } : {}}
            >
              <div className="upload-icon">
                <i className={`fas fa-${formData.audio ? 'check-circle' : 'file-audio'}`}></i>
              </div>
              <p className="upload-text">
                {formData.audio ? '音频文件已选择' : '拖拽音频文件到此处或点击上传'}
              </p>
              <p className="upload-hint">
                {formData.audio
                  ? `${formData.audio.name} (${(formData.audio.size / 1024).toFixed(1)} KB)`
                  : '支持 MP3、WAV 格式，不超过30MB，时长3-60秒'
                }
              </p>
              {!formData.audio && (
                <input
                  ref={audioFileInputRef}
                  type="file"
                  accept="audio/mp3,audio/wav,audio/mpeg"
                  className="file-input"
                  onChange={(e) => handleFileUpload('audio', e.target.files?.[0] || null)}
                />
              )}
              {formData.audio && (
                <button
                  type="button"
                  className="change-file-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    audioFileInputRef.current?.click();
                  }}
                >
                  更换文件
                </button>
              )}
            </div>
            <div className="recognition-box">
              <div className="recognition-title">
                自动识别文本
                {isRecognizing && <span className="recognizing-status"> (识别中...)</span>}
              </div>
              <div className="recognition-hint">
                {isRecognizing
                  ? '正在识别音频内容，请稍候...'
                  : '上传后系统将自动解析音频内容'}
              </div>
              <textarea
                className="form-textarea"
                placeholder="识别后的文本将显示在这里，您可以手动校验..."
                rows={3}
                value={formData.auditionText}
                onChange={(e) => handleInputChange('auditionText', e.target.value)}
              />
            </div>
          </div>
        )}

        {/* 录制音频区域 */}
        {getType === 'record' && (
          <div className="form-section">
            <div className="section-title">音频录制</div>

            {/* 麦克风不可用警告 */}
            {micAvailable === false && (
              <div className="mic-warning-box">
                <i className="fas fa-exclamation-triangle"></i>
                <div className="mic-warning-content">
                  <h4>麦克风不可用</h4>
                  <p>录音功能需要麦克风权限。请确保：</p>
                  <ul>
                    <li>页面使用 HTTPS 协议访问（本地 localhost 除外）</li>
                    <li>浏览器已允许麦克风权限</li>
                    <li>设备有可用的麦克风</li>
                  </ul>
                  <button
                    type="button"
                    className="switch-to-upload-btn"
                    onClick={() => setGetType('upload')}
                  >
                    <i className="fas fa-cloud-upload-alt"></i>
                    切换到上传模式
                  </button>
                </div>
              </div>
            )}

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
                className={`record-btn ${isRecording ? 'recording' : ''} ${micAvailable === false ? 'disabled' : ''}`}
                onClick={toggleRecord}
                disabled={micAvailable === false}
              >
                <i className={`fas fa-${isRecording ? 'stop' : 'microphone'}`}></i>
              </button>
              <div className="record-info">
                <div className="record-status">
                  {micAvailable === false
                    ? '麦克风不可用'
                    : isRecording
                    ? '正在录制...'
                    : '点击麦克风开始录制'}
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
              <button
                type="button"
                className="action-btn"
                disabled={!recordedAudioUrl}
                onClick={() => {
                  if (recordedAudioUrl) {
                    const audio = new Audio(recordedAudioUrl);
                    audio.play();
                  }
                }}
              >
                <i className="fas fa-play"></i> 播放
              </button>
              <button
                type="button"
                className="action-btn"
                onClick={() => {
                  // 清除之前的录音
                  setRecordedChunks([]);
                  setRecordedAudioUrl('');
                  setRecordTime(0);
                }}
              >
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
            <div className="input-with-action">
              <textarea
                className="form-textarea"
                placeholder="用于生成试听音频的文本"
                rows={2}
                value={formData.auditionText}
                onChange={(e) => handleInputChange('auditionText', e.target.value)}
              />
              <button
                type="button"
                className="btn-audio"
                onClick={() => handleTTSPlay(formData.auditionText)}
                disabled={!formData.auditionText.trim()}
                title="试听"
              >
                <i className="fas fa-volume-up"></i>
              </button>
            </div>
            {ttsAudioUrl && (
              <audio src={ttsAudioUrl} controls className="tts-audio" />
            )}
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
