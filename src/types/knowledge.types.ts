export type KnowledgeTab = 'system' | 'mine';

export type KnowledgeType = 'doc' | 'qa';

export type KnowledgeOwnerType = 'system' | 'user';

export type KnowledgeStatus = 'enabled' | 'disabled';

export type KnowledgeQaInputType = 'upload' | 'manual';

export type KnowledgeFileStatus = 'completed' | 'parsing';

export interface KnowledgeListDto<T> {
  records: T[];
  list: T[];
  content: T[];
  data: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface BaseKnowledgeDto {
  id: string;
  name: string;
  description: string;
  status: number;
  userId: string;
  createTime: number;
  updateTime: number;
  updateTimeLabel: string;
}

export interface DocKnowledgeDto extends BaseKnowledgeDto {
  kbId?: string;
  fileName?: string;
  fileType?: string;
  fileSize?: number;
  totalChunks?: number;
  totalTokens?: number;
  sourceUrl?: string;
  fileCount: number;
}

export interface QaKnowledgeDto extends BaseKnowledgeDto {
  qaCount: number;
}

export interface DocKnowledgeFileDto {
  id: string;
  documentId?: string;
  kbId?: string;
  name: string;
  fileSize: number;
  fileType: string;
  uploadTime: number;
  uploadTimeLabel: string;
  status: KnowledgeFileStatus;
  content?: string;
  chunkIndex?: number;
  sourceUrl?: string;
}

export interface QaKnowledgeItemDto {
  id: string;
  question: string;
  answer: string;
}

export interface KnowledgeOverviewItem {
  id: string;
  name: string;
  type: KnowledgeType;
  contentCount: number;
  contentUnit: string;
  status: KnowledgeStatus;
  statusCode: number;
  updateTime: string;
  updatedAt: number;
  userId: string | null;
  isPublic: boolean;
}

export interface KnowledgeOverviewViewData {
  items: KnowledgeOverviewItem[];
}

export interface DocKnowledgeListItem {
  id: string;
  name: string;
  description: string;
  docCount: number;
  status: KnowledgeStatus;
  statusCode: number;
  updateTime: string;
  updatedAt: number;
  userId: string | null;
  isPublic: boolean;
}

export interface QaKnowledgeListItem {
  id: string;
  name: string;
  description: string;
  qaCount: number;
  status: KnowledgeStatus;
  statusCode: number;
  updateTime: string;
  updatedAt: number;
  userId: string | null;
  isPublic: boolean;
}

export interface DocKnowledgeListViewData {
  items: DocKnowledgeListItem[];
}

export interface QaKnowledgeListViewData {
  items: QaKnowledgeListItem[];
}

export interface DocKnowledgeDetailItem extends DocKnowledgeListItem {}

export interface QaKnowledgeDetailItem extends QaKnowledgeListItem {}

export interface DocKnowledgeFileItem {
  id: string;
  documentId?: string;
  name: string;
  size: string;
  type: string;
  uploadTime: string;
  uploadedAt: number;
  status: KnowledgeFileStatus;
  content?: string;
  tokenCount?: number;
  chunkIndex?: number;
}

export interface QaKnowledgePairItem {
  id: string;
  question: string;
  answer: string;
}

export interface DocKnowledgeDetailViewData {
  knowledge: DocKnowledgeDetailItem;
  files: DocKnowledgeFileItem[];
}

export interface QaKnowledgeDetailViewData {
  knowledge: QaKnowledgeDetailItem;
  items: QaKnowledgePairItem[];
}

export interface CreateKnowledgePayload {
  name: string;
  description: string;
  userId?: string;
}

export interface UpdateKnowledgePayload {
  id?: string;
  name?: string;
  description?: string;
  status?: number;
}

export interface CreateDocKnowledgePayload extends CreateKnowledgePayload {
  files?: File[];
}

export interface CreateQaKnowledgePayload extends CreateKnowledgePayload {
  inputType: KnowledgeQaInputType;
  files?: File[];
  pairs?: Array<{
    question: string;
    answer: string;
  }>;
}

export interface SaveQaKnowledgeItemPayload {
  kbId: string;
  question: string;
  answer: string;
}

export interface UpdateQaKnowledgeItemPayload
  extends SaveQaKnowledgeItemPayload {
  id: string;
}
