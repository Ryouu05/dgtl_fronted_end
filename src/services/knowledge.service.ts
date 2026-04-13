import {
  GetDocKnowledge,
  GetDocKnowledgeFileList,
  GetDocKnowledgeList,
  GetQAKnowledge,
  GetQAKnowledgeItemList,
  GetQAKnowledgeList,
  ImportQAItems,
  RemoveDocKnowledge,
  RemoveQAItem,
  RemoveQAKnowledge,
  SaveQAItem,
  SaveQAKnowledge,
  ToggleQAKnowledgeStatus,
  UpdateDocKnowledge,
  UpdateQAItem,
  UpdateQAKnowledge,
  UploadDocKnowledgeFile,
} from '@/services/api/knowledge';
import {
  isVisibleKnowledge,
  isVisibleQaKnowledgeItem,
  mapDocKnowledgeFileItem,
  mapDocKnowledgeListItem,
  mapDocKnowledgeOverviewItem,
  mapQaKnowledgeListItem,
  mapQaKnowledgeOverviewItem,
  mapQaKnowledgePairItem,
} from '@/services/mappers/knowledge.mapper';
import type {
  CreateDocKnowledgePayload,
  CreateQaKnowledgePayload,
  DocKnowledgeDetailItem,
  DocKnowledgeDetailViewData,
  DocKnowledgeFileItem,
  DocKnowledgeListViewData,
  KnowledgeOverviewViewData,
  KnowledgeTab,
  QaKnowledgeDetailItem,
  QaKnowledgeDetailViewData,
  QaKnowledgeListViewData,
  QaKnowledgePairItem,
  SaveQaKnowledgeItemPayload,
  UpdateKnowledgePayload,
  UpdateQaKnowledgeItemPayload,
} from '@/types/knowledge.types';

const filterKnowledgeItemsByTab = <T extends { isPublic: boolean }>(
  items: T[],
  tab: KnowledgeTab,
): T[] => {
  return items.filter((item) => {
    return tab === 'system' ? item.isPublic : !item.isPublic;
  });
};

const resolveKnowledgeId = (
  value: string | undefined,
  errorMessage: string,
): string => {
  const knowledgeId = value?.trim() || '';
  if (!knowledgeId) {
    throw new Error(errorMessage);
  }

  return knowledgeId;
};

export const fetchKnowledgeOverviewViewData = async (
  tab: KnowledgeTab,
): Promise<KnowledgeOverviewViewData> => {
  const [docResponse, qaResponse] = await Promise.all([
    GetDocKnowledgeList({ tab }),
    GetQAKnowledgeList({ tab }),
  ]);

  const docItems = filterKnowledgeItemsByTab(
    (docResponse?.result?.records ?? [])
      .filter(isVisibleKnowledge)
      .map(mapDocKnowledgeListItem),
    tab,
  );
  const qaItems = filterKnowledgeItemsByTab(
    (qaResponse?.result?.records ?? [])
      .filter(isVisibleKnowledge)
      .map(mapQaKnowledgeListItem),
    tab,
  );

  return {
    items: [
      ...docItems.map(mapDocKnowledgeOverviewItem),
      ...qaItems.map(mapQaKnowledgeOverviewItem),
    ],
  };
};

export const fetchDocKnowledgeListViewData = async (
  tab: KnowledgeTab,
): Promise<DocKnowledgeListViewData> => {
  const response = await GetDocKnowledgeList({ tab });
  const items = filterKnowledgeItemsByTab(
    (response?.result?.records ?? [])
      .filter(isVisibleKnowledge)
      .map(mapDocKnowledgeListItem),
    tab,
  );

  return { items };
};

export const fetchQaKnowledgeListViewData = async (
  tab: KnowledgeTab,
): Promise<QaKnowledgeListViewData> => {
  const response = await GetQAKnowledgeList({ tab });
  const items = filterKnowledgeItemsByTab(
    (response?.result?.records ?? [])
      .filter(isVisibleKnowledge)
      .map(mapQaKnowledgeListItem),
    tab,
  );

  return { items };
};

export const fetchDocKnowledgeDetail = async (
  id: string,
): Promise<DocKnowledgeDetailItem> => {
  const response = await GetDocKnowledge({ id });
  const knowledge = response?.result;

  if (!knowledge || !isVisibleKnowledge(knowledge)) {
    throw new Error('未找到文档知识库');
  }

  return mapDocKnowledgeListItem(knowledge);
};

export const fetchDocKnowledgeFiles = async (
  kbId: string,
): Promise<DocKnowledgeFileItem[]> => {
  const response = await GetDocKnowledgeFileList({ kbId });

  return (response?.result?.records ?? []).map(mapDocKnowledgeFileItem);
};

export const fetchDocKnowledgeDetailViewData = async (
  id: string,
): Promise<DocKnowledgeDetailViewData> => {
  const [knowledge, files] = await Promise.all([
    fetchDocKnowledgeDetail(id),
    fetchDocKnowledgeFiles(id),
  ]);

  return { knowledge, files };
};

export const fetchQaKnowledgeDetail = async (
  id: string,
): Promise<QaKnowledgeDetailItem> => {
  const response = await GetQAKnowledge({ id });
  const knowledge = response?.result;

  if (!knowledge || !isVisibleKnowledge(knowledge)) {
    throw new Error('未找到问答知识库');
  }

  return mapQaKnowledgeListItem(knowledge);
};

