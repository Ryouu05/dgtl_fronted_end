import {
  GetUser,
  GetUserList,
  RemoveUser,
  ResetPassword,
  SaveUser,
  ToggleUserStatus,
  UpdateUser,
} from '@/services/api/user';
import {
  isVisibleUser,
  mapUserFormData,
  mapUserListItem,
  mapUserSelectOption,
} from '@/services/mappers/user.mapper';
import type {
  CreateUserFormData,
  UserFormData,
  UserListQuery,
  UserListViewData,
  UserSelectOption,
} from '@/types/user.types';

const buildListParams = (query: UserListQuery): Record<string, unknown> => {
  const params: Record<string, unknown> = {
    page: query.page,
    pageSize: query.pageSize,
  };

  const keyword = query.keyword.trim();
  if (keyword) {
    params.name = keyword;
    params.keyword = keyword;
  }

  if (query.status) {
    params.status = Number(query.status);
  }

  if (query.role) {
    params.role = Number(query.role);
  }

  return params;
};

export const fetchUserListViewData = async (
  query: UserListQuery,
): Promise<UserListViewData> => {
  const response = await GetUserList(buildListParams(query));
  const result = response?.result;
  const visibleUsers = (result?.records ?? [])
    .filter(isVisibleUser)
    .map(mapUserListItem);

  return {
    items: visibleUsers,
    total: result?.total ?? visibleUsers.length,
    page: result?.page ?? query.page,
    pageSize: result?.pageSize ?? query.pageSize,
  };
};

export const fetchUserFormData = async (id: string): Promise<UserFormData> => {
  const response = await GetUser({ id });
  if (!response?.result) {
    throw new Error('未找到用户信息');
  }
  return mapUserFormData(response.result);
};

export const createUser = async (formData: CreateUserFormData): Promise<void> => {
  await SaveUser({
    name: formData.name,
    username: formData.username,
    phone: formData.phone,
    password: formData.password,
    email: formData.email || undefined,
    role: Number(formData.role),
  });
};

export const updateUser = async (
  id: string,
  formData: UserFormData,
): Promise<void> => {
  await UpdateUser({
    id,
    name: formData.name,
    username: formData.username,
    phone: formData.phone,
    email: formData.email || undefined,
    role: Number(formData.role),
  });
};

export const deleteUser = async (id: string): Promise<void> => {
  await RemoveUser({ id });
};

export const deleteUsers = async (ids: string[]): Promise<void> => {
  for (const id of ids) {
    await RemoveUser({ id });
  }
};

export const toggleUserEnabled = async (
  id: string,
  currentStatus: number,
): Promise<void> => {
  await ToggleUserStatus({
    id,
    status: currentStatus === 1 ? 2 : 1,
  });
};

export const resetUserPassword = async (
  id: string,
  password: string,
): Promise<void> => {
  await ResetPassword({ id, password });
};

export const fetchUserSelectOptions = async (
  keyword = '',
  pageSize = 50,
): Promise<UserSelectOption[]> => {
  const response = await GetUserList({
    page: 1,
    pageSize,
    name: keyword.trim() || undefined,
    keyword: keyword.trim() || undefined,
  });

  return (response?.result?.records ?? [])
    .filter(isVisibleUser)
    .map(mapUserSelectOption);
};
