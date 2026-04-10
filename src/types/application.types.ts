export interface ApplicationDto {
  id: string;
  appKey: string;
  appName: string;
  appVersion: string;
  clientLink: string;
  appIconUrl: string;
  demoVideoUrl: string;
  wechatQrUrl: string;
  createTime: number;
  updateTime: number;
}

export interface ApplicationListDto {
  records: ApplicationDto[];
  list: ApplicationDto[];
  content: ApplicationDto[];
  data: ApplicationDto[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ApplicationInfoState {
  id: string;
  appName: string;
  appVersion: string;
  clientLink: string;
  appIconUrl: string;
  demoVideoUrl: string;
  wechatQrUrl: string;
  updateTime: number;
}

export interface ApplicationPreviewFile {
  name: string;
  size: number;
  url: string;
}

export interface ApplicationManagementData {
  appInfo: ApplicationInfoState;
  appIconFiles: ApplicationPreviewFile[];
  wechatQrFiles: ApplicationPreviewFile[];
}

export interface SaveApplicationPayload {
  appName: string;
  appVersion: string;
  callbackUrl: string;
  appLogo: string;
  demoVideoUrl: string;
  wechatQrUrl: string;
}

export interface UpdateApplicationPayload extends SaveApplicationPayload {
  id: string;
}

export interface ApplicationAssetUploadInput {
  appIcon: File | null;
  demoVideo: File | null;
  wechatQr: File | null;
}
