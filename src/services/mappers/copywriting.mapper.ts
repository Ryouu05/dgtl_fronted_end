import type {
  AvatarPrompts,
  CopywritingDto,
  CopywritingMutationPayload,
  ScriptManagementData,
  VideoTriggers,
} from '@/types/copywriting.types';

type RecordLike = Record<string, unknown>;

const DEFAULT_RECORD_SCRIPTS = [
  '您好，欢迎使用琥珀AI数字人系统。我是一名智能助手，可以为您提供专业的咨询和服务。如果您有任何问题，请随时告诉我。',
  '人工智能技术正在改变我们的生活。通过深度学习和自然语言处理，我们创造了更加智能、更加人性化的交互体验。',
  '在这春暖花开的季节里，愿您心情愉快，万事如意。让我们一起迎接美好的明天，创造更加精彩的未来。',
  '科技的发展离不开创新与探索。我们始终致力于为用户提供最优质的服务，让科技真正服务于人类的生活。',
  '数字人技术是人工智能与虚拟现实的完美结合。通过语音合成、面部表情模拟等技术，让虚拟角色更加真实生动。',
];

const DEFAULT_AVATAR_PROMPTS: AvatarPrompts = {
  idle: '一个友好的数字人形象，穿着专业商务服装，面带中性表情，以优雅的姿势站立，带有轻微的呼吸动作，高质量3D渲染',
  greeting: '一个友好的数字人形象，挥手打招呼，面带温暖的微笑，穿着专业商务服装，欢迎的手势，流畅的动画，高质量3D渲染',
  explaining: '一个专业的数字人形象，手势配合讲解内容，表情认真专注，穿着专业商务服装，讲解演示动作，高质量3D渲染',
  custom: '一个富有表现力的数字人形象，展示特定动作，动作自然流畅，穿着专业商务服装，自定义动画，高质量3D渲染',
};

const DEFAULT_VIDEO_TRIGGERS: VideoTriggers = {
  idle: '',
  greeting: '你好,你好呀,在吗,您好,打招呼,问候,哈喽',
  explaining: '讲解,介绍,说明,解释',
  custom: '跳个舞,来一段,表演一下',
};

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

const pickString = (source: unknown, paths: string[], fallback = ''): string => {
  for (const path of paths) {
    const value = getByPath(source, path);
    if (value !== undefined && value !== null && value !== '') {
      return String(value);
    }
  }

  return fallback;
};

const pickNumber = (source: unknown, paths: string[], fallback = 0): number => {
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

const parseJson = (value: string): unknown => {
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
};

const toStringArray = (value: unknown, fallback: string[]): string[] => {
  if (Array.isArray(value)) {
    return value.map((item) => (typeof item === 'string' ? item : String(item ?? '')));
  }

  if (typeof value === 'string') {
    return [value];
  }

  return fallback;
};

const toAvatarPrompts = (value: unknown): AvatarPrompts => {
  const record = asRecord(value);

  return {
    idle: typeof record.idle === 'string' ? record.idle : DEFAULT_AVATAR_PROMPTS.idle,
    greeting:
      typeof record.greeting === 'string'
        ? record.greeting
        : DEFAULT_AVATAR_PROMPTS.greeting,
    explaining:
      typeof record.explaining === 'string'
        ? record.explaining
        : DEFAULT_AVATAR_PROMPTS.explaining,
    custom: typeof record.custom === 'string' ? record.custom : DEFAULT_AVATAR_PROMPTS.custom,
  };
};

const toVideoTriggers = (value: unknown): VideoTriggers => {
  const record = asRecord(value);

  return {
    idle: typeof record.idle === 'string' ? record.idle : DEFAULT_VIDEO_TRIGGERS.idle,
    greeting:
      typeof record.greeting === 'string'
        ? record.greeting
        : DEFAULT_VIDEO_TRIGGERS.greeting,
    explaining:
      typeof record.explaining === 'string'
        ? record.explaining
        : DEFAULT_VIDEO_TRIGGERS.explaining,
    custom: typeof record.custom === 'string' ? record.custom : DEFAULT_VIDEO_TRIGGERS.custom,
  };
};

export const createDefaultScriptManagementData = (): ScriptManagementData => ({
  recordScripts: [...DEFAULT_RECORD_SCRIPTS],
  auditionScript: '您好，很高兴为您服务。',
  avatarPrompts: { ...DEFAULT_AVATAR_PROMPTS },
  videoTriggers: { ...DEFAULT_VIDEO_TRIGGERS },
});

export const mapCopywritingDto = (input: unknown): CopywritingDto => {
  const record = asRecord(input);

  return {
    ...record,
    id: pickString(record, ['id', 'Id', 'baseEntity.id']),
    name: pickString(record, ['name', 'Name', 'key', 'Key']),
    module: pickNumber(record, ['module', 'Module'], 0),
    content: pickString(record, ['content', 'Content', 'value', 'Value']),
    sort: pickNumber(record, ['sort', 'Sort'], 0),
  };
};

export const mapScriptManagementData = (
  copywritings: CopywritingDto[],
): ScriptManagementData => {
  const data = createDefaultScriptManagementData();

  copywritings.forEach((item) => {
    const parsedContent = parseJson(item.content);

    switch (item.name) {
      case 'recordScripts':
        data.recordScripts = toStringArray(parsedContent, data.recordScripts);
        break;
      case 'auditionScript':
        data.auditionScript =
          typeof parsedContent === 'string' ? parsedContent : data.auditionScript;
        break;
      case 'avatarPrompts':
        data.avatarPrompts = toAvatarPrompts(parsedContent);
        break;
      case 'videoTriggers':
        data.videoTriggers = toVideoTriggers(parsedContent);
        break;
      default:
        break;
    }
  });

  return data;
};

export const toScriptManagementPayloads = (
  data: ScriptManagementData,
): CopywritingMutationPayload[] => {
  return [
    {
      name: 'recordScripts',
      module: 1,
      content: JSON.stringify(data.recordScripts),
      sort: 1,
    },
    {
      name: 'auditionScript',
      module: 1,
      content: data.auditionScript,
      sort: 2,
    },
    {
      name: 'avatarPrompts',
      module: 2,
      content: JSON.stringify(data.avatarPrompts),
      sort: 3,
    },
    {
      name: 'videoTriggers',
      module: 2,
      content: JSON.stringify(data.videoTriggers),
      sort: 4,
    },
  ];
};
