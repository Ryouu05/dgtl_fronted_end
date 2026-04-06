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

const buildTrendParams = (query: DashboardTrendQuery): Record<string, string> => {
  const params: Record<string, string> = {
    timeType: query.timeType,
  };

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

export {
  createEmptyDashboardModelStatusViewData,
  createEmptyDashboardOverviewViewData,
  createEmptyDashboardResourceDistributionViewData,
  createEmptyDashboardStorageStatusViewData,
};

export const fetchDashboardOverviewViewData =
  async (): Promise<DashboardOverviewViewData> => {
    const response = await GetStatisticsOverview();

    return mapDashboardOverviewViewData(
      response?.result ?? createEmptyStatisticsOverviewDto(),
    );
  };

export const fetchDashboardTrendViewData = async (
  query: DashboardTrendQuery,
): Promise<DashboardTrendPointViewData[]> => {
  const response = await GetStatisticsTrend(buildTrendParams(query));

  return mapDashboardTrendViewData(response?.result ?? []);
};

export const fetchDashboardResourceDistributionViewData =
  async (): Promise<DashboardResourceDistributionViewData> => {
    const response = await GetResourceDistribution();

    return mapDashboardResourceDistributionViewData(
      response?.result ?? createEmptyStatisticsResourceDistributionDto(),
    );
  };

export const fetchDashboardModelStatusViewData =
  async (): Promise<DashboardModelStatusViewData> => {
    const response = await GetModelStatus();

    return mapDashboardModelStatusViewData(
      response?.result ?? createEmptyStatisticsModelStatusDto(),
    );
  };

export const fetchDashboardStorageStatusViewData =
  async (): Promise<DashboardStorageStatusViewData> => {
    const response = await GetStorageStatus();

    return mapDashboardStorageStatusViewData(
      response?.result ?? createEmptyStatisticsStorageStatusDto(),
    );
  };
