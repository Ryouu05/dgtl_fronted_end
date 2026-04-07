/**
 * 声音管理接口
 */
// @ts-expect-error 本地 JS 请求封装暂未提供独立类型声明
import { post, get } from './axios-init.js';

type Params = Record<string, unknown>;

export const GetVoiceList = (params?: Params) => get('/Voice/list', params);
export const GetVoice = (params: { id: string }) => get('/Voice/get', params);
export const PlayVoice = (params: { id: string }) => get('/Voice/play', params);
export const PreviewVoice = (data: {
  voiceId: string;
  text: string;
  speed?: number;
  pitch?: number;
}) => post('/Voice/preview', data, 'blob');
export const GetVoiceTaskStatus = (params: { taskId: string }) => get('/Voice/taskStatus', params);
export const SaveVoice = (data: Params) => post('/Voice/save', data);
export const UploadVoiceAudio = (data: FormData, onUploadProgress?: (e: ProgressEvent) => void) =>
  post('/Voice/uploadAudio', data, undefined, onUploadProgress);
export const UploadVoicePreview = (data: FormData, onUploadProgress?: (e: ProgressEvent) => void) =>
  post('/Voice/uploadPreview', data, undefined, onUploadProgress);
export const UpdateVoice = (data: Params) => post('/Voice/update', data);
export const RemoveVoice = (data: { id: string }) => post('/Voice/remove', data);
export const ToggleVoiceStatus = (data: { id: string; status: number }) => post('/Voice/toggleStatus', data);
export const RecloneVoice = (data: { id: string; sampleText: string }) => post('/Voice/reclone', data);

// TTS 语音合成
export const SynthesizeSpeech = (data: Params) => post('/Chat/synthesize', data);

// ASR 语音识别
export const VoiceToText = (data: FormData) => post('/dashscope/asr/transcription/upload', data);

// 初始化对话会话
export const InitChat = (params?: { digitalHumanId?: string }) =>
  get('/Chat/init', params);

// 停止当前对话
export const StopChat = (data: { sessionId?: string }) =>
  post('/Chat/stop', data);

// 记录用户交互行为
export const LogChatInteract = (data: {
  sessionId?: string;
  action: string;
  content?: string;
}) => post('/Chat/logInteract', data);

