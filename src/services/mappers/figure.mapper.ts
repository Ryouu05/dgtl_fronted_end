import { CREATE_TYPE_VALUE } from '@/config';
import type {
  CreateFigureResult,
  FigureDetailViewData,
  FigureDto,
  FigureFormState,
  FigureListItem,
  FigureVideoDto,
  FigureVideoItem,
  FigureVideosMap,
} from '@/types/figure.types';
import { withUploadSubdir } from '@/utils/upload-url';
import { ACTION_TYPE, CREATE_TYPE, type ActionType, type CreateType } from '@/utils/constants';

type RecordLike = Record<string, unknown>;

const DEFAULT_FIGURE_STATUS = 1;
export const FIGURE_ACTION_TYPE_CODE_MAP: Record<ActionType, number> = {
  [ACTION_TYPE.IDLE]: 1,
  [ACTION_TYPE.GREETING]: 2,
  [ACTION_TYPE.EXPLAINING]: 3,
  [ACTION_TYPE.CUSTOM]: 4,
};

export const FIGURE_ACTION_TYPE_NUMBER_MAP: Record<number, ActionType> = {
  1: ACTION_TYPE.IDLE,
  2: ACTION_TYPE.GREETING,
  3: ACTION_TYPE.EXPLAINING,
  4: ACTION_TYPE.CUSTOM,
};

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

const normalizeBoolean = (value: unknown, fallback = true): boolean => {
  if (typeof value === 'boolean') {
    return value;
  }

  if (typeof value === 'number') {
    return value === 1;
  }

  if (typeof value === 'string') {
    if (['1', 'true', 'enabled'].includes(value.toLowerCase())) {
      return true;
    }
    if (['0', '2', 'false', 'disabled'].includes(value.toLowerCase())) {
      return false;
    }
  }

  return fallback;
};

export const normalizeFigureGender = (value: unknown): 'male' | 'female' => {
  if (typeof value === 'number') {
    return value === 1 ? 'male' : 'female';
  }

  const text = String(value ?? '').trim().toLowerCase();
  if (['1', 'male', 'man', '男'].includes(text)) {
    return 'male';
  }

  return 'female';
};

export const normalizeFigureGenderCode = (value: unknown): number => {
  return normalizeFigureGender(value) === 'male' ? 1 : 2;
};

export const normalizeFigureGenderLabel = (value: unknown): string => {
  return normalizeFigureGender(value) === 'male' ? '男' : '女';
};

export const normalizeFigureCreateTypeCode = (value: unknown): number => {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value === CREATE_TYPE_VALUE.UPLOAD
      ? CREATE_TYPE_VALUE.UPLOAD
      : CREATE_TYPE_VALUE.AI;
  }

  const text = String(value ?? '').trim().toLowerCase();
  if (['2', 'upload'].includes(text)) {
    return CREATE_TYPE_VALUE.UPLOAD;
  }

  return CREATE_TYPE_VALUE.AI;
};

export const normalizeFigureCreateType = (value: unknown): CreateType => {
  return normalizeFigureCreateTypeCode(value) === CREATE_TYPE_VALUE.UPLOAD
    ? CREATE_TYPE.UPLOAD
    : CREATE_TYPE.AI;
};

export const normalizeFigureStatusCode = (value: unknown): number => {
  return normalizeBoolean(value, true) ? 1 : 2;
};

export const createEmptyFigureVideosMap = (): FigureVideosMap => ({
  [ACTION_TYPE.IDLE]: [],
  [ACTION_TYPE.GREETING]: [],
  [ACTION_TYPE.EXPLAINING]: [],
  [ACTION_TYPE.CUSTOM]: [],
});

