import type {
  AIAssistantAvatarOption,
  AIAssistantConfigState,
  AIAssistantDto,
  AIAssistantKnowledgeBaseFile,
  AIAssistantKnowledgeBaseOption,
  AIAssistantPresetQuestionDto,
  AIAssistantPresetQuestionItem,
  AIAssistantVoiceOption,
  SaveAIAssistantPayload,
  UpdateAIAssistantPayload,
} from '@/types/aiAssistant.types';
import type {
  DocKnowledgeDto,
  DocKnowledgeFileDto,
  QaKnowledgeDto,
  QaKnowledgeItemDto,
} from '@/types/knowledge.types';
import type { VoiceDto } from '@/types/voice.types';
import type { FigureDto } from '@/types/figure.types';

type RecordLike = Record<string, unknown>;

const DEFAULT_GREETING = '您好！欢迎来到我们的智能客服系统。';

const DEFAULT_PRESET_QAS: AIAssistantPresetQuestionItem[] = [
  {
    id: '1',
    question: '如何使用数字人系统？',
    answer: '您可以创建数字人、配置形象和声音，然后通过对话或预设问答与用户互动。',
  },
  {
    id: '2',
    question: '如何创建新的数字人？',
    answer: '进入形象管理页面，上传形象图片，配置声音参数，即可快速创建数字人。',
  },
];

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

const pickString = (source: unknown, paths: string[], fallback = ''): string => {
  const value = pickValue(source, paths);
  if (value === undefined) {
    return fallback;
  }

  return String(value);
};

const pickNumber = (source: unknown, paths: string[], fallback = 0): number => {
  const value = pickValue(source, paths);
  if (value === undefined) {
    return fallback;
  }

  const numericValue = Number(value);
  return Number.isFinite(numericValue) ? numericValue : fallback;
};

