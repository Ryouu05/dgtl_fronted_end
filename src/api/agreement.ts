/**
 * 协议管理接口
 */
import { post, get } from './axios-init.js';

/** 获取协议列表 */
export const GetAgreementList = (params?: Record<string, unknown>) =>
  get('/Agreement/list', params);

/** 获取协议详情 */
export const GetAgreement = (params: { id: string }) =>
  get('/Agreement/get', params);

/** 获取当前有效协议 */
export const GetCurrentAgreement = (params?: { type?: string }) =>
  get('/Agreement/getCurrent', params);

/** 保存协议 */
export const SaveAgreement = (data: {
  title: string;
  type: string;
  content: string;
  version?: string;
  summary?: string;
}) => post('/Agreement/save', data);

/** 更新协议 */
export const UpdateAgreement = (data: {
  id: string;
  title: string;
  type: string;
  content: string;
  version?: string;
  summary?: string;
}) => post('/Agreement/update', data);

/** 删除协议 */
export const RemoveAgreement = (data: { id: string }) =>
  post('/Agreement/remove', data);

/** 用户签署协议 */
export const SignAgreement = (data: { agreementId: string }) =>
  post('/Agreement/sign', data);

/** 获取我已签署的协议列表 */
export const GetMyAgreements = (params?: { type?: string }) =>
  get('/Agreement/myAgreements', params);
