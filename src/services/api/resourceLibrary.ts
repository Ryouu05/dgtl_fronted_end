// @ts-expect-error 本地 JS 请求封装暂未提供独立类型声明
import { get, post } from '@/api/axios-init.js';
import {
  mapResourceLibraryDto,
  toCreateResourceLibraryPayload,
  toResourceLibraryKind,
  toUpdateResourceLibraryPayload,
} from '@/services/mappers/resourceLibrary.mapper';
import type {
  CreateResourceLibraryPayload,
  ResourceLibraryDto,
  ResourceLibraryListDto,
  UpdateResourceLibraryPayload,
} from '@/types/resourceLibrary.types';
import {
  LibrarySource,
  LibraryStatus,
  LibraryType,
  VideoDriveMode,
} from '@/types/resourceLibrary';
import type {
  BaseLibrary,
  DocFile,
  DocFileConfig,
  FileListParams,
  FileListResponse,
  LibraryListParams,
  VideoFile,
  VideoFileConfig,
} from '@/types/resourceLibrary';

type Params = Record<string, unknown>;

type ResourceLibraryEnvelope<T> = {
  code?: number;
  message?: string;
  result?: T;
  data?: T;
};

const normalizeLibraryRecord = (record: unknown): BaseLibrary => {
  const dto = mapResourceLibraryDto(record, toResourceLibraryKind(record));

  return {
    id: dto.id,
    name: dto.name,
    description: dto.description,
    fileCount: dto.fileCount,
    status: dto.status,
    createTime: dto.createTime,
    updateTime: dto.updateTime,
    userId: dto.userId,
    userName: dto.userName,
    previewUrl: dto.previewUrl,
  };
};

const normalizeVideoFile = (record: unknown): VideoFile => {
  const source = asRecord(record);
  const config = asRecord(source.config);
  const driveModeRaw = Number(source.driveMode ?? config.driveMode);
  const driveMode = driveModeRaw === 2 ? VideoDriveMode.AUDIO : VideoDriveMode.TEXT;

  return {
    id: pickString(source, ['id', 'Id']),
    libraryId: pickString(source, ['libraryId', 'LibraryId']),
    name: pickString(source, ['name', 'Name']),
    originalName: pickString(source, ['originalName', 'OriginalName', 'name', 'Name']),
    fileUrl: pickString(source, ['fileUrl', 'FileUrl']),
    fileSize: pickNumber(source, ['fileSize', 'FileSize'], 0),
    duration: pickNumber(source, ['duration', 'Duration'], 0) || undefined,
    thumbnailUrl: pickString(source, ['thumbnailUrl', 'ThumbnailUrl']),
    status: pickNumber(source, ['status', 'Status'], LibraryStatus.DISABLED) as LibraryStatus,
    config: {
      triggerWords: pickString(config, ['triggerWords'], pickString(source, ['triggerWords'])),
      enableNarrator:
        Boolean(config.enableNarrator) || Number(source.enableNarrator) === 1,
      driveMode,
      narrationContent: pickString(
        config,
        ['narrationContent'],
        pickString(source, ['narrationContent']),
      ),
    },
    sortOrder: pickNumber(source, ['sortOrder', 'SortOrder'], 0),
    createTime: pickNumber(source, ['createTime', 'CreateTime', 'createdAt'], 0),
  };
};

const normalizeDocFile = (record: unknown): DocFile => {
  const source = asRecord(record);
  const config = asRecord(source.config);

  return {
    id: pickString(source, ['id', 'Id']),
    libraryId: pickString(source, ['libraryId', 'LibraryId']),
    name: pickString(source, ['name', 'Name']),
    originalName: pickString(source, ['originalName', 'OriginalName', 'name', 'Name']),
    fileUrl: pickString(source, ['fileUrl', 'FileUrl']),
    fileSize: pickNumber(source, ['fileSize', 'FileSize'], 0),
    pageCount: pickNumber(source, ['pageCount', 'PageCount'], 0) || undefined,
    status: pickNumber(source, ['status', 'Status'], LibraryStatus.DISABLED) as LibraryStatus,
    config: {
      triggerWords: pickString(config, ['triggerWords'], pickString(source, ['triggerWords'])),
      enableNarrator:
        Boolean(config.enableNarrator) || Number(source.enableNarrator) === 1,
      narrationContent: pickString(
        config,
        ['narrationContent'],
        pickString(source, ['narrationContent']),
      ),
    },
    sortOrder: pickNumber(source, ['sortOrder', 'SortOrder'], 0),
    createTime: pickNumber(source, ['createTime', 'CreateTime', 'createdAt'], 0),
  };
};

