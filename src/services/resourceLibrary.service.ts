import {
  CreateResourceLibrary,
  GetResourceLibraryList,
  UpdateResourceLibrary,
} from '@/services/api/resourceLibrary';
import {
  isVisibleResourceLibrary,
  mapResourceLibraryOverviewItem,
} from '@/services/mappers/resourceLibrary.mapper';
import type {
  CreateResourceLibraryPayload,
  ResourceLibraryOverviewViewData,
  ResourceLibraryTab,
  UpdateResourceLibraryPayload,
} from '@/types/resourceLibrary.types';
import { LibrarySource, LibraryType } from '@/types/resourceLibrary';

const mapTabToLibrarySource = (tab: ResourceLibraryTab): LibrarySource => {
  return tab === 'system' ? LibrarySource.SYSTEM : LibrarySource.USER;
};

export const fetchResourceLibraryOverviewViewData = async (
  tab: ResourceLibraryTab,
): Promise<ResourceLibraryOverviewViewData> => {
  const source = mapTabToLibrarySource(tab);
  const [videoResponse, docResponse] = await Promise.all([
    GetResourceLibraryList({ source, page: 1, pageSize: 100 }, LibraryType.VIDEO),
    GetResourceLibraryList({ source, page: 1, pageSize: 100 }, LibraryType.DOC),
  ]);

  const videoItems = (videoResponse?.result?.records ?? [])
    .filter(isVisibleResourceLibrary)
    .map(mapResourceLibraryOverviewItem);
  const docItems = (docResponse?.result?.records ?? [])
    .filter(isVisibleResourceLibrary)
    .map(mapResourceLibraryOverviewItem);

  return {
    items: [...videoItems, ...docItems],
  };
};

export const createResourceLibrary = async (
  payload: CreateResourceLibraryPayload,
): Promise<void> => {
  const userId = payload.userId?.trim();

  await CreateResourceLibrary({
    name: payload.name.trim(),
    description: payload.description.trim(),
    type: payload.type,
    // 空字符串表示公共资源库，需要明确传递给后端
    ...(userId !== undefined ? { userId } : {}),
  });
};

export const updateResourceLibrary = async (
  payload: UpdateResourceLibraryPayload,
): Promise<void> => {
  await UpdateResourceLibrary({
    id: payload.id,
    name: payload.name.trim(),
    description: payload.description.trim(),
    type: payload.type,
  });
};
