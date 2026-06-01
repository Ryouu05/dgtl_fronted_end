import { GetKBKnowledgeBaseList, GetQAKnowledgeList } from '@/services/api/knowledge';
import { GetLibraryList } from '@/services/api/resourceLibrary';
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
import { extractErrorMessage } from '@/utils/error';

const assertSuccess = (
  response: { code?: number; message?: string; msg?: string } | undefined,
  fallbackMessage: string,
): void => {
  if (response?.code !== 200) {
    throw new Error(extractErrorMessage(response, fallbackMessage));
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

const filterAssignableItems = <T extends { userId: string }>(
  items: T[],
  isAdminUser: boolean,
  resourceTab: DigitalHumanOwnerType,
  selectedUserId?: string,
): T[] => {
  if (resourceTab === 'system') {
    return filterItemsByOwner(items, 'system');
  }

  const normalizedSelectedUserId = selectedUserId?.trim() || '';

  if (isAdminUser) {
    if (!normalizedSelectedUserId) {
      return filterItemsByOwner(items, 'system');
    }

    return items.filter((item) => {
      const ownerId = item.userId.trim();
      return ownerId === '' || ownerId === normalizedSelectedUserId;
    });
  }

  return items;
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

const DIGITAL_HUMAN_RESOURCE_PAGE_SIZE = 200;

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
  query?: { page?: number; pageSize?: number; keyword?: string; status?: string; sortColumn?: string; sortType?: string },
): Promise<DigitalHumanListViewData> => {
  // 列表卡片需要同时展示数字人本身和关联资源名称，因此在 service 层完成拼装
  const params: Record<string, unknown> = { tab };

  if (query?.page) params.pageNum = query.page;
  if (query?.pageSize) params.pageSize = query.pageSize;
  if (query?.keyword?.trim()) params.keyword = query.keyword.trim();
  if (query?.status?.trim()) params.status = query.status.trim();
  if (query?.sortColumn) params.sortColumn = query.sortColumn;
  if (query?.sortType) params.sortType = query.sortType;

  // 获取数字人列表时，关联资源需要同时包含公共资源和用户资源
  // 这样才能正确显示数字人的预览图和资源名称
  const resourceResults = await Promise.allSettled([
    GetFigureList({ tab: 'system', pageNum: 1, pageSize: DIGITAL_HUMAN_RESOURCE_PAGE_SIZE }),
    GetBackgroundList({ tab: 'system', pageNum: 1, pageSize: DIGITAL_HUMAN_RESOURCE_PAGE_SIZE }),
    GetVoiceList({ tab: 'system', pageNum: 1, pageSize: DIGITAL_HUMAN_RESOURCE_PAGE_SIZE }),
  ]);

  // 如果是用户tab，还需要获取用户资源
  let userResourceResults: PromiseSettledResult<unknown>[] = [];
  if (tab === 'user') {
    userResourceResults = await Promise.allSettled([
      GetFigureList({ tab: 'user', pageNum: 1, pageSize: DIGITAL_HUMAN_RESOURCE_PAGE_SIZE }),
      GetBackgroundList({ tab: 'user', pageNum: 1, pageSize: DIGITAL_HUMAN_RESOURCE_PAGE_SIZE }),
      GetVoiceList({ tab: 'user', pageNum: 1, pageSize: DIGITAL_HUMAN_RESOURCE_PAGE_SIZE }),
    ]);
  }

  const results = await Promise.allSettled([
    GetDigitalHumanList(params),
  ]);

  const listResponse = readSettledValue(results[0]);
  if (!listResponse?.result) {
    throw new Error('获取数字人列表失败');
  }

  // 合并system和user两个tab的资源数据，确保能正确匹配所有关联资源
  const allFigures = [
    ...extractRecords(resourceResults[0].status === 'fulfilled' ? resourceResults[0].value : null)
      .map((item) => mapDigitalHumanFigureOption(item))
      .filter(isValidFigureOption),
    ...(tab === 'user' ? extractRecords(userResourceResults[0].status === 'fulfilled' ? userResourceResults[0].value : null)
      .map((item) => mapDigitalHumanFigureOption(item))
      .filter(isValidFigureOption) : []),
  ];

  const allBackgrounds = [
    ...extractRecords(resourceResults[1].status === 'fulfilled' ? resourceResults[1].value : null)
      .map((item) => mapDigitalHumanBackgroundOption(item))
      .filter(isValidBackgroundOption),
    ...(tab === 'user' ? extractRecords(userResourceResults[1].status === 'fulfilled' ? userResourceResults[1].value : null)
      .map((item) => mapDigitalHumanBackgroundOption(item))
      .filter(isValidBackgroundOption) : []),
  ];

  const allVoices = [
    ...extractRecords(resourceResults[2].status === 'fulfilled' ? resourceResults[2].value : null)
      .map((item) => mapDigitalHumanVoiceOption(item))
      .filter(isValidVoiceOption),
    ...(tab === 'user' ? extractRecords(userResourceResults[2].status === 'fulfilled' ? userResourceResults[2].value : null)
      .map((item) => mapDigitalHumanVoiceOption(item))
      .filter(isValidVoiceOption) : []),
  ];

  // 使用Map去重，避免重复资源
  const figuresMap = new Map(allFigures.map(item => [item.id, item]));
  const backgroundsMap = new Map(allBackgrounds.map(item => [item.id, item]));
  const voicesMap = new Map(allVoices.map(item => [item.id, item]));

  // 后端已经按 tab 正确筛选数据，前端无需再次过滤
  const items = (listResponse.result.records ?? [])
    .filter(isVisibleDigitalHuman)
    .map((item) => {
      const figure = figuresMap.get(item.avatarId);
      const background = backgroundsMap.get(item.backgroundId);
      const voice = voicesMap.get(item.voiceId);
      const mapped = mapDigitalHumanListItem(item);

      return {
        ...mapped,
        previewUrl: mapped.previewUrl || figure?.previewUrl || background?.previewUrl || '',
        figureName: figure?.name || '-',
        backgroundName: background?.name || '-',
        voiceName: voice?.name || mapped.voiceId || '-',
      } as DigitalHumanListItem;
    });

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
  selectedUserId?: string,
): Promise<DigitalHumanResourceViewData> => {
  // 管理员新建系统数字人：只显示系统资源
  // 管理员为用户创建数字人：显示系统资源 + 该用户的资源
  // 普通用户：显示系统资源 + 自己的资源
  const tabsToFetch: Array<'system' | 'user'> = ['system'];

  // 如果是为用户创建数字人（有selectedUserId），或者普通用户，才加载用户资源
  if (selectedUserId || (!isAdminUser && resourceTab === 'user')) {
    tabsToFetch.push('user');
  }

  // 为每个tab创建一组请求
  const allResults = await Promise.all(
    tabsToFetch.map(async (tab) => {
      const source = tab === 'system' ? LibrarySource.SYSTEM : LibrarySource.USER;
      return Promise.allSettled([
        GetFigureList({
          tab,
          pageNum: 1,
          pageSize: DIGITAL_HUMAN_RESOURCE_PAGE_SIZE,
        }),
        GetBackgroundList({
          tab,
          pageNum: 1,
          pageSize: DIGITAL_HUMAN_RESOURCE_PAGE_SIZE,
        }),
        GetVoiceList({
          tab,
          pageNum: 1,
          pageSize: DIGITAL_HUMAN_RESOURCE_PAGE_SIZE,
        }),
        GetKBKnowledgeBaseList({
          tab,
          pageNum: 1,
          pageSize: DIGITAL_HUMAN_RESOURCE_PAGE_SIZE,
        }),
        GetQAKnowledgeList({
          tab,
          pageNum: 1,
          pageSize: DIGITAL_HUMAN_RESOURCE_PAGE_SIZE,
        }),
        GetLibraryList({ source, page: 1, pageSize: 200 }, LibraryType.VIDEO, isAdminUser),
        GetLibraryList({ source, page: 1, pageSize: 200 }, LibraryType.DOC, isAdminUser),
      ]);
    })
  );

  // 合并所有tab的结果，去重
  const figuresMap = new Map<string, DigitalHumanFigureOption>();
  const backgroundsMap = new Map<string, DigitalHumanBackgroundOption>();
  const voicesMap = new Map<string, DigitalHumanVoiceOption>();
  const knowledgeMap = new Map<string, DigitalHumanKnowledgeOption>();
  const resourceMap = new Map<string, DigitalHumanResourceOption>();

  allResults.forEach((results) => {
    extractRecords(results[0].status === 'fulfilled' ? results[0].value : null)
      .map((item) => mapDigitalHumanFigureOption(item))
      .filter(isValidFigureOption)
      .forEach(item => figuresMap.set(item.id, item));

    extractRecords(results[1].status === 'fulfilled' ? results[1].value : null)
      .map((item) => mapDigitalHumanBackgroundOption(item))
      .filter(isValidBackgroundOption)
      .forEach(item => backgroundsMap.set(item.id, item));

    extractRecords(results[2].status === 'fulfilled' ? results[2].value : null)
      .map((item) => mapDigitalHumanVoiceOption(item))
      .filter(isValidVoiceOption)
      .forEach(item => voicesMap.set(item.id, item));

    [
      ...extractRecords(results[3].status === 'fulfilled' ? results[3].value : null)
        .map((item) => mapDigitalHumanKnowledgeOption(item, 'doc'))
        .filter(isValidKnowledgeOption),
      ...extractRecords(results[4].status === 'fulfilled' ? results[4].value : null)
        .map((item) => mapDigitalHumanKnowledgeOption(item, 'qa'))
        .filter(isValidKnowledgeOption),
    ].forEach(item => knowledgeMap.set(item.id, item));

    [
      ...extractRecords(results[5].status === 'fulfilled' ? results[5].value : null)
        .map((item) => mapDigitalHumanResourceOption(item, 'video'))
        .filter(isValidResourceOption),
      ...extractRecords(results[6].status === 'fulfilled' ? results[6].value : null)
        .map((item) => mapDigitalHumanResourceOption(item, 'doc'))
        .filter(isValidResourceOption),
    ].forEach(item => resourceMap.set(item.id, item));
  });

  const allFigures = Array.from(figuresMap.values());
  const allBackgrounds = Array.from(backgroundsMap.values());
  const allVoices = Array.from(voicesMap.values());
  const allKnowledgeOptions = Array.from(knowledgeMap.values());
  const allResourceOptions = Array.from(resourceMap.values());

  return {
    figures: filterAssignableItems(allFigures, isAdminUser, resourceTab, selectedUserId),
    backgrounds: filterAssignableItems(allBackgrounds, isAdminUser, resourceTab, selectedUserId),
    voices: filterAssignableItems(allVoices, isAdminUser, resourceTab, selectedUserId),
    knowledgeOptions: filterAssignableItems(allKnowledgeOptions, isAdminUser, resourceTab, selectedUserId),
    resourceOptions: filterAssignableItems(allResourceOptions, isAdminUser, resourceTab, selectedUserId),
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
