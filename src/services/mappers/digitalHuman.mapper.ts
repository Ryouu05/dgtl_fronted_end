import {
  DIGITAL_HUMAN_CLIENT_BASE_URL,
  DIGITAL_HUMAN_PC_CLIENT_BASE_URL,
} from '@/config';
import type {
  DigitalHumanClientConfig,
  DigitalHumanBackgroundOption,
  DigitalHumanDto,
  DigitalHumanFigureOption,
  DigitalHumanFormState,
  DigitalHumanKnowledgeConfig,
  DigitalHumanKnowledgeOption,
  DigitalHumanListItem,
  DigitalHumanResourceOption,
  DigitalHumanVoiceOption,
} from '@/types/digitalHuman.types';

type RecordLike = Record<string, unknown>;

const DEFAULT_STATUS = 1;
const DEFAULT_TERMINAL_VERSION = 'mobile';
const DEFAULT_WORD_LIST = [''];

const mergeUniqueStrings = (...lists: string[][]): string[] => {
  return Array.from(new Set(lists.flat().map((item) => item.trim()).filter(Boolean)));
};

export const getDefaultDigitalHumanClientConfig = (): DigitalHumanClientConfig => ({
  mobileUrl: DIGITAL_HUMAN_CLIENT_BASE_URL,
  pcUrl: DIGITAL_HUMAN_PC_CLIENT_BASE_URL,
});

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

const normalizeWordList = (
  value: unknown,
  fallback: string[] = DEFAULT_WORD_LIST,
): string[] => {
  if (!Array.isArray(value)) {
    return [...fallback];
  }

  const words = value
    .map((item) => String(item ?? '').trim())
    .filter(Boolean);

  if (words.length === 0) {
    return [...fallback];
  }

  return words;
};

export const trimDigitalHumanWordList = (list: string[]): string[] => {
  return list.map((item) => item.trim()).filter(Boolean);
};

export const createDefaultDigitalHumanFormState = (): DigitalHumanFormState => ({
  name: '',
  description: '',
  setting: '',
  intro: '',
  figure: '',
  background: '',
  voice: '',
  voiceSpeed: 1,
  voicePitch: 1,
  knowledgeBases: [],
  resourceLibraries: [],
  terminalVersion: DEFAULT_TERMINAL_VERSION,
  wakeWords: [...DEFAULT_WORD_LIST],
  wakeSensitivity: 0.5,
  interruptWords: [...DEFAULT_WORD_LIST],
  interruptSensitivity: 0.5,
  openingWords: [...DEFAULT_WORD_LIST],
  waitingWords: [...DEFAULT_WORD_LIST],
  enabled: true,
});

export const normalizeDigitalHumanStatusCode = (value: unknown): number => {
  if (typeof value === 'boolean') {
    return value ? 1 : 2;
  }

  if (typeof value === 'number' && Number.isFinite(value)) {
    return value === 2 ? 2 : 1;
  }

  const text = String(value ?? '').trim().toLowerCase();
  if (['2', '0', 'false', 'disabled'].includes(text)) {
    return 2;
  }

  return DEFAULT_STATUS;
};

export const parseDigitalHumanStringArray = (
  raw?: string,
  fallback: string[] = DEFAULT_WORD_LIST,
): string[] => {
  if (!raw) {
    return [...fallback];
  }

  try {
    const parsed = JSON.parse(raw);
    return normalizeWordList(parsed, fallback);
  } catch {
    return [...fallback];
  }
};

