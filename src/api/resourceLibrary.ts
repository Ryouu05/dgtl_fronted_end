/**
 * 资源库管理模块 - API 接口
 * 前端模拟数据，不涉及真实后端调用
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

// ==================== 模拟数据存储 ====================

// 存储资源库数据
let mockLibraries: BaseLibrary[] = [
  {
    id: '1',
    name: '产品介绍视频库',
    description: '存放公司产品介绍相关视频',
    fileCount: 5,
    status: LibraryStatus.ENABLED,
    createTime: Date.now() - 86400000 * 7,
    updateTime: Date.now() - 86400000 * 2,
    isSystem: true,
    previewUrl: 'https://via.placeholder.com/300x200/605DFF/ffffff?text=Video'
  },
  {
    id: '2',
    name: '培训资料视频库',
    description: '员工培训相关视频资料',
    fileCount: 3,
    status: LibraryStatus.ENABLED,
    createTime: Date.now() - 86400000 * 5,
    updateTime: Date.now() - 86400000 * 1,
    isSystem: true,
    previewUrl: 'https://via.placeholder.com/300x200/22c55e/ffffff?text=Training'
  },
  {
    id: '3',
    name: '用户自定义视频库',
    description: '用户个人视频收藏',
    fileCount: 2,
    status: LibraryStatus.ENABLED,
    createTime: Date.now() - 86400000 * 3,
    updateTime: Date.now() - 86400000 * 0,
    isSystem: false,
    userId: 'user001',
    userName: '张三',
    previewUrl: 'https://via.placeholder.com/300x200/f59e0b/ffffff?text=User'
  }
];

// 存储视频文件数据
let mockVideoFiles: VideoFile[] = [
  {
    id: 'v1',
    libraryId: '1',
    name: '产品介绍视频',
    originalName: 'product_intro.mp4',
    fileUrl: 'https://sample-videos.com/video123/mp4/720/big_buck_bunny_720p_1mb.mp4',
    fileSize: 1024 * 1024 * 50,
    duration: 120,
    thumbnailUrl: 'https://via.placeholder.com/300x200/605DFF/ffffff?text=Video1',
    status: LibraryStatus.ENABLED,
    config: {
      triggerWords: '产品,介绍,公司',
      enableNarrator: true,
      driveMode: VideoDriveMode.TEXT,
      narrationContent: '欢迎了解我们公司的产品'
    },
    sortOrder: 1,
    createTime: Date.now() - 86400000 * 7
  },
  {
    id: 'v2',
    libraryId: '1',
    name: '功能演示视频',
    originalName: 'feature_demo.mp4',
    fileUrl: 'https://sample-videos.com/video123/mp4/720/big_buck_bunny_720p_2mb.mp4',
    fileSize: 1024 * 1024 * 80,
    duration: 180,
    thumbnailUrl: 'https://via.placeholder.com/300x200/22c55e/ffffff?text=Video2',
    status: LibraryStatus.ENABLED,
    config: {
      triggerWords: '功能,演示,操作',
      enableNarrator: false,
      driveMode: VideoDriveMode.AUDIO
    },
    sortOrder: 2,
    createTime: Date.now() - 86400000 * 6
  }
];

// 存储文档文件数据
let mockDocFiles: DocFile[] = [
  {
    id: 'd1',
    libraryId: '4',
    name: '产品使用手册',
    originalName: 'user_manual.pdf',
    fileUrl: '/files/user_manual.pdf',
    fileSize: 1024 * 1024 * 5,
    pageCount: 50,
    status: LibraryStatus.ENABLED,
    config: {
      triggerWords: '手册,使用,指南',
      enableNarrator: true,
      narrationContent: '欢迎使用本产品，这里是详细的使用指南'
    },
    sortOrder: 1,
    createTime: Date.now() - 86400000 * 4
  }
];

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
  // 模拟网络延迟
  await new Promise(resolve => setTimeout(resolve, 300));

  let filteredList = [...mockLibraries];

  // 根据用户角色过滤
  if (isAdmin) {
    // 管理员端：区分系统资源库和用户资源库
    if (params.source === LibrarySource.SYSTEM) {
      filteredList = filteredList.filter(lib => lib.isSystem);
    } else if (params.source === LibrarySource.USER) {
      filteredList = filteredList.filter(lib => !lib.isSystem);
    }
  } else {
    // 用户端：区分公共资源库（系统）和我的资源库
    if (params.source === LibrarySource.SYSTEM) {
      filteredList = filteredList.filter(lib => lib.isSystem);
    } else if (params.source === LibrarySource.USER) {
      const currentUserId = localStorage.getItem('userId') || 'user001';
      filteredList = filteredList.filter(lib => !lib.isSystem && lib.userId === currentUserId);
    }
  }

  // 关键词搜索
  if (params.keyword) {
    const keyword = params.keyword.toLowerCase();
    filteredList = filteredList.filter(lib =>
      lib.name.toLowerCase().includes(keyword) ||
      lib.description?.toLowerCase().includes(keyword) ||
      lib.userName?.toLowerCase().includes(keyword)
    );
  }

  // 状态筛选
  if (params.status) {
    filteredList = filteredList.filter(lib => lib.status === params.status);
  }

  // 分页
  const start = (params.page - 1) * params.pageSize;
  const end = start + params.pageSize;
  const records = filteredList.slice(start, end);

  return {
    code: 200,
    result: {
      records,
      total: filteredList.length,
      page: params.page,
      pageSize: params.pageSize
    }
  };
}

/**
 * 创建资源库
 */
