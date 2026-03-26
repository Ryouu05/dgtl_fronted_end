/**
 * 数据统计接口
 */
import { get } from './axios-init.js';

type Params = Record<string, unknown>;

/** 总览数据（用户数、数字人数、知识库数、交互次数等） */
export const GetStatisticsOverview = (params?: Params) => get('/Statistics/overview', params);

/** 趋势数据（折线图） */
export const GetStatisticsTrend = (params?: Params) => get('/Statistics/trend', params);

/** 用户统计概览 */
export const GetUserOverview = (params?: Params) => get('/Statistics/userOverview', params);