export const parseDigitalHumanKnowledgeConfig = (
  raw?: string,
): DigitalHumanKnowledgeConfig => {
  const defaults: DigitalHumanKnowledgeConfig = {
    knowledgeBaseIds: [],
    knowledgeIds: [],
    resourceLibraryIds: [],
    terminalVersion: DEFAULT_TERMINAL_VERSION,
    wakeWords: [...DEFAULT_WORD_LIST],
    wakeSensitivity: 0.5,
    interruptWords: [...DEFAULT_WORD_LIST],
    interruptSensitivity: 0.5,
  };

  if (!raw) {
    return defaults;
  }

  try {
    const parsed = JSON.parse(raw);

    if (Array.isArray(parsed)) {
      return {
        ...defaults,
        knowledgeBaseIds: parsed.map((item) => String(item ?? '')).filter(Boolean),
      };
    }

    const record = asRecord(parsed);

    const terminalVersion = pickString(record, ['terminalVersion']) === 'pc'
      ? 'pc'
      : DEFAULT_TERMINAL_VERSION;

    const knowledgeBaseIds = normalizeWordList(getByPath(record, 'knowledgeBaseIds'), []);
    const knowledgeIds = normalizeWordList(getByPath(record, 'knowledgeIds'), []);
    const resourceLibraryIds = normalizeWordList(
      getByPath(record, 'resourceLibraryIds'),
      [],
    );

    return {
      knowledgeBaseIds,
      knowledgeIds,
      resourceLibraryIds,
      terminalVersion,
      wakeWords: normalizeWordList(getByPath(record, 'wakeWords')),
      wakeSensitivity: pickNumber(record, ['wakeSensitivity'], 0.5),
      interruptWords: normalizeWordList(getByPath(record, 'interruptWords')),
      interruptSensitivity: pickNumber(record, ['interruptSensitivity'], 0.5),
    };
  } catch {
    return defaults;
  }
};

// 兼容旧的 /client/{id} 和 ?digitalHumanId=xx 两种链接格式
export const normalizeDigitalHumanAccessUrl = (value: string): string => {
  const accessUrl = value.trim();

  if (!accessUrl) {
    return '';
  }

  if (accessUrl.startsWith('/client/')) {
    const id = accessUrl.replace('/client/', '');
    return `${DIGITAL_HUMAN_CLIENT_BASE_URL}?digitalHumanId=${id}`;
  }

  if (accessUrl.startsWith('?digitalHumanId=')) {
    return `${DIGITAL_HUMAN_CLIENT_BASE_URL}${accessUrl}`;
  }

  return accessUrl;
};

export const buildDigitalHumanAccessUrl = (
  id: string,
  terminalVersion: 'mobile' | 'pc' = DEFAULT_TERMINAL_VERSION,
  clientConfig: DigitalHumanClientConfig = getDefaultDigitalHumanClientConfig(),
): string => {
  const normalizedId = id.trim();
  if (!normalizedId) {
    return '';
  }

  const mobileBaseUrl = clientConfig.mobileUrl.trim() || DIGITAL_HUMAN_CLIENT_BASE_URL;
  const pcBaseUrl = clientConfig.pcUrl.trim() || DIGITAL_HUMAN_PC_CLIENT_BASE_URL;

  if (terminalVersion === 'pc') {
    return `${pcBaseUrl.replace(/\/$/, '')}/?digitalHumanId=${normalizedId}`;
  }

  return `${mobileBaseUrl.replace(/\/$/, '')}/?digitalHumanId=${normalizedId}`;
};