export async function CreateLibrary(data: {
  name: string;
  description?: string;
  isSystem: boolean;
  userId?: string;
}): Promise<{ code: number; result: BaseLibrary }> {
  await new Promise(resolve => setTimeout(resolve, 300));

  const newLibrary: BaseLibrary = {
    id: Date.now().toString(),
    name: data.name,
    description: data.description || '',
    fileCount: 0,
    status: LibraryStatus.ENABLED,
    createTime: Date.now(),
    updateTime: Date.now(),
    isSystem: data.isSystem,
    userId: data.userId,
    userName: data.userId ? '用户' : undefined,
    previewUrl: 'https://via.placeholder.com/300x200/605DFF/ffffff?text=New'
  };

  mockLibraries.unshift(newLibrary);
  return { code: 200, result: newLibrary };
}

/**
 * 更新资源库
 */
export async function UpdateLibrary(data: {
  id: string;
  name: string;
  description?: string;
}): Promise<{ code: number }> {
  await new Promise(resolve => setTimeout(resolve, 300));

  const index = mockLibraries.findIndex(lib => lib.id === data.id);
  if (index !== -1) {
    mockLibraries[index] = {
      ...mockLibraries[index],
      name: data.name,
      description: data.description || '',
      updateTime: Date.now()
    };
  }

  return { code: 200 };
}

/**
 * 删除资源库
 */
export async function DeleteLibrary(data: { id: string }): Promise<{ code: number }> {
  await new Promise(resolve => setTimeout(resolve, 300));

  mockLibraries = mockLibraries.filter(lib => lib.id !== data.id);
  return { code: 200 };
}

/**
 * 切换资源库状态
 */
export async function ToggleLibraryStatus(data: {
  id: string;
  status: LibraryStatus;
}): Promise<{ code: number }> {
  await new Promise(resolve => setTimeout(resolve, 300));

  const index = mockLibraries.findIndex(lib => lib.id === data.id);
  if (index !== -1) {
    mockLibraries[index].status = data.status;
    mockLibraries[index].updateTime = Date.now();
  }

  return { code: 200 };
}

// ==================== 视频文件接口 ====================

/**
 * 获取视频文件列表
 */
export async function GetVideoFileList(
  params: FileListParams
): Promise<{ code: number; result: FileListResponse<VideoFile> }> {
  await new Promise(resolve => setTimeout(resolve, 300));

  const files = mockVideoFiles.filter(file => file.libraryId === params.libraryId);

  // 排序
  files.sort((a, b) => a.sortOrder - b.sortOrder);

  const page = params.page || 1;
  const pageSize = params.pageSize || 50;
  const start = (page - 1) * pageSize;
  const end = start + pageSize;
  const records = files.slice(start, end);

  return {
    code: 200,
    result: {
      records,
      total: files.length,
      page,
      pageSize
    }
  };
}

/**
 * 上传视频文件
 */