export const fetchQaKnowledgeItems = async (
  kbId: string,
): Promise<QaKnowledgePairItem[]> => {
  const response = await GetQAKnowledgeItemList({
    kbId,
    page: 1,
    pageSize: 1000,
  });

  return (response?.result?.records ?? [])
    .filter(isVisibleQaKnowledgeItem)
    .map(mapQaKnowledgePairItem);
};

export const fetchQaKnowledgeDetailViewData = async (
  id: string,
): Promise<QaKnowledgeDetailViewData> => {
  const [knowledge, items] = await Promise.all([
    fetchQaKnowledgeDetail(id),
    fetchQaKnowledgeItems(id),
  ]);

  return { knowledge, items };
};

export const createDocKnowledge = async (
  payload: CreateDocKnowledgePayload,
): Promise<string> => {
  const files = payload.files ?? [];

  if (files.length === 0) {
    throw new Error('文档知识库新接口要求至少上传一个文件');
  }

  let firstDocumentId = '';
  for (const file of files) {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('title', payload.name || file.name);
    const uploadResponse = await UploadDocKnowledgeFile(formData);

    if (!firstDocumentId) {
      // 调试：打印响应结构
      console.log('[Knowledge] 上传文档响应:', uploadResponse);

      // 尝试多种方式提取文档 ID
      let docId = '';
      if (typeof uploadResponse?.result === 'object' && uploadResponse?.result !== null) {
        docId = uploadResponse.result.id || uploadResponse.result.ID || '';
      } else if (typeof uploadResponse?.result === 'string') {
        docId = uploadResponse.result;
      }

      // 如果还是没有，尝试直接从响应中获取
      if (!docId) {
        docId = uploadResponse?.id || uploadResponse?.ID || uploadResponse?.data || '';
      }

      console.log('[Knowledge] 提取的文档ID:', docId);
      firstDocumentId = resolveKnowledgeId(docId, '上传文档失败，未返回文档ID');
    }
  }

  return resolveKnowledgeId(firstDocumentId, '创建文档知识库失败');
};

export const createQaKnowledge = async (
  payload: CreateQaKnowledgePayload,
): Promise<string> => {
  const response = await SaveQAKnowledge({
    name: payload.name,
    description: payload.description,
    ...(payload.userId !== undefined ? { userId: payload.userId } : {}),
  });
  const kbId = resolveKnowledgeId(response?.result, '创建问答知识库失败');

  if (payload.inputType === 'upload') {
    for (const file of payload.files ?? []) {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('kbId', kbId);
      await ImportQAItems(formData);
    }
  }

  if (payload.inputType === 'manual') {
    const pairs = payload.pairs ?? [];
    for (const pair of pairs) {
      if (!pair.question.trim() || !pair.answer.trim()) {
        continue;
      }

      await SaveQAItem({
        kbId,
        question: pair.question,
        answer: pair.answer,
      });
    }
  }

  return kbId;
};

export const updateDocKnowledge = async (
  id: string,
  payload: UpdateKnowledgePayload,
): Promise<void> => {
  await UpdateDocKnowledge({
    id,
    ...payload,
  });
};

export const updateQaKnowledge = async (
  id: string,
  payload: UpdateKnowledgePayload,
): Promise<void> => {
  await UpdateQAKnowledge({
    id,
    ...payload,
  });
};

export const deleteDocKnowledge = async (id: string): Promise<void> => {
  await RemoveDocKnowledge({ id });
};

export const deleteQaKnowledge = async (id: string): Promise<void> => {
  await RemoveQAKnowledge({ id });
};

export const toggleDocKnowledgeEnabled = async (
  id: string,
  currentStatus: number,
): Promise<number> => {
  void id;
  void currentStatus;
  throw new Error('标准文档知识库接口暂不支持启用/禁用切换');
};

export const toggleQaKnowledgeEnabled = async (
  id: string,
  currentStatus: number,
): Promise<number> => {
  const nextStatus = currentStatus === 1 ? 2 : 1;

  await ToggleQAKnowledgeStatus({
    id,
    status: nextStatus,
  });

  return nextStatus;
};

export const uploadDocKnowledgeFile = async (
  kbId: string,
  file: File,
  onUploadProgress?: (e: ProgressEvent) => void,
): Promise<void> => {
  void kbId;
  void file;
  void onUploadProgress;
  throw new Error('标准文档知识库暂不支持在详情页向现有文档追加上传，请返回列表重新新建文档');
};

export const deleteDocKnowledgeFile = async (id: string): Promise<void> => {
  void id;
  throw new Error('标准文档知识库接口暂不支持单独删除分块');
};

export const createQaKnowledgeItem = async (
  payload: SaveQaKnowledgeItemPayload,
): Promise<void> => {
  await SaveQAItem(payload);
};

export const updateQaKnowledgeItem = async (
  payload: UpdateQaKnowledgeItemPayload,
): Promise<void> => {
  await UpdateQAItem(payload);
};

export const deleteQaKnowledgeItem = async (id: string): Promise<void> => {
  await RemoveQAItem({ id });
};