export const mapDigitalHumanDto = (input: unknown): DigitalHumanDto => {
  const record = asRecord(input);
  const legacyConfig = parseDigitalHumanKnowledgeConfig(
    pickString(record, ['knowledgeIds', 'KnowledgeIds']),
  );

  return {
    id: pickString(record, ['id', 'Id', 'baseEntity.id']),
    name: pickString(record, ['name', 'Name', 'baseEntity.name']),
    description: pickString(record, ['description', 'Description']),
    setting: pickString(record, ['setting', 'Setting']),
    introduction: pickString(record, ['introduction', 'Introduction', 'intro']),
    avatarId: pickString(record, ['avatarId', 'AvatarId']),
    backgroundId: pickString(record, ['backgroundId', 'BackgroundId']),
    voiceId: pickString(record, ['voiceId', 'VoiceId']),
    previewUrl: pickString(record, ['previewUrl', 'PreviewUrl']),
    status: pickNumber(record, ['status', 'Status'], DEFAULT_STATUS),
    interactCount: pickNumber(record, ['interactCount', 'InteractCount', 'interactions']),
    userId: pickString(record, ['userId', 'UserId', 'user_id']),
    voiceSpeed: pickNumber(record, ['voiceSpeed', 'VoiceSpeed'], 1),
    voicePitch: pickNumber(record, ['voicePitch', 'VoicePitch'], 1),
    knowledgeBaseIds: pickString(
      record,
      ['knowledgeBaseIds', 'KnowledgeBaseIds'],
      JSON.stringify(legacyConfig.knowledgeBaseIds),
    ),
    resourceLibraryIds: pickString(
      record,
      ['resourceLibraryIds', 'ResourceLibraryIds'],
      JSON.stringify(legacyConfig.resourceLibraryIds),
    ),
    wakeWords: pickString(
      record,
      ['wakeWords', 'WakeWords'],
      JSON.stringify(legacyConfig.wakeWords),
    ),
    wakeSensitivity: pickNumber(
      record,
      ['wakeSensitivity', 'WakeSensitivity'],
      legacyConfig.wakeSensitivity,
    ),
    interruptWords: pickString(
      record,
      ['interruptWords', 'InterruptWords'],
      JSON.stringify(legacyConfig.interruptWords),
    ),
    interruptSensitivity: pickNumber(
      record,
      ['interruptSensitivity', 'InterruptSensitivity'],
      legacyConfig.interruptSensitivity,
    ),
    knowledgeIds: pickString(record, ['knowledgeIds', 'KnowledgeIds']),
    greetingsAudio: pickString(record, ['greetingsAudio', 'GreetingsAudio']),
    greetingsConverting: Boolean(getByPath(record, 'greetingsConverting') ?? getByPath(record, 'GreetingsConverting')),
    greetingsConvertError: pickString(record, ['greetingsConvertError', 'GreetingsConvertError']),
    terminalVersion: pickString(record, ['terminalVersion', 'TerminalVersion']) === 'pc'
      ? 'pc'
      : legacyConfig.terminalVersion,
    greetings: pickString(record, ['greetings', 'Greetings']),
    waitWords: pickString(record, ['waitWords', 'WaitWords']),
    accessUrl: pickString(record, ['accessUrl', 'AccessUrl']),
  };
};

export const isVisibleDigitalHuman = (digitalHuman: DigitalHumanDto): boolean => {
  return digitalHuman.id.trim() !== '' && digitalHuman.name.trim() !== '';
};

// 编辑页只消费 UI 语义字段，避免页面继续处理 knowledgeIds/greetings/waitWords 的兼容逻辑
export const mapDigitalHumanFormState = (
  digitalHuman: DigitalHumanDto,
): DigitalHumanFormState => {
  const legacyConfig = parseDigitalHumanKnowledgeConfig(digitalHuman.knowledgeIds);
  const explicitKnowledgeBaseIds = parseDigitalHumanStringArray(
    digitalHuman.knowledgeBaseIds,
    legacyConfig.knowledgeBaseIds,
  );
  const knowledgeBases = mergeUniqueStrings(
    explicitKnowledgeBaseIds,
    legacyConfig.knowledgeIds,
  );
  const resourceLibraries = parseDigitalHumanStringArray(
    digitalHuman.resourceLibraryIds,
    legacyConfig.resourceLibraryIds,
  );
  const wakeWords = parseDigitalHumanStringArray(
    digitalHuman.wakeWords,
    legacyConfig.wakeWords,
  );
  const interruptWords = parseDigitalHumanStringArray(
    digitalHuman.interruptWords,
    legacyConfig.interruptWords,
  );

  return {
    ...createDefaultDigitalHumanFormState(),
    name: digitalHuman.name,
    description: digitalHuman.description,
    setting: digitalHuman.setting,
    intro: digitalHuman.introduction,
    figure: digitalHuman.avatarId,
    background: digitalHuman.backgroundId,
    voice: digitalHuman.voiceId,
    voiceSpeed: digitalHuman.voiceSpeed || 1,
    voicePitch: digitalHuman.voicePitch || 1,
    knowledgeBases,
    resourceLibraries,
    terminalVersion: digitalHuman.terminalVersion,
    wakeWords,
    wakeSensitivity: digitalHuman.wakeSensitivity || legacyConfig.wakeSensitivity,
    interruptWords,
    interruptSensitivity: digitalHuman.interruptSensitivity || legacyConfig.interruptSensitivity,
    openingWords: parseDigitalHumanStringArray(digitalHuman.greetings),
    waitingWords: parseDigitalHumanStringArray(digitalHuman.waitWords),
    enabled: digitalHuman.status === 1,
  };
};

