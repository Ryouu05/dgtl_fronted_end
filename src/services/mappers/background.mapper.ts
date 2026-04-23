import type {
  BackgroundDto,
  BackgroundFormState,
  BackgroundListItem,
  BackgroundOrientation,
  CreateBackgroundPayload,
  UpdateBackgroundPayload,
} from '@/types/background.types';

type RecordLike = Record<string, unknown>;

const DEFAULT_BACKGROUND_TYPE = 1;
const DEFAULT_BACKGROUND_STATUS = 1;
const DEFAULT_BACKGROUND_ORIENTATION: BackgroundOrientation = 'horizontal';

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

const pickString = (
  source: unknown,
  paths: string[],
  fallback = '',
): string => {
  for (const path of paths) {
    const value = getByPath(source, path);
    if (value !== undefined && value !== null && value !== '') {
      return String(value);
    }
  }

  return fallback;
};

const pickNumber = (
  source: unknown,
  paths: string[],
  fallback = 0,
): number => {
  for (const path of paths) {
    const value = getByPath(source, path);
    if (value !== undefined && value !== null && value !== '') {
      const numericValue = Number(value);
      if (Number.isFinite(numericValue)) {
        return numericValue;
      }
    }
  }

  return fallback;
};

export const normalizeBackgroundOrientation = (
  value: string,
): BackgroundOrientation => {
  return value === 'vertical' ? 'vertical' : DEFAULT_BACKGROUND_ORIENTATION;
};

export const createDefaultBackgroundFormState = (): BackgroundFormState => ({
  name: '',
  description: '',
  image: null,
  orientation: DEFAULT_BACKGROUND_ORIENTATION,
  type: DEFAULT_BACKGROUND_TYPE,
  status: DEFAULT_BACKGROUND_STATUS,
});

export const mapBackgroundDto = (input: unknown): BackgroundDto => {
  const record = asRecord(input);
  const previewUrl = pickString(record, [
    'previewUrl',
    'PreviewUrl',
    'preview_url',
  ]);
  const assetUrl = pickString(record, [
    'url',
    'Url',
    'imageUrl',
    'ImageUrl',
    'image',
    'Image',
    'fileUrl',
    'FileUrl',
  ]);

  return {
    id: pickString(record, ['id', 'Id', 'baseEntity.id']),
    name: pickString(record, ['name', 'Name', 'baseEntity.name']),
    type: pickNumber(record, ['type', 'Type'], DEFAULT_BACKGROUND_TYPE),
    description: pickString(record, [
      'description',
      'Description',
      'desc',
      'Desc',
    ]),
    previewUrl,
    assetUrl: assetUrl || previewUrl,
    status: pickNumber(record, ['status', 'Status'], DEFAULT_BACKGROUND_STATUS),
    createTime: pickNumber(
      record,
      ['createTime', 'CreateTime', 'createAt', 'CreateAt'],
      Date.now(),
    ),
    userId: pickString(record, ['userId', 'UserId', 'user_id']),
    orientation: normalizeBackgroundOrientation(
      pickString(
        record,
        ['orientation', 'Orientation'],
        DEFAULT_BACKGROUND_ORIENTATION,
      ),
    ),
  };
};

export const isVisibleBackground = (background: BackgroundDto): boolean => {
  return background.id.trim() !== '' && background.name.trim() !== '';
};

export const mapBackgroundListItem = (
  background: BackgroundDto,
): BackgroundListItem => ({
  id: background.id,
  name: background.name,
  type: background.type,
  description: background.description,
  imageUrl: background.previewUrl || background.assetUrl,
  status: background.status,
  createTime: background.createTime,
  userId: background.userId,
  orientation: background.orientation,
  isPublic: background.userId.trim() === '',
});

export const mapBackgroundFormState = (
  background: BackgroundDto,
): BackgroundFormState => ({
  ...createDefaultBackgroundFormState(),
  name: background.name,
  description: background.description,
  orientation: background.orientation,
  type: background.type,
  status: background.status,
});

export const toCreateBackgroundPayload = (
  input: CreateBackgroundPayload | RecordLike,
): RecordLike => {
  const record = asRecord(input);
  const payload: RecordLike = {
    name: pickString(record, ['name']),
    description: pickString(record, ['description']),
    type: pickNumber(record, ['type'], DEFAULT_BACKGROUND_TYPE),
    status: pickNumber(record, ['status'], DEFAULT_BACKGROUND_STATUS),
  };

  if (hasOwn(record, 'orientation')) {
    payload.orientation = normalizeBackgroundOrientation(
      pickString(record, ['orientation']),
    );
  }

  const imageUrl = pickString(record, ['imageUrl', 'url']);
  if (imageUrl) {
    payload.url = imageUrl;
  }

  if (hasOwn(record, 'userId')) {
    const userId = pickString(record, ['userId']);
    // 只有当userId是非空字符串时才添加到payload
    if (userId !== '') {
      payload.userId = userId;
    }
  }

  return payload;
};

export const toUpdateBackgroundPayload = (
  input: UpdateBackgroundPayload | RecordLike,
): RecordLike => {
  const record = asRecord(input);
  const payload: RecordLike = {
    id: pickString(record, ['id']),
  };

  if (hasOwn(record, 'name')) {
    payload.name = pickString(record, ['name']);
  }

  if (hasOwn(record, 'description')) {
    payload.description = pickString(record, ['description']);
  }

  if (hasOwn(record, 'type')) {
    payload.type = pickNumber(record, ['type'], DEFAULT_BACKGROUND_TYPE);
  }

  if (hasOwn(record, 'status')) {
    payload.status = pickNumber(record, ['status'], DEFAULT_BACKGROUND_STATUS);
  }

  if (hasOwn(record, 'orientation')) {
    payload.orientation = normalizeBackgroundOrientation(
      pickString(record, ['orientation']),
    );
  }

  const imageUrl = pickString(record, ['imageUrl', 'url']);
  if (imageUrl) {
    payload.imageUrl = imageUrl;
  }

  return payload;
};
