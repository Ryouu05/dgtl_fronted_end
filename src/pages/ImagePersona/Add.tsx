import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import FileUpload from '@/components/FileUpload';
import FormSelect from '@/components/FormSelect';
import MobileCirclePreview, {
  DEFAULT_MOBILE_CIRCLE_POSITION,
} from '@/components/MobileCirclePreview';
import { useQuotaCheck } from '@/hooks/useQuotaCheck';
import { useToast } from '@/hooks/useToast';
import {
  createFigure,
  fetchFigureEditViewData,
  fetchFigureTaskStatus,
  uploadFigureImageAsset,
} from '@/services/figure.service';
import { fetchScriptManagementData } from '@/services/copywriting.service';
import { fetchUserSelectOptions } from '@/services/user.service';
import type { FileInfo } from '@/components/FileUpload';
import type {
  FigureEditViewData,
  FigureGender,
  FigureUploadVideosMap,
  MobileCirclePosition,
} from '@/types/figure.types';
import type { UserSelectOption } from '@/types/user.types';
import { isAdmin } from '@/utils/auth';
import {
  ACTION_TYPE,
  ACTION_TYPE_LABELS,
  CREATE_TYPE,
  type ActionType,
  type CreateType,
} from '@/utils/constants';
import { updateVideoFiles, updateVideoTriggers, validateTriggers } from './helpers';
import './Add.scss';

const AI_TASK_POLL_INTERVAL_MS = 15000;
const UPLOAD_TASK_POLL_INTERVAL_MS = 5000;
const AI_TASK_STATUS_PENDING = 0;
const AI_TASK_STATUS_RUNNING = 1;
const AI_TASK_STATUS_DONE = 2;
const AI_TASK_STATUS_FAILED = 3;

interface FigureAddFormData {
  name: string;
  gender: FigureGender;
  description: string;
  aiPrompt: string;
  imageFile: File | null;
  removeBackground: boolean;
  createType: CreateType;
  uploadVideos: FigureUploadVideosMap;
  targetUserType: 'system' | 'user';
  selectedUserId: string;
  enabled: boolean;
  /** 绉诲姩绔渾鍦堜綅缃?*/
  mobileCirclePosition: MobileCirclePosition;
}

const getAiTaskStatusText = (status: number | null): string => {
  if (status === AI_TASK_STATUS_DONE) return '已完成';
  if (status === AI_TASK_STATUS_FAILED) return '生成失败';
  if (status === AI_TASK_STATUS_RUNNING) return '生成中';
  if (status === AI_TASK_STATUS_PENDING) return '排队中';
  return '准备中';
};

const getAiTaskProgressValue = (status: number | null): number => {
  if (status === AI_TASK_STATUS_DONE || status === AI_TASK_STATUS_FAILED) return 100;
  if (status === AI_TASK_STATUS_RUNNING) return 65;
  if (status === AI_TASK_STATUS_PENDING) return 20;
  return 5;
};

const getAiTaskCardClassName = (status: number | null): string => {
  if (status === AI_TASK_STATUS_DONE) return 'task-completed';
  if (status === AI_TASK_STATUS_FAILED) return 'task-failed';
  if (status === AI_TASK_STATUS_RUNNING) return 'task-generating';
  return 'task-pending';
};

const AI_PROGRESS_STEPS = [
  {
    key: 'submit',
    title: '任务创建',
    resolveStatus: () => AI_TASK_STATUS_DONE,
  },
  {
    key: 'generate',
    title: '视频生成',
    resolveStatus: (taskStatus: number | null) => {
      if (taskStatus === AI_TASK_STATUS_FAILED) return AI_TASK_STATUS_FAILED;
      if (taskStatus === AI_TASK_STATUS_DONE) return AI_TASK_STATUS_DONE;
      if (taskStatus === AI_TASK_STATUS_RUNNING) return AI_TASK_STATUS_RUNNING;
      return AI_TASK_STATUS_PENDING;
    },
  },
  {
    key: 'archive',
    title: '结果回写',
    resolveStatus: (taskStatus: number | null, hasResult: boolean) => {
      if (taskStatus === AI_TASK_STATUS_FAILED) return AI_TASK_STATUS_FAILED;
      if (taskStatus === AI_TASK_STATUS_DONE && hasResult) return AI_TASK_STATUS_DONE;
      if (taskStatus === AI_TASK_STATUS_DONE) return AI_TASK_STATUS_RUNNING;
      return AI_TASK_STATUS_PENDING;
    },
  },
] as const;

