import type {
  CreateVoicePayload,
  UpdateVoicePayload,
  VoiceDto,
  VoiceFormState,
  VoiceListItem,
} from '@/types/voice.types';

type RecordLike = Record<string, unknown>;

const DEFAULT_SAMPLE_TEXT = '您好，很高兴为您服务。';

const asRecord = (value: unknown): RecordLike => {
  if (typeof value === 'object' && value !== null) {
    return value as RecordLike;
  }

  return {};
};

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

export const createDefaultVoiceFormState = (): VoiceFormState => ({
  name: '',
  description: '',
  controlCmd: '',
  previewImage: null,
  sampleText: DEFAULT_SAMPLE_TEXT,
  audio: null,
  enabled: true,
});

export const mapVoiceDto = (input: unknown): VoiceDto => {
  const record = asRecord(input);

  return {
    ...record,
    id: pickString(record, ['id', 'Id', 'baseEntity.id']),
    name: pickString(record, ['name', 'Name', 'baseEntity.name']),
    description: pickString(record, ['description', 'Description', 'desc', 'Desc']),
    status: pickNumber(record, ['status', 'Status'], 1),
    userId: pickString(record, ['userId', 'UserId', 'user_id']),
    createTime: pickNumber(
      record,
      ['createTime', 'CreateTime', 'create_at', 'createAt', 'CreateAt'],
      Date.now(),
    ),
    audioUrl: pickString(record, ['audioUrl', 'AudioUrl', 'url', 'Url']),
    auditionText: pickString(
      record,
      ['auditionText', 'AuditionText', 'audition_text', 'auditiontext'],
    ),
    sampleText: pickString(
      record,
      [
        'sampleText',
        'SampleText',
        'sample_text',
        'auditionText',
        'AuditionText',
        'audition_text',
        'auditiontext',
      ],
    ),
    previewUrl: pickString(
      record,
      [
        'previewUrl',
        'PreviewUrl',
        'preview_url',
        'avatar',
        'Avatar',
        'icon',
        'Icon',
        'image',
        'Image',
      ],
    ),
    taskStatus: pickNumber(record, ['taskStatus', 'TaskStatus'], 0),
    controlCmd: pickString(record, ['controlCmd', 'control_cmd', 'control']),
    voiceIdExt: pickString(record, ['voiceIdExt', 'voice_id_ext', 'voiceIDExt', 'VoiceIDExt']),
  };
};

export const isVisibleVoice = (voice: VoiceDto): boolean => {
  return voice.id.trim() !== '' && voice.name.trim() !== '';
};

export const mapVoiceListItem = (voice: VoiceDto): VoiceListItem => ({
  id: voice.id,
  name: voice.name,
  description: voice.description,
  status: voice.status,
  userId: voice.userId,
  createTime: voice.createTime,
  audioUrl: voice.audioUrl,
  auditionText: voice.auditionText,
  sampleText: voice.sampleText,
  previewUrl: voice.previewUrl,
  taskStatus: voice.taskStatus,
  controlCmd: voice.controlCmd,
  voiceIdExt: voice.voiceIdExt,
  isPublic: voice.userId.trim() === '',
});

export const mapVoiceFormState = (voice: VoiceDto): VoiceFormState => ({
  ...createDefaultVoiceFormState(),
  name: voice.name,
  description: voice.description,
  controlCmd: voice.controlCmd,
  sampleText: voice.sampleText || voice.auditionText || DEFAULT_SAMPLE_TEXT,
  enabled: voice.status === 1,
});

export const toCreateVoiceFormData = (
  input: CreateVoicePayload | RecordLike,
): FormData => {
  const record = asRecord(input);
  const formData = new FormData();
  const userId = pickString(record, ['userId']);
  const hasUserId = Object.prototype.hasOwnProperty.call(record, 'userId');
  const previewImage = record.previewImage;
  const audioFile = record.audioFile;

  formData.append('name', pickString(record, ['name']));

  const description = pickString(record, ['description']);
  if (description) {
    formData.append('description', description);
  }

  const controlCmd = pickString(record, ['controlCmd']);
  if (controlCmd) {
    formData.append('controlCmd', controlCmd);
  }

  const sampleText = pickString(record, ['sampleText']);
  if (sampleText) {
    formData.append('sampleText', sampleText);
  }

  if (previewImage instanceof File) {
    formData.append('previewImage', previewImage);
  }

  if (audioFile instanceof File) {
    formData.append('file', audioFile);
  }

  if (hasUserId) {
    formData.append('userId', userId);
  }

  formData.append('status', String(pickNumber(record, ['status'], 2)));

  return formData;
};

export const toUpdateVoicePayload = (
  input: UpdateVoicePayload | RecordLike,
): RecordLike => {
  const record = asRecord(input);
  const payload: RecordLike = {
    ...record,
    id: pickString(record, ['id']),
    name: pickString(record, ['name']) || undefined,
    description: pickString(record, ['description']) || undefined,
    controlCmd: pickString(record, ['controlCmd']) || undefined,
    sampleText: pickString(record, ['sampleText']) || undefined,
  };

  const previewUrl = pickString(record, ['previewUrl']);
  if (previewUrl) {
    payload.previewUrl = previewUrl;
  }

  return payload;
};
