// @ts-ignore 本地 JS 请求封装暂无独立类型声明
import { get, post } from '@/api/axios-init.js';
import type {
  CreateVoicePayload,
  UpdateVoicePayload,
  VoiceDto,
  VoiceListDto,
  VoicePreviewPayload,
  VoiceTaskStatusParams,
} from '@/types/voice.types';
import {
  mapVoiceDto,
  toCreateVoiceFormData,
  toUpdateVoicePayload,
} from '@/services/mappers/voice.mapper';

type Params = Record<string, unknown>;

type VoiceEnvelope<T> = {
  code?: number;
  message?: string;
  result?: T;
  data?: T;
};

type UrlResult = {
  url: string;
};

type TextResult = {
  text: string;
};

const asRecord = (value: unknown): Record<string, unknown> => {
  if (typeof value === 'object' && value !== null) {
    return value as Record<string, unknown>;
  }

  return {};
};

const pickArray = (source: unknown): unknown[] => {
  if (Array.isArray(source)) {
    return source;
  }

  const record = asRecord(source);
  const candidates = [
    record.records,
    record.Records,
    record.list,
    record.List,
    record.content,
    record.Content,
    record.data,
    record.Data,
  ];
  return (candidates.find(Array.isArray) as unknown[] | undefined) ?? [];
};

const pickString = (source: unknown, keys: string[]): string => {
  const record = asRecord(source);

  for (const key of keys) {
    const value = record[key];
    if (value !== undefined && value !== null && value !== '') {
      return String(value);
    }
  }

  return '';
};

const pickNumber = (source: unknown, keys: string[], fallback = 0): number => {
  const record = asRecord(source);

  for (const key of keys) {
    const value = record[key];
    if (value !== undefined && value !== null && value !== '') {
      const numericValue = Number(value);
      if (Number.isFinite(numericValue)) {
        return numericValue;
      }
    }
  }

  return fallback;
};

const extractId = (source: unknown): string => {
  if (typeof source === 'string' || typeof source === 'number') {
    return String(source);
  }

  return pickString(source, ['id', 'Id', 'voiceId', 'VoiceId', 'result']);
};

const extractUrl = (source: unknown): string => {
  if (typeof source === 'string') {
    return source;
  }

  return pickString(source, ['url', 'Url', 'audioUrl', 'AudioUrl', 'result']);
};

const extractText = (source: unknown): string => {
  if (typeof source === 'string') {
    return source;
  }

  const record = asRecord(source);
  return (
    pickString(record, ['text', 'Text']) ||
    pickString(record.data, ['text', 'Text'])
  );
};

const extractASRTaskId = (source: unknown): string => {
  if (typeof source === 'string' || typeof source === 'number') {
    return String(source);
  }

  const record = asRecord(source);
  return (
    pickString(record, ['task_id', 'taskId', 'id']) ||
    pickString(record.output, ['task_id', 'taskId', 'id']) ||
    pickString(record.result, ['task_id', 'taskId', 'id']) ||
    pickString(asRecord(record.result).output, ['task_id', 'taskId', 'id'])
  );
};

const isASRTextCandidate = (value: unknown): value is string => {
  if (typeof value !== 'string') {
    return false;
  }

  const text = value.trim();
  if (!text) {
    return false;
  }

  if (/^https?:\/\//i.test(text)) {
    return false;
  }

  if (text.includes('/upload/')) {
    return false;
  }

  return true;
};

const pushASRTextCandidate = (target: string[], value: unknown) => {
  if (!isASRTextCandidate(value)) {
    return;
  }

  const text = value.trim();
  if (!target.includes(text)) {
    target.push(text);
  }
};

