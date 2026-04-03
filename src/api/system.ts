/**
 * 系统接口
 */
import { get } from './axios-init.js';

/** 获取系统版本信息 */
export const GetSystemVersion = () => get('/System/version');
