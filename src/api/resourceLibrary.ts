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

function normalizeLibraryRecord(record: any) {
  const id = record?.id ?? record?.Id ?? record?.baseEntity?.id ?? record?.baseEntity?.Id ?? '';
  const name = record?.name ?? record?.Name ?? record?.baseEntity?.name ?? record?.baseEntity?.Name ?? '';
  const description = record?.description ?? record?.Description ?? '';
  const fileCount = Number(record?.fileCount ?? record?.FileCount ?? 0) || 0;
  const status = Number(record?.status ?? record?.Status ?? LibraryStatus.DISABLED) || LibraryStatus.DISABLED;
  const createTime = Number(
    record?.createTime ??
    record?.CreateTime ??
    record?.createAt ??
    record?.CreateAt ??
    record?.baseEntity?.createTime ??
    record?.baseEntity?.CreateTime ??
    0
  ) || 0;
  const updateTime = Number(
    record?.updateTime ??
    record?.UpdateTime ??
    record?.updatedAt ??
    record?.UpdatedAt ??
    record?.updateAt ??
    record?.UpdateAt ??
    record?.baseEntity?.updateTime ??
    record?.baseEntity?.UpdateTime ??
    createTime
  ) || createTime;

  return {
    ...record,
    id,
    name,
    description,
    fileCount,
    status,
    createTime,
    updateTime,
    userId: record?.userId ?? record?.UserId ?? '',
    userName: record?.userName ?? record?.UserName ?? '',
    previewUrl: record?.previewUrl ?? record?.PreviewUrl ?? ''
  };
}

function normalizeVideoFile(record: any): VideoFile {
  const driveModeRaw = Number(record?.driveMode);
  const driveMode = driveModeRaw === 2 ? VideoDriveMode.AUDIO : VideoDriveMode.TEXT;
  return {
    ...record,
    config: {
      triggerWords: record?.config?.triggerWords ?? record?.triggerWords ?? '',
      enableNarrator: record?.config?.enableNarrator ?? Number(record?.enableNarrator) === 1,
      driveMode: record?.config?.driveMode ?? driveMode,
      narrationContent: record?.config?.narrationContent ?? record?.narrationContent ?? ''
    }
  } as VideoFile;
}

function normalizeDocFile(record: any): DocFile {
  return {
    ...record,
    config: {
      triggerWords: record?.config?.triggerWords ?? record?.triggerWords ?? '',
      enableNarrator: record?.config?.enableNarrator ?? Number(record?.enableNarrator) === 1,
      narrationContent: record?.config?.narrationContent ?? record?.narrationContent ?? ''
    }
  } as DocFile;
}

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
    queryParams.source = params.source === LibrarySource.SYSTEM ? 1 : 2;
  }
  if (params.keyword) {
    queryParams.keyword = params.keyword;
  }
  if (params.status) {
    queryParams.status = params.status;
  }

  const res = await get(endpoint, queryParams) as { code: number; result: LibraryListResponse };
  if (res?.code === 200 && Array.isArray(res?.result?.records)) {
    res.result.records = res.result.records.map((record: any) => normalizeLibraryRecord(record));
  }
  return res;
}

export async function GetLibrary(
  params: { id: string },
  libraryType: LibraryType
): Promise<{ code: number; result: BaseLibrary }> {
  const endpoint = libraryType === LibraryType.VIDEO ? '/VideoLibrary/get' : '/DocLibrary/get';
  const res = await get(endpoint, params) as { code: number; result: BaseLibrary };
  if (res?.code === 200 && res?.result) {
    res.result = normalizeLibraryRecord(res.result);
  }
  return res;
}

/**
 * 创建资源库
 */
export async function CreateLibrary(data: {
  name: string;
  description?: string;
  userId?: string;
  isSystem?: number;
  IsSystem?: number;
  type: LibraryType;
}): Promise<{ code: number; result: BaseLibrary }> {
  const { type, isSystem: _ignoredIsSystem, IsSystem: _ignoredLegacyIsSystem, ...payload } = data;
  void _ignoredIsSystem;
  void _ignoredLegacyIsSystem;
  const endpoint = type === LibraryType.VIDEO ? '/VideoLibrary/save' : '/DocLibrary/save';

  // 转换数据格式以匹配后端期望
  const requestData = {
    name: payload.name,
    description: payload.description || '',
    // userId为空字符串表示公共资源，有值表示私有资源
    ...(payload.userId !== undefined && { userId: payload.userId })
  };

  console.log('创建资源库请求数据:', requestData);
  return post(endpoint, requestData);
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

  // 转换数据格式以匹配后端期望
  const requestData = {
    id: data.id,
    name: data.name,
    description: data.description || ''
  };

  return post(endpoint, requestData);
}

/**
 * 删除资源库
 */
export async function DeleteLibrary(data: {
  id: string;
  type: LibraryType;
}): Promise<{ code: number }> {
  const endpoint = data.type === LibraryType.VIDEO ? '/VideoLibrary/remove' : '/DocLibrary/remove';

  // 转换数据格式以匹配后端期望
  const requestData = {
    id: data.id
  };

  return post(endpoint, requestData);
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
  const res = await get('/VideoLibrary/fileList', { libraryId: params.libraryId }) as any;
  if (res?.code === 200 && Array.isArray(res?.result?.records)) {
    res.result.records = res.result.records.map((record: any) => normalizeVideoFile(record));
  }
  return res;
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

  return post('/VideoLibrary/uploadVideo', formData);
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
  const requestData: any = { id: data.id };
  if (data.name !== undefined) {
    requestData.name = data.name;
  }
  if (data.status !== undefined) {
    requestData.status = data.status;
  }
  if (data.config) {
    requestData.triggerWords = data.config.triggerWords;
    requestData.enableNarrator = data.config.enableNarrator ? 1 : 0;
    requestData.driveMode = data.config.driveMode === VideoDriveMode.TEXT ? 1 : 2;
    requestData.narrationContent = data.config.narrationContent || '';
  }
  return post('/VideoLibrary/updateFile', requestData);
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
  const res = await get('/DocLibrary/fileList', { libraryId: params.libraryId }) as any;
  if (res?.code === 200 && Array.isArray(res?.result?.records)) {
    res.result.records = res.result.records.map((record: any) => normalizeDocFile(record));
  }
  return res;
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

  return post('/DocLibrary/uploadDoc', formData);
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
  const requestData: any = { id: data.id };
  if (data.name !== undefined) {
    requestData.name = data.name;
  }
  if (data.status !== undefined) {
    requestData.status = data.status;
  }
  if (data.config) {
    requestData.triggerWords = data.config.triggerWords;
    requestData.enableNarrator = data.config.enableNarrator ? 1 : 0;
    requestData.narrationContent = data.config.narrationContent || '';
  }
  return post('/DocLibrary/updateFile', requestData);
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
