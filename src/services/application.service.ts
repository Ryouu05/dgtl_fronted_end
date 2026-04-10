import {
  GetApplicationList,
  SaveApplication,
  UpdateApplication,
  UploadAppIcon,
  UploadDemoVideo,
  UploadWechatQr,
} from '@/services/api/application';
import {
  createDefaultApplicationManagementData,
  mapApplicationManagementData,
} from '@/services/mappers/application.mapper';
import type {
  ApplicationAssetUploadInput,
  ApplicationInfoState,
  ApplicationManagementData,
} from '@/types/application.types';

const APPLICATION_LIST_PARAMS = {
  pageNum: 1,
  pageSize: 20,
};

const hasApplicationAssets = (application: ApplicationInfoState | null | undefined): boolean => {
  if (!application) {
    return false;
  }

  return Boolean(
    application.appIconUrl?.trim() ||
      application.demoVideoUrl?.trim() ||
      application.wechatQrUrl?.trim(),
  );
};

const uploadApplicationAsset = async (
  file: File | null,
  uploader: (file: File) => Promise<{ result?: string; data?: string }>,
  currentUrl: string,
  errorMessage: string,
): Promise<string> => {
  if (!file) {
    return currentUrl;
  }

  const response = await uploader(file);
  const uploadedUrl = response?.result?.trim() || response?.data?.trim() || '';

  if (!uploadedUrl) {
    throw new Error(errorMessage);
  }

  return uploadedUrl;
};

export { createDefaultApplicationManagementData };

export const fetchApplicationManagementData = async (): Promise<ApplicationManagementData> => {
  const response = await GetApplicationList(APPLICATION_LIST_PARAMS);
  const applications = response?.result?.records ?? [];
  const application =
    applications.find((item) => hasApplicationAssets(item)) ??
    applications.find((item) => item.clientLink?.trim()) ??
    applications[0] ??
    null;

  return mapApplicationManagementData(application);
};

export const saveApplicationManagementData = async (
  appInfo: ApplicationInfoState,
  uploads: ApplicationAssetUploadInput,
): Promise<ApplicationManagementData> => {
  const nextAppInfo: ApplicationInfoState = {
    ...appInfo,
    appIconUrl: await uploadApplicationAsset(
      uploads.appIcon,
      UploadAppIcon,
      appInfo.appIconUrl,
      '应用图标上传失败：未返回文件地址',
    ),
    demoVideoUrl: await uploadApplicationAsset(
      uploads.demoVideo,
      UploadDemoVideo,
      appInfo.demoVideoUrl,
      '演示视频上传失败：未返回文件地址',
    ),
    wechatQrUrl: await uploadApplicationAsset(
      uploads.wechatQr,
      UploadWechatQr,
      appInfo.wechatQrUrl,
      '微信二维码上传失败：未返回文件地址',
    ),
  };

  if (appInfo.id.trim()) {
    await UpdateApplication(nextAppInfo);
  } else {
    await SaveApplication(nextAppInfo);
  }

  return fetchApplicationManagementData();
};
