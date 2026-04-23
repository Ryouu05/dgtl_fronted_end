import type { FileInfo } from '@/components/FileUpload';
import type { ActionType, CreateType } from '@/utils/constants';

/** 移动端圆圈定位数据（归一化百分比 0~1） */
export interface MobileCirclePosition {
  /** 圆圈中心 X 坐标，相对容器宽度百分比 */
  x: number;
  /** 圆圈中心 Y 坐标，相对容器高度百分比 */
  y: number;
  /** 圆圈直径，相对容器宽度百分比 */
  size: number;
}

export type FigureTab = 'system' | 'user';

export type FigureOwnerType = 'system' | 'user';

export type FigureGender = 'male' | 'female';

export interface FigureDto {
  id: string;
  name: string;
  gender: FigureGender;
  description: string;
  status: number;
  userId: string;
  createType: number;
  createTime: number;
  previewUrl: string;
  sourceImageUrl: string;
  taskStatus: number;
  taskId?: string;
}

export interface FigureListDto {
  records: FigureDto[];
  list: FigureDto[];
  content: FigureDto[];
  data: FigureDto[];
  total: number;
  page: number;
  pageSize: number;
}

export interface FigureVideoDto {
  id: string;
  avatarId: string;
  actionType: number;
  name: string;
  videoUrl: string;
  movUrl: string;
  zipUrl: string;
  sort: number;
  triggerWords: string;
}

export interface FigureListQuery {
  keyword: string;
  status: string;
  page: number;
  pageSize: number;
  tab: FigureTab;
}

export interface FigureListItem {
  id: string;
  name: string;
  gender: FigureGender;
  description: string;
  status: number;
  userId: string;
  createType: number;
  createTime: number;
  previewUrl: string;
  sourceImageUrl: string;
  taskStatus: number;
}

export interface FigureListViewData {
  items: FigureListItem[];
  total: number;
  page: number;
  pageSize: number;
}

export interface FigureFormState {
  name: string;
  gender: FigureGender;
  description: string;
  status: boolean;
}

export interface FigureDetailViewData {
  id: string;
  previewUrl: string;
  sourceImageUrl: string;
  createType: CreateType;
}

export interface FigureVideoItem {
  id: string;
  avatarId: string;
  actionType: number;
  name: string;
  videoUrl: string;
  movUrl: string;
  zipUrl: string;
  sort: number;
  triggerWords: string;
  pendingFile?: File | null;
  isPendingCreate?: boolean;
  localPreviewUrl?: string | null;
}

export type FigureVideosMap = Record<ActionType, FigureVideoItem[]>;

export interface FigureEditViewData {
  figure: FigureDetailViewData;
  formData: FigureFormState;
  videosMap: FigureVideosMap;
}

export interface FigureUploadVideoGroup {
  files: FileInfo[];
  triggers: string;
}

export type FigureUploadVideosMap = {
  [key in ActionType]?: FigureUploadVideoGroup[];
};

export interface CreateFigurePayload {
  name: string;
  gender: FigureGender;
  description: string;
  aiPrompt: string;
  imageFile: File | null;
  imageUrl?: string;
  removeBackground: boolean;
  createType: CreateType;
  uploadVideos: FigureUploadVideosMap;
  resourceOwnerId?: string;
  enabled: boolean;
  mobileCirclePosition?: MobileCirclePosition;
}

export interface CreateFigureResult {
  id: string;
  taskStatus: number;
  createType: number;
  previewUrl: string;
  sourceImageUrl: string;
  taskId?: string;
}

export interface UpdateFigurePayload {
  name: string;
  gender: FigureGender;
  description: string;
  status: boolean;
  videosMap: FigureVideosMap;
  mobileCirclePosition?: MobileCirclePosition;
}
