import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { DEFAULT_MOBILE_CIRCLE_POSITION } from '@/components/MobileCirclePreview';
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
import type { FigureEditViewData } from '@/types/figure.types';
import type { UserSelectOption } from '@/types/user.types';
import { isAdmin } from '@/utils/auth';
import { extractErrorMessage } from '@/utils/error';
import { ACTION_TYPE_LABELS, CREATE_TYPE, type ActionType } from '@/utils/constants';
import { validateTriggers } from './helpers';
import BasicInfoSection from './components/BasicInfoSection';
import CreateTypeSection from './components/CreateTypeSection';
import OwnerSection from './components/OwnerSection';
import AiGenerationProgressSection from './components/AiGenerationProgressSection';
import UploadProcessingProgressSection from './components/UploadProcessingProgressSection';
import {
  AI_TASK_POLL_INTERVAL_MS,
  AI_TASK_STATUS_DONE,
  AI_TASK_STATUS_PENDING,
  AI_TASK_STATUS_RUNNING,
  UPLOAD_TASK_POLL_INTERVAL_MS,
  getExpectedUploadVideoCount,
  getProcessedUploadVideoCount,
  hasAllAiVideosReady,
  hasAllUploadedVideosReady,
  isActionRequired,
} from './addShared';
import type { FigureAddFormData } from './addShared';
import './Add.scss';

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

  const [scriptConfig, setScriptConfig] = useState({
    videoTriggers: {
      idle: '',
      greeting: '浣犲ソ,鎵撴嫑鍛?鍝堝柦',
      explaining: '璁茶В,浠嬬粛,璇存槑',
      custom: 'custom',
    },
  });

  const [formData, setFormData] = useState<FigureAddFormData>({
    name: '',
    gender: 'female',
    description: '',
    imageFile: null,
    removeBackground: false,
    createType: CREATE_TYPE.AI,
    uploadVideos: {},
    targetUserType: 'system',
    selectedUserId: '',
    enabled: true,
    mobileCirclePosition: { ...DEFAULT_MOBILE_CIRCLE_POSITION },
  });

  const imagePreviewUrl = useMemo(() => {
    if (!formData.imageFile) return '';
    return URL.createObjectURL(formData.imageFile);
  }, [formData.imageFile]);

  useEffect(() => (
    () => {
      if (imagePreviewUrl) {
        URL.revokeObjectURL(imagePreviewUrl);
      }
    }
  ), [imagePreviewUrl]);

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
      console.error('AI image pre-upload failed:', error);
      toast.show('Image selected. It will be uploaded again during creation.', 'info');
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

  useEffect(() => {
    if (!isAdminUser) {
      return;
    }

    const loadScriptConfig = async () => {
      try {
        const config = await fetchScriptManagementData();
        setScriptConfig({
          videoTriggers: config.videoTriggers,
        });
      } catch (error) {
        console.error('Failed to load script config, using defaults:', error);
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
          console.error('Failed to fetch figure generation status:', error);
          setAiTaskError('Failed to fetch generation status. Please check the figure list later.');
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
            setAiTaskError('Action videos are still being processed. Please wait until all videos are ready.');
          }
        }
      } catch (error) {
        if (!cancelled) {
          console.error('Failed to load AI generation result:', error);
          setAiTaskError('Generation finished, but loading the result failed. Please check the figure list.');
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
          toast.show('褰㈣薄瑙嗛澶勭悊瀹屾垚锛屾鍦ㄨ繘鍏ョ紪杈戦〉', 'success');
          window.setTimeout(() => {
            navigate(`/avatar/edit/${uploadAvatarId}?from=${from}`);
          }, 500);
          return;
        }

        setUploadTaskError(
          `Action videos are processing: ${processedCount}/${uploadExpectedVideoCount} completed`,
        );
      } catch (error) {
        if (!cancelled) {
          console.error('鍔犺浇涓婁紶褰㈣薄澶勭悊缁撴灉澶辫触:', error);
          setUploadTaskError(
            'Video processing is still running. Result sync may be delayed, please try again later.',
          );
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
      toast.show('璇烽€夋嫨瑕佸垱寤哄舰璞＄殑鐢ㄦ埛', 'error');
      const userSelector = document.getElementById('user-selector');
      userSelector?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      userSelector?.focus();
      return false;
    }

    if (!formData.name.trim()) {
      toast.show('Please enter a figure name', 'error');
      const nameInput = document.getElementById('name-input');
      nameInput?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      nameInput?.focus();
      return false;
    }

    if (!formData.imageFile) {
      toast.show('Please upload a figure image', 'error');
      document.getElementById('create-type-section')?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
      return false;
    }

    if (formData.createType === CREATE_TYPE.UPLOAD) {
      const idleVideoGroups = formData.uploadVideos.idle || [];
      if (idleVideoGroups.length === 0 || !idleVideoGroups[0] || idleVideoGroups[0].files.length === 0) {
        toast.show('Please upload at least one idle action video', 'error');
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
              toast.show(validation.error || 'Invalid trigger words format', 'error');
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
        toast.show('鍥剧墖涓婁紶涓紝璇风◢鍚庡啀鍒涘缓', 'info');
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
        if (!result.id) {
          toast.show('鍒涘缓鎴愬姛锛屼絾鏈繑鍥炲舰璞?ID锛岃鍒板舰璞＄鐞嗛〉鏌ョ湅杩涘害', 'warning');
          window.setTimeout(() => {
            navigate(`/avatar?tab=${from}&t=${Date.now()}`);
          }, 800);
          return;
        }

        setAiAvatarId(result.id);
        setAiTaskStatus(result.taskStatus ?? AI_TASK_STATUS_PENDING);
        setAiTaskError('');
        toast.show('AI 鐢熸垚浠诲姟宸叉彁浜わ紝姝ｅ湪绛夊緟鐢熸垚缁撴灉', 'success');
        return;
      }

      if (!result.id) {
        toast.show('鍒涘缓鎴愬姛锛屼絾鏈繑鍥炲舰璞?ID锛岃鍒板舰璞＄鐞嗛〉鏌ョ湅澶勭悊缁撴灉', 'warning');
        window.setTimeout(() => {
          navigate(`/avatar?tab=${from}&t=${Date.now()}`);
        }, 800);
        return;
      }

      setUploadAvatarId(result.id);
      setUploadExpectedVideoCount(getExpectedUploadVideoCount(formData.uploadVideos));
      setUploadProcessedVideoCount(0);
      setUploadTaskActive(true);
      setUploadTaskError('');
      toast.show('褰㈣薄鍒涘缓鎴愬姛锛屽姩浣滆棰戞鍦ㄥ悗鍙板鐞嗕腑', 'success');
      return;

    } catch (error: unknown) {
      console.error('淇濆瓨褰㈣薄寮傚父:', error);
      toast.show(extractErrorMessage(error, 'Save failed, please try again later'), 'error');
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

  return (
    <div className="figure-add-page">
      <div className="page-header">
        <div className="header-left">
          <Link to={`/avatar?tab=${from}`} className="back-btn">
            <i className="fas fa-arrow-left"></i>
          </Link>
          <h1 className="page-title">鏂板褰㈣薄</h1>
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
          <OwnerSection
            formData={formData}
            userList={userList}
            onFieldChange={updateField}
          />
        )}

        <BasicInfoSection formData={formData} onFieldChange={updateField} />

        <CreateTypeSection
          formData={formData}
          showUploadOption={showUploadOption}
          showTriggerFields={showTriggerFields}
          imagePreviewUrl={imagePreviewUrl}
          scriptConfig={scriptConfig}
          onFieldChange={updateField}
          onImageUpload={handleImageUpload}
          onResetAIGenerationState={resetAIGenerationState}
          onResetUploadProcessingState={resetUploadProcessingState}
          isActionRequired={isActionRequired}
          setFormData={setFormData}
        />

        {showAIGenerationView && (
          <AiGenerationProgressSection
            aiAvatarId={aiAvatarId}
            aiTaskStatus={aiTaskStatus}
            aiTaskError={aiTaskError}
            aiVideosReady={aiVideosReady}
            aiGeneratedResult={aiGeneratedResult}
            generatedVideoSummaries={generatedVideoSummaries}
            from={from}
            navigate={navigate}
            onRetry={resetAIGenerationState}
          />
        )}

        {showUploadProcessingView && (
          <UploadProcessingProgressSection
            uploadAvatarId={uploadAvatarId}
            uploadProcessedVideoCount={uploadProcessedVideoCount}
            uploadExpectedVideoCount={uploadExpectedVideoCount}
            uploadTaskActive={uploadTaskActive}
            uploadTaskError={uploadTaskError}
            from={from}
            navigate={navigate}
          />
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
              ? '鎻愪氦涓?..'
              : (isAiImageUploading
                ? '鍥剧墖涓婁紶涓?..'
                : (isAiTaskActive ? '鐢熸垚涓?..' : '鍒涘缓'))}
          </button>
          <button
            type="button"
            className="btn-cancel"
            onClick={() => navigate(`/avatar?tab=${from}`)}
            disabled={isSubmitting || isAiImageUploading}
          >
            鍙栨秷
          </button>
        </div>
      </form>
    </div>
  );
}