export const mapDigitalHumanListItem = (
  digitalHuman: DigitalHumanDto,
): DigitalHumanListItem => ({
  id: digitalHuman.id,
  name: digitalHuman.name,
  description: digitalHuman.description,
  avatarId: digitalHuman.avatarId,
  backgroundId: digitalHuman.backgroundId,
  voiceId: digitalHuman.voiceId,
  previewUrl: digitalHuman.previewUrl,
  status: digitalHuman.status,
  interactions: digitalHuman.interactCount,
  userId: digitalHuman.userId,
  isSystem: digitalHuman.userId.trim() === '',
  figureName: '',
  backgroundName: '',
  voiceName: '',
});

export const mapDigitalHumanFigureOption = (
  input: unknown,
): DigitalHumanFigureOption => {
  const record = asRecord(input);

  return {
    id: pickString(record, ['id', 'Id']),
    name: pickString(record, ['name', 'Name']),
    previewUrl: pickString(record, ['previewUrl', 'sourceImageUrl', 'imageUrl']),
    userId: pickString(record, ['userId', 'UserId']),
  };
};

export const mapDigitalHumanBackgroundOption = (
  input: unknown,
): DigitalHumanBackgroundOption => {
  const record = asRecord(input);
  const orientation = pickString(record, ['orientation', 'Orientation']) === 'vertical'
    ? 'vertical'
    : 'horizontal';

  return {
    id: pickString(record, ['id', 'Id']),
    name: pickString(record, ['name', 'Name']),
    previewUrl: pickString(record, ['previewUrl', 'assetUrl', 'imageUrl']),
    userId: pickString(record, ['userId', 'UserId']),
    orientation,
  };
};

export const mapDigitalHumanVoiceOption = (
  input: unknown,
): DigitalHumanVoiceOption => {
  const record = asRecord(input);

  return {
    id: pickString(record, ['id', 'Id']),
    name: pickString(record, ['name', 'Name']),
    userId: pickString(record, ['userId', 'UserId']),
  };
};

export const mapDigitalHumanKnowledgeOption = (
  input: unknown,
  type: 'doc' | 'qa',
): DigitalHumanKnowledgeOption => {
  const record = asRecord(input);

  return {
    id: pickString(record, ['id', 'Id', 'baseEntity.id']),
    name: pickString(record, ['name', 'Name', 'baseEntity.name']),
    type,
    count: pickNumber(
      record,
      type === 'doc' ? ['fileCount', 'FileCount'] : ['qaCount', 'QaCount'],
    ),
    status: pickNumber(record, ['status', 'Status'], DEFAULT_STATUS),
    userId: pickString(record, ['userId', 'UserId', 'baseEntity.userId']),
    updatedAt: pickNumber(
      record,
      ['updateTime', 'updatedAt', 'createTime'],
      0,
    ) || undefined,
  };
};

export const mapDigitalHumanResourceOption = (
  input: unknown,
  type: 'video' | 'doc',
): DigitalHumanResourceOption => {
  const record = asRecord(input);

  return {
    id: pickString(record, ['id', 'Id']),
    name: pickString(record, ['name', 'Name']),
    type,
    fileCount: pickNumber(record, ['fileCount', 'FileCount']),
    status: pickNumber(record, ['status', 'Status'], DEFAULT_STATUS),
    userId: pickString(record, ['userId', 'UserId']),
    updatedAt: pickNumber(
      record,
      ['updateTime', 'updatedAt', 'createTime'],
      0,
    ) || undefined,
  };
};

