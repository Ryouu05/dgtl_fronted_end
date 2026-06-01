import { get } from '@/api/axios-init.js';

export const GetOperationLogList = (params?: {
  module?: string;
  operation?: string;
  userId?: string;
  startTime?: string;
  endTime?: string;
  page?: number;
  pageSize?: number;
  pageNum?: number;
  status?: number;
}) => get('/OperationLog/list', params);

export const GetOperationLogStatistics = (params?: {
  startTime?: string;
  endTime?: string;
  module?: string;
  days?: number;
}) => get('/OperationLog/statistics', params);
