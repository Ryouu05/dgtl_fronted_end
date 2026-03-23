/**
 * AI助手管理
 */

import { post, get } from './axios-init.js';

type AIAssistantPayload = Record<string, unknown>;

/**
 * 创建A助手
 * @param data
 */
export const SaveAIAssistant = (data: AIAssistantPayload): Promise<unknown> =>
  post('/AIAssistant/save', data, 'blob');

/**
 * 获取A助手列表
 */
export const GetAIAssistantList = (
  data?: AIAssistantPayload,
): Promise<unknown> => get('/AIAssistant/list', data);
