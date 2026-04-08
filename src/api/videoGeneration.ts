/**
 * AI 视频生成接口
 */
import { post, get } from './axios-init.js';

type Params = Record<string, unknown>;

/** 创建视频生成任务 */
export const CreateVideoGenerationTask = (data: Params) =>
  post('/volcengine/video/create', data);

/** 查询单个任务状态 */
export const GetVideoGenerationTask = (params: {
  task_id?: string;
  taskId?: string;
}) =>
  get('/volcengine/video/task', {
    task_id: params.task_id || params.taskId,
  });

/** 查询任务列表 */
export const GetVideoGenerationTasks = (params?: {
  status?: string;
  limit?: number;
  offset?: number;
}) => get('/volcengine/video/tasks', params);

/** 删除视频生成任务 */
export const DeleteVideoGenerationTask = (data: {
  task_id?: string;
  taskId?: string;
}) =>
  post(
    `/volcengine/video/delete?task_id=${encodeURIComponent(data.task_id || data.taskId || '')}`,
    {},
  );

/** 处理/重试视频生成任务 */
export const ProcessVideoGenerationTask = (data: { taskId: string }) =>
  post('/VideoGeneration/process', data);
