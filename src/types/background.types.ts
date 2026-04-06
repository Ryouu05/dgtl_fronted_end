export type BackgroundTab = 'system' | 'mine';

export type BackgroundOwnerType = 'system' | 'user';

export type BackgroundOrientation = 'horizontal' | 'vertical';

export interface BackgroundDto {
  id: string;
  name: string;
  type: number;
  description: string;
  previewUrl: string;
  assetUrl: string;
  status: number;
  createTime: number;
  userId: string;
  orientation: BackgroundOrientation;
}

export interface BackgroundListDto {
  records: BackgroundDto[];
  list: BackgroundDto[];
  content: BackgroundDto[];
  data: BackgroundDto[];
  total: number;
  page: number;
  pageSize: number;
}

export interface BackgroundListItem {
  id: string;
  name: string;
  type: number;
  description: string;
  imageUrl: string;
  status: number;
  createTime: number;
  userId: string;
  orientation: BackgroundOrientation;
  isPublic: boolean;
}

export interface BackgroundListViewData {
  items: BackgroundListItem[];
}

export interface BackgroundFormState {
  name: string;
  description: string;
  image: File | null;
  orientation: BackgroundOrientation;
  type: number;
  status: number;
}

export interface BackgroundFormViewData {
  formData: BackgroundFormState;
  previewImageUrl: string;
  resourceOwnerId: string | null;
  ownerType: BackgroundOwnerType;
  selectedUserId: string;
}

export interface CreateBackgroundPayload {
  name: string;
  description: string;
  type: number;
  status: number;
  orientation?: BackgroundOrientation;
  userId?: string;
  imageFile?: File | null;
  imageUrl?: string;
}

export interface UpdateBackgroundPayload {
  id?: string;
  name?: string;
  description?: string;
  type?: number;
  status?: number;
  orientation?: BackgroundOrientation;
  imageFile?: File | null;
  imageUrl?: string;
}
