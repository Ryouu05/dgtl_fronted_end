/**
 * 知识库管理接口（文档知识库 + 问答知识库）
 */
import { post, get } from './axios-init.js';

type Params = Record<string, unknown>;

// ========== 文档知识库 ==========
export const GetDocKnowledgeList = (params?: Params) => get('/DocKnowledge/list', params);
export const GetDocKnowledge = (params: { id: string }) => get('/DocKnowledge/get', params);
export const GetDocKnowledgeFileList = (params: { kbId: string }) => get('/DocKnowledge/fileList', params);
export const SaveDocKnowledge = (data: Params) => post('/DocKnowledge/save', data);
export const UpdateDocKnowledge = (data: Params) => post('/DocKnowledge/update', data);
export const RemoveDocKnowledge = (data: { id: string }) => post('/DocKnowledge/remove', data);
export const ToggleDocKnowledgeStatus = (data: { id: string; status: number }) => post('/DocKnowledge/toggleStatus', data);
export const UploadDocKnowledgeFile = (data: FormData, onUploadProgress?: (e: ProgressEvent) => void) =>
  post('/DocKnowledge/uploadFile', data, undefined, onUploadProgress);
export const RemoveDocKnowledgeFile = (data: { id: string }) =>
  post('/DocKnowledge/removeFile', data);

// ========== 文档知识库（备用接口，尝试其他参数名）==========
export const GetDocKnowledgeById = (id: string) => get(`/DocKnowledge/get?id=${id}`);
export const GetDocKnowledgeFileListByKbId = (kbId: string) => get(`/DocKnowledge/fileList?id=${kbId}`);

// ========== 问答知识库 ==========
export const GetQAKnowledgeList = (params?: Params) => get('/QAKnowledge/list', params);
export const GetQAKnowledge = (params: { id: string }) => get('/QAKnowledge/get', params);
export const GetQAKnowledgeItemList = (params: { kbId: string; page?: number; pageSize?: number }) =>
  get('/QAKnowledge/itemList', params);
export const SaveQAKnowledge = (data: Params) => post('/QAKnowledge/save', data);
export const UpdateQAKnowledge = (data: Params) => post('/QAKnowledge/update', data);
export const RemoveQAKnowledge = (data: { id: string }) => post('/QAKnowledge/remove', data);
export const ToggleQAKnowledgeStatus = (data: { id: string; status: number }) => post('/QAKnowledge/toggleStatus', data);
export const SaveQAItem = (data: Params) => post('/QAKnowledge/saveItem', data);
export const UpdateQAItem = (data: Params) => post('/QAKnowledge/updateItem', data);
export const RemoveQAItem = (data: { id: string }) => post('/QAKnowledge/removeItem', data);
export const BatchRemoveQAItem = (data: { ids: string[] }) => post('/QAKnowledge/batchRemoveItem', data);
export const ImportQAItems = (data: FormData) => post('/QAKnowledge/importItems', data);
