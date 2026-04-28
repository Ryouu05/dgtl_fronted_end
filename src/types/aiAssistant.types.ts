import type { KnowledgeFileStatus, KnowledgeStatus, KnowledgeType } from '@/types/knowledge.types';

export interface AIAssistantPresetQuestionDto {
  question: string;
  answer: string;
}

export interface AIAssistantDto {
  id: string;
  name: string;
  systemPrompt: string;
  greetings: string[];
  avatarId: string;
  voiceId: string;
  knowledgeIds: string[];
  excludedFileIds: string[];
  maxTokens: number;
  temperature: number;
  presetQuestions: AIAssistantPresetQuestionDto[];
  createTime: number;
  updateTime: number;
  isPublic: boolean;
  status: number;
}

export interface AIAssistantListDto {
  records: AIAssistantDto[];
  list: AIAssistantDto[];
  content: AIAssistantDto[];
  data: AIAssistantDto[];
  total: number;
  page: number;
  pageSize: number;
}

export interface AIAssistantPresetQuestionItem {
  id: string;
  question: string;
  answer: string;
}

export interface AIAssistantConfigState {
  id: string;
  aiName: string;
  systemPrompt: string;
  greetings: string[];
  avatarId: string;
  voiceId: string;
  knowledgeBaseIds: string[];
  excludedFileIds: string[];
  maxTokens: number;
  temperature: number;
}

export interface AIAssistantConfigViewData {
  config: AIAssistantConfigState;
  presetQAs: AIAssistantPresetQuestionItem[];
}

export interface AIAssistantKnowledgeBaseOption {
  id: string;
  name: string;
  type: KnowledgeType;
  status: KnowledgeStatus;
}

export interface AIAssistantKnowledgeBaseFile {
  id: string;
  fileName: string;
  fileSize: number;
  status: KnowledgeFileStatus;
  createTime: number;
  kbId: string;
}

export interface AIAssistantVoiceOption {
  id: string;
  name: string;
  status: number;
}

export interface AIAssistantAvatarOption {
  id: string;
  name: string;
  status: number;
}

export interface SaveAIAssistantPayload {
  name: string;
  systemPrompt: string;
  greetings: string[];
  avatarId: string;
  voiceId: string;
  knowledgeIds: string[];
  excludedFileIds: string[];
  maxTokens: number;
  temperature: number;
  presetQuestions: AIAssistantPresetQuestionDto[];
}

export interface UpdateAIAssistantPayload extends SaveAIAssistantPayload {
  id: string;
}
