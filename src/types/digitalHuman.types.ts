import type { BackgroundOrientation } from '@/types/background.types';

export type DigitalHumanTab = 'system' | 'user';

export type DigitalHumanOwnerType = 'system' | 'user';

export type DigitalHumanTerminalVersion = 'mobile' | 'pc';

export interface DigitalHumanClientConfig {
  mobileUrl: string;
  pcUrl: string;
}

// knowledgeIds 字段在接口中以 JSON 字符串存储，先解为配置对象再供 UI 使用
export interface DigitalHumanKnowledgeConfig {
  knowledgeBaseIds: string[];
  knowledgeIds: string[];
  resourceLibraryIds: string[];
  terminalVersion: DigitalHumanTerminalVersion;
  wakeWords: string[];
  wakeSensitivity: number;
  interruptWords: string[];
  interruptSensitivity: number;
}

// 统一后的数字人详情 DTO，吸收后端字段大小写和旧字段差异
export interface DigitalHumanDto {
  id: string;
  name: string;
  description: string;
  setting: string;
  introduction: string;
  avatarId: string;
  backgroundId: string;
  voiceId: string;
  previewUrl: string;
  status: number;
  interactCount: number;
  userId: string;
  voiceSpeed: number;
  voicePitch: number;
  knowledgeBaseIds: string;
  resourceLibraryIds: string;
  terminalVersion: DigitalHumanTerminalVersion;
  wakeWords: string;
  wakeSensitivity: number;
  interruptWords: string;
  interruptSensitivity: number;
  knowledgeIds: string;
  greetingsAudio: string;
  greetingsConverting: boolean;
  greetingsConvertError: string;
  greetings: string;
  waitWords: string;
  accessUrl: string;
}

// 列表接口统一兼容 records/list/content/data 等不同返回结构
export interface DigitalHumanListDto {
  records: DigitalHumanDto[];
  list: DigitalHumanDto[];
  content: DigitalHumanDto[];
  data: DigitalHumanDto[];
  total: number;
  page: number;
  pageSize: number;
}

// 页面直接消费的卡片数据，已补齐形象/背景/声音的展示字段
export interface DigitalHumanListItem {
  id: string;
  name: string;
  description: string;
  avatarId: string;
  backgroundId: string;
  voiceId: string;
  previewUrl: string;
  status: number;
  interactions: number;
  userId: string;
  isSystem: boolean;
  figureName: string;
  backgroundName: string;
  voiceName: string;
}

export interface DigitalHumanListViewData {
  items: DigitalHumanListItem[];
  total: number;
}

// 合并后的新增/编辑页共享同一份表单状态
export interface DigitalHumanFormState {
  name: string;
  description: string;
  setting: string;
  intro: string;
  figure: string;
  background: string;
  voice: string;
  voiceSpeed: number;
  voicePitch: number;
  knowledgeBases: string[];
  resourceLibraries: string[];
  terminalVersion: DigitalHumanTerminalVersion;
  wakeWords: string[];
  wakeSensitivity: number;
  interruptWords: string[];
  interruptSensitivity: number;
  openingWords: string[];
  waitingWords: string[];
  enabled: boolean;
}

export interface DigitalHumanSubmitFormState extends DigitalHumanFormState {
  qaKnowledgeIds?: string[];
}

// 编辑页加载完成后一次性返回页面需要的所有初始化数据
export interface DigitalHumanFormViewData {
  formData: DigitalHumanFormState;
  ownerType: DigitalHumanOwnerType;
  selectedUserId: string;
  accessUrl: string;
}

// 下列 option 类型都是页面下拉框和关联表格直接使用的轻量数据
export interface DigitalHumanFigureOption {
  id: string;
  name: string;
  previewUrl: string;
  userId: string;
}

export interface DigitalHumanBackgroundOption {
  id: string;
  name: string;
  previewUrl: string;
  userId: string;
  orientation: BackgroundOrientation;
}

export interface DigitalHumanVoiceOption {
  id: string;
  name: string;
  userId: string;
}

export interface DigitalHumanKnowledgeOption {
  id: string;
  name: string;
  type: 'doc' | 'qa';
  count: number;
  status: number;
  userId: string;
  updatedAt?: number;
}

export interface DigitalHumanResourceOption {
  id: string;
  name: string;
  type: 'video' | 'doc';
  fileCount: number;
  status: number;
  userId: string;
  updatedAt?: number;
}

export interface DigitalHumanResourceViewData {
  figures: DigitalHumanFigureOption[];
  backgrounds: DigitalHumanBackgroundOption[];
  voices: DigitalHumanVoiceOption[];
  knowledgeOptions: DigitalHumanKnowledgeOption[];
  resourceOptions: DigitalHumanResourceOption[];
}

// 创建与更新 payload 在 service 层收口，页面只传表单状态和上下文
export interface CreateDigitalHumanPayload {
  formData: DigitalHumanSubmitFormState;
  ownerType: DigitalHumanOwnerType;
  selectedUserId?: string;
  isAdminUser: boolean;
}

export interface UpdateDigitalHumanPayload {
  id: string;
  formData: DigitalHumanSubmitFormState;
}