const asRecord = (value: unknown): Params => {
  if (typeof value === 'object' && value !== null) {
    return value as Params;
  }

  return {};
};

const pickArray = (source: unknown): unknown[] => {
  if (Array.isArray(source)) {
    return source;
  }

  const record = asRecord(source);
  const candidates = [record.records, record.list, record.content, record.data];
  return (candidates.find(Array.isArray) as unknown[] | undefined) ?? [];
};

const pickString = (source: unknown, keys: string[]): string => {
  const record = asRecord(source);

  for (const key of keys) {
    const value = record[key];
    if (value !== undefined && value !== null && value !== '') {
      return String(value);
    }
  }

  return '';
};

const pickNumber = (
  source: unknown,
  keys: string[],
  fallback = 0,
): number => {
  const record = asRecord(source);

  for (const key of keys) {
    const value = record[key];
    if (value !== undefined && value !== null && value !== '') {
      const numericValue = Number(value);
      if (Number.isFinite(numericValue)) {
        return numericValue;
      }
    }
  }

  return fallback;
};

const resolveLibraryType = (value: unknown): LibraryType => {
  return toResourceLibraryKind(value) === 'doc'
    ? LibraryType.DOC
    : LibraryType.VIDEO;
};

const resolveLibraryEndpoint = (
  libraryType: LibraryType,
  action: 'list' | 'save' | 'update',
): string => {
  const prefix =
    libraryType === LibraryType.DOC ? '/DocLibrary' : '/VideoLibrary';

  if (action === 'save') {
    return `${prefix}/save`;
  }

  if (action === 'update') {
    return `${prefix}/update`;
  }

  return `${prefix}/list`;
};

const buildListParams = (params: Params): Params => {
  const record = asRecord(params);
  const queryParams: Params = {
    page: pickNumber(record, ['page'], 1),
    pageSize: pickNumber(record, ['pageSize'], 10),
  };
  const keyword = pickString(record, ['keyword']).trim();
  const rawStatus = record.status;

  if (record.source === LibrarySource.SYSTEM) {
    queryParams.source = 1;
  }

  if (record.source === LibrarySource.USER) {
    queryParams.source = 2;
  }

  if (keyword) {
    queryParams.keyword = keyword;
  }

  if (rawStatus !== undefined && rawStatus !== null && rawStatus !== '') {
    const status = Number(rawStatus);
    if (Number.isFinite(status)) {
      queryParams.status = status;
    }
  }

  return queryParams;
};

const normalizeListResult = <T>(
  response: ResourceLibraryEnvelope<unknown>,
  mapper: (input: unknown) => T,
): ResourceLibraryEnvelope<ResourceLibraryListDto<T>> => {
  const sourceResult = response?.result ?? response?.data;
  const resultRecord = asRecord(sourceResult);
  const records = pickArray(sourceResult).map((item) => mapper(item));
  const totalValue = pickNumber(resultRecord, ['total'], records.length);
  const pageValue = pickNumber(resultRecord, ['page'], 1);
  const pageSizeValue = pickNumber(
    resultRecord,
    ['pageSize'],
    10,
  );

  const result: ResourceLibraryListDto<T> = {
    records,
    list: records,
    content: records,
    data: records,
    total: totalValue,
    page: pageValue,
    pageSize: pageSizeValue,
  };

  return {
    ...response,
    result,
    data: result,
  };
};

export const GetResourceLibraryList = async (
  params: Params,
  libraryType: LibraryType,
) =>
  normalizeListResult<ResourceLibraryDto>(
    (await get(
      resolveLibraryEndpoint(libraryType, 'list'),
      buildListParams(params),
    )) as ResourceLibraryEnvelope<unknown>,
    (input) => mapResourceLibraryDto(input, toResourceLibraryKind(libraryType)),
  );

export const CreateResourceLibrary = (
  data: Params | CreateResourceLibraryPayload,
) => {
  const record = asRecord(data);

  return post(
    resolveLibraryEndpoint(resolveLibraryType(record.type), 'save'),
    toCreateResourceLibraryPayload(record),
  );
};

export const UpdateResourceLibrary = (
  data: Params | UpdateResourceLibraryPayload,
) => {
  const record = asRecord(data);

  return post(
    resolveLibraryEndpoint(resolveLibraryType(record.type), 'update'),
    toUpdateResourceLibraryPayload(record),
  );
};

