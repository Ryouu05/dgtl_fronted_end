import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import FileUpload, { type FileInfo } from '@/components/FileUpload';
import FormSelect from '@/components/FormSelect';
import ReadOnlyWrapper from '@/components/ReadOnlyWrapper';
import { GetVoice, SaveVoice, UpdateVoice, VoiceToText, SynthesizeSpeech, UploadVoicePreview, PreviewVoice } from '@/api/voice';
import { GetUserList } from '@/api/user';
import { useQuotaCheck } from '@/hooks/useQuotaCheck';
import { useToast } from '@/hooks/useToast';
import { isAdmin } from '@/utils/auth';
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
  const { id } = useParams();
  const { show } = useToast();
  const [searchParams] = useSearchParams();
  const fromParam = searchParams.get('from') || 'system';

  // 是否为编辑模式
  const isEdit = !!id;
  const isAdminUser = isAdmin();
  const currentUserId = localStorage.getItem('userId') || '';

  // 额度检查 hook
  const { canCloneVoice } = useQuotaCheck();

  const [getType, setGetType] = useState<GetType>('upload');
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    controlCmd: '',
    previewImage: null as File | null,
    sampleText: '您好，很高兴为您服务。',
    enabled: true
  });
  const [isRecording, setIsRecording] = useState(false);
  const [recordTime, setRecordTime] = useState(0);
  const [currentSampleIndex, setCurrentSampleIndex] = useState(0);
  const [uploadedFiles, setUploadedFiles] = useState<FileInfo[]>([]);
  const [uploadedAudioFiles, setUploadedAudioFiles] = useState<FileInfo[]>([]);
  const [ownerType, setOwnerType] = useState<'system' | 'user'>(fromParam === 'mine' ? 'user' : 'system');
  const [userList, setUserList] = useState<any[]>([]);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [pageLoading, setPageLoading] = useState(false);
  const [resourceOwnerId, setResourceOwnerId] = useState<string | null>(null);
  const readOnlyOwnerId = isEdit ? resourceOwnerId : currentUserId;

  // 录音相关状态
  const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(null);
  const [recordedChunks, setRecordedChunks] = useState<Blob[]>([]);
  const [recordedAudioUrl, setRecordedAudioUrl] = useState<string>('');
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const [audioStream, setAudioStream] = useState<MediaStream | null>(null);
  const [isRecognizing, setIsRecognizing] = useState(false); // ASR识别状态
  const [micPermission, setMicPermission] = useState<PermissionState | null>(null); // 麦克风权限状态
  const [micBlockedReason, setMicBlockedReason] = useState(''); // 麦克风不可用原因（非权限拒绝）
  const audioFileInputRef = useRef<HTMLInputElement>(null); // 音频文件 input ref
  const [isCloned, setIsCloned] = useState(false); // 声音是否已克隆（TTS合成完成）
  const [isCloning, setIsCloning] = useState(false); // 是否正在克隆
  const [previewAudioUrl, setPreviewAudioUrl] = useState<string>(''); // 试听音频URL
  const [isPlayingPreview, setIsPlayingPreview] = useState(false); // 试听播放状态
  const [isGeneratingPreview, setIsGeneratingPreview] = useState(false); // 生成试听中

  // 加载用户列表
  useEffect(() => {
    if (isAdminUser) {
      loadUserList();
    }
  }, []);

  // 编辑模式加载已有数据
  useEffect(() => {
    if (id) {
      loadVoiceData(id);
    }
  }, [id]);

  // 检查麦克风权限状态（不主动申请）
  useEffect(() => {
    if (isEdit) return; // 编辑模式不需要麦克风权限
    const checkMicPermission = async () => {
      try {
        if (typeof window !== 'undefined' && !window.isSecureContext) {
          setMicBlockedReason('当前页面不是安全上下文（HTTPS 或 localhost），浏览器会阻止麦克风权限申请。');
          return;
        }
        setMicBlockedReason('');

        if (navigator.permissions && navigator.permissions.query) {
          const result = await navigator.permissions.query({ name: 'microphone' as PermissionName });
          setMicPermission(result.state);
          result.addEventListener('change', () => {
            setMicPermission(result.state);
          });
        }
      } catch (err) {
        console.log('无法查询麦克风权限状态:', err);
      }
    };
    checkMicPermission();
  }, [isEdit]);

  const loadUserList = async () => {
    try {
      const res = await GetUserList({ page: 1, pageSize: 1000 }) as any;
      if (res?.code === 200) {
        let records = res?.result?.records || res?.result?.list || res?.result || [];
        if (!Array.isArray(records)) {
          records = [];
        }

        // 处理字段映射（Go后端返回大写字段名）
        const mappedRecords = records.map((item: any) => ({
          id: item.Id || item.id || item.baseEntity?.id || '',
          name: item.Name || item.name || item.baseEntity?.name || '',
          code: item.Code || item.code || '',
          phone: item.Phone || item.phone || '',
          email: item.Email || item.email || ''
        }));

        setUserList(mappedRecords);
      }
    } catch (error) {
      console.error('Voice: 加载用户列表异常:', error);
    }
  };

  // 编辑模式：加载已有声音数据
  const loadVoiceData = async (voiceId: string) => {
    setPageLoading(true);
    try {
      const res = await GetVoice({ id: voiceId }) as any;

      if (res?.code === 200) {
        const data = res?.result || res?.data;

        if (!data) {
          show('未找到声音数据', { type: 'error' });
          return;
        }

        setFormData({
          name: data.name || '',
          description: data.description || '',
          controlCmd: data.controlCmd || data.control_cmd || data.control || '',
          previewImage: null,
          sampleText: data.sampleText || data.sample_text || data.auditionText || data.audition_text || data.auditiontext || ''
        });

        // 如果有预览图URL，设置到文件列表中显示
        const previewUrl = data.previewUrl || data.PreviewUrl || '';
        if (previewUrl) {
          setUploadedFiles([{ url: previewUrl, name: '预览图', size: 0 }]);
        }

        // 记录资源所属用户ID，用于只读判断
        const resourceUserId = data.userId || data.UserId || data.user_id || '';
        if (resourceUserId) {
          setResourceOwnerId(String(resourceUserId));
        }
      } else {
        show(res?.message || '获取声音数据失败', { type: 'error' });
      }
    } catch (error) {
      console.error('加载声音数据异常:', error);
      show('加载声音数据失败', { type: 'error' });
    } finally {
      setPageLoading(false);
    }
  };

  // 新增模式提交
  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await handleSave();
  };

  // 克隆声音（TTS合成）
  const handleClone = async () => {
    if (!formData.name.trim()) {
      show('请输入声音名称', { type: 'error' });
      return;
    }

    if (!formData.sampleText.trim()) {
      show('请输入试听文本', { type: 'error' });
      return;
    }

    // ===== 额度检查 =====
    const canClone = await canCloneVoice({ showLoading: true, showAlert: true });
    if (!canClone) {
      return;
    }

    setIsCloning(true);
    try {
      const res = await SynthesizeSpeech({ text: formData.sampleText }) as any;

      if (res?.code === 200 && res?.result?.url) {
        const audioUrl = res.result.url;
        setTtsAudioUrl(audioUrl);
        setIsCloned(true);

        // 自动播放试听
        const audio = new Audio(audioUrl);
        audio.onended = () => setIsPlayingTTS(false);
        audio.play().catch(err => console.error('播放失败:', err));
      } else {
        show('声音克隆失败，请重试', { type: 'error' });
      }
    } catch (error) {
      console.error('克隆异常:', error);
      show('声音克隆失败，请重试', { type: 'error' });
    } finally {
      setIsCloning(false);
    }
  };

  // 新增模式：保存声音
  const handleSave = async () => {
    // 检查是否上传了音频文件
    if (getType === 'upload' && !formData.audio) {
      show('请上传音频文件', { type: 'error' });
      return;
    }

    // 检查是否录制了音频
    if (getType === 'record' && !recordedAudioUrl) {
      show('请录制音频', { type: 'error' });
      return;
    }

    setLoading(true);
    try {
      // 准备音频文件
      const audioFile = getType === 'upload' ? (formData.audio as File) : null;
      let fileToUpload: File | null = null;

      if (getType === 'upload' && audioFile) {
        fileToUpload = audioFile;
      } else if (getType === 'record' && recordedChunks.length > 0) {
        const recordedBlob = new Blob(recordedChunks, { type: 'audio/webm' });
        fileToUpload = new File([recordedBlob], 'recorded_audio.wav', { type: 'audio/wav' });
      }

      // 创建 FormData，一次性提交所有数据
      const formDataSubmit = new FormData();
      formDataSubmit.append('name', formData.name);
      if (formData.description) {
        formDataSubmit.append('description', formData.description);
      }
      if (formData.controlCmd) {
        formDataSubmit.append('controlCmd', formData.controlCmd);
      }
      if (formData.sampleText) {
        formDataSubmit.append('sampleText', formData.sampleText);
      }
      if (formData.previewImage) {
        formDataSubmit.append('previewImage', formData.previewImage as File);
      }
      if (fileToUpload) {
        formDataSubmit.append('file', fileToUpload);
      }

      // 添加状态
      formDataSubmit.append('status', formData.enabled ? '1' : '2');

      // 处理资源所有者类型
      if (isAdminUser) {
        if (ownerType === 'system') {
          formDataSubmit.append('userId', '');
        } else if (ownerType === 'user') {
          if (!selectedUserId) {
            show('请选择用户', { type: 'error' });
            return;
          }
          formDataSubmit.append('userId', selectedUserId);
        }
      } else {
        if (!currentUserId) {
          show('用户信息获取失败，请重新登录', { type: 'error' });
          return;
        }
        formDataSubmit.append('userId', currentUserId);
      }

      const res = await SaveVoice(formDataSubmit as any) as any;

      if (res?.code === 200) {
        show('保存成功', { type: 'success' });
        navigate(`/voice?from=${fromParam}&t=` + Date.now());
      } else {
        show(res?.message || '保存失败', { type: 'error' });
      }
    } catch (error: any) {
      console.error('保存异常:', error);
      show(error.message || '保存失败', { type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  // 编辑模式：保存修改
  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!id) {
      show('声音ID不存在', { type: 'error' });
      return;
    }

    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        id,
        name: formData.name,
        description: formData.description,
        controlCmd: formData.controlCmd,
        sampleText: formData.sampleText
      };

      // 如果上传了新的预览图，先上传图片
      if (uploadedFiles.length > 0 && uploadedFiles[0].file) {
        const formDataUpload = new FormData();
        formDataUpload.append('file', uploadedFiles[0].file);

        const uploadRes = await UploadVoicePreview(formDataUpload) as any;

        if (uploadRes?.code === 200 && uploadRes?.result) {
          const imageUrl = typeof uploadRes.result === 'string'
            ? uploadRes.result
            : uploadRes.result?.url || uploadRes.result?.Url;
          if (imageUrl) {
            payload.previewUrl = imageUrl;
          }
        }
      }

      const res = await UpdateVoice(payload) as any;

      if (res?.code === 200) {
        show('保存成功', { type: 'success' });
        navigate('/voice?t=' + Date.now());
      } else {
        show(res?.message || '保存失败', { type: 'error' });
      }
    } catch (error: any) {
      console.error('保存失败:', error);
      show(error.message || '保存失败', { type: 'error' });
    } finally {
      setSaving(false);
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
      // 开始录制 - 在用户点击时申请权限
      try {
        if (typeof window !== 'undefined' && !window.isSecureContext) {
          const reason = '当前地址不是 HTTPS（或 localhost），浏览器不会弹出麦克风授权。请改用 HTTPS 域名访问。';
          setMicBlockedReason(reason);
          alert(reason);
          return;
        }

        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          setMicBlockedReason('当前浏览器不支持麦克风录制，请使用最新版 Chrome/Edge。');
          show('您的浏览器不支持麦克风访问，请使用现代浏览器并确保使用 HTTPS 协议', { type: 'warning' });
          return;
        }

        // 申请麦克风权限
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        setMicBlockedReason('');
        setAudioStream(stream);
        setMicPermission('granted');

        const recorder = new MediaRecorder(stream);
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
      } catch (err: any) {
        console.error('录制失败:', err);
        if (err.name === 'NotAllowedError') {
          setMicBlockedReason('麦克风权限被拒绝，请在浏览器地址栏左侧站点权限中改为"允许"。');
          show('麦克风权限被拒绝。请在浏览器地址栏中允许麦克风访问权限。', { type: 'warning' });
          setMicPermission('denied');
        } else if (err.name === 'NotFoundError') {
          setMicBlockedReason('未检测到麦克风设备，请检查系统音频输入设备。');
          show('未找到麦克风设备，请检查设备连接', { type: 'error' });
        } else if (err.name === 'NotReadableError') {
          setMicBlockedReason('麦克风被其他应用占用或系统层面不可读，请关闭占用程序后重试。');
          show('麦克风当前不可用，可能被其他应用占用。', { type: 'error' });
        } else if (err.name === 'SecurityError') {
          setMicBlockedReason('浏览器安全策略阻止了录音，请检查是否为 HTTPS 页面。');
          show('浏览器安全策略阻止了录音，请检查页面访问协议。', { type: 'error' });
        } else {
          setMicBlockedReason(err?.message || '未知错误导致麦克风不可用。');
          show('无法启动录音: ' + err.message, { type: 'error' });
        }
      }
    } else {
      // 停止录制
      if (mediaRecorder && mediaRecorder.state !== 'inactive') {
        mediaRecorder.stop();
      }
      // 停止所有音轨
      if (audioStream) {
        audioStream.getTracks().forEach(track => track.stop());
        setAudioStream(null);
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
      const formData = new FormData();
      formData.append('file', audioFile);

      const res = await VoiceToText(formData) as any;

      let recognizedText = '';

      if (res?.code === 200) {
        if (res?.result?.text) {
          recognizedText = res.result.text;
        } else if (res?.result?.data?.text) {
          recognizedText = res.result.data.text;
        } else if (res?.data?.text) {
          recognizedText = res.data.text;
        } else if (typeof res?.result === 'string') {
          recognizedText = res.result;
        }
      }

      if (recognizedText) {
        setFormData(prev => ({ ...prev, sampleText: recognizedText }));
      }
    } catch (error) {
      console.error('ASR识别失败:', error);
    } finally {
      setIsRecognizing(false);
    }
  };

  // 试听功能 - 使用克隆的音色读出试听文本
  const handlePreview = async () => {
    if (!formData.sampleText.trim()) {
      show('请输入试听文本', { type: 'error' });
      return;
    }

    // 编辑模式：使用 PreviewVoice 接口
    if (isEdit && id) {
      setIsGeneratingPreview(true);
      setIsPlayingPreview(true);
      try {
        const res = await PreviewVoice({
          voiceId: id,
          text: formData.sampleText
        }) as any;

        console.log('试听响应:', res);

        // axios blob请求返回完整response对象，blob在data字段中
        const blob = res?.data;
        if (blob && blob instanceof Blob) {
          const audioUrl = URL.createObjectURL(blob);
          setPreviewAudioUrl(audioUrl);

          const audio = new Audio(audioUrl);
          audio.onended = () => {
            setIsPlayingPreview(false);
            URL.revokeObjectURL(audioUrl);
          };
          audio.play().catch(err => {
            console.error('播放失败:', err);
            show('播放失败，请重试', { type: 'error' });
            setIsPlayingPreview(false);
          });
        } else {
          console.error('响应数据格式错误:', res);
          show('语音生成失败，请重试', { type: 'error' });
          setIsPlayingPreview(false);
        }
      } catch (error) {
        console.error('试听调用失败:', error);
        show('语音生成失败，请重试', { type: 'error' });
        setIsPlayingPreview(false);
      } finally {
        setIsGeneratingPreview(false);
      }
    } else {
      // 新增模式：提示用户先保存
      show('请先保存声音后再试听', { type: 'warning' });
    }
  };

  const changeSampleText = () => {
    setCurrentSampleIndex((prev) => (prev + 1) % SAMPLE_TEXTS.length);
  };

  // 加载已有数据时的 loading
  if (pageLoading) {
    return (
      <div className="voice-add-page">
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>加载中...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="voice-add-page">
      <div className="add-header">
        <Link to="/voice" className="back-btn">
          <i className="fas fa-arrow-left"></i>
        </Link>
        <h1 className="page-title">{isEdit ? '编辑声音' : '新增声音'}</h1>
      </div>

      <ReadOnlyWrapper ownerId={readOnlyOwnerId}>
        <form onSubmit={isEdit ? handleEditSubmit : handleAddSubmit} className="voice-form">
          {/* 资源所有者 - 仅新增模式的管理员可见 */}
          {!isEdit && isAdminUser && (
          <div className="form-section">
            <div className="section-title">资源所有者</div>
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
          )}

          {/* 获取方式 - 仅新增模式 */}
          {!isEdit && (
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
          )}

          {/* 预览图 */}
          <div className="form-section">
            <div className="section-title">预览图</div>
            <div className="form-group">
              <FileUpload
                accept="image/*"
                maxFiles={1}
                maxImageCount={1}
                showImagePreview={true}
                maxSize={5 * 1024 * 1024}
                files={uploadedFiles}
                onFilesChange={handlePreviewFilesChange}
                uploadText={isEdit ? "点击上传预览图" : "点击或拖拽上传预览图"}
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
                value={formData.controlCmd}
                onChange={(e) => handleInputChange('controlCmd', e.target.value)}
              >
                <option value="">不使用预设指令</option>
                <option value="mandarin">请用普通话表达</option>
                <option value="calm">请用平静的语调</option>
                <option value="cheerful">请用欢快的语调</option>
              </FormSelect>
            </div>
          </div>

          {/* 上传音频区域 - 仅新增模式 */}
          {!isEdit && getType === 'upload' && (
          <div className="form-section">
            <div className="section-title">音频上传</div>
            <FileUpload
              accept=".mp3,.wav,audio/mpeg,audio/wav,audio/*"
              maxFiles={1}
              maxSize={30 * 1024 * 1024}
              files={uploadedAudioFiles}
              onFilesChange={(files) => {
                setUploadedAudioFiles(files);
                handleFileUpload('audio', files[0]?.file ?? null);
              }}
              uploadText="拖拽音频文件到此处或点击上传"
              uploadHint="支持 MP3、WAV 格式，不超过30MB，时长3-60秒"
              icon={<i className="fas fa-file-audio"></i>}
            />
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
                value={formData.sampleText}
                onChange={(e) => handleInputChange('sampleText', e.target.value)}
              />
            </div>
          </div>
          )}

          {/* 录制音频区域 - 仅新增模式 */}
          {!isEdit && getType === 'record' && (
          <div className="form-section">
            <div className="section-title">音频录制</div>

            {/* 麦克风不可用警告 */}
            {(micPermission === 'denied' || !!micBlockedReason) && (
              <div className="mic-warning-box">
                <i className="fas fa-exclamation-triangle"></i>
                <div className="mic-warning-content">
                  <h4>麦克风不可用</h4>
                  <p>{micBlockedReason || '录音功能需要麦克风权限。请确保：'}</p>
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
                className={`record-btn ${isRecording ? 'recording' : ''} ${(micPermission === 'denied' || !!micBlockedReason) ? 'disabled' : ''}`}
                onClick={toggleRecord}
                disabled={micPermission === 'denied' || !!micBlockedReason}
              >
                <i className={`fas fa-${isRecording ? 'stop' : 'microphone'}`}></i>
              </button>
              <div className="record-info">
                <div className="record-status">
                  {micBlockedReason
                    ? '当前环境无法启用录音'
                    : micPermission === 'denied'
                    ? '麦克风权限被拒绝'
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

          {/* 试听文本 */}
          <div className="form-section">
            <div className="section-title">试听文本</div>
            <div className="form-group">
              <label className="form-label">试听文本</label>
              <textarea
                className="form-textarea"
                placeholder="用于生成试听音频的文本"
                rows={2}
                value={formData.sampleText}
                onChange={(e) => handleInputChange('sampleText', e.target.value)}
              />
              <div className="preview-btn-wrapper">
                <button
                  type="button"
                  className="preview-btn"
                  onClick={handlePreview}
                  disabled={isGeneratingPreview || !isEdit}
                >
                  {isGeneratingPreview ? (
                    <>
                      <i className="fas fa-spinner fa-spin"></i>
                      生成中...
                    </>
                  ) : isPlayingPreview ? (
                    <>
                      <i className="fas fa-volume-up"></i>
                      播放中...
                    </>
                  ) : (
                    <>
                      <i className="fas fa-play"></i>
                      试听
                    </>
                  )}
                </button>
                {!isEdit && (
                  <span className="preview-hint">保存后可试听</span>
                )}
              </div>
            </div>
          </div>

          {/* 状态设置 - 仅新增模式的管理员可见 */}
          {!isEdit && isAdminUser && (
          <div className="form-section">
            <div className="section-title">状态设置</div>
            <label className="checkbox-item">
              <input
                type="checkbox"
                checked={formData.enabled}
                onChange={(e) => setFormData(prev => ({ ...prev, enabled: e.target.checked }))}
              />
              <span>创建后立即启用</span>
            </label>
          </div>
          )}

          {/* 操作按钮 */}
          <div className="form-actions">
            <button type="submit" className="btn-submit" disabled={isEdit ? saving : (loading || isCloning)}>
              {isEdit ? (
                saving ? (
                  <>
                    <i className="fas fa-spinner fa-spin"></i>
                    保存中...
                  </>
                ) : (
                  <>
                    <i className="fas fa-save"></i>
                    保存修改
                  </>
                )
              ) : (
                isCloning ? (
                  <>
                    <i className="fas fa-spinner fa-spin"></i>
                    克隆中...
                  </>
                ) : loading ? (
                  <>
                    <i className="fas fa-spinner fa-spin"></i>
                    保存中...
                  </>
                ) : isCloned ? (
                  <>
                    <i className="fas fa-check"></i>
                    完成创建
                  </>
                ) : (
                  <>
                    <i className="fas fa-magic"></i>
                    开始克隆
                  </>
                )
              )}
            </button>
            <Link to="/voice" className="btn-cancel">
              取消
            </Link>
          </div>
        </form>
      </ReadOnlyWrapper>
    </div>
  );
}
