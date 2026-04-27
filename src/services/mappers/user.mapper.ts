import type {
  SaveUserPayload,
  UpdateUserPayload,
  UserDto,
  UserFormData,
  UserListItem,
  UserSelectOption,
} from '@/types/user.types';

type RecordLike = Record<string, unknown>;

const asRecord = (value: unknown): RecordLike => {
  if (typeof value === 'object' && value !== null) {
    return value as RecordLike;
  }

  return {};
};

const getByPath = (source: unknown, path: string): unknown => {
  return path.split('.').reduce<unknown>((current, segment) => {
    if (typeof current !== 'object' || current === null) {
      return undefined;
    }

    return (current as RecordLike)[segment];
  }, source);
};

const pickString = (
  source: unknown,
  paths: string[],
  fallback = '',
): string => {
  for (const path of paths) {
    const value = getByPath(source, path);
    if (value !== undefined && value !== null && value !== '') {
      return String(value);
    }
  }

  return fallback;
};

const pickNumber = (
  source: unknown,
  paths: string[],
  fallback = 0,
): number => {
  for (const path of paths) {
    const value = getByPath(source, path);
    if (value !== undefined && value !== null && value !== '') {
      const numericValue = Number(value);
      if (Number.isFinite(numericValue)) {
        return numericValue;
      }
    }
  }

  return fallback;
};

export const mapUserDto = (input: unknown): UserDto => {
  const record = asRecord(input);

  return {
    ...record,
    id: pickString(record, ['id', 'Id', 'baseEntity.id']),
    name: pickString(record, ['name', 'Name', 'baseEntity.name']),
    code: pickString(record, ['code', 'Code', 'username']),
    username: pickString(record, ['username', 'code', 'Code']),
    avatarUrl: pickString(record, ['avatarUrl', 'AvatarUrl', 'avatar', 'wechatAvatar', 'wechat_avatar']),
    phone: pickString(record, ['phone', 'Phone']),
    email: pickString(record, ['email', 'Email']),
    role: pickNumber(record, ['role', 'Role'], 1),
    status: pickNumber(record, ['status', 'Status'], 1),
    createTime: pickNumber(
      record,
      ['createTime', 'CreateTime', 'createAt', 'CreateAt', 'baseEntity.createTime'],
      Date.now(),
    ),
  };
};

export const toSaveUserPayload = (
  input: SaveUserPayload | RecordLike,
): RecordLike => {
  const record = asRecord(input);

  return {
    ...record,
    name: pickString(record, ['name']),
    code: pickString(record, ['code', 'username']),
    phone: pickString(record, ['phone']),
    password: pickString(record, ['password']),
    email: pickString(record, ['email']) || undefined,
    role: pickNumber(record, ['role'], 1),
  };
};

export const toUpdateUserPayload = (
  input: UpdateUserPayload | RecordLike,
): RecordLike => {
  const record = asRecord(input);

  return {
    ...record,
    id: pickString(record, ['id']),
    name: pickString(record, ['name']) || undefined,
    code: pickString(record, ['code', 'username']) || undefined,
    phone: pickString(record, ['phone']) || undefined,
    email: pickString(record, ['email']) || undefined,
    role: record.role === undefined ? undefined : pickNumber(record, ['role'], 1),
  };
};

export const isVisibleUser = (user: UserDto): boolean => {
  const hasValidId = user.id.trim() !== '';
  const hasValidName = user.name.trim() !== '' || user.code.trim() !== '';
  return hasValidId && hasValidName;
};

export const mapUserListItem = (user: UserDto): UserListItem => ({
  id: user.id,
  name: user.name,
  code: user.code || user.username,
  avatarUrl: user.avatarUrl,
  phone: user.phone,
  email: user.email,
  role: user.role,
  status: user.status,
  createTime: user.createTime,
});

export const mapUserFormData = (user: UserDto): UserFormData => ({
  name: user.name,
  username: user.code || user.username,
  phone: user.phone,
  email: user.email,
  role: String(user.role ?? 1),
});

export const mapUserSelectOption = (user: UserDto): UserSelectOption => ({
  id: user.id,
  username: user.code || user.username,
  name: user.name,
  realName: user.name,
  email: user.email,
  phone: user.phone,
});
