/**
 * 视频格式转换接口
 */
import { post, get } from './axios-init.js';

type Params = Record<string, unknown>;

/** 健康检查 */
export const GetVideoConversionHealth = () =>
  get('/VideoConversion/health');

/** 获取队列状态 */
export const GetVideoConversionQueueStatus = () =>
  get('/VideoConversion/queue/status');

/** 查询转换任务列表 */
export const GetVideoConversionTasks = (params?: {
  page?: number;
  pageSize?: number;
  status?: number;
}) => get('/VideoConversion/tasks', params);

/** 上传 WebM 并转换为 MOV（FormData 方式） */
export const UploadWebmToMov = (
  data: FormData,
  onUploadProgress?: (e: ProgressEvent) => void
) => post('/VideoConversion/upload-webm-to-mov', data, undefined, onUploadProgress);

/** WebM 转 MOV（URL 方式，异步任务） */
export const ConvertWebmToMov = (data: Params) =>
  post('/VideoConversion/webm-to-mov', data);
