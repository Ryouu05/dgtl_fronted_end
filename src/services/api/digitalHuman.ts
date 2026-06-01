// @ts-expect-error 本地 JS 请求封装暂未提供独立类型声明
import { get, post } from '@/api/axios-init.js';
import {
  mapDigitalHumanDto,
  toCreateDigitalHumanPayload,
  toUpdateDigitalHumanPayload,
} from '@/services/mappers/digitalHuman.mapper';
import type {
  DigitalHumanClientConfig,
  CreateDigitalHumanPayload,
  DigitalHumanDto,
  DigitalHumanListDto,
  UpdateDigitalHumanPayload,
} from '@/types/digitalHuman.types';

type Params = Record<string, unknown>;

type DigitalHumanEnvelope<T> = {
  code?: number;
  message?: string;
  result?: T;
  data?: T;
};

// 数字人接口历史返回结构不稳定，这里统一吸收给 service 层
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
  const candidates = [
    record.records,
    record.Records,
    record.list,
    record.List,
    record.content,
    record.Content,
    record.data,
    record.Data,
  ];
  return (candidates.find(Array.isArray) as unknown[] | undefined) ?? [];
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

const extractId = (source: unknown): string => {
  if (typeof source === 'string' || typeof source === 'number') {
    return String(source);
  }

  const record = asRecord(source);
  const value = record.id ?? record.Id ?? record.result;
  return value === undefined || value === null ? '' : String(value);
};

const extractAccessUrl = (source: unknown): string => {
  if (typeof source === 'string') {
    return source;
  }

  const record = asRecord(source);
  const value = record.url ?? record.Url ?? record.accessUrl ?? record.AccessUrl ?? record.result;
  return value === undefined || value === null ? '' : String(value);
};

const normalizeListResult = (
  response: DigitalHumanEnvelope<unknown>,
): DigitalHumanEnvelope<DigitalHumanListDto> => {
  const sourceResult = response?.result ?? response?.data;
  const resultRecord = asRecord(sourceResult);
  const records = pickArray(sourceResult).map((item) => mapDigitalHumanDto(item));
  const totalValue = pickNumber(sourceResult, ['total', 'Total', 'totalCount', 'TotalCount'], records.length);
  const pageValue = pickNumber(sourceResult, ['page', 'Page', 'pageNum', 'PageNum', 'current', 'Current'], 1);
  const pageSizeValue = pickNumber(sourceResult, ['pageSize', 'PageSize', 'size', 'Size'], 10);

  const result: DigitalHumanListDto = {
    records,
    list: records,
    content: records,
    data: records,
    total: Number.isFinite(totalValue) ? totalValue : records.length,
    page: Number.isFinite(pageValue) ? pageValue : 1,
    pageSize: Number.isFinite(pageSizeValue) ? pageSizeValue : 10,
  };

  return {
    ...response,
    result,
    data: result,
  };
};

const normalizeDetailResult = (
  response: DigitalHumanEnvelope<unknown>,
): DigitalHumanEnvelope<DigitalHumanDto> => {
  const result = mapDigitalHumanDto(response?.result ?? response?.data);

  return {
    ...response,
    result,
    data: result,
  };
};

const normalizeIdResult = (
  response: DigitalHumanEnvelope<unknown>,
): DigitalHumanEnvelope<string> => {
  const result = extractId(response?.result ?? response?.data);

  return {
    ...response,
    result,
    data: result,
  };
};

const normalizeAccessUrlResult = (
  response: DigitalHumanEnvelope<unknown>,
): DigitalHumanEnvelope<string> => {
  const result = extractAccessUrl(response?.result ?? response?.data);

  return {
    ...response,
    result,
    data: result,
  };
};

const normalizeClientConfigResult = (
  response: DigitalHumanEnvelope<unknown>,
): DigitalHumanEnvelope<DigitalHumanClientConfig> => {
  const resultRecord = asRecord(response?.result ?? response?.data);
  const result: DigitalHumanClientConfig = {
    mobileUrl: String(resultRecord.mobileUrl ?? resultRecord.MobileUrl ?? ''),
    pcUrl: String(resultRecord.pcUrl ?? resultRecord.PCUrl ?? resultRecord.pcURL ?? ''),
  };

  return {
    ...response,
    result,
    data: result,
  };
};

export const GetDigitalHumanList = async (params?: Params) =>
  normalizeListResult(
    await get('/DigitalHuman/list', params) as DigitalHumanEnvelope<unknown>,
  );

export const GetDigitalHuman = async (params: { id: string }) =>
  normalizeDetailResult(
    await get('/DigitalHuman/get', params) as DigitalHumanEnvelope<unknown>,
  );

export const GetDigitalHumanClientConfig = async () =>
  normalizeClientConfigResult(
    await get('/DigitalHuman/clientConfig') as DigitalHumanEnvelope<unknown>,
  );

export const GenerateDigitalHumanUrl = async (params: { id: string }) =>
  normalizeAccessUrlResult(
    await get('/DigitalHuman/generateUrl', params) as DigitalHumanEnvelope<unknown>,
  );

export const SaveDigitalHuman = async (
  data: Params | CreateDigitalHumanPayload,
) =>
  normalizeIdResult(
    await post(
      '/DigitalHuman/save',
      // 在 API 层统一转换请求结构，页面和 service 不直接依赖后端字段名
      toCreateDigitalHumanPayload(data as Params),
    ) as DigitalHumanEnvelope<unknown>,
  );

export const UpdateDigitalHuman = async (
  data: Params | UpdateDigitalHumanPayload,
) =>
  post(
    '/DigitalHuman/update',
    toUpdateDigitalHumanPayload(data as Params),
  );

export const RemoveDigitalHuman = (data: { id: string }) =>
  post('/DigitalHuman/remove', data);

export const ToggleDigitalHumanStatus = (
  data: { id: string; status: number },
) => post('/DigitalHuman/toggleStatus', data);
