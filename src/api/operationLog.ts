/**
 * 操作日志接口
 * 注意：操作日志由后端统一记录，前端仅提供查询接口
 */
import { get } from './axios-init.js';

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

