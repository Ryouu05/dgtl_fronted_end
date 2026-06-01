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
    pageNum: query.page,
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

export const checkPhoneExists = async (
  phone: string,
  excludeUserId?: string,
): Promise<boolean> => {
  try {
    const response = await GetUserList({
      phone,
      pageNum: 1,
      pageSize: 10, // 增加pageSize以确保能查到所有匹配的用户
    });

    const existingUsers = response?.result?.records ?? [];
    // 如果有用户使用了该手机号，且不是当前正在编辑的用户
    return existingUsers.some((user: any) =>
      user.phone === phone && user.id !== excludeUserId
    );
  } catch (error) {
    console.error('检查手机号唯一性失败:', error);
    // 如果检查失败，为了安全起见，返回false允许继续
    return false;
  }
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
    pageNum: 1,
    pageSize,
    name: keyword.trim() || undefined,
    keyword: keyword.trim() || undefined,
  });

  return (response?.result?.records ?? [])
    .filter(isVisibleUser)
    .filter(user => user.role !== 0) // 过滤掉管理员（role = 0）
    .map(mapUserSelectOption);
};
