export type CopywritingConfigName =
  | 'recordScripts'
  | 'auditionScript'
  | 'avatarPrompts'
  | 'videoTriggers';

export type CopywritingModule = 1 | 2;

export interface CopywritingDto {
  id: string;
  name: string;
  module: number;
  content: string;
  sort: number;
}

export interface CopywritingListDto {
  records: CopywritingDto[];
  list: CopywritingDto[];
  content: CopywritingDto[];
  data: CopywritingDto[];
  total: number;
  page: number;
  pageSize: number;
}

export interface AvatarPrompts {
  idle: string;
  greeting: string;
  explaining: string;
  custom: string;
}

export interface VideoTriggers {
  idle: string;
  greeting: string;
  explaining: string;
  custom: string;
}

export interface ScriptManagementData {
  recordScripts: string[];
  auditionScript: string;
  avatarPrompts: AvatarPrompts;
  videoTriggers: VideoTriggers;
}

export interface CopywritingMutationPayload {
  name: CopywritingConfigName;
  module: CopywritingModule;
  content: string;
  sort: number;
}
