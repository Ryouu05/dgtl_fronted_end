// @ts-ignore 本地 JS 请求封装暂未提供独立类型声明
import { get, post } from '@/api/axios-init.js';
import { mapCopywritingDto } from '@/services/mappers/copywriting.mapper';
import type {
  CopywritingDto,
  CopywritingListDto,
  CopywritingMutationPayload,
} from '@/types/copywriting.types';

type Params = Record<string, unknown>;

type CopywritingEnvelope<T> = {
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

  return pickString(source, ['id', 'Id', 'copywritingId', 'CopywritingId', 'result']);
};

const normalizeListResult = (
  response: CopywritingEnvelope<unknown>,
): CopywritingEnvelope<CopywritingListDto> => {
  const sourceResult = response?.result ?? response?.data;
  const resultRecord = asRecord(sourceResult);
  const records = pickArray(sourceResult).map((item) => mapCopywritingDto(item));
  const totalValue = Number(resultRecord.total ?? records.length);
  const pageValue = Number(resultRecord.page ?? 1);
  const pageSizeValue = Number(resultRecord.pageSize ?? (records.length || 10));

  const result: CopywritingListDto = {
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
  response: CopywritingEnvelope<unknown>,
): CopywritingEnvelope<CopywritingDto> => {
  const result = mapCopywritingDto(response?.result ?? response?.data);

  return {
    ...response,
    result,
    data: result,
  };
};

const normalizeIdResult = (
  response: CopywritingEnvelope<unknown>,
): CopywritingEnvelope<string> => {
  const result = extractId(response?.result ?? response?.data);

  return {
    ...response,
    result,
    data: result,
  };
};

export const GetCopywritingList = async (params?: Params) =>
  normalizeListResult(
    await get('/Copywriting/list', params) as CopywritingEnvelope<unknown>,
  );

export const GetCopywriting = async (params: { id: string }) =>
  normalizeDetailResult(
    await get('/Copywriting/get', params) as CopywritingEnvelope<unknown>,
  );

export const SaveCopywriting = async (data: CopywritingMutationPayload) =>
  normalizeIdResult(
    await post('/Copywriting/save', data) as CopywritingEnvelope<unknown>,
  );

export const UpdateCopywriting = async (
  data: CopywritingMutationPayload & { id: string },
) =>
  normalizeIdResult(
    await post('/Copywriting/update', data) as CopywritingEnvelope<unknown>,
  );

export const RemoveCopywriting = (data: { id: string }) =>
  post('/Copywriting/remove', data);
