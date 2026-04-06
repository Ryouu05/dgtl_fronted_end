// @ts-expect-error 本地 JS 请求封装暂未提供独立类型声明
import { get, post } from '@/api/axios-init.js';
import { mapAgreementDto } from '@/services/mappers/agreement.mapper';
import type {
  AgreementDto,
  AgreementListDto,
  AgreementMutationPayload,
  AgreementType,
} from '@/types/agreement.types';

type Params = Record<string, unknown>;

type AgreementEnvelope<T> = {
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

  return pickString(source, ['id', 'Id', 'agreementId', 'AgreementId', 'result']);
};

const normalizeListResult = (
  response: AgreementEnvelope<unknown>,
): AgreementEnvelope<AgreementListDto> => {
  const sourceResult = response?.result ?? response?.data;
  const resultRecord = asRecord(sourceResult);
  const records = pickArray(sourceResult).map((item) => mapAgreementDto(item));
  const totalValue = Number(resultRecord.total ?? records.length);
  const pageValue = Number(resultRecord.page ?? 1);
  const pageSizeValue = Number(resultRecord.pageSize ?? (records.length || 10));

  const result: AgreementListDto = {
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
  response: AgreementEnvelope<unknown>,
): AgreementEnvelope<AgreementDto> => {
  const result = mapAgreementDto(response?.result ?? response?.data);

  return {
    ...response,
    result,
    data: result,
  };
};

const normalizeIdResult = (
  response: AgreementEnvelope<unknown>,
): AgreementEnvelope<string> => {
  const result = extractId(response?.result ?? response?.data);

  return {
    ...response,
    result,
    data: result,
  };
};

export const GetAgreementList = async (params?: Params) =>
  normalizeListResult(
    await get('/Agreement/list', params) as AgreementEnvelope<unknown>,
  );

export const GetAgreement = async (params: { id: string }) =>
  normalizeDetailResult(
    await get('/Agreement/get', params) as AgreementEnvelope<unknown>,
  );

export const GetCurrentAgreement = async (params?: { type?: AgreementType }) =>
  normalizeDetailResult(
    await get('/Agreement/getCurrent', params) as AgreementEnvelope<unknown>,
  );

export const SaveAgreement = async (
  data: Params | AgreementMutationPayload,
) =>
  normalizeIdResult(
    await post('/Agreement/save', data) as AgreementEnvelope<unknown>,
  );

export const UpdateAgreement = async (
  data: Params | (AgreementMutationPayload & { id: string }),
) =>
  normalizeIdResult(
    await post('/Agreement/update', data) as AgreementEnvelope<unknown>,
  );

export const RemoveAgreement = (data: { id: string }) =>
  post('/Agreement/remove', data);

export const SignAgreement = (data: { agreementId: string }) =>
  post('/Agreement/sign', data);

export const GetMyAgreements = async (params?: { type?: AgreementType }) =>
  normalizeListResult(
    await get('/Agreement/myAgreements', params) as AgreementEnvelope<unknown>,
  );
