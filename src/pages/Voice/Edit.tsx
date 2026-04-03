import { useState, useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import FileUpload, { type FileInfo } from '@/components/FileUpload';
import FormSelect from '@/components/FormSelect';
import ReadOnlyWrapper from '@/components/ReadOnlyWrapper';
import { GetVoice, UpdateVoice, UploadVoicePreview, PreviewVoice } from '@/api/voice';
import { useToast } from '@/hooks/useToast';
import { getFullImageUrl } from '@/utils/image';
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

export default function VoiceEdit() {
  const navigate = useNavigate();
  const { id } = useParams();
  const { show } = useToast();
  const [getType] = useState<GetType>('upload');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    controlCmd: '',
    previewImage: null as File | null,
    sampleText: ''
  });
  const [isRecording, setIsRecording] = useState(false);
  const [recordTime, setRecordTime] = useState(0);
  const [currentSampleIndex, setCurrentSampleIndex] = useState(0);
  const [uploadedFiles, setUploadedFiles] = useState<FileInfo[]>([]);
  const [resourceOwnerId, setResourceOwnerId] = useState<string | null>(null);
  const [previewAudioUrl, setPreviewAudioUrl] = useState<string>(''); // 试听音频URL
  const [isPlayingPreview, setIsPlayingPreview] = useState(false); // 试听播放状态
  const [isGeneratingPreview, setIsGeneratingPreview] = useState(false); // 生成试听中

  useEffect(() => {
    if (id) {
      loadVoiceData(id);
    }
  }, [id]);

  const loadVoiceData = async (voiceId: string) => {
    setLoading(true);
    try {
      console.log('===== 加载声音数据 =====');
      console.log('声音ID:', voiceId);

      const res = await GetVoice({ id: voiceId }) as any;
      console.log('完整响应:', res);
      console.log('响应码:', res?.code);
      console.log('响应消息:', res?.message);

      if (res?.code === 200) {
        // 尝试多种可能的数据路径
        const data = res?.result || res?.data;
        console.log('结果数据:', data);

        if (!data) {
          console.error('响应中没有数据');
          show('未找到声音数据', { type: 'error' });
          return;
        }

        console.log('解析字段:');
        console.log('- id:', data.id);
        console.log('- name:', data.name);
        console.log('- description:', data.description);
        console.log('- controlCmd:', data.controlCmd || data.control_cmd || data.control);
        console.log('- sampleText:', data.sampleText || data.sample_text || data.auditionText);
        console.log('- status:', data.status);
        console.log('- userId:', data.userId || data.user_id);
        console.log('所有字段名:', Object.keys(data));
        console.log('预览图相关字段:', {
          previewUrl: data.previewUrl,
          PreviewUrl: data.PreviewUrl,
          preview_url: data.preview_url,
          avatar: data.avatar,
          Avatar: data.Avatar,
          icon: data.icon,
          Icon: data.Icon,
          image: data.image,
          Image: data.Image
        });

        const formData = {
          name: data.name || '',
          description: data.description || '',
          controlCmd: data.controlCmd || data.control_cmd || data.control || '',
          previewImage: null,
          sampleText: data.sampleText || data.sample_text || data.auditionText || data.audition_text || data.auditiontext || ''
        };

        console.log('设置表单数据:', formData);
        setFormData(formData);

        // 如果有预览图URL，设置到文件列表中显示
        const previewUrl = data.previewUrl || data.PreviewUrl || '';
        if (previewUrl) {
          setUploadedFiles([{ url: getFullImageUrl(previewUrl), name: '预览图', size: 0 }]);
          console.log('设置预览图:', previewUrl);
        }

        const resourceUserId = data.userId || data.UserId || data.user_id || '';
        const isPublic = !resourceUserId;
        // isPublic 记录日志，无需手动判断权限
        console.log('是否为公共资源(userId为空):', isPublic, 'userId:', resourceUserId);
        console.log('是否为公共资源(userId为空):', isPublic, 'userId:', resourceUserId);

        // 记录资源所属用户ID，用于只读判断
        if (resourceUserId) {
          setResourceOwnerId(String(resourceUserId));
        }
      } else {
        console.error('获取声音数据失败:', res?.code, res?.message);
        show(res?.message || '获取声音数据失败', { type: 'error' });
      }
    } catch (error) {
      console.error('加载声音数据异常:', error);
      show('加载声音数据失败', { type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!id) {
      show('声音ID不存在', { type: 'error' });
      return;
    }

    setSaving(true);
    try {
      // 准备数据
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
        console.log('图片上传响应:', uploadRes);

        if (uploadRes?.code === 200 && uploadRes?.result) {
          const imageUrl = typeof uploadRes.result === 'string'
            ? uploadRes.result
            : uploadRes.result?.url || uploadRes.result?.Url;
          if (imageUrl) {
            payload.previewUrl = imageUrl;
          }
        }
      }

      console.log('更新声音数据:', payload);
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
    }
  };

  const changeSampleText = () => {
    setCurrentSampleIndex((prev) => (prev + 1) % SAMPLE_TEXTS.length);
  };

  // 试听功能 - 使用克隆的音色读出试听文本
  const handlePreview = async () => {
    if (!formData.sampleText.trim()) {
      show('请输入试听文本', { type: 'error' });
      return;
    }

    if (!id) {
      show('声音ID不存在', { type: 'error' });
      return;
    }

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
  };

  if (loading) {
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
        <h1 className="page-title">编辑声音</h1>
      </div>

      <ReadOnlyWrapper ownerId={resourceOwnerId}>
        <form onSubmit={handleSubmit} className="voice-form">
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
              uploadText="点击上传预览图"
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

        {/* 可选字段 */}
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
                disabled={isGeneratingPreview}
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
            </div>
          </div>
        </div>

        {/* 操作按钮 */}
        <div className="form-actions">
          <button type="submit" className="btn-submit" disabled={saving}>
            {saving ? (
              <>
                <i className="fas fa-spinner fa-spin"></i>
                保存中...
              </>
            ) : (
              <>
                <i className="fas fa-save"></i>
                保存修改
              </>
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
