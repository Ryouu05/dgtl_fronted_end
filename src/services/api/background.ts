// @ts-expect-error 本地 JS 请求封装暂未提供独立类型声明
import { get, post } from '@/api/axios-init.js';
import {
  mapBackgroundDto,
  toCreateBackgroundPayload,
  toUpdateBackgroundPayload,
} from '@/services/mappers/background.mapper';
import type {
  BackgroundDto,
  BackgroundListDto,
  CreateBackgroundPayload,
  UpdateBackgroundPayload,
} from '@/types/background.types';

type Params = Record<string, unknown>;

type BackgroundEnvelope<T> = {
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
  return (candidates.find(Array.isArray) as unknown[] | undefined) ?? [];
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

const pickNumber = (
  source: unknown,
  keys: string[],
  fallback = 0,
): number => {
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

const extractUrl = (source: unknown): string => {
  if (typeof source === 'string') {
    return source;
  }

  return pickString(source, ['url', 'Url', 'imageUrl', 'ImageUrl', 'result']);
};

const normalizeListResult = (
  response: BackgroundEnvelope<unknown>,
): BackgroundEnvelope<BackgroundListDto> => {
  const sourceResult = response?.result ?? response?.data;
  const resultRecord = asRecord(sourceResult);
  const records = pickArray(sourceResult).map((item) => mapBackgroundDto(item));
  const totalValue = Number(resultRecord.total ?? records.length);
  const pageValue = Number(resultRecord.page ?? 1);
  const pageSizeValue = Number(resultRecord.pageSize ?? (records.length || 10));

  const result: BackgroundListDto = {
    records,
    list: records,
    content: records,
    data: records,
    total: Number.isFinite(totalValue) ? totalValue : records.length,
    page: Number.isFinite(pageValue) ? pageValue : 1,
    pageSize: Number.isFinite(pageSizeValue)
      ? pageSizeValue
      : (records.length || 10),
  };

  return {
    ...response,
    result,
    data: result,
  };
};

const normalizeDetailResult = (
  response: BackgroundEnvelope<unknown>,
): BackgroundEnvelope<BackgroundDto> => {
  const result = mapBackgroundDto(response?.result ?? response?.data);

  return {
    ...response,
    result,
    data: result,
  };
};

const normalizeUrlResult = (
  response: BackgroundEnvelope<unknown>,
): BackgroundEnvelope<UrlResult> => {
  const result = {
    url: extractUrl(response?.result ?? response?.data),
  };

  return {
    ...response,
    result,
    data: result,
  };
};

export const GetBackgroundList = async (params?: Params) =>
  normalizeListResult(
    await get('/Background/list', params) as BackgroundEnvelope<unknown>,
  );

export const GetBackground = async (params: { id: string }) => {
  console.log('[DEBUG] GetBackground API called with params:', params);
  const result = await get('/Background/get', params) as BackgroundEnvelope<unknown>;
  console.log('[DEBUG] GetBackground API response:', result);
  return normalizeDetailResult(result);
};

export const SaveBackground = (data: Params | CreateBackgroundPayload) =>
  post('/Background/save', toCreateBackgroundPayload(data));

export const UpdateBackground = (data: Params | UpdateBackgroundPayload) =>
  post('/Background/update', toUpdateBackgroundPayload(data));

export const RemoveBackground = (data: { id: string }) =>
  post('/Background/remove', data);

export const ToggleBackgroundStatus = (data: { id: string; status: number }) =>
  post('/Background/toggleStatus', data);

export const UploadBackgroundImage = async (
  data: FormData,
  onUploadProgress?: (e: ProgressEvent) => void,
) =>
  normalizeUrlResult(
    await post(
      '/Background/uploadImage',
      data,
      undefined,
      onUploadProgress,
    ) as BackgroundEnvelope<unknown>,
  );
