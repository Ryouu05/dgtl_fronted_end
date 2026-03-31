/**
 * 资源库管理模块 - API 接口
 */

import type {
  BaseLibrary,
  VideoFile,
  DocFile,
  VideoFileConfig,
  DocFileConfig,
  LibraryListParams,
  LibraryListResponse,
  FileListParams,
  FileListResponse
} from '@/types/resourceLibrary';
import {
  LibraryType,
  LibrarySource,
  LibraryStatus,
  VideoDriveMode
} from '@/types/resourceLibrary';
import { get, post } from './axios-init';

// ==================== 资源库接口 ====================

/**
 * 获取资源库列表
 * @param params 查询参数
 * @param libraryType 资源库类型（视频/文档）
 * @param isAdmin 是否管理员端
 */
export async function GetLibraryList(
  params: LibraryListParams,
  libraryType: LibraryType,
  isAdmin: boolean
): Promise<{ code: number; result: LibraryListResponse }> {
  const endpoint = libraryType === LibraryType.VIDEO ? '/VideoLibrary/list' : '/DocLibrary/list';

  // 转换source参数
  const queryParams: any = {
    page: params.page || 1,
    pageSize: params.pageSize || 10
  };

  if (params.source) {
    queryParams.source = params.source;
  }
  if (params.keyword) {
    queryParams.keyword = params.keyword;
  }
  if (params.status) {
    queryParams.status = params.status;
  }

  return get(endpoint, queryParams);
}

/**
 * 创建资源库
 */
export async function CreateLibrary(data: {
  name: string;
  description?: string;
  isSystem: boolean;
  userId?: string;
  type: LibraryType;
}): Promise<{ code: number; result: BaseLibrary }> {
  const endpoint = data.type === LibraryType.VIDEO ? '/VideoLibrary/save' : '/DocLibrary/save';
  return post(endpoint, data);
}

/**
 * 更新资源库
 */
export async function UpdateLibrary(data: {
  id: string;
  name: string;
  description?: string;
  type: LibraryType;
}): Promise<{ code: number }> {
  const endpoint = data.type === LibraryType.VIDEO ? '/VideoLibrary/update' : '/DocLibrary/update';
  return post(endpoint, data);
}

/**
 * 删除资源库
 */
export async function DeleteLibrary(data: {
  id: string;
  type: LibraryType;
}): Promise<{ code: number }> {
  const endpoint = data.type === LibraryType.VIDEO ? '/VideoLibrary/remove' : '/DocLibrary/remove';
  return post(endpoint, data);
}

/**
 * 切换资源库状态
 */
export async function ToggleLibraryStatus(
  endpoint: string,
  data: { id: string; status: LibraryStatus }
): Promise<{ code: number; message: string }> {
  return post(endpoint, data);
}

// ==================== 视频文件接口 ====================

/**
 * 获取视频文件列表
 */
export async function GetVideoFileList(
  params: FileListParams
): Promise<{ code: number; result: FileListResponse<VideoFile> }> {
  return get('/VideoLibrary/fileList', { libraryId: params.libraryId });
}

/**
 * 上传视频文件
 */
export async function UploadVideoFile(data: {
  libraryId: string;
  file: File;
  config: VideoFileConfig;
}): Promise<{ code: number; result: VideoFile }> {
  const formData = new FormData();
  formData.append('libraryId', data.libraryId);
  formData.append('file', data.file);
  formData.append('triggerWords', data.config.triggerWords);
  formData.append('enableNarrator', data.config.enableNarrator ? 1 : 0);
  formData.append('driveMode', data.config.driveMode === VideoDriveMode.TEXT ? 1 : 2);
  if (data.config.narrationContent) {
    formData.append('narrationContent', data.config.narrationContent);
  }

  return post('/VideoLibrary/uploadVideo', formData, 'blob');
}

/**
 * 更新视频文件配置
 */
export async function UpdateVideoFile(data: {
  id: string;
  name?: string;
  config?: VideoFileConfig;
  status?: LibraryStatus;
}): Promise<{ code: number }> {
  return post('/VideoLibrary/updateFile', data);
}

/**
 * 删除视频文件
 */
export async function DeleteVideoFile(data: {
  id: string;
  libraryId: string;
}): Promise<{ code: number }> {
  return post('/VideoLibrary/removeFile', data);
}

// ==================== 文档文件接口 ====================

/**
 * 获取文档文件列表
 */
export async function GetDocFileList(
  params: FileListParams
): Promise<{ code: number; result: FileListResponse<DocFile> }> {
  return get('/DocLibrary/fileList', { libraryId: params.libraryId });
}

/**
 * 上传文档文件
 */
export async function UploadDocFile(data: {
  libraryId: string;
  file: File;
  config: DocFileConfig;
}): Promise<{ code: number; result: DocFile }> {
  const formData = new FormData();
  formData.append('libraryId', data.libraryId);
  formData.append('file', data.file);
  formData.append('triggerWords', data.config.triggerWords);
  formData.append('enableNarrator', data.config.enableNarrator ? 1 : 0);
  if (data.config.narrationContent) {
    formData.append('narrationContent', data.config.narrationContent);
  }

  return post('/DocLibrary/uploadDoc', formData, 'blob');
}

/**
 * 更新文档文件配置
 */
export async function UpdateDocFile(data: {
  id: string;
  name?: string;
  config?: DocFileConfig;
  status?: LibraryStatus;
}): Promise<{ code: number }> {
  return post('/DocLibrary/updateFile', data);
}

/**
 * 删除文档文件
 */
export async function DeleteDocFile(data: {
  id: string;
  libraryId: string;
}): Promise<{ code: number }> {
  return post('/DocLibrary/removeFile', data);
}
