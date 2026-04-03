/**
 * 数字人管理接口
 */
import { post, get } from './axios-init.js';

type Params = Record<string, unknown>;

export const GetDigitalHumanList = (params?: Params) => get('/DigitalHuman/list', params);
export const GetDigitalHuman = (params: { id: string }) => get('/DigitalHuman/get', params);
export const GenerateDigitalHumanUrl = (params: { id: string }) => get('/DigitalHuman/generateUrl', params);
export const GenerateDigitalHumanUrlPost = (data: { id: string }) => post('/DigitalHuman/generateUrl', data);
export const SaveDigitalHuman = (data: Params) => post('/DigitalHuman/save', data);
export const UpdateDigitalHuman = (data: Params) => post('/DigitalHuman/update', data);
export const RemoveDigitalHuman = (data: { id: string }) => post('/DigitalHuman/remove', data);
export const ToggleDigitalHumanStatus = (data: { id: string; status: number }) => post('/DigitalHuman/toggleStatus', data);
