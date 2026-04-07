import type {
  ApplicationDto,
  ApplicationInfoState,
  ApplicationManagementData,
  ApplicationPreviewFile,
  SaveApplicationPayload,
  UpdateApplicationPayload,
} from '@/types/application.types';
import { withUploadSubdir } from '@/utils/upload-url';

type RecordLike = Record<string, unknown>;

const DEFAULT_APP_INFO_STATE: ApplicationInfoState = {
  id: '',
  appName: '琥珀AI数字人',
  appVersion: '1.0.0',
  clientLink: 'https://example.com/client',
  appIconUrl: '',
  demoVideoUrl: '',
  wechatQrUrl: '',
  updateTime: 0,
};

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

const pickValue = (source: unknown, paths: string[]): unknown => {
  for (const path of paths) {
    const value = getByPath(source, path);
    if (value !== undefined && value !== null && value !== '') {
      return value;
    }
  }

  return undefined;
};

const pickString = (source: unknown, paths: string[], fallback = ''): string => {
  const value = pickValue(source, paths);

  if (value === undefined) {
    return fallback;
  }

  return String(value);
};

const toTimestamp = (value: unknown): number => {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value > 0 ? value : 0;
  }

  if (typeof value === 'string') {
    const trimmedValue = value.trim();

    if (!trimmedValue) {
      return 0;
    }

    const numericValue = Number(trimmedValue);
    if (Number.isFinite(numericValue) && numericValue > 0) {
      return numericValue;
    }

    const parsedValue = Date.parse(trimmedValue);
    return Number.isNaN(parsedValue) ? 0 : parsedValue;
  }

  return 0;
};

const toPreviewFiles = (url: string, name: string): ApplicationPreviewFile[] => {
  return url
    ? [
        {
          url,
          name,
          size: 0,
        },
      ]
    : [];
};

type ApplicationPayloadSource = Pick<
  ApplicationInfoState,
  'appName' | 'appVersion' | 'clientLink' | 'appIconUrl' | 'demoVideoUrl' | 'wechatQrUrl'
>;

export const createDefaultApplicationManagementData = (): ApplicationManagementData => ({
  appInfo: { ...DEFAULT_APP_INFO_STATE },
  appIconFiles: [],
  wechatQrFiles: [],
});

export const mapApplicationDto = (input: unknown): ApplicationDto => {
  const record = asRecord(input);

  return {
    ...record,
    id: pickString(record, ['id', 'Id', 'applicationId', 'ApplicationId', 'baseEntity.id']),
    appName: pickString(record, ['appName', 'AppName', 'name', 'Name'], DEFAULT_APP_INFO_STATE.appName),
    appVersion: pickString(
      record,
      ['appVersion', 'AppVersion', 'version', 'Version'],
      DEFAULT_APP_INFO_STATE.appVersion,
    ),
    clientLink: pickString(
      record,
      ['callbackUrl', 'CallbackUrl', 'clientLink', 'ClientLink'],
      DEFAULT_APP_INFO_STATE.clientLink,
    ),
    appIconUrl: withUploadSubdir(
      pickString(record, ['appLogo', 'AppLogo', 'appIconUrl', 'AppIconUrl']),
    ),
    demoVideoUrl: withUploadSubdir(
      pickString(record, ['demoVideoUrl', 'DemoVideoUrl', 'videoUrl', 'VideoUrl']),
    ),
    wechatQrUrl: withUploadSubdir(
      pickString(
        record,
        ['wechatQrUrl', 'WechatQrUrl', 'qrCodeUrl', 'QrCodeUrl', 'wechatQrcode', 'WechatQrcode'],
      ),
    ),
    createTime: toTimestamp(
      pickValue(record, ['createTime', 'CreateTime', 'createAt', 'CreateAt']),
    ),
    updateTime: toTimestamp(
      pickValue(record, ['updateTime', 'UpdateTime', 'updateAt', 'UpdateAt']),
    ),
  };
};

export const mapApplicationManagementData = (
  application: ApplicationDto | null,
): ApplicationManagementData => {
  if (!application) {
    return createDefaultApplicationManagementData();
  }

  return {
    appInfo: {
      id: application.id,
      appName: application.appName,
      appVersion: application.appVersion,
      clientLink: application.clientLink,
      appIconUrl: application.appIconUrl,
      demoVideoUrl: application.demoVideoUrl,
      wechatQrUrl: application.wechatQrUrl,
      updateTime: application.updateTime || application.createTime,
    },
    appIconFiles: toPreviewFiles(application.appIconUrl, '应用图标'),
    wechatQrFiles: toPreviewFiles(application.wechatQrUrl, '微信二维码'),
  };
};

export const extractApplicationId = (source: unknown): string => {
  if (typeof source === 'string' || typeof source === 'number') {
    return String(source);
  }

  return pickString(source, ['id', 'Id', 'applicationId', 'ApplicationId', 'result']);
};

export const extractUploadedFileUrl = (source: unknown): string => {
  if (typeof source === 'string' || typeof source === 'number') {
    return withUploadSubdir(String(source));
  }

  return withUploadSubdir(
    pickString(source, ['url', 'Url', 'data', 'fileUrl', 'file_url', 'path', 'Path']),
  );
};

export const toSaveApplicationPayload = (
  source: ApplicationPayloadSource,
): SaveApplicationPayload => {
  return {
    appName: source.appName,
    appVersion: source.appVersion,
    callbackUrl: source.clientLink,
    appLogo: source.appIconUrl,
    demoVideoUrl: source.demoVideoUrl,
    wechatQrUrl: source.wechatQrUrl,
  };
};

export const toUpdateApplicationPayload = (
  source: ApplicationPayloadSource & { id: string },
): UpdateApplicationPayload => {
  return {
    id: source.id,
    ...toSaveApplicationPayload(source),
  };
};
