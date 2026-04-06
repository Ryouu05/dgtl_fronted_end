import type {
  AvatarListItem,
  HomeAvatarOptionDto,
  HomeKnowledgeItemDto,
  HomeOverviewDto,
  HomeOwnedItemDto,
  HomeQuotaUsageDto,
  HomeResourceItemDto,
  HomeTrendPointDto,
  QuotaData,
  StatsData,
  StorageBreakdown,
  TrendData,
} from '@/types/home.types';

type RecordLike = Record<string, unknown>;

const DEFAULT_STORAGE_BREAKDOWN_RATIO: StorageBreakdown = {
  figure: 0.25,
  background: 0.15,
  knowledge: 0.35,
  resource: 0.25,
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
  if (!Number.isFinite(numericValue) || numericValue < 0) {
    return fallback;
  }

  return numericValue;
};

const pickArray = (
  source: unknown,
  candidatePaths = ['records', 'list', 'content', 'data', 'items'],
): unknown[] => {
  if (Array.isArray(source)) {
    return source;
  }

  for (const path of candidatePaths) {
    const value = getByPath(source, path);
    if (Array.isArray(value)) {
      return value;
    }
  }

  return [];
};

const clampNumber = (value: number): number => {
  if (!Number.isFinite(value) || value < 0) {
    return 0;
  }

  return value;
};

const toGb = (valueInMb: number): number => {
  return clampNumber(valueInMb) / 1024;
};

const buildTrendPointsFromSeries = (source: unknown): HomeTrendPointDto[] => {
  const labels = pickArray(source, ['labels', 'xAxis', 'dates', 'times']);
  const values = pickArray(source, ['data', 'values', 'series']);
  const maxLength = Math.max(labels.length, values.length);

  return Array.from({ length: maxLength }, (_, index) => {
    const label = labels[index];
    const value = values[index];
    const numericValue = Number(value);

    return {
      label: label === undefined || label === null || label === '' ? String(index + 1) : String(label),
      value: Number.isFinite(numericValue) && numericValue >= 0 ? numericValue : 0,
    };
  });
};

const sumBy = <T>(items: T[], getValue: (item: T) => number): number => {
  return items.reduce((total, item) => {
    return total + clampNumber(getValue(item));
  }, 0);
};

export const createEmptyHomeOverviewDto = (): HomeOverviewDto => ({
  avatarCount: 0,
  figureCount: 0,
  backgroundCount: 0,
  voiceCount: 0,
  knowledgeCount: 0,
  resourceCount: 0,
  resourceModelCount: 0,
  totalInteractions: 0,
  todayInteractions: 0,
});

export const createEmptyHomeQuotaUsageDto = (): HomeQuotaUsageDto => ({
  storageUsedMb: 0,
  storageTotalMb: 0,
  figureGenerationUsed: 0,
  figureGenerationTotal: 0,
  voiceCloneUsed: 0,
  voiceCloneTotal: 0,
});

export const createEmptyHomeStatsViewData = (): StatsData => ({
  avatarCount: 0,
  figureCount: 0,
  backgroundCount: 0,
  voiceCount: 0,
  knowledgeCount: 0,
  knowledgeDocCount: 0,
  knowledgeQaCount: 0,
  knowledgeDetail: '文档0 · 问答0',
  resourceCount: 0,
  resourceVideoCount: 0,
  resourceDocCount: 0,
  resourceModelCount: 0,
  resourceDetail: '视频0 · 文档0 · 3D0',
  totalInteractions: 0,
  todayInteractions: 0,
});

export const createEmptyHomeTrendViewData = (): TrendData => ({
  labels: [],
  data: [],
});

export const createEmptyHomeQuotaViewData = (): QuotaData => ({
  storage: {
    used: 0,
    total: 0,
    breakdown: {
      figure: 0,
      background: 0,
      knowledge: 0,
      resource: 0,
    },
  },
  figureGeneration: {
    used: 0,
    total: 0,
  },
  voiceCloning: {
    used: 0,
    total: 0,
  },
});

export const isUserOwnedHomeItem = (
  item: Pick<HomeAvatarOptionDto, 'userId'> | Pick<HomeOwnedItemDto, 'userId'> | Pick<HomeKnowledgeItemDto, 'userId'> | Pick<HomeResourceItemDto, 'userId'>,
): boolean => {
  return item.userId.trim() !== '';
};

