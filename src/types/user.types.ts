export interface UserDto {
  id: string;
  name: string;
  code: string;
  username: string;
  avatarUrl: string;
  phone: string;
  email: string;
  role: number;
  status: number;
  createTime: number;
}

export interface UserListDto {
  records: UserDto[];
  list: UserDto[];
  content: UserDto[];
  data: UserDto[];
  total: number;
  page: number;
  pageSize: number;
}

export interface SaveUserPayload {
  name: string;
  code?: string;
  username?: string;
  phone: string;
  password: string;
  email?: string;
  role: number;
}

export interface UpdateUserPayload {
  id?: string;
  name?: string;
  code?: string;
  username?: string;
  phone?: string;
  email?: string;
  role?: number;
}

export interface UserListQuery {
  keyword: string;
  status: string;
  role: string;
  page: number;
  pageSize: number;
}

export interface UserListItem {
  id: string;
  name: string;
  code: string;
  avatarUrl: string;
  phone: string;
  email: string;
  role: number;
  status: number;
  createTime: number;
}

export interface UserListViewData {
  items: UserListItem[];
  total: number;
  page: number;
  pageSize: number;
}

export interface UserFormData {
  name: string;
  username: string;
  phone: string;
  email: string;
  role: string;
}

export interface CreateUserFormData extends UserFormData {
  password: string;
}

export interface UserSelectOption {
  id: string;
  username: string;
  name: string;
  realName: string;
  email: string;
  phone: string;
}