const extractASRText = (source: unknown): string => {
  if (isASRTextCandidate(source)) {
    return source.trim();
  }

  const candidates: string[] = [];

  const collectTranscriptNode = (node: unknown) => {
    if (!node) {
      return;
    }

    if (Array.isArray(node)) {
      node.forEach(collectTranscriptNode);
      return;
    }

    const record = asRecord(node);
    pushASRTextCandidate(candidates, record.text);
    pushASRTextCandidate(candidates, record.transcription);
    pushASRTextCandidate(candidates, record.transcript);

    const sentences = Array.isArray(record.sentences) ? record.sentences : [];
    sentences.forEach((sentence) => {
      const sentenceRecord = asRecord(sentence);
      pushASRTextCandidate(candidates, sentenceRecord.text);
      pushASRTextCandidate(candidates, sentenceRecord.transcription);
      pushASRTextCandidate(candidates, sentenceRecord.transcript);
    });
  };

  const walk = (node: unknown) => {
    if (!node || typeof node !== 'object') {
      return;
    }

    const record = asRecord(node);

    if (Array.isArray(record.transcripts)) {
      collectTranscriptNode(record.transcripts);
    }

    if (Array.isArray(record.sentences)) {
      collectTranscriptNode(record.sentences);
    }

    if (Array.isArray(record.results)) {
      record.results.forEach((item) => {
        const itemRecord = asRecord(item);
        collectTranscriptNode(itemRecord.transcription_data);
        pushASRTextCandidate(candidates, itemRecord.text);
        pushASRTextCandidate(candidates, itemRecord.transcription);
        pushASRTextCandidate(candidates, itemRecord.transcript);
      });
    }

    if (record.output) {
      walk(record.output);
    }

    if (record.result) {
      walk(record.result);
    }

    if (record.data) {
      walk(record.data);
    }
  };

  walk(source);

  return candidates.sort((a, b) => b.length - a.length)[0] || '';
};

const extractTaskStatus = (source: unknown): number => {
  if (typeof source === 'number') {
    return source;
  }

  const numericValue = Number(source);
  if (Number.isFinite(numericValue)) {
    return numericValue;
  }

  return pickNumber(source, ['taskStatus', 'TaskStatus', 'status', 'Status'], 0);
};

const normalizeListResult = (
  response: VoiceEnvelope<unknown>,
): VoiceEnvelope<VoiceListDto> => {
  const sourceResult = response?.result ?? response?.data;
  const records = pickArray(sourceResult).map((item) => mapVoiceDto(item));
  const totalValue = pickNumber(sourceResult, ['total', 'Total', 'totalCount', 'TotalCount'], records.length);
  const pageValue = pickNumber(sourceResult, ['page', 'Page', 'pageNum', 'PageNum', 'current', 'Current'], 1);
  const pageSizeValue = pickNumber(sourceResult, ['pageSize', 'PageSize', 'size', 'Size'], 10);

  const result: VoiceListDto = {
    records,
    list: records,
    content: records,
    data: records,
    total: Number.isFinite(totalValue) ? totalValue : records.length,
    page: Number.isFinite(pageValue) ? pageValue : 1,
    pageSize: Number.isFinite(pageSizeValue) ? pageSizeValue : 10,
  };

  return {
    ...response,
    result,
    data: result,
  };
};

const normalizeDetailResult = (
  response: VoiceEnvelope<unknown>,
): VoiceEnvelope<VoiceDto> => {
  const result = mapVoiceDto(response?.result ?? response?.data);

  return {
    ...response,
    result,
    data: result,
  };
};

const normalizeIdResult = (
  response: VoiceEnvelope<unknown>,
): VoiceEnvelope<string> => {
  const result = extractId(response?.result ?? response?.data);

  return {
    ...response,
    result,
    data: result,
  };
};

const normalizeUrlResult = (
  response: VoiceEnvelope<unknown>,
): VoiceEnvelope<UrlResult> => {
  const result = {
    url: extractUrl(response?.result ?? response?.data),
  };

  return {
    ...response,
    result,
    data: result,
  };
};

const normalizeTextResult = (
  response: VoiceEnvelope<unknown>,
): VoiceEnvelope<TextResult> => {
  let text = '';
  const rawResult = response?.result ?? response?.data;

  if (typeof rawResult === 'string') {
    text = rawResult;
  } else if (rawResult && typeof rawResult === 'object') {
    text = extractASRText(rawResult) || extractText(rawResult);
  }

  const result = {
    text: text || '',
  };

  return {
    ...response,
    result,
    data: result,
  };
};

