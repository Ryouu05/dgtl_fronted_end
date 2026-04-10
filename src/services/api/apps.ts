// @ts-ignore local axios wrapper has no standalone typings
import { get, post } from '@/api/axios-init.js';

type AppsEnvelope<T> = {
  code?: number;
  message?: string;
  result?: T;
  data?: T;
};

export interface ExternalAppInfo {
  id: string;
  name: string;
  description: string;
  appKey: string;
  status: string;
  createdAt: number;
  updatedAt: number;
}

export interface ExternalAppListResult {
  items: ExternalAppInfo[];
  total: number;
}

const asRecord = (value: unknown): Record<string, unknown> => {
  if (typeof value === 'object' && value !== null) {
    return value as Record<string, unknown>;
  }
  return {};
};

const mapAppInfo = (value: unknown): ExternalAppInfo => {
  const record = asRecord(value);
  return {
    id: String(record.id ?? ''),
    name: String(record.name ?? ''),
    description: String(record.description ?? ''),
    appKey: String(record.app_key ?? record.appKey ?? ''),
    status: String(record.status ?? ''),
    createdAt: Number(record.created_at ?? record.createdAt ?? 0),
    updatedAt: Number(record.updated_at ?? record.updatedAt ?? 0),
  };
};

export const GetExternalApps = async () => {
  const response = await get('/apps') as AppsEnvelope<unknown>;
  const resultRecord = asRecord(response?.result);
  const items = Array.isArray(resultRecord.items)
    ? resultRecord.items.map(mapAppInfo)
    : [];

  const result: ExternalAppListResult = {
    items,
    total: Number(resultRecord.total ?? items.length),
  };

  return {
    ...response,
    result,
    data: result,
  };
};

export const CreateExternalApp = async (data: { name: string; description?: string; status?: string }) => {
  const response = await post('/apps', data) as AppsEnvelope<unknown>;
  const result = mapAppInfo(response?.result ?? response?.data);

  return {
    ...response,
    result,
    data: result,
  };
};
