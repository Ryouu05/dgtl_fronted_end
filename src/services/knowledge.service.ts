import {
  GetDocKnowledge,
  GetDocKnowledgeFileList,
  GetDocKnowledgeList,
  GetQAKnowledge,
  GetQAKnowledgeItemList,
  GetQAKnowledgeList,
  ImportQAItems,
  RemoveDocKnowledge,
  RemoveDocKnowledgeFile,
  RemoveQAItem,
  RemoveQAKnowledge,
  SaveDocKnowledge,
  SaveQAItem,
  SaveQAKnowledge,
  ToggleDocKnowledgeStatus,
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

const MAX_DOC_KNOWLEDGE_FILE_SIZE = 15 * 1024 * 1024;
const DOC_KNOWLEDGE_ALLOWED_EXTS = new Set(['pdf', 'doc', 'docx', 'txt', 'md']);
const DOC_KNOWLEDGE_UPLOAD_EVENT = 'doc-knowledge:upload-finished';

const validateDocKnowledgeFile = (file: File): void => {
  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  if (!DOC_KNOWLEDGE_ALLOWED_EXTS.has(ext)) {
    throw new Error(`文件格式不支持：${file.name}`);
  }
  if (file.size > MAX_DOC_KNOWLEDGE_FILE_SIZE) {
    throw new Error(`文件不能超过15MB：${file.name}`);
  }
};

const filterKnowledgeItemsByTab = <T extends { isPublic: boolean }>(
  items: T[],
  tab: KnowledgeTab,
): T[] => items.filter((item) => (tab === 'system' ? item.isPublic : !item.isPublic));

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

const buildDocKnowledgeUploadFormData = (
  kbId: string,
  file: File,
  userId?: string,
): FormData => {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('kb_id', kbId);
  formData.append('title', file.name);
  if (userId !== undefined) {
    formData.append('user_id', userId);
  }
  return formData;
};

const dispatchDocKnowledgeUploadFinished = (kbId: string) => {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent(DOC_KNOWLEDGE_UPLOAD_EVENT, {
        detail: { kbId },
      }),
    );
  }
};

export const subscribeDocKnowledgeUploadFinished = (
  listener: (kbId: string) => void,
): (() => void) => {
  if (typeof window === 'undefined') {
    return () => {};
  }

  const handler = (event: Event) => {
    const customEvent = event as CustomEvent<{ kbId?: string }>;
    const kbId = customEvent.detail?.kbId?.trim();
    if (kbId) {
      listener(kbId);
    }
  };

  window.addEventListener(DOC_KNOWLEDGE_UPLOAD_EVENT, handler);
  return () => window.removeEventListener(DOC_KNOWLEDGE_UPLOAD_EVENT, handler);
};

export const fetchKnowledgeOverviewViewData = async (
  tab: KnowledgeTab,
): Promise<KnowledgeOverviewViewData> => {
  const [docResponse, qaResponse] = await Promise.allSettled([
    GetDocKnowledgeList({ tab }),
    GetQAKnowledgeList({ tab }),
  ]);

  const docResult = docResponse.status === 'fulfilled' ? docResponse.value : null;
  const qaResult = qaResponse.status === 'fulfilled' ? qaResponse.value : null;

  const docItems = filterKnowledgeItemsByTab(
    (docResult?.result?.records ?? [])
      .filter(isVisibleKnowledge)
      .map(mapDocKnowledgeListItem),
    tab,
  );
  const qaItems = filterKnowledgeItemsByTab(
    (qaResult?.result?.records ?? [])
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
  const response = await GetDocKnowledgeFileList({ kbId, withContent: true });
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
    throw new Error('请至少上传一个文件');
  }

  const knowledgeName = payload.name.trim();
  if (!knowledgeName) {
    throw new Error('请输入知识库名称');
  }

  files.forEach((file) => validateDocKnowledgeFile(file));

  const createResponse = await SaveDocKnowledge({
    name: knowledgeName,
    description: payload.description,
    ...(payload.userId !== undefined ? { userId: payload.userId } : {}),
  });
  const kbId = resolveKnowledgeId(createResponse?.result, '创建文档知识库失败');

  void Promise.allSettled(
    files.map((file) =>
      UploadDocKnowledgeFile(
        buildDocKnowledgeUploadFormData(kbId, file, payload.userId),
      ),
    ),
  ).finally(() => {
    dispatchDocKnowledgeUploadFinished(kbId);
  });

  return kbId;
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
  const nextStatus = currentStatus === 1 ? 2 : 1;

  await ToggleDocKnowledgeStatus({
    id,
    status: nextStatus,
  });

  return nextStatus;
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
  validateDocKnowledgeFile(file);
  await UploadDocKnowledgeFile(
    buildDocKnowledgeUploadFormData(kbId, file),
    onUploadProgress,
  );
  dispatchDocKnowledgeUploadFinished(kbId);
};

export const deleteDocKnowledgeFile = async (id: string): Promise<void> => {
  await RemoveDocKnowledgeFile({ id });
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
