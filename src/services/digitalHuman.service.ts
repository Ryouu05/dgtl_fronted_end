import { GetDocKnowledgeList, GetQAKnowledgeList } from '@/services/api/knowledge';
import { GetLibraryList } from '@/api/resourceLibrary';
import { GetBackgroundList } from '@/services/api/background';
import {
  GenerateDigitalHumanUrl,
  GetDigitalHuman,
  GetDigitalHumanClientConfig,
  GetDigitalHumanList,
  RemoveDigitalHuman,
  SaveDigitalHuman,
  ToggleDigitalHumanStatus,
  UpdateDigitalHuman,
} from '@/services/api/digitalHuman';
import { GetFigureList } from '@/services/api/figure';
import { GetVoiceList } from '@/services/api/voice';
import {
  createDefaultDigitalHumanFormState,
  getDefaultDigitalHumanClientConfig,
  isVisibleDigitalHuman,
  mapDigitalHumanBackgroundOption,
  mapDigitalHumanFigureOption,
  mapDigitalHumanFormState,
  mapDigitalHumanKnowledgeOption,
  mapDigitalHumanListItem,
  mapDigitalHumanResourceOption,
  mapDigitalHumanVoiceOption,
  normalizeDigitalHumanAccessUrl,
} from '@/services/mappers/digitalHuman.mapper';
import { LibrarySource, LibraryType } from '@/types/resourceLibrary';
import type {
  CreateDigitalHumanPayload,
  DigitalHumanClientConfig,
  DigitalHumanBackgroundOption,
  DigitalHumanFigureOption,
  DigitalHumanFormState,
  DigitalHumanFormViewData,
  DigitalHumanKnowledgeOption,
  DigitalHumanListItem,
  DigitalHumanListViewData,
  DigitalHumanOwnerType,
  DigitalHumanResourceOption,
  DigitalHumanResourceViewData,
  DigitalHumanVoiceOption,
  UpdateDigitalHumanPayload,
} from '@/types/digitalHuman.types';

const assertSuccess = (
  response: { code?: number; message?: string } | undefined,
  fallbackMessage: string,
): void => {
  if (response?.code !== 200) {
    throw new Error(response?.message || fallbackMessage);
  }
};

const filterItemsByOwner = <T extends { userId: string }>(
  items: T[],
  ownerType: DigitalHumanOwnerType,
): T[] => {
  return items.filter((item) => {
    const isSystemResource = item.userId.trim() === '';
    return ownerType === 'system' ? isSystemResource : !isSystemResource;
  });
};

const extractRecords = <T>(value: unknown): T[] => {
  if (!value || typeof value !== 'object') {
    return [];
  }

  const result = value as {
    result?: { records?: T[]; list?: T[] };
  };

  if (Array.isArray(result.result?.records)) {
    return result.result.records;
  }

  if (Array.isArray(result.result?.list)) {
    return result.result.list;
  }

  return [];
};

const readSettledValue = <T>(result: PromiseSettledResult<T>): T | null => {
  return result.status === 'fulfilled' ? result.value : null;
};

const isValidFigureOption = (item: DigitalHumanFigureOption): boolean => {
  return item.id.trim() !== '' && item.name.trim() !== '';
};

const isValidBackgroundOption = (item: DigitalHumanBackgroundOption): boolean => {
  return item.id.trim() !== '' && item.name.trim() !== '';
};

const isValidVoiceOption = (item: DigitalHumanVoiceOption): boolean => {
  return item.id.trim() !== '' && item.name.trim() !== '';
};

const isValidKnowledgeOption = (item: DigitalHumanKnowledgeOption): boolean => {
  return item.id.trim() !== '' && item.name.trim() !== '';
};

const isValidResourceOption = (item: DigitalHumanResourceOption): boolean => {
  return item.id.trim() !== '' && item.name.trim() !== '';
};

export const getDefaultDigitalHumanFormState = (): DigitalHumanFormState =>
  createDefaultDigitalHumanFormState();

