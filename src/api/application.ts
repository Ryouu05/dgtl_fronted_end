/**
 * 应用信息管理接口
 */
import { post, get } from './axios-init.js';

type Params = Record<string, unknown>;

/** 验证 AppKey（无需登录） */
export const VerifyAppKey = (params: { appKey: string }) =>
  get('/Application/verify', params);

export const GetApplicationList = (params?: Params) => get('/Application/list', params);
export const GetApplication = (params: { id: string }) => get('/Application/get', params);
export const SaveApplication = (data: Params) => post('/Application/save', data);
export const UpdateApplication = (data: Params) => post('/Application/update', data);
export const RemoveApplication = (data: { id: string }) => post('/Application/remove', data);
export const GenerateAppSecret = (data: { id: string }) =>
  post('/Application/generateSecret', data);

// 文件上传接口
export const UploadAppIcon = (data: FormData, onUploadProgress?: (e: ProgressEvent) => void) =>
  post('/Application/uploadIcon', data, undefined, onUploadProgress);

export const UploadDemoVideo = (data: FormData, onUploadProgress?: (e: ProgressEvent) => void) =>
  post('/Application/uploadVideo', data, undefined, onUploadProgress);

export const UploadWechatQr = (data: FormData, onUploadProgress?: (e: ProgressEvent) => void) =>
  post('/Application/uploadQr', data, undefined, onUploadProgress);