const hasAllAiVideosReady = (result: FigureEditViewData | null): boolean => {
  if (!result) {
    return false;
  }

  return [
    ACTION_TYPE.IDLE,
    ACTION_TYPE.GREETING,
    ACTION_TYPE.EXPLAINING,
    ACTION_TYPE.CUSTOM,
  ].every((actionType) => (result.videosMap[actionType] || []).length > 0);
};

const getExpectedUploadVideoCount = (uploadVideos: FigureUploadVideosMap): number =>
  Object.values(uploadVideos).reduce((total, groups) => (
    total + (groups || []).reduce((sum, group) => sum + group.files.length, 0)
  ), 0);

const getProcessedUploadVideoCount = (result: FigureEditViewData | null): number => {
  if (!result) {
    return 0;
  }

  return Object.values(result.videosMap)
    .flat()
    .filter((video) => Boolean(video.movUrl?.trim() || video.zipUrl?.trim()))
    .length;
};

const hasAllUploadedVideosReady = (
  result: FigureEditViewData | null,
  expectedCount: number,
): boolean => {
  if (!result || expectedCount <= 0) {
    return false;
  }

  const totalCount = Object.values(result.videosMap).flat().length;
  const processedCount = getProcessedUploadVideoCount(result);

  return totalCount >= expectedCount && processedCount >= expectedCount;
};

