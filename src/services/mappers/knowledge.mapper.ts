import type {
  BaseKnowledgeDto,
  CreateKnowledgePayload,
  DocKnowledgeDto,
  DocKnowledgeFileDto,
  DocKnowledgeFileItem,
  DocKnowledgeListItem,
  KnowledgeFileStatus,
  KnowledgeOverviewItem,
  KnowledgeStatus,
  QaKnowledgeDto,
  QaKnowledgeItemDto,
  QaKnowledgeListItem,
  QaKnowledgePairItem,
  SaveQaKnowledgeItemPayload,
  UpdateKnowledgePayload,
  UpdateQaKnowledgeItemPayload,
} from '@/types/knowledge.types';

type RecordLike = Record<string, unknown>;

const EMPTY_TIME_LABEL = '-';
const INVALID_ID_VALUES = new Set(['', 'null', 'undefined']);

const asRecord = (value: unknown): RecordLike => {
  if (typeof value === 'object' && value !== null) {
    return value as RecordLike;
  }

  return {};
};

const hasOwn = (source: RecordLike, key: string): boolean =>
  Object.prototype.hasOwnProperty.call(source, key);

const getByPath = (source: unknown, path: string): unknown => {
  return path.split('.').reduce<unknown>((current, segment) => {
    if (typeof current !== 'object' || current === null) {
      return undefined;
    }

    return (current as RecordLike)[segment];
  }, source);
};

const pickValue = (source: unknown, paths: string[]): unknown => {
  for (const path of paths) {
    const value = getByPath(source, path);
    if (value !== undefined && value !== null && value !== '') {
      return value;
    }
  }

  return undefined;
};

const pickString = (
  source: unknown,
  paths: string[],
  fallback = '',
): string => {
  const value = pickValue(source, paths);
  if (value === undefined) {
    return fallback;
  }

  return String(value);
};

const pickNumber = (
  source: unknown,
  paths: string[],
  fallback = 0,
): number => {
  const value = pickValue(source, paths);
  if (value === undefined) {
    return fallback;
  }

  const numericValue = Number(value);
  return Number.isFinite(numericValue) ? numericValue : fallback;
};

const toTimestamp = (value: unknown): number => {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value > 0 ? value : 0;
  }

  if (typeof value === 'string') {
    const trimmedValue = value.trim();
    if (!trimmedValue) {
      return 0;
    }

    const numericValue = Number(trimmedValue);
    if (Number.isFinite(numericValue) && numericValue > 0) {
      return numericValue;
    }

    const parsedValue = Date.parse(trimmedValue);
    return Number.isNaN(parsedValue) ? 0 : parsedValue;
  }

  return 0;
};

const formatDateTime = (value: unknown): string => {
  if (value === null || value === undefined || value === '') {
    return EMPTY_TIME_LABEL;
  }

  const timestamp = toTimestamp(value);
  if (timestamp > 0 && (typeof value === 'number' || /^\d+$/.test(String(value)))) {
    return new Date(timestamp).toLocaleString('zh-CN');
  }

  if (typeof value === 'string') {
    return value;
  }

  return EMPTY_TIME_LABEL;
};

const pickDateTime = (
  source: unknown,
  paths: string[],
): { timestamp: number; label: string } => {
  const value = pickValue(source, paths);

  return {
    timestamp: toTimestamp(value),
    label: formatDateTime(value),
  };
};

const getKnowledgeTimePaths = (): string[] => [
  'UpdateAt',
  'updateAt',
  'UpdateTime',
  'updateTime',
  'CreateAt',
  'createAt',
  'CreateTime',
  'createTime',
  'baseEntity.updateAt',
  'baseEntity.updateTime',
  'baseEntity.createAt',
  'baseEntity.createTime',
];

export const normalizeKnowledgeStatusCode = (value: unknown): number => {
  return Number(value) === 1 ? 1 : 2;
};

const toKnowledgeStatus = (statusCode: number): KnowledgeStatus => {
  return statusCode === 1 ? 'enabled' : 'disabled';
};

