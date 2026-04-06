// @ts-ignore 本地 JS 请求封装暂未提供独立类型声明
import { get, post } from '@/api/axios-init.js';
import {
  extractApplicationId,
  extractUploadedFileUrl,
  mapApplicationDto,
  toSaveApplicationPayload,
  toUpdateApplicationPayload,
} from '@/services/mappers/application.mapper';
import type {
  ApplicationDto,
  ApplicationInfoState,
  ApplicationListDto,
} from '@/types/application.types';

type Params = Record<string, unknown>;

type ApplicationEnvelope<T> = {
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

const normalizeListResult = (
  response: ApplicationEnvelope<unknown>,
): ApplicationEnvelope<ApplicationListDto> => {
  const sourceResult = response?.result ?? response?.data;
  const resultRecord = asRecord(sourceResult);
  const records = pickArray(sourceResult).map((item) => mapApplicationDto(item));
  const totalValue = Number(resultRecord.total ?? resultRecord.totalCount ?? records.length);
  const pageValue = Number(resultRecord.page ?? resultRecord.pageNum ?? 1);
  const pageSizeValue = Number(
    resultRecord.pageSize ?? resultRecord.page_size ?? (records.length || 10),
  );

  const result: ApplicationListDto = {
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
  response: ApplicationEnvelope<unknown>,
): ApplicationEnvelope<ApplicationDto> => {
  const result = mapApplicationDto(response?.result ?? response?.data);

  return {
    ...response,
    result,
    data: result,
  };
};

const normalizeIdResult = (
  response: ApplicationEnvelope<unknown>,
): ApplicationEnvelope<string> => {
  const result = extractApplicationId(response?.result ?? response?.data);

  return {
    ...response,
    result,
    data: result,
  };
};

const normalizeUploadResult = (
  response: ApplicationEnvelope<unknown>,
): ApplicationEnvelope<string> => {
  const result = extractUploadedFileUrl(response?.result ?? response?.data);

  return {
    ...response,
    result,
    data: result,
  };
};

const createUploadFormData = (file: File): FormData => {
  const formData = new FormData();
  formData.append('file', file);
  return formData;
};

export const VerifyAppKey = (params: { appKey: string }) =>
  get('/Application/verify', params);

export const GetApplicationList = async (params?: Params) =>
  normalizeListResult(
    await get('/Application/list', params) as ApplicationEnvelope<unknown>,
  );

export const GetApplication = async (params: { id: string }) =>
  normalizeDetailResult(
    await get('/Application/get', params) as ApplicationEnvelope<unknown>,
  );

export const SaveApplication = async (data: ApplicationInfoState) =>
  normalizeIdResult(
    await post(
      '/Application/save',
      toSaveApplicationPayload(data),
    ) as ApplicationEnvelope<unknown>,
  );

export const UpdateApplication = async (data: ApplicationInfoState & { id: string }) =>
  normalizeIdResult(
    await post(
      '/Application/update',
      toUpdateApplicationPayload(data),
    ) as ApplicationEnvelope<unknown>,
  );

export const RemoveApplication = (data: { id: string }) =>
  post('/Application/remove', data);

export const GenerateAppSecret = (data: { id: string }) =>
  post('/Application/generateSecret', data);

export const UploadAppIcon = async (file: File) =>
  normalizeUploadResult(
    await post(
      '/Application/uploadIcon',
      createUploadFormData(file),
    ) as ApplicationEnvelope<unknown>,
  );

export const UploadDemoVideo = async (file: File) =>
  normalizeUploadResult(
    await post(
      '/Application/uploadVideo',
      createUploadFormData(file),
    ) as ApplicationEnvelope<unknown>,
  );

export const UploadWechatQr = async (file: File) =>
  normalizeUploadResult(
    await post(
      '/Application/uploadQr',
      createUploadFormData(file),
    ) as ApplicationEnvelope<unknown>,
  );
