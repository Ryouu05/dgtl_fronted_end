/**
 * 操作日志接口
 */
import { post, get } from './axios-init.js';

/**
 * 保存操作日志
 */
export const SaveOperationLog = (data: {
  module: string;
  operation: string;
  resourceId: string;
  resourceName: string;
  description?: string;
  status: number;
  errorMessage?: string;
}) => post('/OperationLog/save', data);

/**
 * 查询操作日志列表
 */
export const GetOperationLogList = (params?: {
  module?: string;
  operation?: string;
  userId?: string;
  startTime?: string;
  endTime?: string;
  page?: number;
  pageSize?: number;
}) => get('/OperationLog/list', params);

/**
 * 操作日志统计
 */
export const GetOperationLogStatistics = (params?: {
  startTime?: string;
  endTime?: string;
  module?: string;
}) => get('/OperationLog/statistics', params);

