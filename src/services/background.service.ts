import {
  GetBackground,
  GetBackgroundList,
  RemoveBackground,
  SaveBackground,
  ToggleBackgroundStatus,
  UpdateBackground,
  UploadBackgroundImage,
} from '@/services/api/background';
import {
  isVisibleBackground,
  mapBackgroundFormState,
  mapBackgroundListItem,
} from '@/services/mappers/background.mapper';
import type {
  BackgroundFormViewData,
  BackgroundListViewData,
  BackgroundTab,
  CreateBackgroundPayload,
  UpdateBackgroundPayload,
} from '@/types/background.types';
import { getFullImageUrl } from '@/utils/image';

const filterBackgroundItemsByTab = <T extends { userId: string }>(
  items: T[],
  tab: BackgroundTab,
): T[] => {
  return items.filter((item) => {
    const isPublic = item.userId.trim() === '';
    return tab === 'system' ? isPublic : !isPublic;
  });
};

const uploadBackgroundAsset = async (file: File): Promise<string> => {
  const formData = new FormData();
  formData.append('file', file);

  const response = await UploadBackgroundImage(formData);
  const imageUrl = response?.result?.url?.trim() || '';

  if (!imageUrl) {
    throw new Error('图片上传失败，请重试');
  }

  return imageUrl;
};

export const fetchBackgroundListViewData = async (
  tab: BackgroundTab,
  query?: { page?: number; pageSize?: number; keyword?: string; status?: string },
): Promise<BackgroundListViewData> => {
  const params: Record<string, unknown> = { tab };

  if (query?.page) params.pageNum = query.page;
  if (query?.pageSize) params.pageSize = query.pageSize;
  if (query?.keyword) params.keyword = query.keyword;
  if (query?.status) params.status = query.status;

  const response = await GetBackgroundList(params);
  // 后端已经按 tab 正确筛选数据，前端无需再次过滤
  const items = (response?.result?.records ?? [])
    .filter(isVisibleBackground)
    .map(mapBackgroundListItem);

  return {
    items,
    total: response?.result?.total ?? items.length,
    page: response?.result?.page ?? query?.page ?? 1,
    pageSize: response?.result?.pageSize ?? query?.pageSize ?? 10,
  };
};

export const fetchBackgroundFormData = async (
  id: string,
): Promise<BackgroundFormViewData> => {
  console.log('[DEBUG] fetchBackgroundFormData called with ID:', id);
  const response = await GetBackground({ id });

  console.log('[DEBUG] GetBackground response:', response);

  if (!response?.result) {
    console.error('[DEBUG] No result in response:', response);
    throw new Error('未找到背景数据');
  }

  const background = response.result;
  console.log('[DEBUG] Background data:', background);
  const previewImageUrl = background.previewUrl || background.assetUrl;

  return {
    formData: mapBackgroundFormState(background),
    previewImageUrl: previewImageUrl ? getFullImageUrl(previewImageUrl) : '',
    resourceOwnerId: background.userId || null,
    ownerType: background.userId ? 'user' : 'system',
    selectedUserId: background.userId || '',
  };
};

export const createBackground = async (
  payload: CreateBackgroundPayload,
): Promise<void> => {
  let imageUrl = payload.imageUrl?.trim() || '';

  if (!imageUrl && payload.imageFile instanceof File) {
    imageUrl = await uploadBackgroundAsset(payload.imageFile);
  }

  if (!imageUrl) {
    throw new Error('请上传背景图片');
  }

  const savePayload = {
    name: payload.name,
    description: payload.description,
    type: payload.type,
    status: payload.status,
    ...(payload.orientation ? { orientation: payload.orientation } : {}),
    ...(payload.userId !== undefined ? { userId: payload.userId } : {}),
    imageUrl,
  };

  console.log('[DEBUG] createBackground savePayload:', savePayload);
  console.log('[DEBUG] createBackground userId:', savePayload.userId);

  await SaveBackground(savePayload);
};

export const updateBackground = async (
  id: string,
  payload: UpdateBackgroundPayload,
): Promise<void> => {
  // 只有当上传了新文件时才更新 imageUrl
  // 如果只是修改其他字段（如横竖版）而不改图片，不发送 imageUrl
  const imageUrl = payload.imageFile instanceof File
    ? await uploadBackgroundAsset(payload.imageFile)
    : undefined;

  await UpdateBackground({
    id,
    name: payload.name,
    description: payload.description,
    type: payload.type,
    status: payload.status,
    orientation: payload.orientation,
    ...(imageUrl ? { imageUrl } : {}),
  });
};

export const deleteBackground = async (id: string): Promise<void> => {
  await RemoveBackground({ id });
};

export const toggleBackgroundEnabled = async (
  id: string,
  currentStatus: number,
): Promise<number> => {
  const nextStatus = currentStatus === 1 ? 2 : 1;

  await ToggleBackgroundStatus({
    id,
    status: nextStatus,
  });

  return nextStatus;
};