const mapBaseKnowledgeDto = (input: unknown): BaseKnowledgeDto => {
  const record = asRecord(input);
  const updateTime = pickDateTime(record, getKnowledgeTimePaths());
  const createTime = toTimestamp(
    pickValue(record, [
      'CreateAt',
      'createAt',
      'CreateTime',
      'createTime',
      'baseEntity.createAt',
      'baseEntity.createTime',
    ]),
  );

  return {
    id: pickString(record, ['id', 'Id', 'baseEntity.id']),
    name: pickString(record, ['name', 'Name', 'baseEntity.name']),
    description: pickString(record, ['description', 'Description', 'desc', 'Desc']),
    status: normalizeKnowledgeStatusCode(
      pickValue(record, ['status', 'Status']),
    ),
    userId: pickString(record, ['userId', 'UserId', 'user_id']).trim(),
    createTime,
    updateTime: updateTime.timestamp,
    updateTimeLabel: updateTime.label,
  };
};

export const mapDocKnowledgeDto = (input: unknown): DocKnowledgeDto => {
  const base = mapBaseKnowledgeDto(input);
  const record = asRecord(input);
  const kbId = pickString(record, ['kb_id', 'kbId', 'KBID', 'KbId'], '');
  const totalChunks = pickNumber(record, ['total_chunks', 'totalChunks', 'FileCount', 'fileCount'], 0);
  const totalTokens = pickNumber(record, ['total_tokens', 'totalTokens'], 0);
  const fileSize = pickNumber(record, ['file_size', 'fileSize', 'FileSize', 'size', 'Size'], 0);

  return {
    ...base,
    // 优先显示 name（知识库名），其次 title（文件名）
    name: pickString(record, ['name', 'Name', 'title', 'Title', 'file_name', 'fileName'], base.name),
    description: pickString(record, ['description', 'Description'], base.description),
    status: normalizeKnowledgeStatusCode(
      pickValue(record, ['status', 'Status']) ?? 1,
    ),
    createTime: toTimestamp(
      pickValue(record, ['created_at', 'createdAt', 'CreateAt', 'createAt']) ?? base.createTime,
    ),
    updateTime: toTimestamp(
      pickValue(record, ['updated_at', 'updatedAt', 'UpdateAt', 'updateAt']) ?? base.updateTime,
    ),
    updateTimeLabel: formatDateTime(
      pickValue(record, ['updated_at', 'updatedAt', 'UpdateAt', 'updateAt']) ?? base.updateTime,
    ),
    kbId: kbId || undefined,
    fileName: pickString(record, ['file_name', 'fileName', 'FileName', 'title', 'Title'], '') || undefined,
    fileType: pickString(record, ['file_type', 'fileType', 'FileType', 'content_type', 'contentType'], '') || undefined,
    fileSize: fileSize > 0 ? fileSize : undefined,
    totalChunks,
    totalTokens,
    sourceUrl: pickString(record, ['source_url', 'sourceUrl', 'SourceURL', 'file_path', 'filePath'], '') || undefined,
    fileCount: totalChunks,
  };
};

export const mapQaKnowledgeDto = (input: unknown): QaKnowledgeDto => {
  const base = mapBaseKnowledgeDto(input);
  const record = asRecord(input);

  return {
    ...base,
    qaCount: pickNumber(record, ['QaCount', 'qaCount', 'ItemCount', 'itemCount'], 0),
  };
};

export const isVisibleKnowledge = (knowledge: BaseKnowledgeDto): boolean => {
  const normalizedId = knowledge.id.trim().toLowerCase();
  return !INVALID_ID_VALUES.has(normalizedId) && knowledge.name.trim() !== '';
};

