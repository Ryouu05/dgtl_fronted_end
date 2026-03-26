/**
 * 文案管理接口
 */
import { post, get } from './axios-init.js';

/** 获取文案列表 */
export const GetCopywritingList = (params?: Record<string, unknown>) =>
  get('/Copywriting/list', params);

/** 获取文案详情 */
export const GetCopywriting = (params: { id: string }) =>
  get('/Copywriting/get', params);

/** 保存文案 */
export const SaveCopywriting = (data: {
  name: string;
  module: number;
  content: string;
  sort?: number;
}) => post('/Copywriting/save', data);

/** 更新文案 */
export const UpdateCopywriting = (data: {
  id: string;
  name?: string;
  module?: number;
  content?: string;
  sort?: number;
}) => post('/Copywriting/update', data);

/** 删除文案 */
export const RemoveCopywriting = (data: { id: string }) =>
  post('/Copywriting/remove', data);