export const fetchDigitalHumanClientConfig = async (): Promise<DigitalHumanClientConfig> => {
  const fallback = getDefaultDigitalHumanClientConfig();
  const response = await GetDigitalHumanClientConfig();

  if (response?.code !== 200 || !response.result) {
    return fallback;
  }

  return {
    mobileUrl: response.result.mobileUrl || fallback.mobileUrl,
    pcUrl: response.result.pcUrl || fallback.pcUrl,
  };
};

export const fetchDigitalHumanListViewData = async (
  tab: DigitalHumanOwnerType,
  query?: { page?: number; pageSize?: number; keyword?: string; status?: string },
): Promise<DigitalHumanListViewData> => {
  // 列表卡片需要同时展示数字人本身和关联资源名称，因此在 service 层完成拼装
  const params: Record<string, unknown> = { tab };

  if (query?.page) params.pageNum = query.page;
  if (query?.pageSize) params.pageSize = query.pageSize;
  if (query?.keyword?.trim()) params.keyword = query.keyword.trim();
  if (query?.status?.trim()) params.status = query.status.trim();

  const results = await Promise.allSettled([
    GetDigitalHumanList(params),
    GetFigureList({ tab }),
    GetBackgroundList({ tab }),
    GetVoiceList({ tab }),
  ]);

  const listResponse = readSettledValue(results[0]);
  if (!listResponse?.result) {
    throw new Error('获取数字人列表失败');
  }

  const figures = filterItemsByOwner(
    extractRecords(results[1].status === 'fulfilled' ? results[1].value : null)
      .map((item) => mapDigitalHumanFigureOption(item))
      .filter(isValidFigureOption),
    tab,
  );
  const backgrounds = filterItemsByOwner(
    extractRecords(results[2].status === 'fulfilled' ? results[2].value : null)
      .map((item) => mapDigitalHumanBackgroundOption(item))
      .filter(isValidBackgroundOption),
    tab,
  );
  const voices = filterItemsByOwner(
    extractRecords(results[3].status === 'fulfilled' ? results[3].value : null)
      .map((item) => mapDigitalHumanVoiceOption(item))
      .filter(isValidVoiceOption),
    tab,
  );

  const figureMap = new Map(figures.map((item) => [item.id, item]));
  const backgroundMap = new Map(backgrounds.map((item) => [item.id, item]));
  const voiceMap = new Map(voices.map((item) => [item.id, item]));

  const items = filterItemsByOwner(
    (listResponse.result.records ?? [])
      .filter(isVisibleDigitalHuman)
      .map((item) => {
        const figure = figureMap.get(item.avatarId);
        const background = backgroundMap.get(item.backgroundId);
        const voice = voiceMap.get(item.voiceId);
        const mapped = mapDigitalHumanListItem(item);

        return {
          ...mapped,
          previewUrl: mapped.previewUrl || figure?.previewUrl || background?.previewUrl || '',
          figureName: figure?.name || '-',
          backgroundName: background?.name || '-',
          voiceName: voice?.name || mapped.voiceId || '-',
        } as DigitalHumanListItem;
      }),
    tab,
  );

  return {
    items,
    total: Number(listResponse.result.total ?? items.length),
  };
};

export const fetchDigitalHumanFormData = async (
  id: string,
): Promise<DigitalHumanFormViewData> => {
  const response = await GetDigitalHuman({ id });

  if (!response?.result?.id) {
    throw new Error('未找到数字人数据');
  }

  const digitalHuman = response.result;
  const ownerType: DigitalHumanOwnerType = digitalHuman.userId ? 'user' : 'system';

  return {
    formData: mapDigitalHumanFormState(digitalHuman),
    ownerType,
    selectedUserId: digitalHuman.userId,
    accessUrl: normalizeDigitalHumanAccessUrl(digitalHuman.accessUrl),
  };
};

