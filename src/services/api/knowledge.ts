// @ts-expect-error 本地 JS 请求封装暂无独立类型声明
import { del, get, post, put } from '@/api/axios-init.js';
import {
  mapDocKnowledgeDto,
  mapDocKnowledgeFileDto,
  mapQaKnowledgeDto,
  mapQaKnowledgeItemDto,
  toCreateKnowledgePayload,
  toSaveQaKnowledgeItemPayload,
  toUpdateKnowledgePayload,
  toUpdateQaKnowledgeItemPayload,
} from '@/services/mappers/knowledge.mapper';
import type {
  CreateKnowledgePayload,
  DocKnowledgeDto,
  DocKnowledgeFileDto,
  KnowledgeListDto,
  QaKnowledgeDto,
  QaKnowledgeItemDto,
  SaveQaKnowledgeItemPayload,
  UpdateKnowledgePayload,
  UpdateQaKnowledgeItemPayload,
} from '@/types/knowledge.types';

type Params = Record<string, unknown>;

type KnowledgeEnvelope<T> = {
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
  const candidates = [record.records, record.list, record.content, record.data, record.result];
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

const extractId = (source: unknown): string => {
  if (typeof source === 'string' || typeof source === 'number') {
    return String(source);
  }

  return pickString(source, [
    'id',
    'Id',
    'kb_id',
    'kbId',
    'KbId',
    'knowledgeId',
    'KnowledgeId',
    'docKnowledgeId',
    'DocKnowledgeId',
    'qaKnowledgeId',
    'QAKnowledgeId',
    'result',
  ]);
};

const normalizeListResult = <T>(
  response: KnowledgeEnvelope<unknown>,
  mapper: (input: unknown) => T,
): KnowledgeEnvelope<KnowledgeListDto<T>> => {
  const sourceResult = response?.result ?? response?.data;
  const resultRecord = asRecord(sourceResult);
  const records = pickArray(sourceResult).map((item) => mapper(item));
  const totalValue = pickNumber(resultRecord, ['total'], records.length);
  const pageValue = pickNumber(resultRecord, ['page'], 1);
  const pageSizeValue = pickNumber(
    resultRecord,
    ['pageSize'],
    10,
  );

  const result: KnowledgeListDto<T> = {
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

const normalizeDetailResult = <T>(
  response: KnowledgeEnvelope<unknown>,
  mapper: (input: unknown) => T,
): KnowledgeEnvelope<T> => {
  const result = mapper(response?.result ?? response?.data);

  return {
    ...response,
    result,
    data: result,
  };
};

const normalizeIdResult = (
  response: KnowledgeEnvelope<unknown>,
): KnowledgeEnvelope<string> => {
  const result = extractId(response?.result ?? response?.data);

  return {
    ...response,
    result,
    data: result,
  };
};

export const GetKBKnowledgeBaseList = async (params?: Params) =>
  normalizeListResult<DocKnowledgeDto>(
    await get('/kb/knowledge-bases/list', params) as KnowledgeEnvelope<unknown>,
    mapDocKnowledgeDto,
  );

export const GetKBDocumentList = async (params?: Params) =>
  normalizeListResult<DocKnowledgeDto>(
    await get('/kb/documents/list', params) as KnowledgeEnvelope<unknown>,
    mapDocKnowledgeDto,
  );

export const GetKBDocument = async (params: { id: string }) =>
  normalizeDetailResult<DocKnowledgeDto>(
    await get(`/kb/documents/${params.id}`) as KnowledgeEnvelope<unknown>,
    mapDocKnowledgeDto,
  );

export const GetKBDocumentFull = async (params: { id: string }) =>
  await get(`/kb/documents/${params.id}/full`) as KnowledgeEnvelope<unknown>;

export const GetKBKnowledgeBase = async (params: { id: string }) =>
  normalizeDetailResult<DocKnowledgeDto>(
    await get(`/kb/knowledge-bases/detail/${params.id}`) as KnowledgeEnvelope<unknown>,
    mapDocKnowledgeDto,
  );

export const GetKBKnowledgeBaseFileList = async (params: {
  kbId?: string;
  id?: string;
  withContent?: boolean;
}) =>
  normalizeListResult<DocKnowledgeFileDto>(
    await get(`/kb/knowledge-bases/files/list/${params.kbId || params.id || ''}`, {
      ...(params.withContent ? { withContent: true } : {}),
    }) as KnowledgeEnvelope<unknown>,
    mapDocKnowledgeFileDto,
  );

export const GetKBKnowledgeBaseFull = async (params: { id: string }) =>
  normalizeDetailResult<DocKnowledgeDto>(
    await get(`/kb/knowledge-bases/detail/${params.id}`) as KnowledgeEnvelope<unknown>,
    mapDocKnowledgeDto,
  );

export const GetKBChunk = async (params: { id: string }) =>
  await get(`/kb/chunks/${params.id}`) as KnowledgeEnvelope<unknown>;

export const SearchKBChunks = async (params: {
  query: string;
  topK?: number;
  minScore?: number;
}) =>
  await post('/kb/chunks/search', {
    query: params.query,
    top_k: params.topK ?? 5,
    min_score: params.minScore ?? 0,
  }) as KnowledgeEnvelope<unknown>;

export const CreateKBKnowledgeBase = async (
  data: Params | CreateKnowledgePayload,
) =>
  normalizeIdResult(
    await post('/kb/knowledge-bases/create', toCreateKnowledgePayload(data)) as KnowledgeEnvelope<unknown>,
  );

export const UpdateKBKnowledgeBase = (
  data: Params | UpdateKnowledgePayload,
) => {
  const payload = toUpdateKnowledgePayload(data);
  const id = pickString(payload, ['id']);
  return put(`/kb/knowledge-bases/update/${id}`, payload);
};

export const DeleteKBKnowledgeBaseByPayload = (data: { id: string }) =>
  del(`/kb/knowledge-bases/delete/${data.id}`);

export const ToggleKBKnowledgeBaseStatus = (data: {
  id: string;
  status: number;
}) => put(`/kb/knowledge-bases/update-status/${data.id}`, data);

export const UploadKBKnowledgeDocument = async (
  data: FormData,
  onUploadProgress?: (e: ProgressEvent) => void,
) =>
  normalizeIdResult(
    await post('/kb/documents/upload', data, undefined, onUploadProgress) as KnowledgeEnvelope<unknown>,
  );

export const UploadKBDocumentFile = async (
  data: FormData,
  onUploadProgress?: (e: ProgressEvent) => void,
) =>
  normalizeDetailResult<DocKnowledgeDto>(
    await post('/kb/documents/upload', data, undefined, onUploadProgress) as KnowledgeEnvelope<unknown>,
    mapDocKnowledgeDto,
  );

export const DeleteKBDocument = async (id: string) =>
  await del(`/kb/documents/${id}`) as KnowledgeEnvelope<unknown>;

export const DeleteKBKnowledgeBase = async (kbId: string) =>
  await del(`/kb/knowledge-bases/delete/${kbId}`) as KnowledgeEnvelope<unknown>;

export const DeleteKBKnowledgeDocumentByPayload = (data: { id: string }) =>
  del(`/kb/documents/${data.id}`);

export const GetQAKnowledgeList = async (params?: Params) =>
  normalizeListResult<QaKnowledgeDto>(
    await get('/QAKnowledge/list', params) as KnowledgeEnvelope<unknown>,
    mapQaKnowledgeDto,
  );

export const GetQAKnowledge = async (params: { id: string }) =>
  normalizeDetailResult<QaKnowledgeDto>(
    await get('/QAKnowledge/get', params) as KnowledgeEnvelope<unknown>,
    mapQaKnowledgeDto,
  );

export const GetQAKnowledgeItemList = async (params: {
  kbId?: string;
  id?: string;
  page?: number;
  pageSize?: number;
}) =>
  normalizeListResult<QaKnowledgeItemDto>(
    await get('/QAKnowledge/itemList', {
      ...params,
      kbId: params.kbId || params.id,
      id: params.id || params.kbId,
    }) as KnowledgeEnvelope<unknown>,
    mapQaKnowledgeItemDto,
  );

export const SaveQAKnowledge = async (
  data: Params | CreateKnowledgePayload,
) =>
  normalizeIdResult(
    await post(
      '/QAKnowledge/save',
      toCreateKnowledgePayload(data),
    ) as KnowledgeEnvelope<unknown>,
  );

export const UpdateQAKnowledge = (
  data: Params | UpdateKnowledgePayload,
) => post('/QAKnowledge/update', toUpdateKnowledgePayload(data));

export const RemoveQAKnowledge = (data: { id: string }) =>
  post('/QAKnowledge/remove', data);

export const ToggleQAKnowledgeStatus = (data: {
  id: string;
  status: number;
}) => post('/QAKnowledge/toggleStatus', data);

export const SaveQAItem = (
  data: Params | SaveQaKnowledgeItemPayload,
) => post('/QAKnowledge/saveItem', toSaveQaKnowledgeItemPayload(data));

export const UpdateQAItem = (
  data: Params | UpdateQaKnowledgeItemPayload,
) => post('/QAKnowledge/updateItem', toUpdateQaKnowledgeItemPayload(data));

export const RemoveQAItem = (data: { id: string }) =>
  post('/QAKnowledge/removeItem', data);

export const BatchRemoveQAItem = (data: { ids: string[] }) =>
  post('/QAKnowledge/batchRemoveItem', data);

export const ImportQAItems = (data: FormData) =>
  post('/QAKnowledge/importItems', data);
