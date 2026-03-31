/**
 * AI 助手管理接口
 */
import { post, get } from './axios-init.js';

type Params = Record<string, unknown>;

/** 公开 AI 助手列表（无需登录） */
export const GetPublicAIAssistantList = (params?: Params) =>
  get('/AIAssistant/publicList', params);

/** 获取 AI 助手列表 */
export const GetAIAssistantList = (params?: Params) =>
  get('/AIAssistant/list', params);

/** 获取 AI 助手详情 */
export const GetAIAssistant = (params: { id: string }) =>
  get('/AIAssistant/get', params);

/** 新增 AI 助手 */
export const SaveAIAssistant = (data: Params) =>
  post('/AIAssistant/save', data);

/** 更新 AI 助手 */
export const UpdateAIAssistant = (data: Params) =>
  post('/AIAssistant/update', data);

/** 删除 AI 助手 */
export const RemoveAIAssistant = (data: { id: string }) =>
  post('/AIAssistant/remove', data);

/** 切换 AI 助手状态 */
export const ToggleAIAssistantStatus = (data: { id: string; status: number }) =>
  post('/AIAssistant/toggleStatus', data);