export const mapFigureDto = (input: unknown): FigureDto => {
  const record = asRecord(input);
  const rawPreviewUrl = pickString(record, [
    'previewUrl',
    'PreviewUrl',
    'imageUrl',
    'ImageUrl',
  ]);
  const rawSourceImageUrl = pickString(record, [
    'sourceImageUrl',
    'SourceImageUrl',
    'originImageUrl',
    'OriginImageUrl',
    'rawImageUrl',
    'RawImageUrl',
    'imageUrl',
    'ImageUrl',
  ]);
  const previewUrl = rawPreviewUrl || rawSourceImageUrl;
  const sourceImageUrl = rawSourceImageUrl || rawPreviewUrl;

  return {
    id: pickString(record, ['id', 'Id', 'baseEntity.id']),
    name: pickString(record, ['name', 'Name', 'baseEntity.name']),
    gender: normalizeFigureGender(
      getByPath(record, 'gender') ??
      getByPath(record, 'Gender') ??
      getByPath(record, 'sex') ??
      getByPath(record, 'Sex'),
    ),
    description: pickString(record, ['description', 'Description', 'desc', 'Desc']),
    status: pickNumber(record, ['status', 'Status'], DEFAULT_FIGURE_STATUS),
    userId: pickString(record, ['userId', 'UserId', 'ownerId', 'OwnerId']),
    createType: normalizeFigureCreateTypeCode(
      getByPath(record, 'createType') ??
      getByPath(record, 'CreateType'),
    ),
    createTime: pickNumber(
      record,
      ['createTime', 'CreateTime', 'createAt', 'CreateAt', 'baseEntity.createTime'],
      Date.now(),
    ),
    previewUrl: withUploadSubdir(previewUrl),
    sourceImageUrl: withUploadSubdir(sourceImageUrl || previewUrl),
    taskStatus: pickNumber(record, ['taskStatus', 'TaskStatus'], 0),
    taskId: pickString(record, ['taskId', 'TaskId']),
  };
};

export const mapFigureCreateResult = (input: unknown): CreateFigureResult => {
  const figure = mapFigureDto(input);

  return {
    id: figure.id,
    taskStatus: figure.taskStatus,
    createType: figure.createType,
    previewUrl: figure.previewUrl,
    sourceImageUrl: figure.sourceImageUrl,
    taskId: figure.taskId,
  };
};

export const mapFigureVideoDto = (input: unknown): FigureVideoDto => {
  const record = asRecord(input);

  return {
    id: pickString(record, ['id', 'Id']),
    avatarId: pickString(record, ['avatarId', 'AvatarId', 'avatarID']),
    actionType: pickNumber(record, ['actionType', 'ActionType'], 0),
    name: pickString(record, ['name', 'Name']),
    videoUrl: withUploadSubdir(pickString(record, ['videoUrl', 'VideoUrl', 'url', 'Url'])),
    movUrl: withUploadSubdir(pickString(record, ['movUrl', 'MovUrl'])),
    zipUrl: withUploadSubdir(pickString(record, ['zipUrl', 'ZipUrl'])),
    sort: pickNumber(record, ['sort', 'Sort'], 0),
    triggerWords: pickString(record, [
      'triggerWords',
      'TriggerWords',
      'triggers',
      'Triggers',
    ]),
  };
};

export const mapFigureListItem = (figure: FigureDto): FigureListItem => ({
  id: figure.id,
  name: figure.name.trim() || '未命名形象',
  gender: figure.gender,
  description: figure.description,
  status: figure.status,
  userId: figure.userId,
  createType: figure.createType,
  createTime: figure.createTime,
  previewUrl: figure.previewUrl,
  sourceImageUrl: figure.sourceImageUrl,
  taskStatus: figure.taskStatus,
});

export const mapFigureFormState = (figure: FigureDto): FigureFormState => ({
  name: figure.name,
  gender: figure.gender,
  description: figure.description,
  status: normalizeBoolean(figure.status, true),
});

export const mapFigureDetailViewData = (
  figure: FigureDto,
): FigureDetailViewData => ({
  id: figure.id,
  previewUrl: figure.previewUrl || figure.sourceImageUrl,
  sourceImageUrl: figure.sourceImageUrl,
  createType: normalizeFigureCreateType(figure.createType),
});

export const mapFigureVideoItem = (video: FigureVideoDto): FigureVideoItem => ({
  id: video.id,
  avatarId: video.avatarId,
  actionType: video.actionType,
  name: video.name,
  videoUrl: video.videoUrl,
  movUrl: video.movUrl,
  zipUrl: video.zipUrl,
  sort: video.sort,
  triggerWords: video.triggerWords,
});

