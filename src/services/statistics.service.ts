import {
  GetModelStatus,
  GetResourceDistribution,
  GetStatisticsOverview,
  GetStatisticsTrend,
  GetStorageStatus,
} from '@/services/api/statistics';
import {
  createEmptyDashboardModelStatusViewData,
  createEmptyDashboardOverviewViewData,
  createEmptyDashboardResourceDistributionViewData,
  createEmptyDashboardStorageStatusViewData,
  createEmptyStatisticsModelStatusDto,
  createEmptyStatisticsOverviewDto,
  createEmptyStatisticsResourceDistributionDto,
  createEmptyStatisticsStorageStatusDto,
  mapDashboardModelStatusViewData,
  mapDashboardOverviewViewData,
  mapDashboardResourceDistributionViewData,
  mapDashboardStorageStatusViewData,
  mapDashboardTrendViewData,
} from '@/services/mappers/statistics.mapper';
import type {
  DashboardModelStatusViewData,
  DashboardOverviewViewData,
  DashboardResourceDistributionViewData,
  DashboardStorageStatusViewData,
  DashboardTrendPointViewData,
  DashboardTrendQuery,
} from '@/types/statistics.types';

// 复用进行中的同参请求，避免 StrictMode 和并发刷新导致同接口重复发起。
const statisticsRequestCache = new Map<string, Promise<unknown>>();

const buildTrendParams = (query: DashboardTrendQuery): Record<string, string> => {
  const params: Record<string, string> = {
    timeType: query.timeType,
  };

  const digitalHumanId = query.digitalHumanId?.trim();
  if (digitalHumanId && digitalHumanId !== 'all') {
    params.digitalHumanId = digitalHumanId;
  }

  const startDate = query.startDate?.trim();
  const endDate = query.endDate?.trim();

  if (startDate) {
    params.start = startDate;
  }

  if (endDate) {
    params.end = endDate;
  }

  return params;
};

const withInFlightRequest = <T>(
  key: string,
  loader: () => Promise<T>,
): Promise<T> => {
  const currentRequest = statisticsRequestCache.get(key) as Promise<T> | undefined;

  if (currentRequest) {
    return currentRequest;
  }

  const nextRequest = loader().finally(() => {
    if (statisticsRequestCache.get(key) === nextRequest) {
      statisticsRequestCache.delete(key);
    }
  });

  statisticsRequestCache.set(key, nextRequest);
  return nextRequest;
};

const buildTrendRequestKey = (query: DashboardTrendQuery): string => {
  // 趋势请求会受时间类型和自定义日期范围影响，key 需要完整区分筛选条件。
  return [
    'dashboard-trend',
    query.timeType,
    query.digitalHumanId?.trim() || '',
    query.startDate?.trim() || '',
    query.endDate?.trim() || '',
  ].join(':');
};

export {
  createEmptyDashboardModelStatusViewData,
  createEmptyDashboardOverviewViewData,
  createEmptyDashboardResourceDistributionViewData,
  createEmptyDashboardStorageStatusViewData,
};

export const fetchDashboardOverviewViewData =
  async (): Promise<DashboardOverviewViewData> => {
    return withInFlightRequest('dashboard-overview', async () => {
      const response = await GetStatisticsOverview();

      return mapDashboardOverviewViewData(
        response?.result ?? createEmptyStatisticsOverviewDto(),
      );
    });
  };

export const fetchDashboardTrendViewData = async (
  query: DashboardTrendQuery,
): Promise<DashboardTrendPointViewData[]> => {
  return withInFlightRequest(buildTrendRequestKey(query), async () => {
    const response = await GetStatisticsTrend(buildTrendParams(query));

    return mapDashboardTrendViewData(response?.result ?? []);
  });
};

export const fetchDashboardResourceDistributionViewData =
  async (): Promise<DashboardResourceDistributionViewData> => {
    return withInFlightRequest('dashboard-resource-distribution', async () => {
      const response = await GetResourceDistribution();

      return mapDashboardResourceDistributionViewData(
        response?.result ?? createEmptyStatisticsResourceDistributionDto(),
      );
    });
  };

export const fetchDashboardModelStatusViewData =
  async (query: DashboardTrendQuery): Promise<DashboardModelStatusViewData> => {
    return withInFlightRequest(buildTrendRequestKey({ ...query, digitalHumanId: 'model-status' }), async () => {
      const response = await GetModelStatus(buildTrendParams(query));

      return mapDashboardModelStatusViewData(
        response?.result ?? createEmptyStatisticsModelStatusDto(),
      );
    });
  };

export const fetchDashboardStorageStatusViewData =
  async (): Promise<DashboardStorageStatusViewData> => {
    return withInFlightRequest('dashboard-storage-status', async () => {
      const response = await GetStorageStatus();

      return mapDashboardStorageStatusViewData(
        response?.result ?? createEmptyStatisticsStorageStatusDto(),
      );
    });
  };