const parseJson = (value: string): unknown => {
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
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

const toUnknownArray = (value: unknown): unknown[] => {
  if (Array.isArray(value)) {
    return value;
  }

  if (typeof value === 'string') {
    const trimmedValue = value.trim();
    if (!trimmedValue) {
      return [];
    }

    const parsedValue = parseJson(trimmedValue);
    if (Array.isArray(parsedValue)) {
      return parsedValue;
    }

    return trimmedValue
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
  }

  return [];
};

const dedupeStrings = (items: string[]): string[] => {
  return Array.from(new Set(items.map((item) => item.trim()).filter(Boolean)));
};

const toOptionalStringArray = (value: unknown): string[] | null => {
  if (value === undefined || value === null) {
    return null;
  }

  if (Array.isArray(value)) {
    return value.map((item) => (item === undefined || item === null ? '' : String(item)));
  }

  if (typeof value === 'string') {
    const trimmedValue = value.trim();
    if (!trimmedValue) {
      return [];
    }

    const parsedValue = parseJson(trimmedValue);
    if (Array.isArray(parsedValue)) {
      return parsedValue.map((item) => (item === undefined || item === null ? '' : String(item)));
    }

    return trimmedValue.split(',').map((item) => item.trim());
  }

  return [];
};

const toIdArray = (value: unknown): string[] => {
  return dedupeStrings(toOptionalStringArray(value) ?? []);
};

const toGreetingArray = (value: unknown, fallback: string[]): string[] => {
  const items = toOptionalStringArray(value);
  return items === null ? [...fallback] : items;
};

const pickOwnedString = (
  source: RecordLike,
  keys: string[],
  fallback = '',
): string => {
  for (const key of keys) {
    if (hasOwn(source, key)) {
      const value = source[key];
      return value === undefined || value === null ? fallback : String(value);
    }
  }

  return fallback;
};

const toPresetQuestions = (value: unknown): AIAssistantPresetQuestionDto[] => {
  return toUnknownArray(value).map((item) => {
    if (typeof item === 'string') {
      return {
        question: item,
        answer: '',
      };
    }

    const record = asRecord(item);
    return {
      question: pickString(record, ['question', 'Question']),
      answer: pickString(record, ['answer', 'Answer']),
    };
  });
};

export const createDefaultAIAssistantConfigState = (): AIAssistantConfigState => ({
  id: '',
  aiName: 'AI助手',
  systemPrompt: '',
  greetings: [DEFAULT_GREETING],
  avatarId: '',
  voiceId: '',
  knowledgeBaseIds: [],
  excludedFileIds: [],
  maxTokens: 2000,
  temperature: 0.7,
});

export const createDefaultAIAssistantPresetQAs = (): AIAssistantPresetQuestionItem[] => {
  return DEFAULT_PRESET_QAS.map((item) => ({ ...item }));
};

export const mapAIAssistantDto = (input: unknown): AIAssistantDto => {
  const record = asRecord(input);

  return {
    ...record,
    id: pickString(record, ['id', 'Id', 'baseEntity.id']),
    name: pickString(record, ['name', 'Name', 'assistantName', 'AssistantName'], 'AI助手'),
    systemPrompt: pickString(
      record,
      ['systemPrompt', 'SystemPrompt', 'system_prompt', 'prompt', 'Prompt'],
    ),
    greetings: toGreetingArray(
      pickValue(record, ['greetings', 'Greetings']),
      [DEFAULT_GREETING],
    ),
    avatarId: pickString(record, ['avatarId', 'AvatarId']),
    voiceId: pickString(record, ['voiceId', 'VoiceId']),
    knowledgeIds: toIdArray(
      pickValue(record, ['knowledgeIds', 'KnowledgeIds', 'knowledgeBaseIds', 'KnowledgeBaseIds']),
    ),
    excludedFileIds: toIdArray(
      pickValue(record, ['excludedFileIds', 'ExcludedFileIds']),
    ),
    maxTokens: pickNumber(record, ['maxTokens', 'MaxTokens'], 2000),
    temperature: pickNumber(record, ['temperature', 'Temperature'], 0.7),
    presetQuestions: toPresetQuestions(
      pickValue(record, ['presetQuestions', 'PresetQuestions']),
    ),
    createTime: toTimestamp(
      pickValue(record, ['createTime', 'CreateTime', 'createAt', 'CreateAt']),
    ),
    updateTime: toTimestamp(
      pickValue(record, ['updateTime', 'UpdateTime', 'updateAt', 'UpdateAt']),
    ),
    isPublic: Boolean(pickValue(record, ['isPublic', 'IsPublic'])),
    status: pickNumber(record, ['status', 'Status'], 1),
  };
};

export const isVisibleAIAssistant = (assistant: AIAssistantDto): boolean => {
  return assistant.id.trim() !== '' || assistant.name.trim() !== '';
};

export const mapAIAssistantConfigState = (
  assistant: AIAssistantDto,
): AIAssistantConfigState => ({
  id: assistant.id,
  aiName: assistant.name || 'AI助手',
  systemPrompt: assistant.systemPrompt,
  greetings: assistant.greetings.length > 0 ? [...assistant.greetings] : [DEFAULT_GREETING],
  avatarId: assistant.avatarId,
  voiceId: assistant.voiceId,
  knowledgeBaseIds: [...assistant.knowledgeIds],
  excludedFileIds: [...assistant.excludedFileIds],
  maxTokens: assistant.maxTokens,
  temperature: assistant.temperature,
});

export const mapAIAssistantPresetQuestionItems = (
  items: AIAssistantPresetQuestionDto[],
): AIAssistantPresetQuestionItem[] => {
  return items.map((item, index) => ({
    id: `${index + 1}`,
    question: item.question,
    answer: item.answer,
  }));
};

export const mapAIAssistantKnowledgeBaseOption = (
  knowledge: DocKnowledgeDto | QaKnowledgeDto,
): AIAssistantKnowledgeBaseOption => ({
  id: knowledge.id,
  name: knowledge.name || '未命名知识库',
  type: 'qaCount' in knowledge ? 'qa' : 'doc',
  status: knowledge.status === 1 ? 'enabled' : 'disabled',
});

export const mapAIAssistantKnowledgeBaseFile = (
  file: DocKnowledgeFileDto,
  kbId: string,
): AIAssistantKnowledgeBaseFile => ({
  id: file.id,
  fileName: file.name || '未知文件',
  fileSize: file.fileSize,
  status: file.status,
  createTime: file.uploadTime,
  kbId,
});

export const mapAIAssistantQAKnowledgeItemFile = (
  item: QaKnowledgeItemDto,
  kbId: string,
): AIAssistantKnowledgeBaseFile => ({
  id: item.id,
  fileName: item.question || '未知问答',
  fileSize: 0,
  status: 'completed',
  createTime: 0,
  kbId,
});

export const mapAIAssistantVoiceOption = (
  voice: VoiceDto,
): AIAssistantVoiceOption => ({
  id: voice.id,
  name: voice.name || '未命名声音',
  status: voice.status,
});

export const mapAIAssistantAvatarOption = (
  figure: FigureDto,
): AIAssistantAvatarOption => ({
  id: figure.id,
  name: figure.name || '未命名形象',
  status: figure.status,
});

export const toSaveAIAssistantPayload = (
  input: AIAssistantConfigState & { presetQuestions: AIAssistantPresetQuestionDto[] },
): SaveAIAssistantPayload => {
  const record = asRecord(input);

  return {
    name: pickOwnedString(record, ['aiName', 'name']),
    systemPrompt: pickOwnedString(record, ['systemPrompt']),
    greetings: toGreetingArray(
      pickValue(record, ['greetings']),
      [DEFAULT_GREETING],
    ),
    avatarId: pickOwnedString(record, ['avatarId']),
    voiceId: pickOwnedString(record, ['voiceId']),
    knowledgeIds: toIdArray(pickValue(record, ['knowledgeBaseIds', 'knowledgeIds'])),
    excludedFileIds: toIdArray(pickValue(record, ['excludedFileIds'])),
    maxTokens: hasOwn(record, 'maxTokens') ? Number(record.maxTokens) : 2000,
    temperature: hasOwn(record, 'temperature') ? Number(record.temperature) : 0.7,
    presetQuestions: toPresetQuestions(pickValue(record, ['presetQuestions'])),
  };
};

export const toUpdateAIAssistantPayload = (
  input: UpdateAIAssistantPayload | (AIAssistantConfigState & {
    presetQuestions: AIAssistantPresetQuestionDto[];
  }),
): UpdateAIAssistantPayload => {
  const record = asRecord(input);

  return {
    id: pickString(record, ['id']),
    ...toSaveAIAssistantPayload({
      ...createDefaultAIAssistantConfigState(),
      ...record,
      presetQuestions: hasOwn(record, 'presetQuestions')
        ? toPresetQuestions(record.presetQuestions)
        : [],
    }),
  };
};
