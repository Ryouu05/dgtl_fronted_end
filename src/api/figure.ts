/**
 * 形象（Figure）管理接口
 */
import { post, get } from './axios-init.js';

type Params = Record<string, unknown>;

export const GetFigureList = (params?: Params) => get('/Avatar/list', params);
export const GetFigure = (params: { id: string }) => get('/Avatar/get', params);
export const GetFigureVideoList = (params: { id?: string; avatarId?: string }) =>
  get('/Avatar/videoList', { avatarId: params.avatarId || params.id });
export const GetFigureTaskStatus = (params: { id?: string; taskId?: string }) => get('/Avatar/taskStatus', params);
export const SaveFigure = (data: Params) => post('/Avatar/save', data);
export const SaveFigureByAI = (data: Params) => post('/Avatar/saveByAI', data);
export const UploadFigureImage = (data: FormData, onUploadProgress?: (e: ProgressEvent) => void) =>
  post('/Avatar/uploadImage', data, undefined, onUploadProgress);
export const UploadFigureVideo = (data: FormData, onUploadProgress?: (e: ProgressEvent) => void) =>
  post('/Avatar/uploadVideo', data, undefined, onUploadProgress);
export const UpdateFigure = (data: Params) => post('/Avatar/update', data);
export const RemoveFigure = (data: { id: string }) => post('/Avatar/remove', data);
export const ToggleFigureStatus = (data: { id: string; status: number }) => post('/Avatar/toggleStatus', data);
