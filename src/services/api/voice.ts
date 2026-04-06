// @ts-ignore 本地 JS 请求封装暂未提供独立类型声明
import { get, post } from '@/api/axios-init.js';
import type {
  CreateVoicePayload,
  UpdateVoicePayload,
  VoiceDto,
  VoiceListDto,
  VoicePreviewPayload,
  VoiceTaskStatusParams,
} from '@/types/voice.types';
import {
  mapVoiceDto,
  toCreateVoiceFormData,
  toUpdateVoicePayload,
} from '@/services/mappers/voice.mapper';

type Params = Record<string, unknown>;

type VoiceEnvelope<T> = {
  code?: number;
  message?: string;
  result?: T;
  data?: T;
};

type UrlResult = {
  url: string;
};

type TextResult = {
  text: string;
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

  return pickString(source, ['id', 'Id', 'voiceId', 'VoiceId', 'result']);
};

const extractUrl = (source: unknown): string => {
  if (typeof source === 'string') {
    return source;
  }

  return pickString(source, ['url', 'Url', 'audioUrl', 'AudioUrl', 'result']);
};

const extractText = (source: unknown): string => {
  if (typeof source === 'string') {
    return source;
  }

  const record = asRecord(source);
  return (
    pickString(record, ['text', 'Text']) ||
    pickString(record.data, ['text', 'Text'])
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

  return pickNumber(source, ['taskStatus', 'TaskStatus', 'status', 'Status'], 0);
};

const normalizeListResult = (
  response: VoiceEnvelope<unknown>,
): VoiceEnvelope<VoiceListDto> => {
  const sourceResult = response?.result ?? response?.data;
  const resultRecord = asRecord(sourceResult);
  const records = pickArray(sourceResult).map((item) => mapVoiceDto(item));
  const totalValue = Number(resultRecord.total ?? records.length);
  const pageValue = Number(resultRecord.page ?? 1);
  const pageSizeValue = Number(resultRecord.pageSize ?? (records.length || 10));

  const result: VoiceListDto = {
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
  response: VoiceEnvelope<unknown>,
): VoiceEnvelope<VoiceDto> => {
  const result = mapVoiceDto(response?.result ?? response?.data);

  return {
    ...response,
    result,
    data: result,
  };
};

const normalizeIdResult = (
  response: VoiceEnvelope<unknown>,
): VoiceEnvelope<string> => {
  const result = extractId(response?.result ?? response?.data);

  return {
    ...response,
    result,
    data: result,
  };
};

const normalizeUrlResult = (
  response: VoiceEnvelope<unknown>,
): VoiceEnvelope<UrlResult> => {
  const result = {
    url: extractUrl(response?.result ?? response?.data),
  };

  return {
    ...response,
    result,
    data: result,
  };
};

const normalizeTextResult = (
  response: VoiceEnvelope<unknown>,
): VoiceEnvelope<TextResult> => {
  const result = {
    text: extractText(response?.result ?? response?.data),
  };

  return {
    ...response,
    result,
    data: result,
  };
};

const normalizeTaskStatusResult = (
  response: VoiceEnvelope<unknown>,
): VoiceEnvelope<number> => {
  const result = extractTaskStatus(response?.result ?? response?.data);

  return {
    ...response,
    result,
    data: result,
  };
};

export const GetVoiceList = async (params?: Params) =>
  normalizeListResult(
    await get('/Voice/list', params) as VoiceEnvelope<unknown>,
  );

export const GetVoice = async (params: { id: string }) =>
  normalizeDetailResult(
    await get('/Voice/get', params) as VoiceEnvelope<unknown>,
  );

export const PlayVoice = async (params: { id: string }) =>
  normalizeUrlResult(
    await get('/Voice/play', params) as VoiceEnvelope<unknown>,
  );

export const PreviewVoice = async (data: VoicePreviewPayload): Promise<Blob> => {
  const response = await post('/Voice/preview', data, 'blob') as { data?: unknown } | Blob;
  const blob = response instanceof Blob ? response : response?.data;

  if (blob instanceof Blob) {
    return blob;
  }

  throw new Error('未返回音频数据');
};

export const GetVoiceTaskStatus = async (params: VoiceTaskStatusParams) => {
  const normalizedTaskId = params.taskId || params.id || '';

  return normalizeTaskStatusResult(
    await get('/Voice/taskStatus', {
      ...params,
      id: params.id || normalizedTaskId || undefined,
      taskId: params.taskId || normalizedTaskId || undefined,
    }) as VoiceEnvelope<unknown>,
  );
};

export const SaveVoice = async (data: FormData | Params | CreateVoicePayload) =>
  normalizeIdResult(
    await post(
      '/Voice/save',
      data instanceof FormData ? data : toCreateVoiceFormData(data),
    ) as VoiceEnvelope<unknown>,
  );

export const UploadVoicePreview = async (
  data: FormData,
  onUploadProgress?: (e: ProgressEvent) => void,
) =>
  normalizeUrlResult(
    await post(
      '/Voice/uploadPreview',
      data,
      undefined,
      onUploadProgress,
    ) as VoiceEnvelope<unknown>,
  );

export const UpdateVoice = async (data: Params | UpdateVoicePayload) =>
  post('/Voice/update', toUpdateVoicePayload(data));

export const RemoveVoice = (data: { id: string }) =>
  post('/Voice/remove', data);

export const ToggleVoiceStatus = (data: { id: string; status: number }) =>
  post('/Voice/toggleStatus', data);

export const RecloneVoice = (data: { id: string; sampleText: string }) =>
  post('/Voice/reclone', data);

export const VoiceToText = async (data: FormData) =>
  normalizeTextResult(
    await post('/Chat/voice2text', data) as VoiceEnvelope<unknown>,
  );