export async function UploadVideoFile(data: {
  libraryId: string;
  file: File;
  config: VideoFileConfig;
}): Promise<{ code: number; result: VideoFile }> {
  await new Promise(resolve => setTimeout(resolve, 500));

  const newFile: VideoFile = {
    id: 'v' + Date.now(),
    libraryId: data.libraryId,
    name: data.file.name.replace(/\.[^/.]+$/, ''),
    originalName: data.file.name,
    fileUrl: URL.createObjectURL(data.file),
    fileSize: data.file.size,
    thumbnailUrl: 'https://via.placeholder.com/300x200/605DFF/ffffff?text=Video',
    status: LibraryStatus.ENABLED,
    config: data.config,
    sortOrder: mockVideoFiles.filter(f => f.libraryId === data.libraryId).length + 1,
    createTime: Date.now()
  };

  mockVideoFiles.push(newFile);

  // 更新资源库文件数量
  const libIndex = mockLibraries.findIndex(lib => lib.id === data.libraryId);
  if (libIndex !== -1) {
    mockLibraries[libIndex].fileCount++;
    mockLibraries[libIndex].updateTime = Date.now();
  }

  return { code: 200, result: newFile };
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
  await new Promise(resolve => setTimeout(resolve, 300));

  const index = mockVideoFiles.findIndex(file => file.id === data.id);
  if (index !== -1) {
    if (data.name) mockVideoFiles[index].name = data.name;
    if (data.config) mockVideoFiles[index].config = data.config;
    if (data.status) mockVideoFiles[index].status = data.status;
  }

  return { code: 200 };
}

/**
 * 删除视频文件
 */
export async function DeleteVideoFile(data: {
  id: string;
  libraryId: string;
}): Promise<{ code: number }> {
  await new Promise(resolve => setTimeout(resolve, 300));

  mockVideoFiles = mockVideoFiles.filter(file => file.id !== data.id);

  // 更新资源库文件数量
  const libIndex = mockLibraries.findIndex(lib => lib.id === data.libraryId);
  if (libIndex !== -1) {
    mockLibraries[libIndex].fileCount = Math.max(0, mockLibraries[libIndex].fileCount - 1);
    mockLibraries[libIndex].updateTime = Date.now();
  }

  return { code: 200 };
}

// ==================== 文档文件接口 ====================

/**
 * 获取文档文件列表
 */
export async function GetDocFileList(
  params: FileListParams
): Promise<{ code: number; result: FileListResponse<DocFile> }> {
  await new Promise(resolve => setTimeout(resolve, 300));

  const files = mockDocFiles.filter(file => file.libraryId === params.libraryId);

  // 排序
  files.sort((a, b) => a.sortOrder - b.sortOrder);

  const page = params.page || 1;
  const pageSize = params.pageSize || 50;
  const start = (page - 1) * pageSize;
  const end = start + pageSize;
  const records = files.slice(start, end);

  return {
    code: 200,
    result: {
      records,
      total: files.length,
      page,
      pageSize
    }
  };
}

/**
 * 上传文档文件
 */
export async function UploadDocFile(data: {
  libraryId: string;
  file: File;
  config: DocFileConfig;
}): Promise<{ code: number; result: DocFile }> {
  await new Promise(resolve => setTimeout(resolve, 500));

  const newFile: DocFile = {
    id: 'd' + Date.now(),
    libraryId: data.libraryId,
    name: data.file.name.replace(/\.[^/.]+$/, ''),
    originalName: data.file.name,
    fileUrl: URL.createObjectURL(data.file),
    fileSize: data.file.size,
    pageCount: Math.floor(Math.random() * 100) + 1,
    status: LibraryStatus.ENABLED,
    config: data.config,
    sortOrder: mockDocFiles.filter(f => f.libraryId === data.libraryId).length + 1,
    createTime: Date.now()
  };

  mockDocFiles.push(newFile);

  // 更新资源库文件数量
  const libIndex = mockLibraries.findIndex(lib => lib.id === data.libraryId);
  if (libIndex !== -1) {
    mockLibraries[libIndex].fileCount++;
    mockLibraries[libIndex].updateTime = Date.now();
  }

  return { code: 200, result: newFile };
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
  await new Promise(resolve => setTimeout(resolve, 300));

  const index = mockDocFiles.findIndex(file => file.id === data.id);
  if (index !== -1) {
    if (data.name) mockDocFiles[index].name = data.name;
    if (data.config) mockDocFiles[index].config = data.config;
    if (data.status) mockDocFiles[index].status = data.status;
  }

  return { code: 200 };
}

/**
 * 删除文档文件
 */
export async function DeleteDocFile(data: {
  id: string;
  libraryId: string;
}): Promise<{ code: number }> {
  await new Promise(resolve => setTimeout(resolve, 300));

  mockDocFiles = mockDocFiles.filter(file => file.id !== data.id);

  // 更新资源库文件数量
  const libIndex = mockLibraries.findIndex(lib => lib.id === data.libraryId);
  if (libIndex !== -1) {
    mockLibraries[libIndex].fileCount = Math.max(0, mockLibraries[libIndex].fileCount - 1);
    mockLibraries[libIndex].updateTime = Date.now();
  }

  return { code: 200 };
}
