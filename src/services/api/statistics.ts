// @ts-expect-error 本地 JS 请求封装暂未提供独立类型声明
import { get } from '@/api/axios-init.js';
import {
  mapStatisticsModelStatusDto,
  mapStatisticsOverviewDto,
  mapStatisticsResourceDistributionDto,
  mapStatisticsStorageStatusDto,
  mapStatisticsTrendPointList,
} from '@/services/mappers/statistics.mapper';
import type {
  StatisticsModelStatusDto,
  StatisticsOverviewDto,
  StatisticsResourceDistributionDto,
  StatisticsStorageStatusDto,
  StatisticsTrendPointDto,
} from '@/types/statistics.types';

type Params = Record<string, unknown>;

type StatisticsEnvelope<T> = {
  code?: number;
  message?: string;
  result?: T;
  data?: T;
};

const normalizeResult = <T>(
  response: StatisticsEnvelope<unknown>,
  mapper: (input: unknown) => T,
): StatisticsEnvelope<T> => {
  const result = mapper(response?.result ?? response?.data);

  return {
    ...response,
    result,
    data: result,
  };
};

const normalizeTrendResult = (
  response: StatisticsEnvelope<unknown>,
): StatisticsEnvelope<StatisticsTrendPointDto[]> => {
  const result = mapStatisticsTrendPointList(response?.result ?? response?.data);

  return {
    ...response,
    result,
    data: result,
  };
};

export const GetStatisticsOverview = async (params?: Params) =>
  normalizeResult(
    await get('/Statistics/overview', params) as StatisticsEnvelope<unknown>,
    mapStatisticsOverviewDto,
  );

export const GetStatisticsTrend = async (params?: Params) =>
  normalizeTrendResult(
    await get('/Statistics/trend', params) as StatisticsEnvelope<unknown>,
  );

export const GetResourceDistribution = async (params?: Params) =>
  normalizeResult(
    await get('/Statistics/resourceDistribution', params) as StatisticsEnvelope<unknown>,
    mapStatisticsResourceDistributionDto,
  );

export const GetModelStatus = async (params?: Params) =>
  normalizeResult(
    await get('/Statistics/modelStatus', params) as StatisticsEnvelope<unknown>,
    mapStatisticsModelStatusDto,
  );

export const GetStorageStatus = async (params?: Params) =>
  normalizeResult(
    await get('/Statistics/storageStatus', params) as StatisticsEnvelope<unknown>,
    mapStatisticsStorageStatusDto,
  );

export type {
  StatisticsModelStatusDto,
  StatisticsOverviewDto,
  StatisticsResourceDistributionDto,
  StatisticsStorageStatusDto,
  StatisticsTrendPointDto,
};
