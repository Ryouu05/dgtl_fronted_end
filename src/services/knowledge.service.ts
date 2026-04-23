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
  // 获取文档ID对应的所有分块
  const response = await GetDocKnowledgeFileList({ kbId });

  // 同时获取文档信息，用于显示文档名称
  let docFileName = '';
  let docTitle = '';
  let docName = '';
  try {
    const docResponse = await GetDocKnowledge({ id: kbId }) as Record<string, unknown>;
    const docResult = docResponse?.result as Record<string, unknown> | undefined;
    docFileName = String(docResult?.file_name ?? docResult?.fileName ?? '').trim();
    docTitle = String(docResult?.title ?? docResult?.Title ?? '').trim();
    docName = String(docResult?.name ?? docResult?.Name ?? '').trim();
  } catch (e) {
    // 忽略错误
  }

  // 如果有文档标题，优先使用；其次文件名；最后Name字段
  const baseName = docTitle || docFileName || docName || '';

  const chunks = (response?.result?.records ?? []) as unknown[];
  return chunks.map((chunk: unknown, index: number) => {
    const chunkRecord = chunk as Record<string, unknown>;
    const chunkIndex = Number(chunkRecord.chunk_index ?? index);

    // 显示格式：文档名 - 分块X
    let fileName = baseName ? `${baseName} - 分块 ${chunkIndex + 1}` : `分块 ${chunkIndex + 1}`;

    // 如果分块有自己的名称，优先使用
    const chunkName = String(chunkRecord.name ?? '').trim();
    if (chunkName && chunkName !== `分块 ${chunkIndex + 1}`) {
      fileName = chunkName;
    }

    const tokenCount = Number(chunkRecord.token_count ?? 0);
    const fileSize = tokenCount > 0 ? `${tokenCount} tokens` : '-';

    const fileType = String(chunkRecord.content_type ?? 'TXT').toUpperCase();
    const createdAt = Number(chunkRecord.created_at ?? Date.now());
    const status = Number(chunkRecord.status ?? 1) === 0 ? 'parsing' : 'completed';

    // 获取分块内容
    const content = String(chunkRecord.content ?? '').trim();

    return {
      id: String(chunkRecord.id ?? ''),
      name: fileName,
      size: fileSize,
      type: fileType,
      uploadTime: new Date(createdAt).toLocaleString('zh-CN'),
      uploadedAt: createdAt,
      status,
      content,
      tokenCount,
      chunkIndex,
    };
  });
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

  // 如果没有提供名称，使用第一个文件的文件名（去掉扩展名）作为知识库名称
  const knowledgeName = payload.name?.trim() || (() => {
    const firstFileName = files[0].name;
    // 去掉文件扩展名
    const lastDotIndex = firstFileName.lastIndexOf('.');
    return lastDotIndex > 0 ? firstFileName.slice(0, lastDotIndex) : firstFileName;
  })();

  // 直接上传文件到 KB 服务，返回第一个文档的 ID 作为知识库标识
  let firstDocId = '';
  for (const file of files) {
    validateDocKnowledgeFile(file);
    const formData = new FormData();
    formData.append('file', file);
    // name: 知识库名称，title: 原始文件名
    formData.append('name', knowledgeName);  // 知识库名称（使用文件名或用户输入）
    formData.append('title', file.name);    // 原始文件名
    if (payload.userId !== undefined) {
      formData.append('user_id', payload.userId);
    }
    const uploadResponse = await UploadDocKnowledgeFile(formData);

    if (!firstDocId) {
      const docId = String(uploadResponse?.result || '').trim();
      firstDocId = resolveKnowledgeId(docId, '上传文档失败，未返回文档ID');
    }
  }

  return resolveKnowledgeId(firstDocId, '创建文档知识库失败');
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
  // 新接口体系无独立 update，此函数保留签名供页面调用，实际为空操作
  void id;
  void payload;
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
  validateDocKnowledgeFile(file);
  const formData = new FormData();
  formData.append('file', file);
  formData.append('title', file.name);
  await UploadDocKnowledgeFile(formData, onUploadProgress);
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
