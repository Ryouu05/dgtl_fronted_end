export type VoiceTab = 'system' | 'mine';

export type VoiceOwnerType = 'system' | 'user';

export interface VoiceDto {
  id: string;
  name: string;
  description: string;
  status: number;
  userId: string;
  createTime: number;
  audioUrl: string;
  auditionText: string;
  sampleText: string;
  previewUrl: string;
  taskStatus: number;
  controlCmd: string;
  voiceIdExt: string;
}

export interface VoiceListDto {
  records: VoiceDto[];
  list: VoiceDto[];
  content: VoiceDto[];
  data: VoiceDto[];
  total: number;
  page: number;
  pageSize: number;
}

export interface VoiceListItem {
  id: string;
  name: string;
  description: string;
  status: number;
  userId: string;
  createTime: number;
  audioUrl: string;
  auditionText: string;
  sampleText: string;
  previewUrl: string;
  taskStatus: number;
  controlCmd: string;
  voiceIdExt: string;
  isPublic: boolean;
}

export interface VoiceListViewData {
  items: VoiceListItem[];
}

export interface VoiceFormState {
  name: string;
  description: string;
  controlCmd: string;
  previewImage: File | null;
  sampleText: string;
  audio: File | null;
  enabled: boolean;
}

export interface VoiceFormViewData {
  formData: VoiceFormState;
  previewImageUrl: string;
  resourceOwnerId: string | null;
  ownerType: VoiceOwnerType;
  selectedUserId: string;
  cloneTaskStatus: number;
  voiceIdExt: string;
}

export interface CreateVoicePayload {
  name: string;
  description: string;
  controlCmd: string;
  sampleText: string;
  previewImage?: File | null;
  audioFile?: File | null;
  userId?: string;
  status?: number;
}

export interface UpdateVoicePayload {
  id?: string;
  name?: string;
  description?: string;
  controlCmd?: string;
  sampleText?: string;
  previewUrl?: string;
}

export interface VoicePreviewPayload {
  voiceId: string;
  text: string;
  speed?: number;
  pitch?: number;
}

export interface VoiceTaskStatusParams {
  id?: string;
  taskId?: string;
}
