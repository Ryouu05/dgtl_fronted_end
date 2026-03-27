import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import FormSelect from '@/components/FormSelect';
import { SaveFigure, UploadFigureImage } from '@/api/figure';
import { GetUserList } from '@/api/user';
import { useQuotaCheck } from '@/hooks/useQuotaCheck';
import './Add.scss';
import { copyToClipboard } from '../../utils/clipboard';

// 动作类型常量
const ActionType = {
  IDLE: 'idle',
  GREETING: 'greeting',
  EXPLAINING: 'explaining',
  CUSTOM: 'custom'
} as const;

type ActionType = typeof ActionType[keyof typeof ActionType];

// 视频文件接口
interface VideoFile {
  id: string;
  file: File;
  fileName: string;
  fileSize: string;
  triggers: string[];
}

// AI生成任务进度接口
interface GenerationTask {
  actionType: ActionType;
  actionName: string;
  progress: number;
  status: 'pending' | 'generating' | 'completed';
}

interface FormData {
  name: string;
  gender: string;
  description: string;
  aiPrompt: string;
  imageFile: File | null;
  autoGenerateVideo: boolean;
  removeBackground: boolean; // 是否去除背景
}

// 扩展表单数据，包含视频上传相关
interface ExtendedFormData extends FormData {
  createType: 'ai' | 'upload';
  // aiDescription: string;
  isGenerating: boolean;
  aiGenerated: boolean; // AI是否已完成生成
  aiTasks: GenerationTask[];
  aiVideoTriggers: {
    [key in ActionType]: string; // 每个动作类型的触发词
  };
  uploadVideos: {
    [key in ActionType]?: VideoFile[];
  };
}