const resolveFileListResult = <T>(
  response: ResourceLibraryEnvelope<unknown>,
  mapper: (input: unknown) => T,
): ResourceLibraryEnvelope<FileListResponse<T>> => {
  const sourceResult = response?.result ?? response?.data;
  const resultRecord = asRecord(sourceResult);
  const records = pickArray(sourceResult).map((item) => mapper(item));
  const totalValue = pickNumber(resultRecord, ['total'], records.length);
  const pageValue = pickNumber(resultRecord, ['page'], 1);
  const pageSizeValue = pickNumber(resultRecord, ['pageSize'], records.length || 10);

  const result: FileListResponse<T> = {
    records,
    total: totalValue,
    page: pageValue,
    pageSize: pageSizeValue,
  };

  return {
    ...response,
    result,
    data: result,
  };
};

export const GetLibraryList = async (
  params: LibraryListParams,
  libraryType: LibraryType,
  _isAdmin?: boolean,
): Promise<ResourceLibraryEnvelope<{ records: BaseLibrary[]; total: number; page: number; pageSize: number }>> => {
  void _isAdmin;
  const response = await GetResourceLibraryList(params, libraryType);
  const records = response.result?.records.map((item) => normalizeLibraryRecord(item)) ?? [];

  return {
    ...response,
    result: {
      records,
      total: response.result?.total ?? records.length,
      page: response.result?.page ?? 1,
      pageSize: response.result?.pageSize ?? 10,
    },
  };
};

export const GetLibrary = async (
  params: { id?: string },
  libraryType: LibraryType,
): Promise<ResourceLibraryEnvelope<BaseLibrary>> => {
  const endpoint = libraryType === LibraryType.VIDEO ? '/VideoLibrary/get' : '/DocLibrary/get';
  const response = (await get(endpoint, { id: params.id })) as ResourceLibraryEnvelope<unknown>;
  const record = normalizeLibraryRecord(response?.result ?? response?.data);

  return {
    ...response,
    result: record,
    data: record,
  };
};

export const DeleteLibrary = (data: { id: string; type: LibraryType }) => {
  const endpoint = data.type === LibraryType.VIDEO ? '/VideoLibrary/remove' : '/DocLibrary/remove';
  return post(endpoint, { id: data.id });
};

export const ToggleLibraryStatus = (
  endpoint: string,
  data: { id: string; status: LibraryStatus },
) => post(endpoint, data);

export const GetVideoFileList = async (
  params: FileListParams,
): Promise<ResourceLibraryEnvelope<FileListResponse<VideoFile>>> =>
  resolveFileListResult<VideoFile>(
    (await get('/VideoLibrary/fileList', {
      libraryId: params.libraryId,
    })) as ResourceLibraryEnvelope<unknown>,
    normalizeVideoFile,
  );

export const UploadVideoFile = (data: {
  libraryId: string;
  file: File;
  config: VideoFileConfig;
}) => {
  const formData = new FormData();
  formData.append('libraryId', data.libraryId);
  formData.append('file', data.file);
  formData.append('triggerWords', data.config.triggerWords);
  formData.append('enableNarrator', data.config.enableNarrator ? '1' : '0');
  formData.append('driveMode', data.config.driveMode === VideoDriveMode.TEXT ? '1' : '2');
  if (data.config.narrationContent) {
    formData.append('narrationContent', data.config.narrationContent);
  }

  return post('/VideoLibrary/uploadVideo', formData);
};

export const UpdateVideoFile = (data: {
  id: string;
  name?: string;
  config?: VideoFileConfig;
  status?: LibraryStatus;
}) => {
  const requestData: Params = { id: data.id };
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
};

export const DeleteVideoFile = (data: { id: string; libraryId: string }) =>
  post('/VideoLibrary/removeFile', data);

export const GetDocFileList = async (
  params: FileListParams,
): Promise<ResourceLibraryEnvelope<FileListResponse<DocFile>>> =>
  resolveFileListResult<DocFile>(
    (await get('/DocLibrary/fileList', {
      libraryId: params.libraryId,
    })) as ResourceLibraryEnvelope<unknown>,
    normalizeDocFile,
  );

export const UploadDocFile = (data: {
  libraryId: string;
  file: File;
  config: DocFileConfig;
}) => {
  const formData = new FormData();
  formData.append('libraryId', data.libraryId);
  formData.append('file', data.file);
  formData.append('triggerWords', data.config.triggerWords);
  formData.append('enableNarrator', data.config.enableNarrator ? '1' : '0');
  if (data.config.narrationContent) {
    formData.append('narrationContent', data.config.narrationContent);
  }

  return post('/DocLibrary/uploadDoc', formData);
};

export const UpdateDocFile = (data: {
  id: string;
  name?: string;
  config?: DocFileConfig;
  status?: LibraryStatus;
}) => {
  const requestData: Params = { id: data.id };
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
};

export const DeleteDocFile = (data: { id: string; libraryId: string }) =>
  post('/DocLibrary/removeFile', data);