export default function FigureAdd() {
  const navigate = useNavigate();
  const toast = useToast();
  const isAdminUser = isAdmin();
  const { canCreateFigure, hasStorageSpace } = useQuotaCheck();
  const [searchParams] = useSearchParams();
  const from = searchParams.get('from') || 'system';

  const showUploadOption = isAdminUser;
  const showTriggerFields = isAdminUser;
  const showUserSelector = isAdminUser;

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isAiImageUploading, setIsAiImageUploading] = useState(false);
  const [aiImageUploadUrl, setAiImageUploadUrl] = useState('');
  const [aiAvatarId, setAiAvatarId] = useState('');
  const [aiTaskStatus, setAiTaskStatus] = useState<number | null>(null);
  const [aiTaskError, setAiTaskError] = useState('');
  const [aiGeneratedResult, setAiGeneratedResult] = useState<FigureEditViewData | null>(null);
  const [uploadAvatarId, setUploadAvatarId] = useState('');
  const [uploadExpectedVideoCount, setUploadExpectedVideoCount] = useState(0);
  const [uploadProcessedVideoCount, setUploadProcessedVideoCount] = useState(0);
  const [uploadTaskActive, setUploadTaskActive] = useState(false);
  const [uploadTaskError, setUploadTaskError] = useState('');
  const [userList, setUserList] = useState<UserSelectOption[]>([]);
  const aiImageUploadSeqRef = useRef(0);

  // 鏂囨绠＄悊閰嶇疆
  const [scriptConfig, setScriptConfig] = useState({
    avatarPrompts: {
      idle: '专业主播风格，动作自然流畅，表情生动亲切',
      greeting: '友好打招呼，表情热情自然，手势得体大方',
      explaining: '专业讲解风格，条理清晰明了，手势配合讲解内容',
      custom: '个性化动作设计，突出特色和亮点'
    },
    videoTriggers: {
      idle: '',
      greeting: '你好,打招呼,哈喽',
      explaining: '讲解,介绍,说明',
      custom: '跳个舞,来一段'
    }
  });

  const [formData, setFormData] = useState<FigureAddFormData>({
    name: '',
    gender: 'female',
    description: '',
    aiPrompt: '',
    imageFile: null,
    removeBackground: false,
    createType: CREATE_TYPE.AI,
    uploadVideos: {},
    targetUserType: 'system',
    selectedUserId: '',
    enabled: true,
    mobileCirclePosition: { ...DEFAULT_MOBILE_CIRCLE_POSITION },
  });

  // 鍥剧墖棰勮 URL锛堥伩鍏嶅湪 JSX 涓弽澶?createObjectURL 瀵艰嚧娉勬紡锛?
  const imagePreviewUrl = useMemo(() => {
    if (!formData.imageFile) return '';
    return URL.createObjectURL(formData.imageFile);
  }, [formData.imageFile]);

  useEffect(() => {
    return () => {
      if (imagePreviewUrl) {
        URL.revokeObjectURL(imagePreviewUrl);
      }
    };
  }, [imagePreviewUrl]);

  const showAIGenerationView =
    formData.createType === CREATE_TYPE.AI &&
    aiAvatarId.trim() !== '' &&
    aiTaskStatus !== null;

  const showUploadProcessingView =
    formData.createType === CREATE_TYPE.UPLOAD &&
    uploadAvatarId.trim() !== '' &&
    uploadExpectedVideoCount > 0;

  const isAiTaskActive =
    showAIGenerationView &&
    (aiTaskStatus === AI_TASK_STATUS_PENDING || aiTaskStatus === AI_TASK_STATUS_RUNNING);

  const generatedVideoSummaries = useMemo(() => {
    if (!aiGeneratedResult) {
      return [];
    }

    return Object.entries(aiGeneratedResult.videosMap)
      .flatMap(([actionType, videos]) =>
        videos.map((video) => ({
          id: video.id,
          title: ACTION_TYPE_LABELS[actionType as ActionType] ?? video.name ?? '鍔ㄤ綔瑙嗛',
          triggerWords: video.triggerWords,
        })),
      );
  }, [aiGeneratedResult]);

  const aiVideosReady = useMemo(
    () => hasAllAiVideosReady(aiGeneratedResult),
    [aiGeneratedResult],
  );

  const resetAIGenerationState = () => {
    setAiAvatarId('');
    setAiTaskStatus(null);
    setAiTaskError('');
    setAiGeneratedResult(null);
  };

  const resetUploadProcessingState = () => {
    setUploadAvatarId('');
    setUploadExpectedVideoCount(0);
    setUploadProcessedVideoCount(0);
    setUploadTaskActive(false);
    setUploadTaskError('');
  };

  const preUploadAiImage = async (file: File) => {
    const uploadSeq = aiImageUploadSeqRef.current + 1;
    aiImageUploadSeqRef.current = uploadSeq;
    setIsAiImageUploading(true);
    setAiImageUploadUrl('');

    try {
      const uploadedUrl = await uploadFigureImageAsset(file);
      if (aiImageUploadSeqRef.current !== uploadSeq) {
        return;
      }
      setAiImageUploadUrl(uploadedUrl);
    } catch (error) {
      if (aiImageUploadSeqRef.current !== uploadSeq) {
        return;
      }
      console.error('AI 褰㈣薄鍥剧墖棰勪笂浼犲け璐?', error);
      toast.show('图片已选择，创建时将重新上传', 'info');
    } finally {
      if (aiImageUploadSeqRef.current === uploadSeq) {
        setIsAiImageUploading(false);
      }
    }
  };

  const updateField = <K extends keyof FigureAddFormData>(
    field: K,
    value: FigureAddFormData[K],
  ) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  useEffect(() => {
    if (!showUserSelector) {
      return;
    }

    const loadUserList = async () => {
      try {
        const users = await fetchUserSelectOptions('', 1000);
        setUserList(users);
      } catch (error) {
        console.error('鍔犺浇鐢ㄦ埛鍒楄〃澶辫触:', error);
      }
    };

    void loadUserList();
  }, [showUserSelector]);

  // 鍔犺浇鏂囨绠＄悊閰嶇疆
  useEffect(() => {
    if (!isAdminUser) {
      return;
    }

    const loadScriptConfig = async () => {
      try {
        const config = await fetchScriptManagementData();
        setScriptConfig({
          avatarPrompts: config.avatarPrompts,
          videoTriggers: config.videoTriggers
        });

        // 濡傛灉AI鎻愮ず璇嶄负绌猴紝浣跨敤鏂囨绠＄悊鐨勯厤缃?
        if (!formData.aiPrompt || formData.aiPrompt.trim() === '') {
          const defaultPrompt = [
            config.avatarPrompts.idle,
            config.avatarPrompts.greeting,
            config.avatarPrompts.explaining,
            config.avatarPrompts.custom
          ].filter(Boolean).join('; ');

          if (defaultPrompt) {
            updateField('aiPrompt', defaultPrompt);
          }
        }
      } catch (error) {
        console.error('鍔犺浇鏂囨閰嶇疆澶辫触锛屼娇鐢ㄩ粯璁ゅ€?', error);
      }
    };

    void loadScriptConfig();
  }, [isAdminUser]);

  useEffect(() => {
    if (!showAIGenerationView || !isAiTaskActive) {
      return;
    }

    let cancelled = false;

    const syncTaskStatus = async () => {
      try {
        const nextStatus = await fetchFigureTaskStatus(aiAvatarId);
        if (cancelled) {
          return;
        }
        setAiTaskStatus(nextStatus);
      } catch (error) {
        if (!cancelled) {
          console.error('获取形象生成状态失败:', error);
          setAiTaskError('生成状态暂时获取失败，请稍后到形象管理中查看。');
        }
      }
    };

    void syncTaskStatus();
    const timer = window.setInterval(() => {
      void syncTaskStatus();
    }, AI_TASK_POLL_INTERVAL_MS);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [aiAvatarId, isAiTaskActive, showAIGenerationView]);

  useEffect(() => {
    if (!aiAvatarId || aiTaskStatus !== AI_TASK_STATUS_DONE || aiVideosReady) {
      return;
    }

    let cancelled = false;

    const loadGeneratedResult = async () => {
      try {
        const result = await fetchFigureEditViewData(aiAvatarId);
        if (!cancelled) {
          if (hasAllAiVideosReady(result)) {
            setAiGeneratedResult(result);
            setAiTaskError('');
          } else {
            setAiGeneratedResult(null);
            setAiTaskError('动作视频仍在处理中，四条动作视频全部就绪后才可进入编辑。');
          }
        }
      } catch (error) {
        if (!cancelled) {
          console.error('加载 AI 生成结果失败:', error);
          setAiTaskError('生成已完成，但结果回显失败，请前往形象管理查看。');
        }
      }
    };

    void loadGeneratedResult();

    return () => {
      cancelled = true;
    };
  }, [aiAvatarId, aiTaskStatus, aiVideosReady]);

  useEffect(() => {
    if (!uploadAvatarId || !uploadTaskActive || uploadExpectedVideoCount <= 0) {
      return;
    }

    let cancelled = false;

    const syncUploadResult = async () => {
      try {
        const result = await fetchFigureEditViewData(uploadAvatarId);
        if (cancelled) {
          return;
        }

        const processedCount = getProcessedUploadVideoCount(result);
        setUploadProcessedVideoCount(processedCount);

        if (hasAllUploadedVideosReady(result, uploadExpectedVideoCount)) {
          setUploadTaskActive(false);
          setUploadTaskError('');
          toast.show('形象视频处理完成，正在进入编辑页', 'success');
          window.setTimeout(() => {
            navigate(`/avatar/edit/${uploadAvatarId}?from=${from}`);
          }, 500);
          return;
        }

        setUploadTaskError(`动作视频处理中，当前已完成 ${processedCount}/${uploadExpectedVideoCount}`);
      } catch (error) {
        if (!cancelled) {
          console.error('加载上传形象处理结果失败:', error);
          setUploadTaskError('视频处理中，结果同步稍有延迟，请稍后自动进入编辑页。');
        }
      }
    };

    void syncUploadResult();
    const timer = window.setInterval(() => {
      void syncUploadResult();
    }, UPLOAD_TASK_POLL_INTERVAL_MS);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [from, navigate, toast, uploadAvatarId, uploadExpectedVideoCount, uploadTaskActive]);

  const validateAllFields = (): boolean => {
    if (showUserSelector && formData.targetUserType === 'user' && !formData.selectedUserId) {
      toast.show('请选择要创建形象的用户', 'error');
      const userSelector = document.getElementById('user-selector');
      userSelector?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      userSelector?.focus();
      return false;
    }

    if (!formData.name.trim()) {
      toast.show('请输入形象名称', 'error');
      const nameInput = document.getElementById('name-input');
      nameInput?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      nameInput?.focus();
      return false;
    }

    if (!formData.imageFile) {
      toast.show('请上传形象图片', 'error');
      document.getElementById('create-type-section')?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
      return false;
    }

    if (formData.createType === CREATE_TYPE.UPLOAD) {
      const idleVideoGroups = formData.uploadVideos[ACTION_TYPE.IDLE] || [];
      if (idleVideoGroups.length === 0 || !idleVideoGroups[0] || idleVideoGroups[0].files.length === 0) {
        toast.show('请至少上传一个待机动作视频', 'error');
        document.getElementById('create-type-section')?.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
        });
        return false;
      }

      if (showTriggerFields) {
        for (const actionType of Object.keys(formData.uploadVideos) as ActionType[]) {
          const groups = formData.uploadVideos[actionType] || [];
          for (const group of groups) {
            const validation = validateTriggers(group.triggers);
            if (!validation.valid) {
              toast.show(validation.error || '触发词格式错误', 'error');
              return false;
            }
          }
        }
      }
    }

    return true;
  };

  const handleSubmit = async () => {
    if (isSubmitting || isAiTaskActive || isAiImageUploading) {
      if (isAiImageUploading) {
        toast.show('图片上传中，请稍后再创建', 'info');
      }
      return;
    }

    if (!validateAllFields()) {
      return;
    }

    if (!isAdminUser) {
      const canCreate = await canCreateFigure({ showLoading: true, showAlert: true });
      if (!canCreate) {
        return;
      }

      if (formData.imageFile) {
        const fileSizeMB = formData.imageFile.size / (1024 * 1024);
        const hasSpace = await hasStorageSpace(fileSizeMB, {
          showLoading: false,
          showAlert: true,
        });
        if (!hasSpace) {
          return;
        }
      }
    }

    setIsSubmitting(true);
    setAiTaskError('');
    setAiGeneratedResult(null);
    resetUploadProcessingState();

    try {
      const resourceOwnerId = showUserSelector
        ? (formData.targetUserType === 'system' ? '' : formData.selectedUserId)
        : undefined;

      const result = await createFigure({
        name: formData.name,
        gender: formData.gender,
        description: formData.description,
        aiPrompt: formData.aiPrompt,
        imageFile: formData.imageFile,
        imageUrl: formData.createType === CREATE_TYPE.AI ? aiImageUploadUrl : '',
        removeBackground: formData.removeBackground,
        createType: formData.createType,
        uploadVideos: formData.uploadVideos,
        resourceOwnerId,
        enabled: formData.enabled,
        mobileCirclePosition: formData.mobileCirclePosition,
      });

      if (formData.createType === CREATE_TYPE.AI) {
        toast.show('AI 生成任务已提交，可在形象管理中查看进度', 'success');
        window.setTimeout(() => {
          navigate(`/avatar?tab=${from}&t=${Date.now()}`);
        }, 800);
        return;
      }

      toast.show('形象创建成功，动作视频正在后台处理中', 'success');
      window.setTimeout(() => {
        navigate(`/avatar?tab=${from}&t=${Date.now()}`);
      }, 800);
    } catch (error: any) {
      console.error('淇濆瓨褰㈣薄寮傚父:', error);
      toast.show(
        error.message || error.response?.data?.message || '淇濆瓨澶辫触锛岃绋嶅悗閲嶈瘯',
        'error',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleImageUpload = (files: FileInfo[]) => {
    if (files.length > 0) {
      const file = files[0].file;
      updateField('imageFile', file);
      setAiImageUploadUrl('');
      if (formData.createType === CREATE_TYPE.AI && file) {
        void preUploadAiImage(file);
      }
      if (!aiAvatarId) {
        return;
      }
      resetAIGenerationState();
      return;
    }

    aiImageUploadSeqRef.current += 1;
    setIsAiImageUploading(false);
    setAiImageUploadUrl('');
    updateField('imageFile', null);
    if (aiAvatarId) {
      resetAIGenerationState();
    }
  };

  const isActionRequired = (actionType: ActionType): boolean => actionType === ACTION_TYPE.IDLE;

  return (
    <div className="figure-add-page">
      <div className="page-header">
        <div className="header-left">
          <Link to={`/avatar?tab=${from}`} className="back-btn">
            <i className="fas fa-arrow-left"></i>
          </Link>
          <h1 className="page-title">新增形象</h1>
        </div>
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          void handleSubmit();
        }}
        className="figure-form"
      >
        {showUserSelector && (
          <div className="form-section">
            <div className="section-title">资源归属</div>
            <div className="owner-type-wrapper">
              <button
                type="button"
                className={`type-option ${formData.targetUserType === 'system' ? 'active' : ''}`}
                onClick={() => updateField('targetUserType', 'system')}
              >
                <i className="fas fa-globe"></i>
                <span>公共资源</span>
              </button>
              <button
                type="button"
                className={`type-option ${formData.targetUserType === 'user' ? 'active' : ''}`}
                onClick={() => updateField('targetUserType', 'user')}
              >
                <i className="fas fa-user"></i>
                <span>指定用户</span>
              </button>
            </div>

            {formData.targetUserType === 'user' && (
              <div className="form-group" style={{ marginTop: 16 }}>
                <label className="form-label">
                  选择用户 <span className="required">*</span>
                </label>
                <FormSelect
                  id="user-selector"
                  value={formData.selectedUserId}
                  onChange={(event) => updateField('selectedUserId', event.target.value)}
                >
                  <option value="">请选择用户</option>
                  {userList.map((user) => (
                    <option key={user.id} value={user.id}>
                      {user.name || user.username} ({user.phone || user.email || '无联系方式'})
                    </option>
                  ))}
                </FormSelect>
              </div>
            )}
          </div>
        )}

        <div className="form-section" id="basic-info-section">
          <div className="section-title">基本信息</div>

          <div className="form-group">
            <label className="form-label">
              名称 <span className="required">*</span>
            </label>
            <input
              id="name-input"
              type="text"
              className="form-input"
              placeholder="请输入形象名称（不超过 20 字）"
              value={formData.name}
              onChange={(event) => updateField('name', event.target.value)}
              maxLength={20}
            />
            <div className="char-count">{formData.name.length}/20</div>
          </div>

          <div className="form-group">
            <label className="form-label">描述</label>
            <textarea
              className="form-textarea"
              placeholder="请输入形象描述（不超过 100 字）"
              value={formData.description}
              onChange={(event) => updateField('description', event.target.value)}
              maxLength={100}
              rows={3}
            />
            <div className="char-count">{formData.description.length}/100</div>
          </div>
        </div>

        <div className="form-section" id="create-type-section">
          <div className="section-title">创建方式</div>

          <div className="tab-container">
            <button
              type="button"
              className={`tab-button ${formData.createType === CREATE_TYPE.AI ? 'active' : ''}`}
                onClick={() => {
                  updateField('createType', CREATE_TYPE.AI);
                  resetAIGenerationState();
                  resetUploadProcessingState();
                }}
            >
              <i className="fas fa-robot"></i>
              AI 生成
            </button>
            {showUploadOption && (
              <button
                type="button"
                className={`tab-button ${formData.createType === CREATE_TYPE.UPLOAD ? 'active' : ''}`}
                onClick={() => {
                  updateField('createType', CREATE_TYPE.UPLOAD);
                  resetAIGenerationState();
                  resetUploadProcessingState();
                }}
              >
                <i className="fas fa-upload"></i>
                上传文件
              </button>
            )}
          </div>

          {showUploadOption && formData.createType === CREATE_TYPE.AI && (
            <div className="form-group">
              <label htmlFor="ai-prompt" className="form-label">AI 提示词</label>
              <textarea
                id="ai-prompt"
                className="form-textarea"
                placeholder={`默认：待机动作“${scriptConfig.avatarPrompts.idle}”；打招呼“${scriptConfig.avatarPrompts.greeting}”；讲解“${scriptConfig.avatarPrompts.explaining}”；特定动作“${scriptConfig.avatarPrompts.custom}”`}
                value={formData.aiPrompt}
                onChange={(event) => updateField('aiPrompt', event.target.value)}
                rows={3}
                maxLength={500}
              />
              <div className="form-hint">
                提示词将用于指导 AI 生成四组动作视频的风格和表达。
                <span className="char-count">{formData.aiPrompt.length}/500</span>
              </div>
            </div>
          )}

          <div className="form-group">
            <label className="form-label">
              形象图片 <span className="required">*</span>
            </label>
            <FileUpload
              accept="image/jpeg,image/jpg,image/png"
              maxSize={10 * 1024 * 1024}
              maxImageCount={1}
              showImagePreview={true}
              uploadText="拖拽图片到此处或点击上传"
              uploadHint="支持 JPG、JPEG、PNG 格式，建议 9:16 竖屏，不超过 10MB"
              files={formData.imageFile ? [{
                name: formData.imageFile.name,
                size: formData.imageFile.size,
                file: formData.imageFile,
              }] : []}
              onFilesChange={handleImageUpload}
            />
          </div>

          {formData.imageFile && (
            <div className="form-group" style={{ marginTop: 16 }}>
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
                  <span className="radio-desc">数字人使用原图背景，替换背景功能受限</span>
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

          {/* 绉诲姩绔渾鍦堝畾浣嶉瑙?鈥斺€?AI 鐢熸垚妯″紡涓婁紶鍥剧墖鍚庣洿鎺ユ樉绀?*/}
          {formData.imageFile && formData.createType === CREATE_TYPE.AI && (
            <div className="form-group" style={{ marginTop: 16 }}>
              <MobileCirclePreview
                imageSrc={imagePreviewUrl}
                position={formData.mobileCirclePosition}
                onPositionChange={(pos) => updateField('mobileCirclePosition', pos)}
              />
            </div>
          )}

          {formData.createType === CREATE_TYPE.UPLOAD && (
            <div className="action-videos-section">
              {[ACTION_TYPE.IDLE, ACTION_TYPE.GREETING, ACTION_TYPE.EXPLAINING, ACTION_TYPE.CUSTOM].map((actionType) => {
                const videoGroups = formData.uploadVideos[actionType] || [];
                const isRequired = isActionRequired(actionType);
                const actionName = ACTION_TYPE_LABELS[actionType];

                return (
                  <div key={actionType} className="action-video-section">
                    <div className="action-section-title">
                      {actionName}
                      {isRequired && <span className="required">*</span>}
                    </div>

                    {videoGroups.length === 0 ? (
                      <>
                        <FileUpload
                          accept="video/webm"
                          maxSize={30 * 1024 * 1024}
                          maxFiles={3}
                          multiple={true}
                          uploadText={`上传${actionName}视频`}
                          uploadHint="支持 WebM 格式，单个视频不超过 30MB，最多 3 个"
                          files={[]}
                          onFilesChange={(files) => {
                            setFormData((prev) => ({
                              ...prev,
                              uploadVideos: updateVideoFiles(prev.uploadVideos, actionType, 0, files, scriptConfig.videoTriggers),
                            }));
                          }}
                        />

                        {showTriggerFields && (
                          <div className="form-group">
                            <label className="form-label">触发词</label>
                            <input
                              type="text"
                              className="form-input"
                              placeholder="多个关键词用英文逗号分隔，例如：你好,hello"
                              onChange={(event) => {
                                setFormData((prev) => ({
                                  ...prev,
                                  uploadVideos: updateVideoTriggers(
                                    prev.uploadVideos,
                                    actionType,
                                    0,
                                    event.target.value,
                                  ),
                                }));
                              }}
                            />
                            <div className="form-hint">触发词用于匹配该动作视频。</div>
                          </div>
                        )}
                      </>
                    ) : (
                      videoGroups.map((group, groupIndex) => (
                        <Fragment key={`${actionType}-${groupIndex}`}>
                          <FileUpload
                            accept="video/webm"
                            maxSize={30 * 1024 * 1024}
                            maxFiles={3}
                            multiple={true}
                            uploadText={`上传${actionName}视频`}
                            uploadHint="支持 WebM 格式，单个视频不超过 30MB，最多 3 个"
                            files={group.files}
                            onFilesChange={(files) => {
                              setFormData((prev) => ({
                                ...prev,
                                uploadVideos: updateVideoFiles(
                                  prev.uploadVideos,
                                  actionType,
                                  groupIndex,
                                  files,
                                ),
                              }));
                            }}
                          />

                          {showTriggerFields && (
                            <div className="form-group">
                              <label className="form-label">触发词</label>
                              <input
                                type="text"
                                className="form-input"
                                placeholder="多个关键词用英文逗号分隔，例如：你好,hello"
                                value={group.triggers}
                                onChange={(event) => {
                                  setFormData((prev) => ({
                                    ...prev,
                                    uploadVideos: updateVideoTriggers(
                                      prev.uploadVideos,
                                      actionType,
                                      groupIndex,
                                      event.target.value,
                                    ),
                                  }));
                                }}
                              />
                              <div className="form-hint">触发词用于匹配该动作视频。</div>
                            </div>
                          )}
                        </Fragment>
                      ))
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {showAIGenerationView && (
          <div className="form-section generation-progress-view">
            <div className="section-title">AI 生成进度</div>
            <p className="summary-text">
              <i className="fas fa-circle-notch"></i>
              当前形象 ID：{aiAvatarId}，状态：{getAiTaskStatusText(aiTaskStatus)}
            </p>

            <div className="tasks-container" style={{ width: '100%', marginTop: 20 }}>
              {AI_PROGRESS_STEPS.map((step) => {
                const stepStatus = step.resolveStatus(aiTaskStatus, aiVideosReady);
                return (
                  <div key={step.key} className={`task-progress-card ${getAiTaskCardClassName(stepStatus)}`}>
                    <div className="task-icon">
                      <i className="fas fa-film"></i>
                    </div>
                    <div className="task-info">
                      <div className="task-name">{step.title}</div>
                      <div className="task-status">{getAiTaskStatusText(stepStatus)}</div>
                    </div>
                    <div className="task-progress-bar">
                      <progress
                        className="progress-bar"
                        max={100}
                        value={getAiTaskProgressValue(stepStatus)}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {aiTaskError && (
              <div className="config-summary" style={{ width: '100%', marginTop: 20 }}>
                <p className="summary-text">
                  <i className="fas fa-triangle-exclamation"></i>
                  {aiTaskError}
                </p>
              </div>
            )}

            {aiTaskStatus === AI_TASK_STATUS_DONE && aiVideosReady && aiGeneratedResult && (
              <div className="ai-triggers-config-view" style={{ width: '100%', marginTop: 24 }}>
                <h3 className="config-view-title">生成结果</h3>
                <div className="generated-videos-container">
                  {generatedVideoSummaries.map((video) => (
                    <div key={video.id} className="generated-video-card">
                      <div className="video-header">
                        <div className="video-icon-wrapper">
                          <i className="fas fa-video video-icon"></i>
                        </div>
                        <div className="video-info">
                          <h4 className="video-title">{video.title}</h4>
                          <span className="video-status-badge status-completed">已生成</span>
                        </div>
                      </div>
                      <div className="trigger-config-section">
                        <span className="triggers-label">触发词</span>
                        <span className="triggers-value">
                          {video.triggerWords?.trim() || '未配置触发词'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="form-actions">
                  <button
                    type="button"
                    className="btn-submit"
                    onClick={() => navigate(`/avatar/edit/${aiAvatarId}?from=${from}`)}
                  >
                    继续完善形象
                  </button>
                  <button
                    type="button"
                    className="btn-cancel"
                    onClick={() => navigate(`/avatar?tab=${from}&t=${Date.now()}`)}
                  >
                    返回形象列表
                  </button>
                </div>
              </div>
            )}

            {aiTaskStatus === AI_TASK_STATUS_FAILED && (
              <div className="form-actions" style={{ marginTop: 20 }}>
                <button
                  type="button"
                  className="btn-submit"
                  onClick={resetAIGenerationState}
                >
                  重新提交
                </button>
                <button
                  type="button"
                  className="btn-cancel"
                  onClick={() => navigate(`/avatar?tab=${from}&t=${Date.now()}`)}
                >
                  返回形象列表
                </button>
              </div>
            )}
          </div>
        )}

        {showUploadProcessingView && (
          <div className="form-section generation-progress-view">
            <div className="section-title">上传处理进度</div>
            <p className="summary-text">
              <i className="fas fa-circle-notch"></i>
              当前形象 ID：{uploadAvatarId}，已完成 {uploadProcessedVideoCount}/{uploadExpectedVideoCount} 个动作视频处理
            </p>

            <div className="tasks-container" style={{ width: '100%', marginTop: 20 }}>
              <div className={`task-progress-card ${uploadTaskActive ? 'task-generating' : 'task-completed'}`}>
                <div className="task-icon">
                  <i className="fas fa-upload"></i>
                </div>
                <div className="task-info">
                  <div className="task-name">上传视频处理</div>
                  <div className="task-status">
                    {uploadTaskActive ? '处理中' : '已完成'}
                  </div>
                </div>
                <div className="task-progress-bar">
                  <progress
                    className="progress-bar"
                    max={Math.max(uploadExpectedVideoCount, 1)}
                    value={Math.min(uploadProcessedVideoCount, uploadExpectedVideoCount)}
                  />
                </div>
              </div>
            </div>

            {uploadTaskError && (
              <div className="config-summary" style={{ width: '100%', marginTop: 20 }}>
                <p className="summary-text">
                  <i className="fas fa-clock"></i>
                  {uploadTaskError}
                </p>
              </div>
            )}

            <div className="form-actions">
              <button
                type="button"
                className="btn-cancel"
                onClick={() => navigate(`/avatar?tab=${from}&t=${Date.now()}`)}
              >
                返回形象列表
              </button>
            </div>
          </div>
        )}

        <div className="form-section">
          <div className="section-title">状态设置</div>
          <label className="checkbox-item">
            <input
              type="checkbox"
              checked={formData.enabled}
              onChange={(event) => updateField('enabled', event.target.checked)}
            />
            <span>创建后立即启用</span>
          </label>
        </div>

        <div className="form-actions">
          <button
            type="submit"
            className="btn-submit"
            disabled={isSubmitting || isAiTaskActive || isAiImageUploading}
          >
            {isSubmitting
              ? '提交中...'
              : (isAiImageUploading
                ? '图片上传中...'
                : (isAiTaskActive ? '生成中...' : '创建'))}
          </button>
          <button
            type="button"
            className="btn-cancel"
            onClick={() => navigate(`/avatar?tab=${from}`)}
            disabled={isSubmitting || isAiImageUploading}
          >
            取消
          </button>
        </div>
      </form>
    </div>
  );
}