const normalizeTaskStatusResult = (
  response: VoiceEnvelope<unknown>,
): VoiceEnvelope<number> => {
  const result = extractTaskStatus(response?.result ?? response?.data);

  return {
    ...response,
    result,
    data: result,
  };
};

export const GetVoiceList = async (params?: Params) =>
  normalizeListResult(
    await get('/Voice/list', params) as VoiceEnvelope<unknown>,
  );

export const GetVoice = async (params: { id: string }) =>
  normalizeDetailResult(
    await get('/Voice/get', params) as VoiceEnvelope<unknown>,
  );

export const PlayVoice = async (params: { id: string }) =>
  normalizeUrlResult(
    await get('/Voice/play', params) as VoiceEnvelope<unknown>,
  );

export const PreviewVoice = async (data: VoicePreviewPayload): Promise<Blob> => {
  const formData = new FormData();
  formData.append('voiceId', data.voiceId);
  formData.append('text', data.text);

  if (data.speed !== undefined && data.speed !== null) {
    formData.append('speed', String(data.speed));
  }

  if (data.pitch !== undefined && data.pitch !== null) {
    formData.append('pitch', String(data.pitch));
  }

  const response = await post('/Voice/preview', formData, 'blob') as { data?: unknown } | Blob;
  const blob = response instanceof Blob ? response : response?.data;

  if (blob instanceof Blob) {
    if (blob.type.includes('application/json')) {
      const rawText = await blob.text();

      try {
        const json = JSON.parse(rawText) as { msg?: string; message?: string };
        throw new Error(json?.msg || json?.message || '音频试听失败');
      } catch (error) {
        if (error instanceof Error && error.message !== rawText) {
          throw error;
        }

        throw new Error(rawText || '音频试听失败');
      }
    }

    return blob;
  }

  throw new Error('未返回音频数据');
};

export const GetVoiceTaskStatus = async (params: VoiceTaskStatusParams) => {
  const normalizedTaskId = params.taskId || params.id || '';

  return normalizeTaskStatusResult(
    await get('/Voice/taskStatus', {
      ...params,
      id: params.id || normalizedTaskId || undefined,
      taskId: params.taskId || normalizedTaskId || undefined,
    }) as VoiceEnvelope<unknown>,
  );
};

export const SaveVoice = async (data: FormData | Params | CreateVoicePayload) =>
  normalizeIdResult(
    await post(
      '/Voice/save',
      data instanceof FormData ? data : toCreateVoiceFormData(data),
    ) as VoiceEnvelope<unknown>,
  );

export const UploadVoicePreview = async (
  data: FormData,
  onUploadProgress?: (e: ProgressEvent) => void,
) =>
  normalizeUrlResult(
    await post(
      '/Voice/uploadPreview',
      data,
      undefined,
      onUploadProgress,
    ) as VoiceEnvelope<unknown>,
  );

export const UpdateVoice = async (data: Params | UpdateVoicePayload) =>
  post('/Voice/update', toUpdateVoicePayload(data));

export const RemoveVoice = (data: { id: string }) =>
  post('/Voice/remove', data);

export const ToggleVoiceStatus = (data: { id: string; status: number }) =>
  post('/Voice/toggleStatus', data);

export const RecloneVoice = (data: { id: string; sampleText: string }) =>
  post('/Voice/reclone', data);

export const VoiceToText = async (data: FormData) => {
  const uploadResponse = await post(
    '/dashscope/asr/transcription/upload',
    data,
  ) as VoiceEnvelope<unknown>;

  const taskId = extractASRTaskId(uploadResponse?.result ?? uploadResponse?.data ?? uploadResponse);
  if (!taskId) {
    throw new Error('ASR上传成功但未返回 task_id');
  }

  const waitResponse = await get(
    `/dashscope/asr/transcription/wait/${taskId}`,
  ) as VoiceEnvelope<unknown>;

  return normalizeTextResult({
    ...waitResponse,
    result: {
      text: extractASRText(waitResponse?.result ?? waitResponse?.data ?? waitResponse),
    },
  });
};
