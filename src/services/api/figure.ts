// @ts-expect-error 本地 JS 请求封装暂未提供独立类型声明
import { get, post } from '@/api/axios-init.js';
import {
  mapFigureCreateResult,
  mapFigureDto,
  mapFigureVideoDto,
  toSaveFigureByAiPayload,
  toSaveFigurePayload,
  toUpdateFigurePayload,
} from '@/services/mappers/figure.mapper';
import { withUploadSubdir } from '@/utils/upload-url';
import type {
  CreateFigureResult,
  FigureDto,
  FigureListDto,
  FigureVideoDto,
} from '@/types/figure.types';

type Params = Record<string, unknown>;

type FigureEnvelope<T> = {
  code?: number;
  message?: string;
  result?: T;
  data?: T;
};

type UrlResult = {
  url: string;
};

const asRecord = (value: unknown): Record<string, unknown> => {
  if (typeof value === 'object' && value !== null) {
    return value as Record<string, unknown>;
  }

  return {};
};

const pickArray = (source: unknown): unknown[] => {
  if (Array.isArray(source)) {
    return source;
  }

  const record = asRecord(source);
  const candidates = [record.records, record.list, record.content, record.data];
  return candidates.find(Array.isArray) as unknown[] | undefined ?? [];
};

const pickString = (source: unknown, keys: string[]): string => {
  const record = asRecord(source);

  for (const key of keys) {
    const value = record[key];
    if (value !== undefined && value !== null && value !== '') {
      return String(value);
    }
  }

  return '';
};

const pickNumber = (source: unknown, keys: string[], fallback = 0): number => {
  const record = asRecord(source);

  for (const key of keys) {
    const value = record[key];
    if (value !== undefined && value !== null && value !== '') {
      const numericValue = Number(value);
      if (Number.isFinite(numericValue)) {
        return numericValue;
      }
    }
  }

  return fallback;
};

const extractId = (source: unknown): string => {
  if (typeof source === 'string' || typeof source === 'number') {
    return String(source);
  }

  return pickString(source, ['id', 'Id', 'avatarId', 'AvatarId', 'result']);
};

const extractUrl = (source: unknown): string => {
  const apiBaseUrl = import.meta.env.VITE_API_URL || 'http://192.168.0.203:10002/api/v1';
  const apiOrigin = apiBaseUrl.replace(/\/api\/v\d+$/, '');

  const normalizeOrigin = (input: string): string =>
    input.replace(/https?:\/\/[^/]+/i, apiOrigin);

  if (typeof source === 'string') {
    return withUploadSubdir(normalizeOrigin(source));
  }

  return withUploadSubdir(
    normalizeOrigin(
      pickString(source, ['url', 'Url', 'previewUrl', 'PreviewUrl', 'result']),
    ),
  );
};

const extractTaskStatus = (source: unknown): number => {
  if (typeof source === 'number') {
    return source;
  }

  const numericValue = Number(source);
  if (Number.isFinite(numericValue)) {
    return numericValue;
  }

  return pickNumber(source, ['taskStatus', 'TaskStatus'], 0);
};

const normalizeListResult = (
  response: FigureEnvelope<unknown>,
): FigureEnvelope<FigureListDto> => {
  const sourceResult = response?.result ?? response?.data;
  const resultRecord = asRecord(sourceResult);
  const records = pickArray(sourceResult).map((item) => mapFigureDto(item));
  const totalValue = Number(resultRecord.total ?? records.length);
  const pageValue = Number(resultRecord.page ?? 1);
  const pageSizeValue = Number(resultRecord.pageSize ?? (records.length || 10));

  const result: FigureListDto = {
    records,
    list: records,
    content: records,
    data: records,
    total: Number.isFinite(totalValue) ? totalValue : records.length,
    page: Number.isFinite(pageValue) ? pageValue : 1,
    pageSize: Number.isFinite(pageSizeValue) ? pageSizeValue : (records.length || 10),
  };

  return {
    ...response,
    result,
    data: result,
  };
};

