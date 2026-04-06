/**
 * 用户管理接口
 */
// @ts-expect-error 本地 JS 请求封装暂未提供独立类型声明
import { post, get } from './axios-init.js';

type Params = Record<string, unknown>;

/** 获取用户列表 */
export const GetUserList = (params?: Params) =>
  get('/UserInfo/list', params);

/** 获取用户详情 */
export const GetUser = (params: { id: string }) =>
  get('/UserInfo/get', params);

/** 搜索用户 */
export const SearchUser = (params: { keyword: string }) =>
  get('/UserInfo/search', params);

/** 新增用户（管理员） */
export const SaveUser = (data: Params) =>
  post('/UserInfo/save', data);

/** 更新用户信息 */
export const UpdateUser = (data: Params) =>
  post('/UserInfo/update', data);

/** 删除用户（管理员） */
export const RemoveUser = (data: { id: string }) =>
  post('/UserInfo/remove', data);

/** 切换用户状态（管理员） */
export const ToggleUserStatus = (data: { id: string; status: number }) =>
  post('/UserInfo/toggleStatus', data);

/** 修改密码（管理员） */
export const UpdatePassword = (data: { id: string; password: string; newPassword: string }) =>
  post('/UserInfo/updatePassword', data);

/** 重置密码（管理员专用，无需旧密码） */
export const ResetPassword = (data: { id: string; password: string }) =>
  post('/UserInfo/resetPassword', data);

/** 修改自己的密码（登录后） */
export const UpdatePasswordInLogin = (data: { password: string; newPassword: string }) =>
  post('/UserInfo/updatePasswordInLogin', data);
