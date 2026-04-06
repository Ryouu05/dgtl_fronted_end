// @ts-expect-error 本地 JS 请求封装暂未提供独立类型声明
import { get, post } from '@/api/axios-init.js';
import {
  mapResourceLibraryDto,
  toCreateResourceLibraryPayload,
  toResourceLibraryKind,
  toUpdateResourceLibraryPayload,
} from '@/services/mappers/resourceLibrary.mapper';
import type {
  CreateResourceLibraryPayload,
  ResourceLibraryDto,
  ResourceLibraryListDto,
  UpdateResourceLibraryPayload,
} from '@/types/resourceLibrary.types';
import { LibrarySource, LibraryType } from '@/types/resourceLibrary';

type Params = Record<string, unknown>;

type ResourceLibraryEnvelope<T> = {
  code?: number;
  message?: string;
  result?: T;
  data?: T;
};

const asRecord = (value: unknown): Params => {
  if (typeof value === 'object' && value !== null) {
    return value as Params;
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

const resolveLibraryType = (value: unknown): LibraryType => {
  return toResourceLibraryKind(value) === 'doc'
    ? LibraryType.DOC
    : LibraryType.VIDEO;
};

const resolveLibraryEndpoint = (
  libraryType: LibraryType,
  action: 'list' | 'save' | 'update',
): string => {
  const prefix =
    libraryType === LibraryType.DOC ? '/DocLibrary' : '/VideoLibrary';

  if (action === 'save') {
    return `${prefix}/save`;
  }

  if (action === 'update') {
    return `${prefix}/update`;
  }

  return `${prefix}/list`;
};

const buildListParams = (params: Params): Params => {
  const record = asRecord(params);
  const queryParams: Params = {
    page: pickNumber(record, ['page'], 1),
    pageSize: pickNumber(record, ['pageSize'], 10),
  };
  const keyword = pickString(record, ['keyword']).trim();
  const rawStatus = record.status;

  if (record.source === LibrarySource.SYSTEM) {
    queryParams.source = 1;
  }

  if (record.source === LibrarySource.USER) {
    queryParams.source = 2;
  }

  if (keyword) {
    queryParams.keyword = keyword;
  }

  if (rawStatus !== undefined && rawStatus !== null && rawStatus !== '') {
    const status = Number(rawStatus);
    if (Number.isFinite(status)) {
      queryParams.status = status;
    }
  }

  return queryParams;
};

const normalizeListResult = <T>(
  response: ResourceLibraryEnvelope<unknown>,
  mapper: (input: unknown) => T,
): ResourceLibraryEnvelope<ResourceLibraryListDto<T>> => {
  const sourceResult = response?.result ?? response?.data;
  const resultRecord = asRecord(sourceResult);
  const records = pickArray(sourceResult).map((item) => mapper(item));
  const totalValue = pickNumber(resultRecord, ['total'], records.length);
  const pageValue = pickNumber(resultRecord, ['page'], 1);
  const pageSizeValue = pickNumber(
    resultRecord,
    ['pageSize'],
    records.length || 10,
  );

  const result: ResourceLibraryListDto<T> = {
    records,
    list: records,
    content: records,
    data: records,
    total: totalValue,
    page: pageValue,
    pageSize: pageSizeValue,
  };

  return {
    ...response,
    result,
    data: result,
  };
};

export const GetResourceLibraryList = async (
  params: Params,
  libraryType: LibraryType,
) =>
  normalizeListResult<ResourceLibraryDto>(
    (await get(
      resolveLibraryEndpoint(libraryType, 'list'),
      buildListParams(params),
    )) as ResourceLibraryEnvelope<unknown>,
    (input) => mapResourceLibraryDto(input, toResourceLibraryKind(libraryType)),
  );

export const CreateResourceLibrary = (
  data: Params | CreateResourceLibraryPayload,
) => {
  const record = asRecord(data);

  return post(
    resolveLibraryEndpoint(resolveLibraryType(record.type), 'save'),
    toCreateResourceLibraryPayload(record),
  );
};

export const UpdateResourceLibrary = (
  data: Params | UpdateResourceLibraryPayload,
) => {
  const record = asRecord(data);

  return post(
    resolveLibraryEndpoint(resolveLibraryType(record.type), 'update'),
    toUpdateResourceLibraryPayload(record),
  );
};