export const fetchDigitalHumanResourceViewData = async (
  resourceTab: DigitalHumanOwnerType,
  isAdminUser: boolean,
): Promise<DigitalHumanResourceViewData> => {
  // 合并页依赖的下拉选项和关联资源表格一次性加载，页面不再各自解析接口字段
  const source = resourceTab === 'system' ? LibrarySource.SYSTEM : LibrarySource.USER;
  const results = await Promise.allSettled([
    GetFigureList({ tab: resourceTab }),
    GetBackgroundList({ tab: resourceTab }),
    GetVoiceList({ tab: resourceTab }),
    GetDocKnowledgeList({ tab: resourceTab }),
    GetQAKnowledgeList({ tab: resourceTab }),
    GetLibraryList({ source, page: 1, pageSize: 200 }, LibraryType.VIDEO, isAdminUser),
    GetLibraryList({ source, page: 1, pageSize: 200 }, LibraryType.DOC, isAdminUser),
  ]);

  const figures = filterItemsByOwner(
    extractRecords(results[0].status === 'fulfilled' ? results[0].value : null)
      .map((item) => mapDigitalHumanFigureOption(item))
      .filter(isValidFigureOption),
    resourceTab,
  );
  const backgrounds = filterItemsByOwner(
    extractRecords(results[1].status === 'fulfilled' ? results[1].value : null)
      .map((item) => mapDigitalHumanBackgroundOption(item))
      .filter(isValidBackgroundOption),
    resourceTab,
  );
  const voices = filterItemsByOwner(
    extractRecords(results[2].status === 'fulfilled' ? results[2].value : null)
      .map((item) => mapDigitalHumanVoiceOption(item))
      .filter(isValidVoiceOption),
    resourceTab,
  );

  const knowledgeOptions = filterItemsByOwner([
    ...extractRecords(results[3].status === 'fulfilled' ? results[3].value : null)
      .map((item) => mapDigitalHumanKnowledgeOption(item, 'doc'))
      .filter(isValidKnowledgeOption),
    ...extractRecords(results[4].status === 'fulfilled' ? results[4].value : null)
      .map((item) => mapDigitalHumanKnowledgeOption(item, 'qa'))
      .filter(isValidKnowledgeOption),
  ], resourceTab);

  const resourceOptions = filterItemsByOwner([
    ...extractRecords(results[5].status === 'fulfilled' ? results[5].value : null)
      .map((item) => mapDigitalHumanResourceOption(item, 'video'))
      .filter(isValidResourceOption),
    ...extractRecords(results[6].status === 'fulfilled' ? results[6].value : null)
      .map((item) => mapDigitalHumanResourceOption(item, 'doc'))
      .filter(isValidResourceOption),
  ], resourceTab);

  return {
    figures,
    backgrounds,
    voices,
    knowledgeOptions,
    resourceOptions,
  };
};

export const createDigitalHuman = async (
  payload: CreateDigitalHumanPayload,
): Promise<void> => {
  const requestData: Record<string, unknown> = {
    ...payload.formData,
  };

  // 普通用户创建时不显式传 userId，沿用服务端按当前登录态归属的旧行为
  if (payload.isAdminUser) {
    requestData.userId = payload.ownerType === 'system'
      ? ''
      : (payload.selectedUserId || '');
  }

  const response = await SaveDigitalHuman(requestData);
  assertSuccess(response, '创建失败');
};

export const updateDigitalHuman = async (
  payload: UpdateDigitalHumanPayload,
): Promise<void> => {
  const response = await UpdateDigitalHuman(
    {
      id: payload.id,
      ...payload.formData,
    },
  );
  assertSuccess(response as { code?: number; message?: string }, '保存失败');
};

export const deleteDigitalHuman = async (id: string): Promise<void> => {
  const response = await RemoveDigitalHuman({ id });
  assertSuccess(response as { code?: number; message?: string }, '删除失败');
};

export const toggleDigitalHumanEnabled = async (
  id: string,
  currentStatus: number,
): Promise<number> => {
  const nextStatus = currentStatus === 1 ? 2 : 1;
  const response = await ToggleDigitalHumanStatus({ id, status: nextStatus });
  assertSuccess(response as { code?: number; message?: string }, '状态更新失败');
  return nextStatus;
};

export const regenerateDigitalHumanAccessUrl = async (
  id: string,
): Promise<string> => {
  const response = await GenerateDigitalHumanUrl({ id });
  assertSuccess(response, '生成链接失败');
  return normalizeDigitalHumanAccessUrl(response?.result || '');
};
