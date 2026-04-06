import {
  GetHomeAvatarOptions,
  GetHomeBackgrounds,
  GetHomeFigures,
  GetHomeKnowledges,
  GetHomeOverview,
  GetHomeQuotaUsage,
  GetHomeResources,
  GetHomeTrend,
  GetHomeVoices,
} from '@/services/api/home';
import {
  calculateHomePercentage,
  createEmptyHomeQuotaUsageDto,
  createEmptyHomeQuotaViewData,
  createEmptyHomeStatsViewData,
  createEmptyHomeTrendViewData,
  createEmptyHomeOverviewDto,
  formatHomeNumber,
  formatHomeTime,
  isUserOwnedHomeItem,
  mapHomeAvatarListItem,
  mapHomeQuotaViewData,
  mapHomeStatsViewData,
  mapHomeTrendViewData,
} from '@/services/mappers/home.mapper';
import type {
  HomeAvatarOptionDto,
  HomeBaseViewData,
  HomeKnowledgeItemDto,
  HomeOwnedItemDto,
  HomeResourceItemDto,
  HomeTrendQuery,
  QuotaData,
  StatsData,
  TrendData,
} from '@/types/home.types';

const homeRequestCache = new Map<string, Promise<unknown>>();

const readSettledValue = <T>(result: PromiseSettledResult<T>, fallback: T): T => {
  return result.status === 'fulfilled' ? result.value : fallback;
};

const withInFlightRequest = <T>(key: string, loader: () => Promise<T>): Promise<T> => {
  const currentRequest = homeRequestCache.get(key) as Promise<T> | undefined;

  if (currentRequest) {
    return currentRequest;
  }

  const nextRequest = loader().finally(() => {
    if (homeRequestCache.get(key) === nextRequest) {
      homeRequestCache.delete(key);
    }
  });

  homeRequestCache.set(key, nextRequest);
  return nextRequest;
};

const buildTrendRequestKey = (query: HomeTrendQuery): string => {
  return [
    'home-trend',
    query.timeType,
    query.avatarId?.trim() || '',
    query.startDate?.trim() || '',
    query.endDate?.trim() || '',
  ].join(':');
};

const filterUserOwnedItems = <T extends { userId: string }>(items: T[]): T[] => {
  return items.filter(isUserOwnedHomeItem);
};

const buildHomeStatsData = (params: {
  overview: Awaited<ReturnType<typeof createEmptyHomeOverviewDto>>;
  avatars: HomeAvatarOptionDto[];
  figures: HomeOwnedItemDto[];
  backgrounds: HomeOwnedItemDto[];
  voices: HomeOwnedItemDto[];
  knowledges: HomeKnowledgeItemDto[];
  resources: HomeResourceItemDto[];
}): StatsData => {
  return mapHomeStatsViewData({
    overview: params.overview,
    avatars: filterUserOwnedItems(params.avatars),
    figures: filterUserOwnedItems(params.figures),
    backgrounds: filterUserOwnedItems(params.backgrounds),
    voices: filterUserOwnedItems(params.voices),
    knowledges: filterUserOwnedItems(params.knowledges),
    resources: filterUserOwnedItems(params.resources),
  });
};

const buildHomeQuotaData = (
  quotaData: Awaited<ReturnType<typeof createEmptyHomeQuotaUsageDto>>,
  statsData: StatsData,
): QuotaData => {
  return mapHomeQuotaViewData(quotaData, statsData);
};

export {
  calculateHomePercentage,
  createEmptyHomeQuotaViewData,
  createEmptyHomeStatsViewData,
  createEmptyHomeTrendViewData,
  formatHomeNumber,
  formatHomeTime,
};

export const fetchHomeBaseViewData = async (): Promise<HomeBaseViewData> => {
  return withInFlightRequest('home-base', async () => {
    const results = await Promise.allSettled([
      GetHomeOverview(),
      GetHomeAvatarOptions(),
      GetHomeFigures(),
      GetHomeBackgrounds(),
      GetHomeVoices(),
      GetHomeKnowledges(),
      GetHomeResources(),
      GetHomeQuotaUsage(),
    ]);

    const overview = readSettledValue(
      results[0],
      { result: createEmptyHomeOverviewDto() },
    ).result ?? createEmptyHomeOverviewDto();
    const avatars = readSettledValue(results[1], []);
    const figures = readSettledValue(results[2], []);
    const backgrounds = readSettledValue(results[3], []);
    const voices = readSettledValue(results[4], []);
    const knowledges = readSettledValue(results[5], []);
    const resources = readSettledValue(results[6], []);
    const quotaUsage = readSettledValue(
      results[7],
      { result: createEmptyHomeQuotaUsageDto() },
    ).result ?? createEmptyHomeQuotaUsageDto();

    const statsData = buildHomeStatsData({
      overview,
      avatars,
      figures,
      backgrounds,
      voices,
      knowledges,
      resources,
    });

    return {
      statsData: statsData.avatarCount
        || statsData.figureCount
        || statsData.backgroundCount
        || statsData.voiceCount
        || statsData.knowledgeCount
        || statsData.resourceCount
        || statsData.totalInteractions
        ? statsData
        : createEmptyHomeStatsViewData(),
      avatarList: filterUserOwnedItems(avatars).map(mapHomeAvatarListItem),
      quotaData: buildHomeQuotaData(quotaUsage, statsData),
    };
  });
};

export const fetchHomeTrendViewData = async (
  query: HomeTrendQuery,
): Promise<TrendData> => {
  return withInFlightRequest(buildTrendRequestKey(query), async () => {
    const response = await GetHomeTrend(query);
    const trendData = mapHomeTrendViewData(response?.result ?? []);

    return trendData.labels.length || trendData.data.length
      ? trendData
      : createEmptyHomeTrendViewData();
  });
};
