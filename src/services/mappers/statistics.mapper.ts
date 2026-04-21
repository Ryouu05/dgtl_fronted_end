import type {
  DashboardModelDetailViewData,
  DashboardModelStatusViewData,
  DashboardOverviewViewData,
  DashboardResourceDistributionViewData,
  DashboardStorageDetailViewData,
  DashboardStorageStatusViewData,
  DashboardTrendPointViewData,
  StatisticsModelDetailDto,
  StatisticsModelRuntimeStatus,
  StatisticsModelStatusDto,
  StatisticsOverviewDto,
  StatisticsResourceDistributionDto,
  StatisticsStorageDetailDto,
  StatisticsStorageStatusDto,
  StatisticsTrendPointDto,
} from '@/types/statistics.types';

type RecordLike = Record<string, unknown>;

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

const pickBoolean = (source: unknown, paths: string[], fallback = false): boolean => {
  const value = pickValue(source, paths);

  if (typeof value === 'boolean') {
    return value;
  }

  if (typeof value === 'number') {
    return value !== 0;
  }

  if (typeof value === 'string') {
    const normalizedValue = value.trim().toLowerCase();

    if (['true', '1', 'yes', 'y', 'enabled'].includes(normalizedValue)) {
      return true;
    }

    if (['false', '0', 'no', 'n', 'disabled'].includes(normalizedValue)) {
      return false;
    }
  }

  return fallback;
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

const clampPercentage = (value: number): number => {
  if (!Number.isFinite(value)) {
    return 0;
  }

  return Math.min(Math.max(value, 0), 100);
};

const resolveModelStatus = (
  value: unknown,
  statusText: string,
): StatisticsModelRuntimeStatus => {
  if (typeof value === 'number') {
    if (value === 1) {
      return 'normal';
    }

    if (value === 2) {
      return 'warning';
    }

    return 'error';
  }

  const normalizedText = `${value ?? ''} ${statusText}`.trim().toLowerCase();

  if (
    normalizedText.includes('normal') ||
    normalizedText.includes('success') ||
    normalizedText.includes('healthy') ||
    normalizedText.includes('正常') ||
    normalizedText.includes('可用')
  ) {
    return 'normal';
  }

  if (
    normalizedText.includes('warning') ||
    normalizedText.includes('warn') ||
    normalizedText.includes('警告') ||
    normalizedText.includes('波动')
  ) {
    return 'warning';
  }

  return 'error';
};

const resolveModelStatusText = (
  status: StatisticsModelRuntimeStatus,
  currentText: string,
): string => {
  if (currentText.trim()) {
    return currentText;
  }

  switch (status) {
    case 'normal':
      return '正常';
    case 'warning':
      return '警告';
    default:
      return '异常';
  }
};

const buildTrendPointsFromSeries = (source: unknown): StatisticsTrendPointDto[] => {
  const labels = pickArray(source, ['labels', 'xAxis', 'dates', 'times']);
  const values = pickArray(source, ['data', 'values', 'series']);
  const maxLength = Math.max(labels.length, values.length);

  return Array.from({ length: maxLength }, (_, index) => {
    const label = labels[index];
    const value = values[index];
    const numericValue = Number(value);

    return {
      date: label === undefined || label === null || label === '' ? String(index + 1) : String(label),
      count: Number.isFinite(numericValue) && numericValue >= 0 ? numericValue : 0,
    };
  });
};

export const createEmptyStatisticsOverviewDto = (): StatisticsOverviewDto => ({
  userCount: 0,
  digitalHumanCount: 0,
  knowledgeCount: 0,
  resourceCount: 0,
  interactCount: 0,
  recentUserCount: 0,
  recentDigitalHumanCount: 0,
  recentKnowledgeCount: 0,
  recentResourceCount: 0,
  recentInteractCount: 0,
});

export const createEmptyStatisticsResourceDistributionDto =
  (): StatisticsResourceDistributionDto => ({
    videoResourceCount: 0,
    docResourceCount: 0,
    avatarResourceCount: 0,
    model3DCount: 0,
  });

export const createEmptyStatisticsModelStatusDto = (): StatisticsModelStatusDto => ({
  monitoredModels: 0,
  successRate: 0,
  totalTokens: 0,
  totalCalls: 0,
  usageAvailable: false,
  modelDetails: [],
});

export const createEmptyStatisticsStorageStatusDto = (): StatisticsStorageStatusDto => ({
  totalSpace: 0,
  usedSpace: 0,
  availableSpace: 0,
  usagePercent: 0,
  storageDetails: [],
});

export const mapStatisticsOverviewDto = (input: unknown): StatisticsOverviewDto => {
  const record = asRecord(input);

  return {
    userCount: pickNumber(record, ['userCount', 'UserCount', 'totalUserCount', 'userTotal', 'userNum']),
    digitalHumanCount: pickNumber(
      record,
      ['digitalHumanCount', 'DigitalHumanCount', 'avatarCount', 'AvatarCount', 'figureCount', 'FigureCount'],
    ),
    knowledgeCount: pickNumber(
      record,
      ['knowledgeCount', 'KnowledgeCount', 'knowledgeBaseCount', 'KnowledgeBaseCount', 'knowledgeTotal'],
    ),
    resourceCount: pickNumber(
      record,
      ['resourceCount', 'ResourceCount', 'resourceTotal', 'totalResources'],
    ),
    interactCount: pickNumber(
      record,
      ['interactCount', 'InteractCount', 'interactionCount', 'InteractionCount', 'totalInteractions', 'messageCount'],
    ),
    recentUserCount: pickNumber(
      record,
      ['recentUserCount', 'RecentUserCount', 'newUserCount', 'NewUserCount'],
    ),
    recentDigitalHumanCount: pickNumber(
      record,
      ['recentDigitalHumanCount', 'RecentDigitalHumanCount', 'newDigitalHumanCount', 'NewDigitalHumanCount'],
    ),
    recentKnowledgeCount: pickNumber(
      record,
      ['recentKnowledgeCount', 'RecentKnowledgeCount', 'newKnowledgeCount', 'NewKnowledgeCount'],
    ),
    recentResourceCount: pickNumber(
      record,
      ['recentResourceCount', 'RecentResourceCount', 'newResourceCount', 'NewResourceCount'],
    ),
    recentInteractCount: pickNumber(
      record,
      ['recentInteractCount', 'RecentInteractCount', 'newInteractCount', 'NewInteractCount'],
    ),
  };
};

export const mapStatisticsTrendPointDto = (input: unknown): StatisticsTrendPointDto => {
  const record = asRecord(input);

  return {
    date: pickString(record, ['date', 'Date', 'time', 'Time', 'label', 'Label', 'period', 'Period']),
    count: pickNumber(record, ['count', 'Count', 'value', 'Value', 'interactCount', 'InteractionCount']),
  };
};

export const mapStatisticsTrendPointList = (input: unknown): StatisticsTrendPointDto[] => {
  const points = pickArray(input).map((item) => mapStatisticsTrendPointDto(item));

  if (points.length > 0) {
    return points.filter((item) => item.date.trim() !== '' || item.count > 0);
  }

  return buildTrendPointsFromSeries(input);
};

export const mapStatisticsResourceDistributionDto = (
  input: unknown,
): StatisticsResourceDistributionDto => {
  const record = asRecord(input);

  return {
    videoResourceCount: pickNumber(
      record,
      ['videoResourceCount', 'VideoResourceCount', 'videoCount', 'VideoCount', 'videoTotal'],
    ),
    docResourceCount: pickNumber(
      record,
      ['docResourceCount', 'DocResourceCount', 'documentCount', 'DocumentCount', 'docCount'],
    ),
    avatarResourceCount: pickNumber(
      record,
      ['avatarResourceCount', 'AvatarResourceCount', 'figureCount', 'FigureCount'],
    ),
    model3DCount: pickNumber(
      record,
      ['model3DCount', 'Model3DCount', 'model3dCount', 'Model3dCount', 'threeDModelCount', 'modelCount'],
    ),
  };
};

export const mapStatisticsModelDetailDto = (input: unknown): StatisticsModelDetailDto => {
  const record = asRecord(input);
  const totalTokens = pickNumber(
    record,
    ['totalTokens', 'TotalTokens', 'tokenCount', 'TokenCount', 'usage.totalTokens'],
  );
  const totalCalls = pickNumber(
    record,
    ['totalCalls', 'TotalCalls', 'callCount', 'CallCount', 'calls'],
  );
  const statusText = pickString(record, ['statusText', 'StatusText', 'statusName', 'StatusName']);
  const status = resolveModelStatus(
    pickValue(record, ['status', 'Status', 'state', 'State', 'statusCode', 'StatusCode']),
    statusText,
  );

  return {
    modelName: pickString(record, ['modelName', 'ModelName', 'name', 'Name', 'model', 'Model'], '未命名模型'),
    status,
    statusText: resolveModelStatusText(status, statusText),
    totalTokens,
    totalCalls,
    usageAvailable: pickBoolean(
      record,
      ['usageAvailable', 'UsageAvailable', 'hasUsage', 'HasUsage'],
      totalTokens > 0,
    ),
    cost: pickNumber(record, ['cost', 'Cost', 'price', 'Price', 'totalCost', 'TotalCost'], 0),
    unit: pickString(record, ['unit', 'Unit', 'usageUnit', 'UsageUnit'], ''),
  };
};

export const mapStatisticsModelStatusDto = (input: unknown): StatisticsModelStatusDto => {
  const record = asRecord(input);
  const modelDetails = pickArray(record, ['modelDetails', 'ModelDetails', 'models', 'Models', 'details', 'Details'])
    .map((item) => mapStatisticsModelDetailDto(item));
  const detailTokenTotal = modelDetails.reduce((sum, item) => sum + item.totalTokens, 0);
  const detailCallTotal = modelDetails.reduce((sum, item) => sum + item.totalCalls, 0);
  const detailCostTotal = modelDetails.reduce((sum, item) => sum + item.cost, 0);
  const totalTokens = pickNumber(
    record,
    ['totalTokens', 'TotalTokens', 'tokenCount', 'TokenCount'],
    detailTokenTotal,
  );
  const totalCalls = pickNumber(
    record,
    ['totalCalls', 'TotalCalls', 'callCount', 'CallCount'],
    detailCallTotal,
  );
  const totalCost = pickNumber(
    record,
    ['totalCost', 'TotalCost', 'totalPrice', 'TotalPrice'],
    detailCostTotal,
  );
  const usageAvailableFallback = modelDetails.some((item) => item.usageAvailable) || totalTokens > 0;

  return {
    monitoredModels: pickNumber(
      record,
      ['monitoredModels', 'MonitoredModels', 'modelCount', 'ModelCount'],
      modelDetails.length,
    ),
    successRate: pickNumber(record, ['successRate', 'SuccessRate', 'availabilityRate', 'AvailabilityRate']),
    totalTokens,
    totalCalls,
    usageAvailable: pickBoolean(
      record,
      ['usageAvailable', 'UsageAvailable', 'hasUsage', 'HasUsage'],
      usageAvailableFallback,
    ),
    totalCost,
    modelDetails,
  };
};

export const mapStatisticsStorageDetailDto = (input: unknown): StatisticsStorageDetailDto => {
  const record = asRecord(input);

  return {
    storageType: pickString(record, ['storageType', 'StorageType', 'type', 'Type', 'name', 'Name'], '未知类型'),
    count: pickNumber(record, ['count', 'Count', 'fileCount', 'FileCount', 'resourceCount', 'ResourceCount']),
    totalSize: pickNumber(record, ['totalSize', 'TotalSize', 'size', 'Size', 'usedSpace', 'UsedSpace']),
  };
};

export const mapStatisticsStorageStatusDto = (input: unknown): StatisticsStorageStatusDto => {
  const record = asRecord(input);
  const storageDetails = pickArray(
    record,
    ['storageDetails', 'StorageDetails', 'details', 'Details', 'items', 'Items'],
  ).map((item) => mapStatisticsStorageDetailDto(item));
  const totalSpace = pickNumber(record, ['totalSpace', 'TotalSpace', 'storageTotal', 'StorageTotal']);
  const usedSpace = pickNumber(record, ['usedSpace', 'UsedSpace', 'storageUsed', 'StorageUsed']);
  const availableSpace = pickNumber(
    record,
    ['availableSpace', 'AvailableSpace', 'freeSpace', 'FreeSpace'],
    Math.max(totalSpace - usedSpace, 0),
  );
  const usagePercent = pickNumber(
    record,
    ['usagePercent', 'UsagePercent', 'usedPercent', 'UsedPercent'],
    totalSpace > 0 ? (usedSpace / totalSpace) * 100 : 0,
  );

  return {
    totalSpace,
    usedSpace,
    availableSpace,
    usagePercent: clampPercentage(usagePercent),
    storageDetails,
  };
};

export const createEmptyDashboardOverviewViewData = (): DashboardOverviewViewData => ({
  userCount: 0,
  digitalHumanCount: 0,
  knowledgeCount: 0,
  resourceCount: 0,
  interactionCount: 0,
  recentUserCount: 0,
  recentDigitalHumanCount: 0,
  recentKnowledgeCount: 0,
  recentResourceCount: 0,
  recentInteractionCount: 0,
});

export const createEmptyDashboardResourceDistributionViewData =
  (): DashboardResourceDistributionViewData => ({
    videoCount: 0,
    documentCount: 0,
    modelCount: 0,
    totalCount: 0,
  });

export const createEmptyDashboardModelStatusViewData =
  (): DashboardModelStatusViewData => ({
    monitoredModels: 0,
    successRate: 0,
    totalTokens: 0,
    totalCalls: 0,
    usageAvailable: false,
    totalCost: 0,
    modelDetails: [],
  });

export const createEmptyDashboardStorageStatusViewData =
  (): DashboardStorageStatusViewData => ({
    totalSpace: 0,
    usedSpace: 0,
    availableSpace: 0,
    usagePercent: 0,
    details: [],
  });

export const mapDashboardOverviewViewData = (
  overview: StatisticsOverviewDto,
): DashboardOverviewViewData => ({
  userCount: overview.userCount,
  digitalHumanCount: overview.digitalHumanCount,
  knowledgeCount: overview.knowledgeCount,
  resourceCount: overview.resourceCount,
  interactionCount: overview.interactCount,
  recentUserCount: overview.recentUserCount,
  recentDigitalHumanCount: overview.recentDigitalHumanCount,
  recentKnowledgeCount: overview.recentKnowledgeCount,
  recentResourceCount: overview.recentResourceCount,
  recentInteractionCount: overview.recentInteractCount,
});

export const mapDashboardTrendViewData = (
  points: StatisticsTrendPointDto[],
): DashboardTrendPointViewData[] => {
  return points.map((item, index) => ({
    label: item.date.trim() || String(index + 1),
    value: item.count,
  }));
};

export const mapDashboardResourceDistributionViewData = (
  distribution: StatisticsResourceDistributionDto,
): DashboardResourceDistributionViewData => {
  const totalCount =
    distribution.videoResourceCount +
    distribution.docResourceCount +
    distribution.avatarResourceCount;

  return {
    videoCount: distribution.videoResourceCount,
    documentCount: distribution.docResourceCount,
    modelCount: distribution.avatarResourceCount,
    totalCount,
  };
};

export const mapDashboardModelDetailViewData = (
  detail: StatisticsModelDetailDto,
): DashboardModelDetailViewData => ({
  name: detail.modelName,
  status: detail.status,
  statusText: detail.statusText,
  totalTokens: detail.totalTokens,
  totalCalls: detail.totalCalls,
  usageAvailable: detail.usageAvailable,
  cost: detail.cost,
  unit: detail.unit,
});

export const mapDashboardModelStatusViewData = (
  modelStatus: StatisticsModelStatusDto,
): DashboardModelStatusViewData => ({
  monitoredModels: modelStatus.monitoredModels,
  successRate: modelStatus.successRate,
  totalTokens: modelStatus.totalTokens,
  totalCalls: modelStatus.totalCalls,
  usageAvailable: modelStatus.usageAvailable,
  totalCost: modelStatus.totalCost,
  modelDetails: modelStatus.modelDetails.map((item) => mapDashboardModelDetailViewData(item)),
});

export const mapDashboardStorageDetailViewData = (
  detail: StatisticsStorageDetailDto,
): DashboardStorageDetailViewData => ({
  label: detail.storageType,
  count: detail.count,
  size: detail.totalSize,
});

export const mapDashboardStorageStatusViewData = (
  storageStatus: StatisticsStorageStatusDto,
): DashboardStorageStatusViewData => ({
  totalSpace: storageStatus.totalSpace,
  usedSpace: storageStatus.usedSpace,
  availableSpace: storageStatus.availableSpace,
  usagePercent: storageStatus.usagePercent,
  details: storageStatus.storageDetails.map((item) => mapDashboardStorageDetailViewData(item)),
});