export const mapHomeOverviewDto = (input: unknown): HomeOverviewDto => {
  const record = asRecord(input);

  return {
    avatarCount: pickNumber(
      record,
      ['avatarCount', 'AvatarCount', 'digitalHumanCount', 'DigitalHumanCount'],
    ),
    figureCount: pickNumber(
      record,
      ['figureCount', 'FigureCount', 'imagePersonaCount', 'ImagePersonaCount'],
    ),
    backgroundCount: pickNumber(record, ['backgroundCount', 'BackgroundCount']),
    voiceCount: pickNumber(record, ['voiceCount', 'VoiceCount']),
    knowledgeCount: pickNumber(
      record,
      ['knowledgeCount', 'KnowledgeCount', 'knowledgeBaseCount', 'KnowledgeBaseCount'],
    ),
    resourceCount: pickNumber(
      record,
      ['resourceCount', 'ResourceCount', 'resourceLibraryCount', 'ResourceLibraryCount'],
    ),
    resourceModelCount: pickNumber(
      record,
      ['resourceModelCount', 'ResourceModelCount', 'model3DCount', 'Model3DCount', 'model3dCount', 'Model3dCount'],
    ),
    totalInteractions: pickNumber(
      record,
      ['totalInteractions', 'TotalInteractions', 'interactionCount', 'InteractionCount', 'interactCount', 'InteractCount'],
    ),
    todayInteractions: pickNumber(
      record,
      ['todayInteractions', 'TodayInteractions', 'todayInteractionCount', 'TodayInteractionCount', 'todayInteractCount', 'TodayInteractCount'],
    ),
  };
};

export const mapHomeAvatarOptionDto = (input: unknown): HomeAvatarOptionDto => {
  const record = asRecord(input);

  return {
    id: pickString(record, ['id', 'Id', 'digitalHumanId', 'DigitalHumanId']),
    name: pickString(record, ['name', 'Name', 'title', 'Title']),
    userId: pickString(record, ['userId', 'UserId', 'ownerId', 'OwnerId']),
  };
};

export const mapHomeOwnedItemDto = (input: unknown): HomeOwnedItemDto => {
  const record = asRecord(input);

  return {
    id: pickString(record, ['id', 'Id']),
    name: pickString(record, ['name', 'Name', 'title', 'Title']),
    userId: pickString(record, ['userId', 'UserId', 'ownerId', 'OwnerId']),
  };
};

export const mapHomeKnowledgeItemDto = (
  input: unknown,
  type: 'doc' | 'qa',
): HomeKnowledgeItemDto => {
  const record = asRecord(input);

  return {
    id: pickString(record, ['id', 'Id', 'kbId', 'KbId']),
    name: pickString(record, ['name', 'Name', 'title', 'Title']),
    userId: pickString(record, ['userId', 'UserId', 'ownerId', 'OwnerId']),
    type,
    contentCount: pickNumber(
      record,
      type === 'doc'
        ? ['fileCount', 'FileCount', 'docCount', 'DocCount']
        : ['qaCount', 'QACount', 'questionCount', 'QuestionCount'],
    ),
  };
};

export const mapHomeResourceItemDto = (
  input: unknown,
  type: 'video' | 'doc',
): HomeResourceItemDto => {
  const record = asRecord(input);

  return {
    id: pickString(record, ['id', 'Id', 'libraryId', 'LibraryId']),
    name: pickString(record, ['name', 'Name', 'title', 'Title']),
    userId: pickString(record, ['userId', 'UserId', 'ownerId', 'OwnerId']),
    type,
    fileCount: pickNumber(record, ['fileCount', 'FileCount', 'contentCount', 'ContentCount']),
  };
};

export const mapHomeTrendPointList = (input: unknown): HomeTrendPointDto[] => {
  const points = pickArray(input).map((item) => {
    const point = asRecord(item);

    return {
      label: pickString(point, ['label', 'Label', 'date', 'Date', 'time', 'Time']),
      value: pickNumber(point, ['value', 'Value', 'count', 'Count']),
    };
  }).filter((item) => item.label.trim() !== '');

  if (points.length > 0) {
    return points;
  }

  return buildTrendPointsFromSeries(input);
};

export const mapHomeTrendViewData = (points: HomeTrendPointDto[]): TrendData => {
  if (!points.length) {
    return createEmptyHomeTrendViewData();
  }

  return {
    labels: points.map((item) => item.label),
    data: points.map((item) => clampNumber(item.value)),
  };
};

export const mapHomeQuotaUsageDto = (input: unknown): HomeQuotaUsageDto => {
  const record = asRecord(input);

  return {
    storageUsedMb: pickNumber(record, ['storageUsed', 'StorageUsed', 'usedStorage', 'UsedStorage']),
    storageTotalMb: pickNumber(record, ['storageTotal', 'StorageTotal', 'totalStorage', 'TotalStorage']),
    figureGenerationUsed: pickNumber(
      record,
      ['figureGenerationUsed', 'FigureGenerationUsed', 'videoGenerationUsed', 'VideoGenerationUsed'],
    ),
    figureGenerationTotal: pickNumber(
      record,
      ['figureGenerationTotal', 'FigureGenerationTotal', 'videoGenerationTotal', 'VideoGenerationTotal'],
    ),
    voiceCloneUsed: pickNumber(record, ['voiceCloneUsed', 'VoiceCloneUsed']),
    voiceCloneTotal: pickNumber(record, ['voiceCloneTotal', 'VoiceCloneTotal']),
  };
};

