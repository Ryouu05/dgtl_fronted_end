// @ts-expect-error 本地 JS 请求封装暂未提供独立类型声明
import { get } from '@/api/axios-init.js';
import { GetBackgroundList } from '@/services/api/background';
import { GetDigitalHumanList } from '@/services/api/digitalHuman';
import { GetFigureList } from '@/services/api/figure';
import { GetKBKnowledgeBaseList, GetQAKnowledgeList } from '@/services/api/knowledge';
import { GetResourceLibraryList } from '@/services/api/resourceLibrary';
import { GetVoiceList } from '@/services/api/voice';
import {
  mapHomeAvatarOptionDto,
  mapHomeKnowledgeItemDto,
  mapHomeOverviewDto,
  mapHomeOwnedItemDto,
  mapHomeQuotaUsageDto,
  mapHomeResourceItemDto,
  mapHomeTrendPointList,
} from '@/services/mappers/home.mapper';
import { LibrarySource, LibraryType } from '@/types/resourceLibrary';
import type {
  HomeAvatarOptionDto,
  HomeKnowledgeItemDto,
  HomeOwnedItemDto,
  HomeResourceItemDto,
  HomeTrendPointDto,
  HomeTrendQuery,
} from '@/types/home.types';

type Params = Record<string, unknown>;

type HomeEnvelope<T> = {
  code?: number;
  message?: string;
  result?: T;
  data?: T;
};

const HOME_LIST_PARAMS = {
  page: 1,
  pageSize: 1000,
};

const normalizeResult = <T>(
  response: HomeEnvelope<unknown>,
  mapper: (input: unknown) => T,
): HomeEnvelope<T> => {
  const result = mapper(response?.result ?? response?.data);

  return {
    ...response,
    result,
    data: result,
  };
};

const buildTrendParams = (query: HomeTrendQuery): Params => {
  const params: Params = {
    timeType: query.timeType,
  };

  const avatarId = query.avatarId?.trim();
  if (avatarId && avatarId !== 'all') {
    params.avatarId = avatarId;
    params.digitalHumanId = avatarId;
  }

  const startDate = query.startDate?.trim();
  if (startDate) {
    params.start = startDate;
  }

  const endDate = query.endDate?.trim();
  if (endDate) {
    params.end = endDate;
  }

  return params;
};

export const GetHomeOverview = async (params?: Params) =>
  normalizeResult(
    await get('/Statistics/userOverview', params) as HomeEnvelope<unknown>,
    mapHomeOverviewDto,
  );

export const GetHomeTrend = async (query: HomeTrendQuery) =>
  normalizeResult(
    await get('/Statistics/trend', buildTrendParams(query)) as HomeEnvelope<unknown>,
    mapHomeTrendPointList,
  ) as HomeEnvelope<HomeTrendPointDto[]>;

export const GetHomeQuotaUsage = async (params?: Params) =>
  normalizeResult(
    await get('/Quota/usage', params) as HomeEnvelope<unknown>,
    mapHomeQuotaUsageDto,
  );

export const GetHomeAvatarOptions = async (): Promise<HomeAvatarOptionDto[]> => {
  const response = await GetDigitalHumanList({ ...HOME_LIST_PARAMS, tab: 'user' });
  return (response?.result?.records ?? []).map(mapHomeAvatarOptionDto);
};

export const GetHomeFigures = async (): Promise<HomeOwnedItemDto[]> => {
  const response = await GetFigureList({ ...HOME_LIST_PARAMS, tab: 'user' });
  return (response?.result?.records ?? []).map(mapHomeOwnedItemDto);
};

export const GetHomeBackgrounds = async (): Promise<HomeOwnedItemDto[]> => {
  const response = await GetBackgroundList({ ...HOME_LIST_PARAMS, tab: 'mine' });
  return (response?.result?.records ?? []).map(mapHomeOwnedItemDto);
};

export const GetHomeVoices = async (): Promise<HomeOwnedItemDto[]> => {
  const response = await GetVoiceList({ ...HOME_LIST_PARAMS, tab: 'user' });
  return (response?.result?.records ?? []).map(mapHomeOwnedItemDto);
};

export const GetHomeKnowledges = async (): Promise<HomeKnowledgeItemDto[]> => {
  const [docResponse, qaResponse] = await Promise.all([
    GetKBKnowledgeBaseList(HOME_LIST_PARAMS),
    GetQAKnowledgeList(HOME_LIST_PARAMS),
  ]);

  return [
    ...(docResponse?.result?.records ?? []).map((item) => mapHomeKnowledgeItemDto(item, 'doc')),
    ...(qaResponse?.result?.records ?? []).map((item) => mapHomeKnowledgeItemDto(item, 'qa')),
  ];
};

export const GetHomeResources = async (): Promise<HomeResourceItemDto[]> => {
  const [videoResponse, docResponse] = await Promise.all([
    GetResourceLibraryList(
      { ...HOME_LIST_PARAMS, source: LibrarySource.USER },
      LibraryType.VIDEO,
    ),
    GetResourceLibraryList(
      { ...HOME_LIST_PARAMS, source: LibrarySource.USER },
      LibraryType.DOC,
    ),
  ]);

  return [
    ...(videoResponse?.result?.records ?? []).map((item) => mapHomeResourceItemDto(item, 'video')),
    ...(docResponse?.result?.records ?? []).map((item) => mapHomeResourceItemDto(item, 'doc')),
  ];
};