export const mapDocKnowledgeListItem = (
  knowledge: DocKnowledgeDto,
): DocKnowledgeListItem => ({
  id: knowledge.id,
  name: knowledge.name,
  description: knowledge.description,
  docCount: knowledge.fileCount,
  status: toKnowledgeStatus(knowledge.status),
  statusCode: knowledge.status,
  updateTime: knowledge.updateTimeLabel,
  updatedAt: knowledge.updateTime,
  userId: knowledge.userId || null,
  isPublic: knowledge.userId.trim() === '',
});

export const mapQaKnowledgeListItem = (
  knowledge: QaKnowledgeDto,
): QaKnowledgeListItem => ({
  id: knowledge.id,
  name: knowledge.name,
  description: knowledge.description,
  qaCount: knowledge.qaCount,
  status: toKnowledgeStatus(knowledge.status),
  statusCode: knowledge.status,
  updateTime: knowledge.updateTimeLabel,
  updatedAt: knowledge.updateTime,
  userId: knowledge.userId || null,
  isPublic: knowledge.userId.trim() === '',
});

export const mapDocKnowledgeOverviewItem = (
  knowledge: DocKnowledgeListItem,
): KnowledgeOverviewItem => ({
  id: knowledge.id,
  name: knowledge.name,
  type: 'doc',
  contentCount: knowledge.docCount,
  contentUnit: '份文档',
  status: knowledge.status,
  statusCode: knowledge.statusCode,
  updateTime: knowledge.updateTime,
  updatedAt: knowledge.updatedAt,
  userId: knowledge.userId,
  isPublic: knowledge.isPublic,
});

export const mapQaKnowledgeOverviewItem = (
  knowledge: QaKnowledgeListItem,
): KnowledgeOverviewItem => ({
  id: knowledge.id,
  name: knowledge.name,
  type: 'qa',
  contentCount: knowledge.qaCount,
  contentUnit: '条问答',
  status: knowledge.status,
  statusCode: knowledge.statusCode,
  updateTime: knowledge.updateTime,
  updatedAt: knowledge.updatedAt,
  userId: knowledge.userId,
  isPublic: knowledge.isPublic,
});

const formatFileSize = (bytes: number): string => {
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return '0 B';
  }

  const units = ['B', 'KB', 'MB', 'GB'];
  let size = bytes;
  let unitIndex = 0;

  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024;
    unitIndex += 1;
  }

  const precision = unitIndex === 0 ? 0 : 2;
  return `${Number(size.toFixed(precision))} ${units[unitIndex]}`;
};

export const getKnowledgeFileType = (
  fileName: string,
  rawType = '',
): string => {
  const normalizedType = rawType.trim().toUpperCase();
  if (normalizedType) {
    return normalizedType;
  }

  const extension = fileName.split('.').pop()?.toLowerCase() || '';
  const typeMap: Record<string, string> = {
    pdf: 'PDF',
    doc: 'DOC',
    docx: 'DOCX',
    txt: 'TXT',
    md: 'MD',
    xls: 'XLS',
    xlsx: 'XLSX',
    csv: 'CSV',
  };

  return typeMap[extension] || 'FILE';
};

export const normalizeKnowledgeFileStatus = (
  value: unknown,
): KnowledgeFileStatus => {
  if (value === 'parsing' || value === 0 || value === '0') {
    return 'parsing';
  }

  return 'completed';
};