const normalizeDetailResult = (
  response: FigureEnvelope<unknown>,
): FigureEnvelope<FigureDto> => {
  const result = mapFigureDto(response?.result ?? response?.data);

  return {
    ...response,
    result,
    data: result,
  };
};

const normalizeCreateResult = (
  response: FigureEnvelope<unknown>,
): FigureEnvelope<CreateFigureResult> => {
  const result = mapFigureCreateResult(response?.result ?? response?.data);

  return {
    ...response,
    result,
    data: result,
  };
};

const normalizeVideoListResult = (
  response: FigureEnvelope<unknown>,
): FigureEnvelope<FigureVideoDto[]> => {
  const result = pickArray(response?.result ?? response?.data).map((item) => mapFigureVideoDto(item));

  return {
    ...response,
    result,
    data: result,
  };
};

const normalizeIdResult = (
  response: FigureEnvelope<unknown>,
): FigureEnvelope<string> => {
  const result = extractId(response?.result ?? response?.data);

  return {
    ...response,
    result,
    data: result,
  };
};

const normalizeUrlResult = (
  response: FigureEnvelope<unknown>,
): FigureEnvelope<UrlResult> => {
  const result = {
    url: extractUrl(response?.result ?? response?.data),
  };

  return {
    ...response,
    result,
    data: result,
  };
};

const normalizeTaskStatusResult = (
  response: FigureEnvelope<unknown>,
): FigureEnvelope<number> => {
  const result = extractTaskStatus(response?.result ?? response?.data);

  return {
    ...response,
    result,
    data: result,
  };
};

export const GetFigureList = async (params?: Params) =>
  normalizeListResult(
    await get('/Avatar/list', params) as FigureEnvelope<unknown>,
  );

export const GetFigure = async (params: { id: string }) =>
  normalizeDetailResult(
    await get('/Avatar/get', params) as FigureEnvelope<unknown>,
  );

export const GetFigureVideoList = async (params: { id?: string; avatarId?: string }) =>
  normalizeVideoListResult(
    await get('/Avatar/videoList', {
      avatarId: params.avatarId || params.id,
    }) as FigureEnvelope<unknown>,
  );

export const GetFigureTaskStatus = async (params: { id: string }) =>
  normalizeTaskStatusResult(
    await get('/Avatar/taskStatus', params) as FigureEnvelope<unknown>,
  );

export const SaveFigure = async (data: Params) => {
  const payload = toSaveFigurePayload(data);
  console.log('[DEBUG] SaveFigure calling API with payload:', payload);
  console.log('[DEBUG] SaveFigure payload.removeBackground:', payload.removeBackground);
  return normalizeCreateResult(
    await post('/Avatar/save', payload) as FigureEnvelope<unknown>,
  );
};

export const SaveFigureByAI = async (data: Params) =>
  normalizeCreateResult(
    await post('/Avatar/saveByAI', toSaveFigureByAiPayload(data)) as FigureEnvelope<unknown>,
  );

export const UploadFigureImage = async (
  data: FormData,
  onUploadProgress?: (e: ProgressEvent) => void,
) =>
  normalizeUrlResult(
    await post(
      '/Avatar/uploadImage',
      data,
      undefined,
      onUploadProgress,
    ) as FigureEnvelope<unknown>,
  );

export const UploadFigureVideo = (
  data: FormData,
  onUploadProgress?: (e: ProgressEvent) => void,
) => post('/Avatar/uploadVideo', data, undefined, onUploadProgress);

export const UpdateFigure = (data: Params) =>
  post('/Avatar/update', toUpdateFigurePayload(data));

export const RemoveFigure = (data: { id: string }) =>
  post('/Avatar/remove', data);

export const ToggleFigureStatus = (data: { id: string; status: number }) =>
  post('/Avatar/toggleStatus', data);
