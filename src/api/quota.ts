import { http } from '@/utils/http';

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
 * 获取新用户额度配置
 */
export const GetQuotaConfig = async () => {
  return http.request('GET', '/Quota/config');
};

/**
 * 保存新用户额度配置
 */
export const SaveQuotaConfig = async (data: QuotaConfig) => {
  return http.request('POST', '/Quota/save', { data });
};

/**
 * 更新新用户额度配置
 */
export const UpdateQuotaConfig = async (data: QuotaConfig) => {
  return http.request('POST', '/Quota/update', { data });
};