export const mapDocKnowledgeFileDto = (input: unknown): DocKnowledgeFileDto => {
  const record = asRecord(input);
  const fileName = pickString(record, [
    'chunk_name',
    'chunkName',
    'fileName',
    'FileName',
    'name',
    'Name',
    'originalName',
    'OriginalName',
  ]) || `分块 ${pickNumber(record, ['chunk_index', 'chunkIndex'], 0) + 1}`;
  const uploadTime = pickDateTime(record, [
    'created_at',
    'createdAt',
    'uploadTime',
    'UploadTime',
    'updateTime',
    'UpdateTime',
    'createTime',
    'CreateTime',
    'createAt',
    'CreateAt',
  ]);

  return {
    id: pickString(record, ['id', 'Id']),
    documentId: pickString(record, ['documentId', 'DocumentId', 'document_id'], '') || undefined,
    kbId: pickString(record, ['kb_id', 'kbId', 'KBID', 'KbId'], '') || undefined,
    name: fileName,
    fileSize: pickNumber(record, ['token_count', 'tokenCount', 'fileSize', 'FileSize', 'size', 'Size'], 0),
    fileType: getKnowledgeFileType(
      fileName,
      pickString(record, ['content_type', 'contentType', 'fileType', 'FileType', 'type', 'Type']),
    ),
    uploadTime: uploadTime.timestamp,
    uploadTimeLabel: uploadTime.label,
    status: normalizeKnowledgeFileStatus(pickValue(record, ['status', 'Status'])),
    content: pickString(record, ['content', 'Content', 'text', 'Text'], ''),
    chunkIndex: pickNumber(record, ['chunk_index', 'chunkIndex'], 0),
    sourceUrl: pickString(record, ['source_url', 'sourceUrl', 'file_url', 'fileUrl', 'SourceURL'], '') || undefined,
  };
};

export const mapDocKnowledgeFileItem = (
  file: DocKnowledgeFileDto,
): DocKnowledgeFileItem => ({
  id: file.id,
  documentId: file.documentId,
  name: file.name,
  size: formatFileSize(file.fileSize),
  type: file.fileType,
  uploadTime: file.uploadTimeLabel,
  uploadedAt: file.uploadTime,
  status: file.status,
  content: file.content || '',
  tokenCount: file.chunkIndex !== undefined ? file.fileSize : undefined,
  chunkIndex: file.chunkIndex,
});

export const mapQaKnowledgeItemDto = (input: unknown): QaKnowledgeItemDto => {
  const record = asRecord(input);

  return {
    id: pickString(record, ['id', 'Id']),
    question: pickString(record, ['question', 'Question']),
    answer: pickString(record, ['answer', 'Answer']),
  };
};

export const isVisibleQaKnowledgeItem = (item: QaKnowledgeItemDto): boolean => {
  const normalizedId = item.id.trim().toLowerCase();
  if (INVALID_ID_VALUES.has(normalizedId)) {
    return false;
  }

  return item.question.trim() !== '' || item.answer.trim() !== '';
};

export const mapQaKnowledgePairItem = (
  item: QaKnowledgeItemDto,
): QaKnowledgePairItem => ({
  id: item.id,
  question: item.question,
  answer: item.answer,
});

export const toCreateKnowledgePayload = (
  input: CreateKnowledgePayload | RecordLike,
): RecordLike => {
  const record = asRecord(input);
  const payload: RecordLike = {
    name: pickString(record, ['name']),
    description: pickString(record, ['description']),
  };

  if (hasOwn(record, 'userId')) {
    payload.userId = pickString(record, ['userId']);
  }

  return payload;
};

export const toUpdateKnowledgePayload = (
  input: UpdateKnowledgePayload | RecordLike,
): RecordLike => {
  const record = asRecord(input);
  const payload: RecordLike = {
    id: pickString(record, ['id']),
  };

  if (hasOwn(record, 'name')) {
    payload.name = pickString(record, ['name']);
  }

  if (hasOwn(record, 'description')) {
    payload.description = pickString(record, ['description']);
  }

  if (hasOwn(record, 'status')) {
    payload.status = normalizeKnowledgeStatusCode(
      pickValue(record, ['status']),
    );
  }

  return payload;
};

export const toSaveQaKnowledgeItemPayload = (
  input: SaveQaKnowledgeItemPayload | RecordLike,
): RecordLike => {
  const record = asRecord(input);

  return {
    kbId: pickString(record, ['kbId']),
    question: pickString(record, ['question']),
    answer: pickString(record, ['answer']),
  };
};

export const toUpdateQaKnowledgeItemPayload = (
  input: UpdateQaKnowledgeItemPayload | RecordLike,
): RecordLike => {
  const record = asRecord(input);

  return {
    id: pickString(record, ['id']),
    ...toSaveQaKnowledgeItemPayload(record),
  };
};
