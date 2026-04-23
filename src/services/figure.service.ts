import {
  GetFigure,
  GetFigureList,
  GetFigureTaskStatus,
  GetFigureVideoList,
  RemoveFigure,
  SaveFigure,
  SaveFigureByAI,
  ToggleFigureStatus,
  UpdateFigure,
  UploadFigureImage,
  UploadFigureVideo,
} from '@/services/api/figure';
import {
  FIGURE_ACTION_TYPE_CODE_MAP,
  createEmptyFigureVideosMap,
  mapFigureDetailViewData,
  mapFigureFormState,
  mapFigureListItem,
  mapFigureVideosMap,
} from '@/services/mappers/figure.mapper';
import type {
  CreateFigurePayload,
  CreateFigureResult,
  FigureEditViewData,
  FigureListQuery,
  FigureListViewData,
  FigureTab,
  FigureUploadVideosMap,
  FigureVideosMap,
  UpdateFigurePayload,
} from '@/types/figure.types';
import { CREATE_TYPE } from '@/utils/constants';

const buildListParams = (query: FigureListQuery): Record<string, unknown> => {
  const params: Record<string, unknown> = {
    pageNum: query.page,
    pageSize: query.pageSize,
    tab: query.tab,
  };

  const keyword = query.keyword.trim();
  if (keyword) {
    params.name = keyword;
    params.keyword = keyword;
  }

  if (query.status) {
    params.status = Number(query.status);
  }

  return params;
};

export const uploadFigureImageAsset = async (
  file: File,
): Promise<string> => {
  const formData = new FormData();
  formData.append('file', file);

  const response = await UploadFigureImage(formData);
  const imageUrl = response?.result?.url || '';

  if (!imageUrl) {
    throw new Error('图片上传失败，请重试');
  }

  return imageUrl;
};

const uploadCreateFigureVideos = async (
  avatarId: string,
  uploadVideos: FigureUploadVideosMap,
  removeBackground: boolean,
): Promise<void> => {
  for (const [actionType, groups] of Object.entries(uploadVideos)) {
    if (!groups?.length) {
      continue;
    }

    const actionCode = FIGURE_ACTION_TYPE_CODE_MAP[actionType as keyof typeof FIGURE_ACTION_TYPE_CODE_MAP];
    if (!actionCode) {
      continue;
    }

    for (const group of groups) {
      for (const [index, fileInfo] of group.files.entries()) {
        if (!(fileInfo.file instanceof File)) {
          continue;
        }

        const formData = new FormData();
        formData.append('avatarId', avatarId);
        formData.append('actionType', String(actionCode));
        formData.append('sort', String(index + 1));
        formData.append('file', fileInfo.file);
        formData.append('triggerWords', group.triggers || '');
        formData.append('processVideo', 'true');
        if (removeBackground) {
          formData.append('removeBackground', 'true');
        }

        await UploadFigureVideo(formData);
      }
    }
  }
};

const uploadCreateFigureVideosInBackground = (
  avatarId: string,
  uploadVideos: FigureUploadVideosMap,
  removeBackground: boolean,
): void => {
  void uploadCreateFigureVideos(avatarId, uploadVideos, removeBackground).catch((error) => {
    console.error('鏂板缓褰㈣薄鍚庡彴涓婁紶瑙嗛澶辫触:', error);
  });
};

const syncFigureVideos = async (
  avatarId: string,
  videosMap: FigureVideosMap,
): Promise<void> => {
  const requests = Object.values(videosMap)
    .flat()
    .map(async (video) => {
      const formData = new FormData();
      if (video.id && !video.isPendingCreate) {
        formData.append('id', video.id);
      }
      formData.append('avatarId', video.avatarId || avatarId);
      formData.append('actionType', String(video.actionType));
      formData.append('sort', String(video.sort ?? 0));
      formData.append('triggerWords', video.triggerWords || '');

      if (video.pendingFile instanceof File) {
        formData.append('file', video.pendingFile);
        formData.append('processVideo', 'true');
      }

      await UploadFigureVideo(formData);
    });

  await Promise.all(requests);
};

const syncFigureVideosInBackground = (
  avatarId: string,
  videosMap: FigureVideosMap,
): void => {
  void syncFigureVideos(avatarId, videosMap).catch((error) => {
    console.error('褰㈣薄瑙嗛鍚庡彴鍚屾澶辫触:', error);
  });
};

export const fetchFigureListViewData = async (
  query: FigureListQuery,
): Promise<FigureListViewData> => {
  const response = await GetFigureList(buildListParams(query));
  const result = response?.result;
  const items = (result?.records ?? []).map(mapFigureListItem);

  return {
    items,
    total: result?.total ?? items.length, // 使用服务器返回的总数，确保分页正确
    page: result?.page ?? query.page,
    pageSize: result?.pageSize ?? query.pageSize,
  };
};

