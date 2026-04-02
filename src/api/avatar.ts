import { get, post } from './axios-init';

/**
 * 获取形象列表
 */
export function GetAvatarList(params: {
  pageNum: number;
  pageSize: number;
  keyword?: string;
  tab?: string; // 'system' | 'user'
  userId?: string;
  status?: number; // 1=启用，2=禁用
}) {
  return get('/Avatar/list', params);
}

/**
 * 获取形象详情
 */
export function GetAvatar(id: string) {
  return get('/Avatar/get', { id });
}

/**
 * 获取形象视频列表
 */
export function GetAvatarVideoList(id: string) {
  return get('/Avatar/videoList', { avatarId: id });
}

/**
 * 查询AI生成任务进度
 */
export function GetTaskStatus(taskId: string) {
  return get('/Avatar/taskStatus', { taskId });
}

/**
 * 上传形象图片
 */
export function UploadAvatarImage(file: File) {
  const formData = new FormData();
  formData.append('file', file);
  return post('/Avatar/uploadImage', formData);
}

/**
 * 上传动作视频
 */
export function UploadAvatarVideo(avatarId: string, actionType: string | number, file: File) {
  const formData = new FormData();
  formData.append('avatarId', avatarId);
  formData.append('actionType', String(actionType));
  formData.append('file', file);
  return post('/Avatar/uploadVideo', formData);
}

/**
 * 创建形象
 * @param data.name 名称（必填）
 * @param data.gender 性别：1=女，2=男
 * @param data.description 描述
 * @param data.previewUrl 预览图URL
 * @param data.sourceImageUrl 原始图片URL
 * @param data.createType 创建方式：1=AI生成，2=上传文件
 * @param data.triggerWords 触发词（JSON字符串）
 * @param data.userId 所属用户ID（""=公共资源，不传=当前用户，具体ID=指定用户）
 */
export function CreateAvatar(data: {
  name: string;
  gender?: number;
  description?: string;
  previewUrl?: string;
  sourceImageUrl?: string;
  createType?: number;
  triggerWords?: string;
  userId?: string;
}) {
  return post('/Avatar/save', data);
}

/**
 * AI生成形象
 */
export function CreateAvatarByAI(data: {
  prompt: string;
  gender?: number;
  triggerWords?: string;
}) {
  return post('/Avatar/saveByAI', data);
}

/**
 * 更新形象
 */
export function UpdateAvatar(data: {
  id: string;
  name?: string;
  gender?: number;
  description?: string;
  previewUrl?: string;
  triggerWords?: string;
  status?: number;
}) {
  return post('/Avatar/update', data);
}

/**
 * 删除形象
 */
export function DeleteAvatar(id: string) {
  return post('/Avatar/remove', { id });
}

/**
 * 切换形象状态
 */
export function ToggleAvatarStatus(id: string, status: number) {
  return post('/Avatar/toggleStatus', { id, status });
}
