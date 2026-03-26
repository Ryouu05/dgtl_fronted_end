/**
 * 背景管理接口
 */
import { post, get } from './axios-init.js';

type Params = Record<string, unknown>;

export const GetBackgroundList = (params?: Params) => get('/Background/list', params);
export const GetBackground = (params: { id: string }) => get('/Background/get', params);
export const SaveBackground = (data: Params) => post('/Background/save', data);
export const UpdateBackground = (data: Params) => post('/Background/update', data);
export const RemoveBackground = (data: { id: string }) => post('/Background/remove', data);
export const ToggleBackgroundStatus = (data: { id: string; status: number }) => post('/Background/toggleStatus', data);
export const UploadBackgroundImage = (data: FormData, onUploadProgress?: (e: ProgressEvent) => void) =>
  post('/Background/uploadImage', data, undefined, onUploadProgress);