export const fetchFigureVideosMap = async (
  id: string,
): Promise<FigureVideosMap> => {
  const response = await GetFigureVideoList({ avatarId: id });
  return mapFigureVideosMap(response?.result ?? []);
};

export const fetchFigureEditViewData = async (
  id: string,
): Promise<FigureEditViewData> => {
  const [detailResponse, videosMap] = await Promise.all([
    GetFigure({ id }),
    fetchFigureVideosMap(id),
  ]);

  if (!detailResponse?.result) {
    throw new Error('未找到形象数据');
  }

  const figure = detailResponse.result;

  return {
    figure: mapFigureDetailViewData(figure),
    formData: mapFigureFormState(figure),
    videosMap,
  };
};

export const createFigure = async (
  payload: CreateFigurePayload,
): Promise<CreateFigureResult> => {
  const imageFile = payload.imageFile;
  let imageUrl = (payload.imageUrl || '').trim();
  if (!imageUrl && !(imageFile instanceof File)) {
    throw new Error('请上传形象图片');
  }

  if (!imageUrl) {
    imageUrl = await uploadFigureImageAsset(
      imageFile,
    );
  }

  const savePayload = {
    name: payload.name,
    gender: payload.gender,
    description: payload.description,
    createType: payload.createType,
    imageUrl,
    removeBackground: payload.removeBackground,
    enabled: payload.enabled,
    ...(payload.resourceOwnerId !== undefined
      ? { resourceOwnerId: payload.resourceOwnerId }
      : {}),
    ...(payload.mobileCirclePosition
      ? { mobileCirclePosition: payload.mobileCirclePosition }
      : {}),
  };

  console.log('[DEBUG] createFigure savePayload:', savePayload);
  console.log('[DEBUG] removeBackground value:', savePayload.removeBackground);

  const response = payload.createType === CREATE_TYPE.AI
    ? await SaveFigureByAI({
      ...savePayload,
      aiPrompt: payload.aiPrompt,
    })
    : await SaveFigure(savePayload);

  const createdFigure = response?.result;
  const avatarId = createdFigure?.id?.trim() || '';

  if (payload.createType === CREATE_TYPE.UPLOAD) {
    if (!avatarId) {
      throw new Error('创建成功，但未返回形象 ID');
    }

    uploadCreateFigureVideosInBackground(avatarId, payload.uploadVideos, payload.removeBackground);
  }

  return {
    id: avatarId,
    taskStatus: createdFigure?.taskStatus ?? 0,
    createType: createdFigure?.createType ?? (payload.createType === CREATE_TYPE.AI ? 1 : 2),
    previewUrl: createdFigure?.previewUrl ?? '',
    sourceImageUrl: createdFigure?.sourceImageUrl ?? imageUrl,
    taskId: createdFigure?.taskId,
  };
};

export const fetchFigureTaskStatus = async (id: string): Promise<number> => {
  const response = await GetFigureTaskStatus({ id });
  return response?.result ?? 0;
};

export const updateFigure = async (
  id: string,
  payload: UpdateFigurePayload,
): Promise<void> => {
  await UpdateFigure({
    id,
    name: payload.name,
    gender: payload.gender,
    description: payload.description,
    status: payload.status,
    ...(payload.mobileCirclePosition
      ? { mobileCirclePosition: payload.mobileCirclePosition }
      : {}),
  });

  syncFigureVideosInBackground(id, payload.videosMap);
};

export const replaceFigureImage = async (
  id: string,
  file: File,
  _removeBackground: boolean,
): Promise<string> => {
  const imageUrl = await uploadFigureImageAsset(file);

  await UpdateFigure({
    id,
    imageUrl,
  });

  return imageUrl;
};

export const uploadFigureActionVideo = async (
  avatarId: string,
  actionTypeCode: number,
  file: File,
  sort = 1,
  removeBackground = false,
): Promise<void> => {
  const formData = new FormData();
  formData.append('avatarId', avatarId);
  formData.append('actionType', String(actionTypeCode));
  formData.append('sort', String(sort));
  formData.append('file', file);
  formData.append('processVideo', 'true');
  if (removeBackground) {
    formData.append('removeBackground', 'true');
  }

  await UploadFigureVideo(formData);
};

export const deleteFigure = async (id: string): Promise<void> => {
  await RemoveFigure({ id });
};

export const toggleFigureEnabled = async (
  id: string,
  currentStatus: number,
): Promise<number> => {
  const nextStatus = currentStatus === 1 ? 2 : 1;

  await ToggleFigureStatus({
    id,
    status: nextStatus,
  });

  return nextStatus;
};

export { createEmptyFigureVideosMap };