export const mapHomeAvatarListItem = (avatar: HomeAvatarOptionDto): AvatarListItem => {
  return {
    id: avatar.id,
    name: avatar.name || '未命名数字人',
  };
};

export const mapHomeStatsViewData = (params: {
  overview: HomeOverviewDto;
  avatars: HomeAvatarOptionDto[];
  figures: HomeOwnedItemDto[];
  backgrounds: HomeOwnedItemDto[];
  voices: HomeOwnedItemDto[];
  knowledges: HomeKnowledgeItemDto[];
  resources: HomeResourceItemDto[];
}): StatsData => {
  const knowledgeDocCount = sumBy(
    params.knowledges.filter((item) => item.type === 'doc'),
    (item) => item.contentCount,
  );
  const knowledgeQaCount = sumBy(
    params.knowledges.filter((item) => item.type === 'qa'),
    (item) => item.contentCount,
  );
  const knowledgeCount = knowledgeDocCount + knowledgeQaCount;
  const resourceVideoCount = sumBy(
    params.resources.filter((item) => item.type === 'video'),
    (item) => item.fileCount,
  );
  const resourceDocCount = sumBy(
    params.resources.filter((item) => item.type === 'doc'),
    (item) => item.fileCount,
  );
  const resourceModelCount = params.overview.resourceModelCount;
  const resourceCount = resourceVideoCount + resourceDocCount + resourceModelCount;

  return {
    avatarCount: params.avatars.length || params.overview.avatarCount,
    figureCount: params.figures.length || params.overview.figureCount,
    backgroundCount: params.backgrounds.length || params.overview.backgroundCount,
    voiceCount: params.voices.length || params.overview.voiceCount,
    knowledgeCount: knowledgeCount || params.overview.knowledgeCount,
    knowledgeDocCount,
    knowledgeQaCount,
    knowledgeDetail: `文档${knowledgeDocCount} · 问答${knowledgeQaCount}`,
    resourceCount: resourceCount || params.overview.resourceCount,
    resourceVideoCount,
    resourceDocCount,
    resourceModelCount,
    resourceDetail: `视频${resourceVideoCount} · 文档${resourceDocCount} · 3D${resourceModelCount}`,
    totalInteractions: params.overview.totalInteractions,
    todayInteractions: params.overview.todayInteractions,
  };
};

export const mapHomeQuotaViewData = (
  quotaUsage: HomeQuotaUsageDto,
  statsData: StatsData,
): QuotaData => {
  const used = toGb(quotaUsage.storageUsedMb);
  const total = toGb(quotaUsage.storageTotalMb);
  const baseCount =
    statsData.figureCount +
    statsData.backgroundCount +
    statsData.knowledgeCount +
    statsData.resourceCount;

  const breakdown = baseCount > 0
    ? {
        figure: used * (statsData.figureCount / baseCount),
        background: used * (statsData.backgroundCount / baseCount),
        knowledge: used * (statsData.knowledgeCount / baseCount),
        resource: used * (statsData.resourceCount / baseCount),
      }
    : {
        figure: used * DEFAULT_STORAGE_BREAKDOWN_RATIO.figure,
        background: used * DEFAULT_STORAGE_BREAKDOWN_RATIO.background,
        knowledge: used * DEFAULT_STORAGE_BREAKDOWN_RATIO.knowledge,
        resource: used * DEFAULT_STORAGE_BREAKDOWN_RATIO.resource,
      };

  return {
    storage: {
      used,
      total,
      breakdown,
    },
    figureGeneration: {
      used: clampNumber(quotaUsage.figureGenerationUsed),
      total: clampNumber(quotaUsage.figureGenerationTotal),
    },
    voiceCloning: {
      used: clampNumber(quotaUsage.voiceCloneUsed),
      total: clampNumber(quotaUsage.voiceCloneTotal),
    },
  };
};

export const formatHomeNumber = (value: number): string => {
  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(1)}M`;
  }

  if (value >= 1_000) {
    return `${(value / 1_000).toFixed(1)}K`;
  }

  return String(clampNumber(value));
};

export const formatHomeTime = (date: Date): string => {
  const hours = date.getHours().toString().padStart(2, '0');
  const minutes = date.getMinutes().toString().padStart(2, '0');
  const seconds = date.getSeconds().toString().padStart(2, '0');

  return `${hours}:${minutes}:${seconds}`;
};

export const calculateHomePercentage = (used: number, total: number): number => {
  if (!Number.isFinite(total) || total <= 0) {
    return 0;
  }

  return Math.min(Math.max(Math.round((clampNumber(used) / total) * 100), 0), 100);
};
