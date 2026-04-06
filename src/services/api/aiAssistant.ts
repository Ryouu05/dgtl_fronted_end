// @ts-expect-error 本地 JS 请求封装暂未提供独立类型声明
import { get, post } from '@/api/axios-init.js';
import {
  mapAIAssistantDto,
  toSaveAIAssistantPayload,
  toUpdateAIAssistantPayload,
} from '@/services/mappers/aiAssistant.mapper';
import type {
  AIAssistantDto,
  AIAssistantListDto,
  SaveAIAssistantPayload,
  UpdateAIAssistantPayload,
} from '@/types/aiAssistant.types';

type Params = Record<string, unknown>;

type AIAssistantEnvelope<T> = {
  code?: number;
  message?: string;
  result?: T;
  data?: T;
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

const extractId = (source: unknown): string => {
  if (typeof source === 'string' || typeof source === 'number') {
    return String(source);
  }

  return pickString(source, ['id', 'Id', 'assistantId', 'AssistantId', 'result']);
};

const normalizeListResult = (
  response: AIAssistantEnvelope<unknown>,
): AIAssistantEnvelope<AIAssistantListDto> => {
  const sourceResult = response?.result ?? response?.data;
  const resultRecord = asRecord(sourceResult);
  const records = pickArray(sourceResult).map((item) => mapAIAssistantDto(item));
  const totalValue = Number(resultRecord.total ?? records.length);
  const pageValue = Number(resultRecord.page ?? 1);
  const pageSizeValue = Number(resultRecord.pageSize ?? (records.length || 10));

  const result: AIAssistantListDto = {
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
  response: AIAssistantEnvelope<unknown>,
): AIAssistantEnvelope<AIAssistantDto> => {
  const result = mapAIAssistantDto(response?.result ?? response?.data);

  return {
    ...response,
    result,
    data: result,
  };
};

const normalizeIdResult = (
  response: AIAssistantEnvelope<unknown>,
): AIAssistantEnvelope<string> => {
  const result = extractId(response?.result ?? response?.data);

  return {
    ...response,
    result,
    data: result,
  };
};

export const GetPublicAIAssistantList = async (params?: Params) =>
  normalizeListResult(
    await get('/AIAssistant/publicList', params) as AIAssistantEnvelope<unknown>,
  );

export const GetAIAssistantList = async (params?: Params) =>
  normalizeListResult(
    await get('/AIAssistant/list', params) as AIAssistantEnvelope<unknown>,
  );

export const GetAIAssistant = async (params: { id: string }) =>
  normalizeDetailResult(
    await get('/AIAssistant/get', params) as AIAssistantEnvelope<unknown>,
  );

export const SaveAIAssistant = async (data: Params | SaveAIAssistantPayload) =>
  normalizeIdResult(
    await post(
      '/AIAssistant/save',
      toSaveAIAssistantPayload(data as SaveAIAssistantPayload),
    ) as AIAssistantEnvelope<unknown>,
  );

export const UpdateAIAssistant = async (data: Params | UpdateAIAssistantPayload) =>
  normalizeIdResult(
    await post(
      '/AIAssistant/update',
      toUpdateAIAssistantPayload(data as UpdateAIAssistantPayload),
    ) as AIAssistantEnvelope<unknown>,
  );

export const RemoveAIAssistant = (data: { id: string }) =>
  post('/AIAssistant/remove', data);

export const ToggleAIAssistantStatus = (data: { id: string; status: number }) =>
  post('/AIAssistant/toggleStatus', data);
