import { get, post } from '@/api/axios-init.js';

type Params = Record<string, unknown>;

export interface QuotaConfig {
  id?: string;
  figureCount: number;
  figureEditLimit: number;
  videoGenerationCount: number;
  videoActionLimit?: number;
  voiceCloneCount: number;
  storageSpace: number;
}

export interface UserQuotaUsage {
  figureUsed: number;
  figureTotal: number;
  figureGenerationUsed: number;
  figureGenerationTotal: number;
  voiceCloneUsed: number;
  voiceCloneTotal: number;
  storageUsed: number;
  storageTotal: number;
}

export interface QuotaCheckResult {
  success: boolean;
  canProceed: boolean;
  message?: string;
  usage?: UserQuotaUsage;
}

export const GetQuotaConfig = (params?: Params) => get('/Quota/config', params);

export const SaveQuotaConfig = (data: Params) => post('/Quota/save', data);

export const UpdateQuotaConfig = (data: Params) => post('/Quota/update', data);

export const GetUserQuotaUsage = (params?: Params) => get('/Quota/usage', params);

export const CheckCanCreateFigure = (params?: Params) => get('/Quota/check/figure', params);

export const CheckCanCloneVoice = (params?: Params) => get('/Quota/check/voice', params);

export const CheckStorageSpace = (params: { required: number }) =>
  get('/Quota/check/storage', params);
