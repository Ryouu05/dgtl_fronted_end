/**
 * 操作日志接口
 */
import { post } from './axios-init.js';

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
