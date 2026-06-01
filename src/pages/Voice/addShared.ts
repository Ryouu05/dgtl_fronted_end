import type { VoiceFormState } from '@/types/voice.types';
import type { UserSelectOption } from '@/types/user.types';

export type VoiceGetType = 'upload' | 'record';

export interface VoiceOwnerSectionProps {
  ownerType: 'system' | 'user';
  userList: UserSelectOption[];
  selectedUserId: string;
  onSelectSystem: () => void;
  onSelectUserOwner: () => void;
  onUserChange: (value: string) => void;
}

export interface VoiceGetTypeSectionProps {
  getType: VoiceGetType;
  onChange: (value: VoiceGetType) => void;
}

export interface VoiceBasicInfoSectionProps {
  formData: VoiceFormState;
  onInputChange: (
    field: 'name' | 'description' | 'controlCmd' | 'sampleText',
    value: string,
  ) => void;
}

export interface VoiceSampleTextSectionProps {
  formData: VoiceFormState;
  auditionScript: string;
  isEdit: boolean;
  cloneTaskStatus: number;
  onInputChange: (
    field: 'name' | 'description' | 'controlCmd' | 'sampleText',
    value: string,
  ) => void;
}

export interface VoiceActionsSectionProps {
  isEdit: boolean;
  loading: boolean;
  saving: boolean;
  voiceListPath: string;
}