// 保存与更新共用大部分字段组装逻辑，保证新增/编辑生成同一套请求结构
const buildBaseDigitalHumanPayload = (input: RecordLike): RecordLike => {
  const payload: RecordLike = {
    name: pickString(input, ['name']),
    // 兼容后端可能使用的大写字段名
    Name: pickString(input, ['name']),
    voiceSpeed: pickNumber(input, ['voiceSpeed'], 1),
    voicePitch: pickNumber(input, ['voicePitch'], 1),
    status: normalizeDigitalHumanStatusCode(
      getByPath(input, 'status') ?? getByPath(input, 'enabled'),
    ),
    greetings: JSON.stringify(
      trimDigitalHumanWordList(
        normalizeWordList(getByPath(input, 'openingWords'), DEFAULT_WORD_LIST),
      ),
    ),
    waitWords: JSON.stringify(
      trimDigitalHumanWordList(
        normalizeWordList(getByPath(input, 'waitingWords'), DEFAULT_WORD_LIST),
      ),
    ),
  };

  const description = pickString(input, ['description']);
  if (hasOwn(input, 'description')) {
    payload.description = description;
    payload.Description = description;
  }

  const setting = pickString(input, ['setting']);
  if (hasOwn(input, 'setting')) {
    payload.setting = setting;
    // 兼容后端可能使用的大写字段名
    payload.Setting = setting;
  }

  const introduction = pickString(input, ['intro', 'introduction']);
  if (hasOwn(input, 'intro') || hasOwn(input, 'introduction')) {
    payload.introduction = introduction;
    // 兼容后端可能使用的大写字段名
    payload.Introduction = introduction;
  }

  const avatarId = pickString(input, ['figure', 'avatarId']);
  if (avatarId) {
    payload.avatarId = avatarId;
  }

  const backgroundId = pickString(input, ['background', 'backgroundId']);
  if (backgroundId) {
    payload.backgroundId = backgroundId;
  }

  const voiceId = pickString(input, ['voice', 'voiceId']);
  if (voiceId) {
    payload.voiceId = voiceId;
  }

  const terminalVersion = pickString(input, ['terminalVersion']) === 'pc'
    ? 'pc'
    : DEFAULT_TERMINAL_VERSION;
  // 移动端不提交 PC 端专属词条，避免旧数据污染
  const wakeWords = terminalVersion === 'pc'
    ? trimDigitalHumanWordList(
      normalizeWordList(getByPath(input, 'wakeWords'), DEFAULT_WORD_LIST),
    )
    : [];
  const interruptWords = terminalVersion === 'pc'
    ? trimDigitalHumanWordList(
      normalizeWordList(getByPath(input, 'interruptWords'), DEFAULT_WORD_LIST),
    )
    : [];

  const knowledgeBaseIds = normalizeWordList(getByPath(input, 'knowledgeBases'), []);
  const qaKnowledgeIds = normalizeWordList(getByPath(input, 'qaKnowledgeIds'), []);
  const resourceLibraryIds = normalizeWordList(getByPath(input, 'resourceLibraries'), []);

  payload.knowledgeBaseIds = JSON.stringify(knowledgeBaseIds);
  payload.resourceLibraryIds = JSON.stringify(resourceLibraryIds);
  payload.terminalVersion = terminalVersion;
  payload.wakeWords = JSON.stringify(wakeWords);
  payload.wakeSensitivity = pickNumber(input, ['wakeSensitivity'], 0.5);
  payload.interruptWords = JSON.stringify(interruptWords);
  payload.interruptSensitivity = pickNumber(input, ['interruptSensitivity'], 0.5);
  payload.knowledgeIds = JSON.stringify({
    knowledgeBaseIds,
    knowledgeIds: qaKnowledgeIds,
    resourceLibraryIds,
    terminalVersion,
    wakeWords,
    wakeSensitivity: payload.wakeSensitivity,
    interruptWords,
    interruptSensitivity: payload.interruptSensitivity,
  });

  return payload;
};

// 仅创建时允许透传 userId，用于管理员给指定用户创建数字人
export const toCreateDigitalHumanPayload = (input: RecordLike): RecordLike => {
  const payload = buildBaseDigitalHumanPayload(input);

  if (hasOwn(input, 'userId')) {
    payload.userId = pickString(input, ['userId']);
  }

  return payload;
};

// 更新请求必须携带 id，其余字段与创建保持一致
export const toUpdateDigitalHumanPayload = (input: RecordLike): RecordLike => {
  const payload = buildBaseDigitalHumanPayload(input);
  payload.id = pickString(input, ['id']);
  return payload;
};
