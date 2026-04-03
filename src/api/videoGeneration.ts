/**
 * AI 视频生成接口
 */
import { post, get } from './axios-init.js';

type Params = Record<string, unknown>;

/** 创建视频生成任务 */
export const CreateVideoGenerationTask = (data: Params) =>
  post('/VideoGeneration/create', data);

/** 查询单个任务状态 */
export const GetVideoGenerationTask = (params: { taskId: string }) =>
  get('/VideoGeneration/task', params);

/** 查询任务列表 */
export const GetVideoGenerationTasks = (params?: {
  page?: number;
  pageSize?: number;
  status?: number;
}) => get('/VideoGeneration/tasks', params);

/** 删除视频生成任务 */
export const DeleteVideoGenerationTask = (data: { taskId: string }) =>
  post('/VideoGeneration/delete', data);

/** 处理/重试视频生成任务 */
export const ProcessVideoGenerationTask = (data: { taskId: string }) =>
  post('/VideoGeneration/process', data);
