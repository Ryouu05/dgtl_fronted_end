// @ts-expect-error 本地 JS 请求封装暂未提供独立类型声明
import { get, post } from '@/api/axios-init.js';
import type { SaveUserPayload, UpdateUserPayload, UserDto, UserListDto } from '@/types/user.types';
import { mapUserDto, toSaveUserPayload, toUpdateUserPayload } from '@/services/mappers/user.mapper';

type Params = Record<string, unknown>;
type UserEnvelope<T> = {
  code?: number;
  message?: string;
  result?: T;
  data?: T;
};

const pickArray = (source: unknown): unknown[] => {
  if (Array.isArray(source)) {
    return source;
  }

  if (typeof source !== 'object' || source === null) {
    return [];
  }

  const record = source as Record<string, unknown>;
  const candidates = [record.records, record.list, record.content, record.data];
  return candidates.find(Array.isArray) as unknown[] | undefined ?? [];
};

const normalizeListResult = (
  response: UserEnvelope<unknown>,
): UserEnvelope<UserListDto> => {
  const sourceResult = response?.result;
  const resultRecord =
    typeof sourceResult === 'object' && sourceResult !== null
      ? sourceResult as Record<string, unknown>
      : {};
  const records = pickArray(sourceResult).map((item) => mapUserDto(item));
  const totalValue = Number(resultRecord.total ?? records.length);
  const pageValue = Number(resultRecord.page ?? 1);
  const pageSizeValue = Number(resultRecord.pageSize ?? 10);

  const result: UserListDto = {
    records,
    list: records,
    content: records,
    data: records,
    total: Number.isFinite(totalValue) ? totalValue : records.length,
    page: Number.isFinite(pageValue) ? pageValue : 1,
    pageSize: Number.isFinite(pageSizeValue) ? pageSizeValue : 10,
  };

  return {
    ...response,
    result,
    data: result,
  };
};

const normalizeDetailResult = (
  response: UserEnvelope<unknown>,
): UserEnvelope<UserDto> => {
  const result = mapUserDto(response?.result);

  return {
    ...response,
    result,
    data: result,
  };
};

export const GetUserList = async (params?: Params) =>
  normalizeListResult(
    await get('/UserInfo/list', params) as UserEnvelope<unknown>,
  );

export const GetUser = async (params: { id: string }) =>
  normalizeDetailResult(
    await get('/UserInfo/get', params) as UserEnvelope<unknown>,
  );

export const GetCurrentUser = async () =>
  normalizeDetailResult(
    await get('/UserInfo/get') as UserEnvelope<unknown>,
  );

export const SearchUser = async (params: { keyword: string }) =>
  normalizeListResult(
    await get('/UserInfo/search', params) as UserEnvelope<unknown>,
  );

export const SaveUser = (data: Params | SaveUserPayload) =>
  post('/UserInfo/save', toSaveUserPayload(data));

export const UpdateUser = (data: Params | UpdateUserPayload) =>
  post('/UserInfo/update', toUpdateUserPayload(data));

export const UploadUserAvatar = (data: FormData) =>
  post('/UserInfo/uploadAvatar', data);

export const RemoveUser = (data: { id: string }) =>
  post('/UserInfo/remove', data);

export const CancelCurrentUserAccount = (data: { id: string }) =>
  post('/UserInfo/cancel', data);

export const ToggleUserStatus = (data: { id: string; status: number }) =>
  post('/UserInfo/toggleStatus', data);

export const UpdatePassword = (data: { id: string; password: string; newPassword: string }) =>
  post('/UserInfo/updatePassword', data);

export const ResetPassword = (data: { id: string; password: string }) =>
  post('/UserInfo/resetPassword', data);

export const UpdatePasswordInLogin = (data: { password: string; newPassword: string }) =>
  post('/UserInfo/updatePasswordInLogin', data);