export default function FigureAdd() {
  const navigate = useNavigate();

  // 先定义 formData，避免初始化顺序问题
  const [formData, setFormData] = useState<ExtendedFormData>({
    name: '',
    gender: 'female',
    description: '',
    aiPrompt: '',
    imageFile: null,
    autoGenerateVideo: true,
    removeBackground: false, // 默认不去除背景
    createType: 'ai',
    isGenerating: false,
    aiGenerated: false,
    aiTasks: [
      { actionType: ActionType.IDLE, actionName: '待机', progress: 0, status: 'pending' },
      { actionType: ActionType.GREETING, actionName: '问候', progress: 0, status: 'pending' },
      { actionType: ActionType.EXPLAINING, actionName: '讲解', progress: 0, status: 'pending' },
      { actionType: ActionType.CUSTOM, actionName: '自定义', progress: 0, status: 'pending' }
    ],
    aiVideoTriggers: {
      [ActionType.IDLE]: '',
      [ActionType.GREETING]: '你好|哈喽|您好|打招呼',
      [ActionType.EXPLAINING]: '讲解|介绍|说明|解释',
      [ActionType.CUSTOM]: '跳个舞|来一段|表演一下'
    },
    uploadVideos: {}
  });

  const [loading, setLoading] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const totalSteps = 3;
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastType, setToastType] = useState<'success' | 'error' | 'info'>('success');

  // 额度检查 hook
  const { canCreateFigure, hasStorageSpace } = useQuotaCheck();

  // 获取用户角色
  const userRole = localStorage.getItem('userRole') || 'user';
  const isAdmin = userRole === 'admin';

  // 资源所有者相关状态
  const [ownerType, setOwnerType] = useState<'system' | 'user'>('system');
  const [userList, setUserList] = useState<any[]>([]);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [selectedUser, setSelectedUser] = useState<any>(null);

  // 触发词编辑弹窗状态
  const [showTriggerModal, setShowTriggerModal] = useState(false);
  const [editingVideo, setEditingVideo] = useState<{ actionType: ActionType; videoId: string } | null>(null);
  const [triggerWords, setTriggerWords] = useState('');

  // 图片预览URL
  const [previewImageUrl, setPreviewImageUrl] = useState<string>('');

  // 加载用户列表
  useEffect(() => {
    const loadUserList = async () => {
      try {
        const res = await GetUserList({ page: 1, pageSize: 1000 }) as any;
        if (res?.code === 200 && res?.result?.records) {
          setUserList(res.result.records);
          console.log('用户列表加载成功:', res.result.records.length);
        }
      } catch (error) {
        console.error('加载用户列表失败:', error);
      }
    };
    loadUserList();
  }, []);

  const showToastMessage = (
    message: string,
    type: 'success' | 'error' | 'info' = 'success'
  ) => {
    setToastMessage(message);
    setToastType(type);
    setShowToast(true);
    setTimeout(() => setShowToast(false), 3000);
  };

  const updateField = (field: keyof ExtendedFormData, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  // 当图片文件变化时创建预览URL
  useEffect(() => {
    if (formData.imageFile) {
      const url = URL.createObjectURL(formData.imageFile);
      setPreviewImageUrl(url);
      // 清理旧的URL
      return () => URL.revokeObjectURL(url);
    } else {
      setPreviewImageUrl('');
    }
  }, [formData.imageFile]);

  const validateStep = (step: number): boolean => {
    if (step === 1) {
      if (!formData.name.trim()) {
        showToastMessage('请输入形象名称', 'error');
        return false;
      }
    } else if (step === 2) {
      // 形象图片验证 - 改为可选（因为后端图片上传接口有问题）
      // if (!formData.imageFile) {
      //   showToastMessage('请上传形象图片', 'error');
      //   return false;
      // }

      // AI生成方式验证
      // if (formData.createType === 'ai' && !formData.aiDescription.trim()) {
      //   showToastMessage('请输入AI描述', 'error');
      //   return false;
      // }

      // 上传文件方式验证
      if (formData.createType === 'upload') {
        const idleVideos = formData.uploadVideos[ActionType.IDLE] || [];
        if (idleVideos.length === 0) {
          showToastMessage('请至少上传1个待机动作视频', 'error');
          return false;
        }
      }
    }
    return true;
  };

  const changeStep = async (direction: number) => {
    const newStep = currentStep + direction;

    // 前进时验证当前步骤
    if (direction > 0 && !validateStep(currentStep)) {
      return;
    }

    // 步骤2 → 步骤3：如果是AI生成方式且还未生成，触发生成逻辑
    if (currentStep === 2 && direction > 0 && formData.createType === 'ai' && !formData.aiGenerated) {
      await startAIGeneration();
      return;
    }

    if (newStep >= 1 && newStep <= totalSteps) {
      setCurrentStep(newStep);
    }
  };

  const handleSubmit = async () => {
    // ===== 额度检查 =====
    console.log('开始额度检查...');

    // 检查是否可以创建形象（仅普通用户）
    const canCreate = await canCreateFigure({ showLoading: true, showAlert: true });
    if (!canCreate) {
      console.log('额度检查失败：无法创建形象');
      return;
    }

    // 检查存储空间（如果有上传图片）
    if (formData.imageFile) {
      const fileSizeMB = formData.imageFile.size / (1024 * 1024);
      const hasSpace = await hasStorageSpace(fileSizeMB, { showLoading: false, showAlert: true });
      if (!hasSpace) {
        console.log('存储空间不足');
        return;
      }
    }

    console.log('✓ 额度检查通过');

    setLoading(true);

    try {
      console.log('开始保存形象数据...');
      console.log('表单数据:', formData);
      console.log('资源所有者:', { ownerType, selectedUserId });

      // 先上传图片获取URL
      let imageUrl = '';
      if (formData.imageFile) {
        console.log('开始上传图片...');
        console.log('图片文件:', formData.imageFile);
        console.log('去除背景:', formData.removeBackground);
        const imageFormData = new FormData();
        imageFormData.append('file', formData.imageFile);
        if (formData.removeBackground) {
          imageFormData.append('removeBackground', '1');
        }

        try {
          const uploadResponse = await UploadFigureImage(imageFormData) as any;
          console.log('图片上传响应:', uploadResponse);
          console.log('响应代码:', uploadResponse?.code);
          console.log('响应结果:', uploadResponse?.result);

          if (uploadResponse?.code === 200 && uploadResponse?.result) {
            // result可能是字符串（URL）或对象（{url: "..."}）
            const rawUrl = typeof uploadResponse.result === 'string'
              ? uploadResponse.result
              : uploadResponse.result.url;
            // 替换后端返回的URL中的IP地址，确保使用当前配置的后端地址
            imageUrl = rawUrl.replace(/http:\/\/192\.168\.0\.\d+:\d+/, 'http://192.168.0.40:10002');
            console.log('图片上传成功，URL:', imageUrl);
          } else {
            // 图片上传失败，但继续创建形象（不带图片）
            console.warn('图片上传失败或未返回URL，将不保存图片信息');
            console.warn('完整响应:', uploadResponse);
            // 不return，继续创建形象
          }
        } catch (uploadError) {
          console.error('图片上传异常:', uploadError);
          // 图片上传失败，但继续创建形象（不带图片）
          console.warn('图片上传异常，将不保存图片信息');
          // 不return，继续创建形象
        }
      }

      // 构建保存数据
      const payload: Record<string, unknown> = {
        name: formData.name,
        gender: formData.gender === 'male' ? 1 : 2, // 1=男，2=女（确保是数字类型）
        description: formData.description,
        createType: formData.createType === 'ai' ? 1 : 2, // 1=AI生成, 2=上传文件
      };

      console.log('=== 检查 gender 字段 ===');
      console.log('formData.gender:', formData.gender);
      console.log('formData.gender 类型:', typeof formData.gender);
      console.log('计算的 gender 值:', payload.gender);
      console.log('payload.gender 类型:', typeof payload.gender);

      // 添加图片URL
      if (imageUrl) {
        payload.previewUrl = imageUrl;
        payload.sourceImageUrl = imageUrl;
      }

      // 添加资源所有者信息（后端通过userId是否为空判断是否为公共资源）
      if (ownerType === 'system') {
        // 公共资源：传空字符串
        payload.userId = '';
      } else if (ownerType === 'user') {
        if (!selectedUserId) {
          showToastMessage('请选择用户', 'error');
          setLoading(false);
          return;
        }
        // 指定用户资源：传具体userId
        payload.userId = selectedUserId;
      }

      console.log('发送保存请求，数据:', payload);

      const response = await SaveFigure(payload) as any;
      console.log('收到保存响应:', response);

      if (response && response.code === 200) {
        console.log('保存成功，返回数据:', response.result);
        showToastMessage('形象创建成功！', 'success');
        setTimeout(() => {
          // 使用时间戳参数强制刷新列表页面
          navigate('/figure?t=' + Date.now());
        }, 1500);
      } else {
        console.error('保存失败，响应码:', response?.code, '消息:', response?.message);
        showToastMessage(response?.message || '创建失败', 'error');
      }
    } catch (error: any) {
      console.error('保存形象异常:', error);
      console.error('错误详情:', {
        message: error.message,
        code: error.code,
        config: error.config,
        response: error.response
      });
      showToastMessage(error.message || error.response?.data?.message || '保存失败，请稍后重试', 'error');
    } finally {
      console.log('请求完成，设置loading为false');
      setLoading(false);
    }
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

  // AI生成进度模拟
  const startAIGeneration = async () => {
    setFormData(prev => ({ ...prev, isGenerating: true }));

    // 重置所有任务状态
    const tasks = formData.aiTasks.map(task => ({
      ...task,
      progress: 0,
      status: 'pending' as 'pending' | 'generating' | 'completed'
    }));
    setFormData(prev => ({ ...prev, aiTasks: tasks }));

    // 依次模拟4个任务的生成进度
    for (let i = 0; i < tasks.length; i++) {
      const task = tasks[i];

      // 开始生成当前任务
      setFormData(prev => ({
        ...prev,
        aiTasks: prev.aiTasks.map(t =>
          t.actionType === task.actionType
            ? { ...t, status: 'generating' }
            : t
        )
      }));

      // 模拟进度 0% → 100%，每10%间隔300ms
      for (let progress = 0; progress <= 100; progress += 10) {
        await new Promise(resolve => setTimeout(resolve, 300));
        setFormData(prev => ({
          ...prev,
          aiTasks: prev.aiTasks.map(t =>
            t.actionType === task.actionType
              ? { ...t, progress }
              : t
          )
        }));
      }

      // 标记当前任务完成
      setFormData(prev => ({
        ...prev,
        aiTasks: prev.aiTasks.map(t =>
          t.actionType === task.actionType
            ? { ...t, status: 'completed', progress: 100 }
            : t
        )
      }));
    }

    // 所有任务完成
    showToastMessage('AI生成完成！请为每个视频配置触发词', 'success');
    setFormData(prev => ({ ...prev, isGenerating: false, aiGenerated: true }));
  };

  // 视频文件上传处理
  const handleVideoUpload = (e: React.ChangeEvent<HTMLInputElement>, actionType: ActionType) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // 验证视频格式
    if (!file.type.includes('webm')) {
      showToastMessage('仅支持WebM格式', 'error');
      return;
    }

    // 验证文件大小（30MB）
    if (file.size > 30 * 1024 * 1024) {
      showToastMessage('视频大小不能超过30MB', 'error');
      return;
    }

    // 检查数量限制
    const currentVideos = formData.uploadVideos[actionType] || [];
    if (currentVideos.length >= 3) {
      showToastMessage('每种动作最多上传3个视频', 'error');
      return;
    }

    // 格式化文件大小
    const formatFileSize = (bytes: number): string => {
      if (bytes < 1024 * 1024) {
        return `${(bytes / 1024).toFixed(1)}KB`;
      }
      return `${(bytes / (1024 * 1024)).toFixed(1)}MB`;
    };

    // 设置默认触发词
    const getDefaultTriggers = (actionType: ActionType): string[] => {
      switch (actionType) {
        case ActionType.GREETING:
          return ['你好', '打个招呼', '哈喽', '您好'];
        case ActionType.EXPLAINING:
          return ['讲解', '介绍', '说明', '解释'];
        case ActionType.CUSTOM:
          return ['跳个舞', '来一段', '表演一下'];
        default:
          return [];
      }
    };

    const newVideo: VideoFile = {
      id: `${actionType}_${Date.now()}`,
      file,
      fileName: file.name,
      fileSize: formatFileSize(file.size),
      triggers: getDefaultTriggers(actionType)
    };

    setFormData(prev => ({
      ...prev,
      uploadVideos: {
        ...prev.uploadVideos,
        [actionType]: [...(prev.uploadVideos[actionType] || []), newVideo]
      }
    }));

    showToastMessage('视频上传成功', 'success');
  };

  // 删除视频
  const handleRemoveVideo = (actionType: ActionType, videoId: string) => {
    setFormData(prev => ({
      ...prev,
      uploadVideos: {
        ...prev.uploadVideos,
        [actionType]: (prev.uploadVideos[actionType] || []).filter(v => v.id !== videoId)
      }
    }));
  };

  // 打开触发词编辑弹窗
  const openTriggerModal = (actionType: ActionType, videoId: string) => {
    const videos = formData.uploadVideos[actionType] || [];
    const video = videos.find(v => v.id === videoId);
    if (video) {
      setEditingVideo({ actionType, videoId });
      setTriggerWords(video.triggers.join(','));
      setShowTriggerModal(true);
    }
  };

  // 保存触发词
  const saveTrigger = () => {
    if (editingVideo) {
      const { actionType, videoId } = editingVideo;
      const newTriggers = triggerWords.split(',').map(t => t.trim()).filter(t => t);

      setFormData(prev => ({
        ...prev,
        uploadVideos: {
          ...prev.uploadVideos,
          [actionType]: (prev.uploadVideos[actionType] || []).map(v =>
            v.id === videoId ? { ...v, triggers: newTriggers } : v
          )
        }
      }));

      showToastMessage('触发词保存成功', 'success');
    }
    setShowTriggerModal(false);
    setEditingVideo(null);
    setTriggerWords('');
  };

  // 获取动作类型的中文名称
  const getActionTypeName = (actionType: ActionType): string => {
    switch (actionType) {
      case ActionType.IDLE:
        return '待机动作';
      case ActionType.GREETING:
        return '打招呼动作';
      case ActionType.EXPLAINING:
        return '讲解动作';
      case ActionType.CUSTOM:
        return '特定动作';
    }
  };

  // 判断动作类型是否必填
  const isActionRequired = (actionType: ActionType): boolean => {
    return actionType === ActionType.IDLE;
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
          <div className="step-label">预览确认</div>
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
              <FormSelect
                value={formData.gender}
                onChange={(e) => updateField('gender', e.target.value)}
              >
                <option value="female">女性</option>
                <option value="male">男性</option>
              </FormSelect>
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

            {/* 资源所有者选择 */}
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
                <label className="form-label">选择用户</label>
                <FormSelect
                  value={selectedUserId}
                  onChange={(e) => {
                    const user = userList.find(u => u.id === e.target.value);
                    setSelectedUserId(e.target.value);
                    setSelectedUser(user);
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

        {/* 步骤2: 创建方式 */}
        {currentStep === 2 && (
          <div className="step-content">
            <h2 className="section-title">创建方式</h2>

            {/* 方式标签切换 */}
            <div className="create-type-tabs">
              <button
                className={`type-tab ${formData.createType === 'ai' ? 'active' : ''}`}
                onClick={() => setFormData(prev => ({ ...prev, createType: 'ai' }))}
              >
                <i className="fas fa-robot"></i>
                AI生成
              </button>
              <button
                className={`type-tab ${formData.createType === 'upload' ? 'active' : ''}`}
                onClick={() => setFormData(prev => ({ ...prev, createType: 'upload' }))}
              >
                <i className="fas fa-upload"></i>
                上传文件
              </button>
            </div>

            {/* AI生成方式 */}
            {formData.createType === 'ai' && !formData.isGenerating && (
              <>
                {/* 形象图片上传 */}
                <div className="form-group">
                  <label className="form-label">
                    形象图片 <span className="required">*</span>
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
                    </div>
                    {formData.imageFile && (
                      <div className="file-info">
                        <i className="fas fa-check-circle"></i>
                        <span>{formData.imageFile.name}</span>
                      </div>
                    )}
                  </div>

                  {/* 去除背景选项 */}
                  {formData.imageFile && (
                    <div className="form-group" style={{ marginTop: '16px' }}>
                      <label className="form-label">去除背景</label>
                      <div className="remove-background-options">
                        <label className={`radio-option ${!formData.removeBackground ? 'active' : ''}`}>
                          <input
                            type="radio"
                            name="removeBackground"
                            checked={!formData.removeBackground}
                            onChange={() => updateField('removeBackground', false)}
                          />
                          <span className="radio-label">否</span>
                          <span className="radio-desc">数字人使用原图背景，更换背景功能受限</span>
                        </label>
                        <label className={`radio-option ${formData.removeBackground ? 'active' : ''}`}>
                          <input
                            type="radio"
                            name="removeBackground"
                            checked={formData.removeBackground}
                            onChange={() => updateField('removeBackground', true)}
                          />
                          <span className="radio-label">是</span>
                          <span className="radio-desc">去除背景后，配置数字人时可更换背景</span>
                        </label>
                      </div>
                    </div>
                  )}
                </div>

                {/* AI描述输入 */}
                {/*<div className="form-group">*/}
                {/*  <label className="form-label">*/}
                {/*    AI描述 <span className="required">*</span>*/}
                {/*  </label>*/}
                {/*  <textarea*/}
                {/*    className="form-textarea"*/}
                {/*    placeholder="请描述您想要的数字人形象，如：一位穿着职业装的年轻女性，面带微笑，发型时尚..."*/}
                {/*    value={formData.aiDescription}*/}
                {/*    onChange={(e) => updateField('aiDescription', e.target.value)}*/}
                {/*    rows={5}*/}
                {/*  />*/}
                {/*  <span className="form-hint">点击下一步后，系统将自动生成4种动作视频</span>*/}
                {/*</div>*/}
              </>
            )}

            {/* 上传文件方式 */}
            {formData.createType === 'upload' && (
              <>
                {/* 形象图片上传 */}
                <div className="form-group">
                  <label className="form-label">
                    形象图片 <span className="required">*</span>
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
                    </div>
                    {formData.imageFile && (
                      <div className="file-info">
                        <i className="fas fa-check-circle"></i>
                        <span>{formData.imageFile.name}</span>
                      </div>
                    )}
                  </div>

                  {/* 去除背景选项 */}
                  {formData.imageFile && (
                    <div className="form-group" style={{ marginTop: '16px' }}>
                      <label className="form-label">去除背景</label>
                      <div className="remove-background-options">
                        <label className={`radio-option ${!formData.removeBackground ? 'active' : ''}`}>
                          <input
                            type="radio"
                            name="removeBackground"
                            checked={!formData.removeBackground}
                            onChange={() => updateField('removeBackground', false)}
                          />
                          <span className="radio-label">否</span>
                          <span className="radio-desc">数字人使用原图背景，更换背景功能受限</span>
                        </label>
                        <label className={`radio-option ${formData.removeBackground ? 'active' : ''}`}>
                          <input
                            type="radio"
                            name="removeBackground"
                            checked={formData.removeBackground}
                            onChange={() => updateField('removeBackground', true)}
                          />
                          <span className="radio-label">是</span>
                          <span className="radio-desc">去除背景后，配置数字人时可更换背景</span>
                        </label>
                      </div>
                    </div>
                  )}
                </div>

                {/* 4种动作视频上传区域 */}
                {[ActionType.IDLE, ActionType.GREETING, ActionType.EXPLAINING, ActionType.CUSTOM].map(actionType => {
                  const videos = formData.uploadVideos[actionType] || [];
                  const isRequired = isActionRequired(actionType);
                  const actionName = getActionTypeName(actionType);

                  return (
                    <div key={actionType} className="action-video-section">
                      <div className="action-section-header">
                        <h3 className="action-section-title">
                          {actionName}
                          {isRequired && <span className="required"> *</span>}
                        </h3>
                        {videos.length < 3 && (
                          <label className="btn-upload-video">
                            <i className="fas fa-plus"></i>
                            添加视频
                            <input
                              type="file"
                              accept="video/webm"
                              onChange={(e) => handleVideoUpload(e, actionType)}
                              className="hidden-input"
                            />
                          </label>
                        )}
                      </div>

                      {videos.length === 0 ? (
                        <div className="empty-videos-hint">
                          {isRequired ? '请至少上传1个待机动作视频' : '可选，最多3个'}
                        </div>
                      ) : (
                        <div className="video-list">
                          {videos.map(video => (
                            <div key={video.id} className="video-item-expanded">
                              <div className="video-header">
                                <div className="video-thumbnail">
                                  <i className="fas fa-play video-icon"></i>
                                </div>
                                <div className="video-info">
                                  <div className="video-name">{video.fileName}</div>
                                  <div className="video-meta">{video.fileSize}</div>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveVideo(actionType, video.id)}
                                  className="btn-delete-video"
                                  title="删除视频"
                                >
                                  <i className="fas fa-trash"></i>
                                </button>
                              </div>
                              <div className="video-trigger-section">
                                <label className="form-label">
                                  触发词
                                  {actionType === ActionType.IDLE && <span className="required"> *</span>}
                                </label>
                                <input
                                  type="text"
                                  className="form-input"
                                  placeholder="多个触发词用竖线分隔，如：你好|哈喽|您好"
                                  value={video.triggers.join(',')}
                                  onChange={(e) => {
                                    const newTriggers = e.target.value.split(',').map(t => t.trim()).filter(t => t);
                                    setFormData(prev => ({
                                      ...prev,
                                      uploadVideos: {
                                        ...prev.uploadVideos,
                                        [actionType]: (prev.uploadVideos[actionType] || []).map(v =>
                                          v.id === video.id ? { ...v, triggers: newTriggers } : v
                                        )
                                      }
                                    }));
                                  }}
                                />
                                <span className="form-hint">
                                  {actionType === ActionType.IDLE
                                    ? '待机动作通常不需要触发词，可以留空'
                                    : '输入触发后播放此视频的关键词，多个用逗号分隔'
                                  }
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      <span className="form-hint">
                        支持WebM格式，单个视频不超过30MB，每种动作最多3个
                      </span>
                    </div>
                  );
                })}
              </>
            )}

            {/* AI生成进度视图 */}
            {formData.isGenerating && (
              <div className="generation-progress-view">
                <h3 className="progress-view-title">AI正在生成动作视频...</h3>
                <div className="tasks-container">
                  {formData.aiTasks.map(task => (
                    <div key={task.actionType} className={`task-progress-card task-${task.status}`}>
                      <div className="task-icon">
                        {task.status === 'completed' && <i className="fas fa-check-circle"></i>}
                        {task.status === 'generating' && <i className="fas fa-spinner fa-spin"></i>}
                        {task.status === 'pending' && <i className="fas fa-clock"></i>}
                      </div>
                      <div className="task-info">
                        <div className="task-name">{task.actionName}</div>
                        <div className="task-status">
                          {task.status === 'completed' && '已完成'}
                          {task.status === 'generating' && `生成中... ${task.progress}%`}
                          {task.status === 'pending' && '等待中'}
                        </div>
                      </div>
                      {task.status === 'generating' && (
                        <div className="task-progress-bar">
                          <progress value={task.progress} max="100" className="progress-bar"></progress>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* AI生成完成后的触发词配置 */}
            {formData.createType === 'ai' && formData.aiGenerated && !formData.isGenerating && (
              <div className="ai-triggers-config-view">
                <h3 className="config-view-title">AI生成完成！请为每个视频配置触发词</h3>
                <div className="generated-videos-container">
                  {formData.aiTasks.map(task => (
                    <div key={task.actionType} className="generated-video-card">
                      <div className="video-header">
                        <div className="video-icon-wrapper">
                          <i className="fas fa-video video-icon"></i>
                        </div>
                        <div className="video-info">
                          <h4 className="video-title">{task.actionName}</h4>
                          <span className="video-status-badge status-completed">已生成</span>
                        </div>
                      </div>
                      <div className="trigger-config-section">
                        <label className="form-label">
                          触发词
                          {task.actionType === ActionType.IDLE && <span className="required"> *</span>}
                        </label>
                        <input
                          type="text"
                          className="form-input"
                          placeholder="多个触发词用逗号分隔，如：你好,打个招呼,哈喽"
                          value={formData.aiVideoTriggers[task.actionType]}
                          onChange={(e) => {
                            setFormData(prev => ({
                              ...prev,
                              aiVideoTriggers: {
                                ...prev.aiVideoTriggers,
                                [task.actionType]: e.target.value
                              }
                            }));
                          }}
                        />
                        <span className="form-hint">
                          {task.actionType === ActionType.IDLE
                            ? '待机动作通常不需要触发词，可以留空'
                            : '输入触发后播放此视频的关键词，多个用逗号分隔'
                          }
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="config-summary">
                  <p className="summary-text">
                    <i className="fas fa-info-circle"></i>
                    已为 {formData.aiTasks.length} 个视频配置触发词，点击下一步继续
                  </p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* 步骤3: 预览确认 */}
        {currentStep === 3 && (
          <div className="step-content">
            <h2 className="section-title">预览确认</h2>
            <div className="preview-section">
              <div className="preview-card">
                <div className="preview-image">
                  {previewImageUrl ? (
                    <img
                      src={previewImageUrl}
                      alt="形象预览"
                      className="preview-img"
                    />
                  ) : (
                    <i className="fas fa-user preview-icon"></i>
                  )}
                </div>
                <div className="preview-info">
                  <h3 className="preview-name">{formData.name || '未命名形象'}</h3>
                  <p className="preview-meta">
                    <span className="preview-gender">{formData.gender === 'female' ? '女性' : '男性'}</span>
                    {formData.description && <span> · {formData.description}</span>}
                  </p>
                  <p className="preview-type">
                    <span className="type-badge">{formData.createType === 'ai' ? 'AI生成' : '上传文件'}</span>
                  </p>
                </div>
              </div>
            </div>

            {/* AI生成方式的视频预览 */}
            {formData.createType === 'ai' && formData.aiGenerated && (
              <div className="preview-videos-section">
                <div className="preview-section-header">
                  <h3 className="preview-section-title">生成的视频及触发词</h3>
                  {/* 重新生成按钮 - 仅管理员可见 */}
                  {isAdmin && (
                    <button
                      className="btn-regenerate"
                      onClick={() => {
                        if (confirm('确定要重新生成视频吗？这将覆盖当前已生成的视频。')) {
                          startAIGeneration();
                        }
                      }}
                      disabled={formData.isGenerating}
                      title="重新生成所有视频"
                    >
                      <i className={`fas fa-sync-alt ${formData.isGenerating ? 'fa-spin' : ''}`}></i>
                      {formData.isGenerating ? '生成中...' : '重新生成'}
                    </button>
                  )}
                </div>
                <div className="preview-videos-grid">
                  {formData.aiTasks.map(task => {
                    const triggers = formData.aiVideoTriggers[task.actionType];
                    return (
                      <div key={task.actionType} className="preview-video-item">
                        <div className="preview-video-header">
                          <i className="fas fa-video preview-video-icon"></i>
                          <span className="preview-video-name">{task.actionName}</span>
                        </div>
                        <div className="preview-video-triggers">
                          <span className="triggers-label">触发词：</span>
                          <span className="triggers-value">
                            {triggers || <span className="triggers-empty">未设置</span>}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 上传文件方式的视频预览 */}
            {formData.createType === 'upload' && Object.keys(formData.uploadVideos).length > 0 && (
              <div className="preview-videos-section">
                <h3 className="preview-section-title">上传的视频及触发词</h3>
                <div className="preview-videos-grid">
                  {Object.entries(formData.uploadVideos).map(([actionType, videos]) =>
                    videos?.map(video => (
                      <div key={video.id} className="preview-video-item">
                        <div className="preview-video-header">
                          <i className="fas fa-video preview-video-icon"></i>
                          <span className="preview-video-name">{video.fileName}</span>
                        </div>
                        <div className="preview-video-triggers">
                          <span className="triggers-label">触发词：</span>
                          <span className="triggers-value">
                            {video.triggers.length > 0 ? video.triggers.join(', ') : <span className="triggers-empty">未设置</span>}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
            {/* 确认信息 */}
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
                  <span className="confirm-value">{formData.createType === 'ai' ? 'AI生成' : '上传文件'}</span>
                </div>
                {formData.createType === 'ai' && (
                  <>
                    <div className="confirm-item">
                      <span className="confirm-label">风格：</span>
                      <span className="confirm-value">
                        {formData.style === 'modern' ? '现代风格' :
                         formData.style === 'ancient' ? '古风风格' : '卡通风格'}
                      </span>
                    </div>
                    <div className="confirm-item">
                      <span className="confirm-label">生成视频：</span>
                      <span className="confirm-value">{formData.aiTasks.length} 个视频</span>
                    </div>
                    {formData.aiTasks.map(task => {
                      const triggers = formData.aiVideoTriggers[task.actionType];
                      return (
                        <div key={task.actionType} className="confirm-item">
                          <span className="confirm-label">{task.actionName}触发词：</span>
                          <span className="confirm-value">{triggers || '未设置'}</span>
                        </div>
                      );
                    })}
                  </>
                )}
                {formData.createType === 'upload' && formData.imageFile && (
                  <div className="confirm-item">
                    <span className="confirm-label">形象图片：</span>
                    <span className="confirm-value">{formData.imageFile.name}</span>
                  </div>
                )}
                {formData.createType === 'upload' && (
                  <div className="confirm-item">
                    <span className="confirm-label">动作视频：</span>
                    <span className="confirm-value">
                      {Object.values(formData.uploadVideos).flat().length} 个视频
                    </span>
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
              disabled={loading}
            >
              {loading ? '创建中...' : '创建'}
            </button>
          )}
        </div>
      </div>

      {/* 触发词编辑弹窗 */}
      {showTriggerModal && (
        <div className="modal-overlay" onClick={() => setShowTriggerModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h3 className="modal-title">编辑触发词</h3>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">触发词</label>
                <textarea
                  value={triggerWords}
                  onChange={(e) => setTriggerWords(e.target.value)}
                  className="form-textarea"
                  rows={3}
                  placeholder="多个触发词用逗号分隔，如：你好,打个招呼,哈喽"
                />
                <span className="form-hint">多个触发词用逗号或顿号分隔</span>
              </div>
            </div>
            <div className="modal-actions">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setShowTriggerModal(false)}
              >
                取消
              </button>
              <button type="button" className="btn-primary" onClick={saveTrigger}>
                保存
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