export const mapFigureVideosMap = (
  videos: FigureVideoDto[],
): FigureVideosMap => {
  const result = createEmptyFigureVideosMap();

  videos.forEach((video) => {
    const actionType = FIGURE_ACTION_TYPE_NUMBER_MAP[video.actionType];
    if (!actionType) {
      return;
    }

    result[actionType].push(mapFigureVideoItem(video));
  });

  (Object.keys(result) as ActionType[]).forEach((actionType) => {
    result[actionType] = [...result[actionType]].sort(
      (left, right) => left.sort - right.sort,
    );
  });

  return result;
};

export const getFigureVideoDisplayName = (video: FigureVideoItem): string => {
  if (video.name.trim()) {
    return video.name;
  }

  const raw = video.videoUrl || video.movUrl;
  const segments = raw.split('/');
  return segments[segments.length - 1] || '未命名视频';
};

export const toSaveFigurePayload = (input: RecordLike): RecordLike => {
  const payload: RecordLike = {
    name: pickString(input, ['name']),
    gender: normalizeFigureGenderCode(getByPath(input, 'gender')),
    description: pickString(input, ['description']),
    createType: normalizeFigureCreateTypeCode(getByPath(input, 'createType')),
    status: normalizeFigureStatusCode(
      getByPath(input, 'status') ?? getByPath(input, 'enabled'),
    ),
  };

  const previewUrl = pickString(input, ['previewUrl', 'imageUrl']);
  if (previewUrl) {
    payload.previewUrl = previewUrl;
  }

  const sourceImageUrl = pickString(
    input,
    ['sourceImageUrl', 'imageUrl', 'previewUrl'],
  );
  if (sourceImageUrl) {
    payload.sourceImageUrl = sourceImageUrl;
  }

  if (hasOwn(input, 'userId') || hasOwn(input, 'resourceOwnerId')) {
    payload.userId = pickString(input, ['userId', 'resourceOwnerId']);
  }

  // 移动端圆圈位置数据透传
  const circlePos = getByPath(input, 'mobileCirclePosition');
  if (circlePos && typeof circlePos === 'object') {
    payload.mobileCirclePosition = circlePos;
  }

  // 去除背景参数透传
  const removeBackground = getByPath(input, 'removeBackground');
  console.log('[DEBUG] toSaveFigurePayload input.removeBackground:', removeBackground);
  if (removeBackground !== undefined) {
    payload.removeBackground = Boolean(removeBackground);
    console.log('[DEBUG] toSaveFigurePayload payload.removeBackground:', payload.removeBackground);
  } else {
    console.log('[DEBUG] toSaveFigurePayload removeBackground is undefined');
  }

  console.log('[DEBUG] toSaveFigurePayload final payload:', payload);

  return payload;
};

export const toSaveFigureByAiPayload = (input: RecordLike): RecordLike => {
  const payload = toSaveFigurePayload(input);
  const prompt = pickString(input, ['aiPrompt', 'prompt']);

  if (prompt) {
    payload.aiPrompt = prompt;
  }

  return payload;
};

export const toUpdateFigurePayload = (input: RecordLike): RecordLike => {
  const payload: RecordLike = {
    id: pickString(input, ['id']),
  };

  if (hasOwn(input, 'name')) {
    payload.name = pickString(input, ['name']);
  }

  if (hasOwn(input, 'gender')) {
    payload.gender = normalizeFigureGenderCode(getByPath(input, 'gender'));
    payload.sex = normalizeFigureGenderCode(getByPath(input, 'gender'));
    payload.genderStr = normalizeFigureGenderLabel(getByPath(input, 'gender'));
    payload.sexStr = normalizeFigureGenderLabel(getByPath(input, 'gender'));
  }

  if (hasOwn(input, 'description')) {
    payload.description = pickString(input, ['description']);
  }

  if (hasOwn(input, 'status') || hasOwn(input, 'enabled')) {
    payload.status = normalizeFigureStatusCode(
      getByPath(input, 'status') ?? getByPath(input, 'enabled'),
    );
  }

  const imageUrl = pickString(input, ['imageUrl', 'previewUrl', 'sourceImageUrl']);
  if (imageUrl) {
    payload.previewUrl = imageUrl;
    payload.sourceImageUrl = imageUrl;
  }

  // 移动端圆圈位置数据透传
  const circlePos = getByPath(input, 'mobileCirclePosition');
  if (circlePos && typeof circlePos === 'object') {
    payload.mobileCirclePosition = circlePos;
  }

  return payload;
};
