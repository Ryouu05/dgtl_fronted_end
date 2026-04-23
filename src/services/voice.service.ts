import {
  GetVoice,
  GetVoiceList,
  GetVoiceTaskStatus,
  PlayVoice,
  PreviewVoice,
  RecloneVoice,
  RemoveVoice,
  SaveVoice,
  ToggleVoiceStatus,
  UpdateVoice,
  UploadVoicePreview,
  VoiceToText,
} from '@/services/api/voice';
import {
  isVisibleVoice,
  mapVoiceFormState,
  mapVoiceListItem,
  toCreateVoiceFormData,
} from '@/services/mappers/voice.mapper';
import type {
  CreateVoicePayload,
  UpdateVoicePayload,
  VoiceFormViewData,
  VoiceListViewData,
  VoicePreviewPayload,
  VoiceTab,
  VoiceTaskStatusParams,
} from '@/types/voice.types';
import { extractErrorMessage } from '@/utils/error';
import { getFullImageUrl } from '@/utils/image';

const filterVoiceItemsByTab = <T extends { userId: string }>(
  items: T[],
  tab: VoiceTab,
): T[] => {
  return items.filter((item) => {
    const isPublic = item.userId.trim() === '';
    return tab === 'system' ? isPublic : !isPublic;
  });
};

export const fetchVoiceListViewData = async (
  tab: VoiceTab,
  query?: { page?: number; pageSize?: number; keyword?: string; status?: string },
): Promise<VoiceListViewData> => {
  const params: Record<string, unknown> = { tab };

  if (query?.page) params.pageNum = query.page;
  if (query?.pageSize) params.pageSize = query.pageSize;
  if (query?.keyword) params.keyword = query.keyword;
  if (query?.status) params.status = query.status;

  const response = await GetVoiceList(params);
  // 后端已经按 tab 正确筛选数据，前端无需再次过滤
  const items = (response?.result?.records ?? [])
    .filter(isVisibleVoice)
    .map(mapVoiceListItem);

  return {
    items,
    total: response?.result?.total ?? items.length,
    page: response?.result?.page ?? query?.page ?? 1,
    pageSize: response?.result?.pageSize ?? query?.pageSize ?? 10,
  };
};

export const fetchVoiceFormData = async (
  id: string,
): Promise<VoiceFormViewData> => {
  const response = await GetVoice({ id });
  if (!response?.result) {
    throw new Error('未找到声音数据');
  }

  const voice = response.result;

  return {
    formData: mapVoiceFormState(voice),
    previewImageUrl: voice.previewUrl ? getFullImageUrl(voice.previewUrl) : '',
    resourceOwnerId: voice.userId || null,
    ownerType: voice.userId ? 'user' : 'system',
    selectedUserId: voice.userId || '',
    cloneTaskStatus: voice.taskStatus ?? 0,
    voiceIdExt: voice.voiceIdExt || '',
  };
};

export const createVoice = async (
  payload: CreateVoicePayload,
): Promise<string> => {
  const response = await SaveVoice(toCreateVoiceFormData(payload));
  const voiceId = response?.result;

  if (!voiceId) {
    throw new Error(extractErrorMessage(response, '保存声音失败'));
  }

  return voiceId;
};

export const updateVoice = async (
  id: string,
  payload: UpdateVoicePayload & { previewImage?: File | null },
): Promise<void> => {
  // 只在上传新文件时发送 previewUrl，否则不发送让后端保留原值
  const previewUrl = payload.previewImage instanceof File
    ? await (async () => {
        const formData = new FormData();
        formData.append('file', payload.previewImage);
        const uploadResponse = await UploadVoicePreview(formData);
        return uploadResponse?.result?.url || undefined;
      })()
    : undefined;

  await UpdateVoice({
    id,
    name: payload.name,
    description: payload.description,
    controlCmd: payload.controlCmd,
    sampleText: payload.sampleText,
    ...(previewUrl !== undefined && { previewUrl }),
  });
};

export const deleteVoice = async (id: string): Promise<void> => {
  await RemoveVoice({ id });
};

export const toggleVoiceEnabled = async (
  id: string,
  currentStatus: number,
): Promise<number> => {
  const nextStatus = currentStatus === 1 ? 2 : 1;

  await ToggleVoiceStatus({
    id,
    status: nextStatus,
  });

  return nextStatus;
};

export const fetchPlayableVoiceUrl = async (id: string): Promise<string> => {
  const response = await PlayVoice({ id });
  const url = response?.result?.url || '';
  return getFullImageUrl(url);
};

export const fetchVoicePreviewBlob = async (
  payload: VoicePreviewPayload,
): Promise<Blob> => {
  return PreviewVoice(payload);
};

export const startVoiceReclone = async (
  id: string,
  sampleText: string,
): Promise<void> => {
  await RecloneVoice({ id, sampleText });
};

export const fetchVoiceCloneTaskStatus = async (
  params: VoiceTaskStatusParams,
): Promise<number> => {
  const response = await GetVoiceTaskStatus(params);
  return response?.result ?? 0;
};

export const transcribeVoiceAudio = async (audioFile: File): Promise<string> => {
  const formData = new FormData();
  formData.append('file', audioFile);

  console.log('[ASR] 开始语音识别:', {
    fileName: audioFile.name,
    fileSize: audioFile.size,
    fileType: audioFile.type
  });

  try {
    const response = await VoiceToText(formData);
    console.log('[ASR] 识别响应:', response);

    const text = response?.result?.text || '';
    console.log('[ASR] 识别文本:', text);

    return text;
  } catch (error) {
    console.error('[ASR] 识别失败:', error);
    return '';
  }
};
