import type { LibraryType } from '@/types/resourceLibrary';

export type ResourceLibraryTab = 'system' | 'mine';

export type ResourceLibraryKind = 'video' | 'doc';

export type ResourceLibraryStatus = 'enabled' | 'disabled';

export type ResourceLibraryOwnerType = 'system' | 'user';

export interface ResourceLibraryListDto<T> {
  records: T[];
  list: T[];
  content: T[];
  data: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ResourceLibraryDto {
  id: string;
  name: string;
  description: string;
  type: ResourceLibraryKind;
  fileCount: number;
  status: number;
  userId: string;
  userName: string;
  previewUrl: string;
  createTime: number;
  updateTime: number;
  updateTimeLabel: string;
}

export interface ResourceLibraryOverviewItem {
  id: string;
  name: string;
  type: ResourceLibraryKind;
  contentCount: number;
  contentUnit: string;
  status: ResourceLibraryStatus;
  statusCode: number;
  updateTime: string;
  updatedAt: number;
  userId: string | null;
  isPublic: boolean;
}

export interface ResourceLibraryOverviewViewData {
  items: ResourceLibraryOverviewItem[];
}

export interface CreateResourceLibraryPayload {
  name: string;
  description: string;
  type: LibraryType;
  userId?: string;
}

export interface UpdateResourceLibraryPayload {
  id: string;
  name: string;
  description: string;
  type: LibraryType;
}
