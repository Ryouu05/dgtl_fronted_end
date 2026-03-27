/**
 * 用户额度（Quota）管理接口
 */
import { get, post } from './axios-init.js';

type Params = Record<string, unknown>;

/**
 * 用户额度配置接口
 */
export interface QuotaConfig {
  id?: string;
  // 数字人角色
  figureCount: number;           // 数字人角色数量
  figureEditLimit: number;       // 每个角色的编辑次数限制

  // 形象视频生成
  videoGenerationCount: number;  // 视频生成次数
  videoActionLimit: number;      // 每次视频的动作数量限制

  // 声音克隆
  voiceCloneCount: number;       // 声音克隆次数

  // 存储空间
  storageSpace: number;          // 存储空间（MB）
}

/**
 * 用户当前使用情况接口
 */
export interface UserQuotaUsage {
  // 数字人角色
  figureUsed: number;            // 已创建角色数量
  figureTotal: number;           // 角色数量限制

  // 形象生成
  figureGenerationUsed: number;  // 已生成次数
  figureGenerationTotal: number; // 生成次数限制

  // 声音克隆
  voiceCloneUsed: number;        // 已克隆次数
  voiceCloneTotal: number;       // 克隆次数限制

  // 存储空间（MB）
  storageUsed: number;           // 已使用空间
  storageTotal: number;          // 总空间限制
}

/**
 * 额度检查结果
 */
export interface QuotaCheckResult {
  success: boolean;
  canProceed: boolean;
  message?: string;
  usage?: UserQuotaUsage;
}

/**
 * 获取新用户额度配置
 */
export const GetQuotaConfig = (params?: Params) => get('/Quota/config', params);

/**
 * 保存新用户额度配置
 */
export const SaveQuotaConfig = (data: Params) => post('/Quota/save', data);

/**
 * 更新新用户额度配置
 */
export const UpdateQuotaConfig = (data: Params) => post('/Quota/update', data);

/**
 * 获取用户当前额度使用情况
 */
export const GetUserQuotaUsage = (params?: Params) => get('/Quota/usage', params);

/**
 * 检查是否可以创建角色
 */
export const CheckCanCreateFigure = (params?: Params) => get('/Quota/check/figure', params);

/**
 * 检查是否可以克隆声音
 */
export const CheckCanCloneVoice = (params?: Params) => get('/Quota/check/voice', params);

/**
 * 检查存储空间是否足够
 */
export const CheckStorageSpace = (params: { required: number }) => get('/Quota/check/storage', params);
