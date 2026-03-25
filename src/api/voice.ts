/**
 * 声音管理接口
 */
import { post, get } from './axios-init.js';

type Params = Record<string, unknown>;

export const GetVoiceList = (params?: Params) => get('/Voice/list', params);
export const GetVoice = (params: { id: string }) => get('/Voice/get', params);
export const PlayVoice = (params: { id: string }) => get('/Voice/play', params);
export const GetVoiceTaskStatus = (params: { taskId: string }) => get('/Voice/taskStatus', params);
export const SaveVoice = (data: Params) => post('/Voice/save', data);
export const UploadVoiceAudio = (data: FormData, onUploadProgress?: (e: ProgressEvent) => void) =>
  post('/Voice/uploadAudio', data, undefined, onUploadProgress);
export const UpdateVoice = (data: Params) => post('/Voice/update', data);
export const RemoveVoice = (data: { id: string }) => post('/Voice/remove', data);
export const ToggleVoiceStatus = (data: { id: string }) => post('/Voice/toggleStatus', data);
