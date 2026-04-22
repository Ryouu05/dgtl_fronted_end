import { LibraryStatus, LibraryType } from '@/types/resourceLibrary';
import type {
  CreateResourceLibraryPayload,
  ResourceLibraryDto,
  ResourceLibraryKind,
  ResourceLibraryOverviewItem,
  ResourceLibraryStatus,
  UpdateResourceLibraryPayload,
} from '@/types/resourceLibrary.types';

type RecordLike = Record<string, unknown>;

const EMPTY_TIME_LABEL = '-';

const asRecord = (value: unknown): RecordLike => {
  if (typeof value === 'object' && value !== null) {
    return value as RecordLike;
  }

  return {};
};

const hasOwn = (source: RecordLike, key: string): boolean =>
  Object.prototype.hasOwnProperty.call(source, key);

const getByPath = (source: unknown, path: string): unknown => {
  return path.split('.').reduce<unknown>((current, segment) => {
    if (typeof current !== 'object' || current === null) {
      return undefined;
    }

    return (current as RecordLike)[segment];
  }, source);
};

const pickValue = (source: unknown, paths: string[]): unknown => {
  for (const path of paths) {
    const value = getByPath(source, path);
    if (value !== undefined && value !== null && value !== '') {
      return value;
    }
  }

  return undefined;
};

const pickString = (
  source: unknown,
  paths: string[],
  fallback = '',
): string => {
  const value = pickValue(source, paths);
  if (value === undefined) {
    return fallback;
  }

  return String(value);
};

const pickNumber = (
  source: unknown,
  paths: string[],
  fallback = 0,
): number => {
  const value = pickValue(source, paths);
  if (value === undefined) {
    return fallback;
  }

  const numericValue = Number(value);
  return Number.isFinite(numericValue) ? numericValue : fallback;
};

const toTimestamp = (value: unknown): number => {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value > 0 ? value : 0;
  }

  if (typeof value === 'string') {
    const trimmedValue = value.trim();
    if (!trimmedValue) {
      return 0;
    }

    const numericValue = Number(trimmedValue);
    if (Number.isFinite(numericValue) && numericValue > 0) {
      return numericValue;
    }

    const parsedValue = Date.parse(trimmedValue);
    return Number.isNaN(parsedValue) ? 0 : parsedValue;
  }

  return 0;
};

const formatDateTime = (value: unknown): string => {
  if (value === null || value === undefined || value === '') {
    return EMPTY_TIME_LABEL;
  }

  const timestamp = toTimestamp(value);
  if (
    timestamp > 0 &&
    (typeof value === 'number' || /^\d+$/.test(String(value)))
  ) {
    return new Date(timestamp).toLocaleString('zh-CN');
  }

  if (typeof value === 'string') {
    return value;
  }

  return EMPTY_TIME_LABEL;
};

const pickDateTime = (
  source: unknown,
  paths: string[],
): { timestamp: number; label: string } => {
  const value = pickValue(source, paths);

  return {
    timestamp: toTimestamp(value),
    label: formatDateTime(value),
  };
};

const getResourceLibraryTimePaths = (): string[] => [
  'UpdateAt',
  'updateAt',
  'UpdateTime',
  'updateTime',
  'CreateAt',
  'createAt',
  'CreateTime',
  'createTime',
  'baseEntity.updateAt',
  'baseEntity.UpdateAt',
  'baseEntity.updateTime',
  'baseEntity.UpdateTime',
  'baseEntity.createAt',
  'baseEntity.CreateAt',
  'baseEntity.createTime',
  'baseEntity.CreateTime',
];

export const normalizeResourceLibraryStatusCode = (value: unknown): number => {
  return Number(value) === LibraryStatus.ENABLED
    ? LibraryStatus.ENABLED
    : LibraryStatus.DISABLED;
};

const toResourceLibraryStatus = (
  statusCode: number,
): ResourceLibraryStatus => {
  return statusCode === LibraryStatus.ENABLED ? 'enabled' : 'disabled';
};

export const toResourceLibraryKind = (value: unknown): ResourceLibraryKind => {
  return value === LibraryType.DOC || value === 'doc' ? 'doc' : 'video';
};

export const mapResourceLibraryDto = (
  input: unknown,
  type: ResourceLibraryKind,
): ResourceLibraryDto => {
  const record = asRecord(input);
  const updateTime = pickDateTime(record, getResourceLibraryTimePaths());
  const createTime = toTimestamp(
    pickValue(record, [
      'CreateAt',
      'createAt',
      'CreateTime',
      'createTime',
      'baseEntity.createAt',
      'baseEntity.CreateAt',
      'baseEntity.createTime',
      'baseEntity.CreateTime',
    ]),
  );

  return {
    id: pickString(record, ['id', 'Id', 'baseEntity.id', 'baseEntity.Id']),
    name: pickString(record, [
      'name',
      'Name',
      'baseEntity.name',
      'baseEntity.Name',
    ]),
    description: pickString(record, [
      'description',
      'Description',
      'desc',
      'Desc',
    ]),
    type,
    fileCount: pickNumber(record, ['fileCount', 'FileCount'], 0),
    status: normalizeResourceLibraryStatusCode(
      pickValue(record, ['status', 'Status']),
    ),
    userId: pickString(record, ['userId', 'UserId', 'user_id']).trim(),
    userName: pickString(record, ['userName', 'UserName', 'user_name']).trim(),
    previewUrl: pickString(record, [
      'previewUrl',
      'PreviewUrl',
      'coverUrl',
      'CoverUrl',
      'baseEntity.previewUrl',
      'baseEntity.PreviewUrl',
    ]),
    createTime,
    updateTime: updateTime.timestamp,
    updateTimeLabel: updateTime.label,
  };
};

export const isVisibleResourceLibrary = (
  library: ResourceLibraryDto,
): boolean => {
  return library.id.trim() !== '' && library.name.trim() !== '';
};

export const mapResourceLibraryOverviewItem = (
  library: ResourceLibraryDto,
): ResourceLibraryOverviewItem => ({
  id: library.id,
  name: library.name,
  type: library.type,
  contentCount: library.fileCount,
  contentUnit: library.type === 'video' ? '个视频' : '份文档',
  status: toResourceLibraryStatus(library.status),
  statusCode: library.status,
  updateTime: library.updateTimeLabel,
  updatedAt: library.updateTime,
  userId: library.userId || null,
  isPublic: library.userId.trim() === '',
});

export const toCreateResourceLibraryPayload = (
  input: CreateResourceLibraryPayload | RecordLike,
): RecordLike => {
  const record = asRecord(input);
  const payload: RecordLike = {
    name: pickString(record, ['name']).trim(),
    description: pickString(record, ['description']).trim(),
  };

  if (hasOwn(record, 'userId')) {
    const userId = pickString(record, ['userId']).trim();
    // 空字符串表示公共资源库，需要明确传递给后端
    payload.userId = userId;
  }

  return payload;
};

export const toUpdateResourceLibraryPayload = (
  input: UpdateResourceLibraryPayload | RecordLike,
): RecordLike => {
  const record = asRecord(input);

  return {
    id: pickString(record, ['id']).trim(),
    name: pickString(record, ['name']).trim(),
    description: pickString(record, ['description']).trim(),
  };
};
