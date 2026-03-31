/**
 * 资源库管理模块 - 类型定义
 * 用于视频资源库和文档资源库的统一类型管理
 */

// 资源库类型
export enum LibraryType {
  VIDEO = 'video',
  DOC = 'doc'
}

// 资源库来源
export enum LibrarySource {
  SYSTEM = 'system',  // 公共资源
  USER = 'user'       // 私有资源
}

// 视频驱动方式
export enum VideoDriveMode {
  TEXT = 'text',
  AUDIO = 'audio'
}

// 资源库状态
export enum LibraryStatus {
  ENABLED = 1,
  DISABLED = 2
}

// 资源库基础信息
export interface BaseLibrary {
  id: string;
  name: string;
  description: string;
  fileCount: number;
  status: LibraryStatus;
  createTime: number;
  updateTime: number;
  userId?: string;
  userName?: string;
  previewUrl?: string;
}

// 视频文件配置
export interface VideoFileConfig {
  triggerWords: string;
  enableNarrator: boolean;
  driveMode: VideoDriveMode;
  narrationContent?: string;
}

// 文档文件配置
export interface DocFileConfig {
  triggerWords: string;
  enableNarrator: boolean;
  narrationContent?: string;
}

// 视频文件
export interface VideoFile {
  id: string;
  libraryId: string;
  name: string;
  originalName: string;
  fileUrl: string;
  fileSize: number;
  duration?: number;
  thumbnailUrl?: string;
  status: LibraryStatus;
  config: VideoFileConfig;
  sortOrder: number;
  createTime: number;
}

// 文档文件
export interface DocFile {
  id: string;
  libraryId: string;
  name: string;
  originalName: string;
  fileUrl: string;
  fileSize: number;
  pageCount?: number;
  status: LibraryStatus;
  config: DocFileConfig;
  sortOrder: number;
  createTime: number;
}

// 资源库列表查询参数
export interface LibraryListParams {
  page: number;
  pageSize: number;
  keyword?: string;
  status?: LibraryStatus;
  source?: LibrarySource;
}

// 资源库列表响应
export interface LibraryListResponse {
  records: BaseLibrary[];
  total: number;
  page: number;
  pageSize: number;
}

// 文件列表查询参数
export interface FileListParams {
  libraryId: string;
  page?: number;
  pageSize?: number;
}

// 文件列表响应
export interface FileListResponse<T> {
  records: T[];
  total: number;
  page: number;
  pageSize: number;
}
