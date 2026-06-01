import type {
  DigitalHumanBackgroundOption,
  DigitalHumanFormState,
  DigitalHumanKnowledgeOption,
  DigitalHumanOwnerType,
  DigitalHumanResourceOption,
  DigitalHumanVoiceOption,
  DigitalHumanFigureOption,
} from '@/types/digitalHuman.types';
import type { UserSelectOption } from '@/types/user.types';

export type DigitalHumanWordField =
  | 'openingWords'
  | 'waitingWords'
  | 'wakeWords'
  | 'interruptWords';

export interface OwnerSectionProps {
  ownerType: DigitalHumanOwnerType;
  selectedUserId: string;
  userList: UserSelectOption[];
  onSelectSystem: () => void;
  onSelectUserOwner: () => void;
  onUserChange: (value: string) => void;
}

export interface BasicInfoSectionProps {
  formData: DigitalHumanFormState;
  isEdit: boolean;
  onUpdateField: <K extends keyof DigitalHumanFormState>(
    field: K,
    value: DigitalHumanFormState[K],
  ) => void;
  onUpdateTextFieldWithValidation: (
    field: 'setting' | 'intro',
    value: string,
    fieldName: string,
  ) => void;
}

export interface AppearanceSectionProps {
  formData: DigitalHumanFormState;
  figures: DigitalHumanFigureOption[];
  backgrounds: DigitalHumanBackgroundOption[];
  voices: DigitalHumanVoiceOption[];
  isAdminUser: boolean;
  isEdit: boolean;
  ownerType: DigitalHumanOwnerType;
  selectedUserId: string;
  getBackgroundOptionText: (background: DigitalHumanBackgroundOption) => string;
  getSliderValuePosition: (value: number, min?: number, max?: number) => string;
  onUpdateField: <K extends keyof DigitalHumanFormState>(
    field: K,
    value: DigitalHumanFormState[K],
  ) => void;
}

export interface ResourceConfigSectionProps {
  formData: DigitalHumanFormState;
  isAdminUser: boolean;
  isEdit: boolean;
  ownerType: DigitalHumanOwnerType;
  selectedUserId: string;
  knowledgeOptions: DigitalHumanKnowledgeOption[];
  resourceOptions: DigitalHumanResourceOption[];
  selectedKnowledgeOptions: Array<{ id: string; name: string; type: 'doc' | 'qa' }>;
  selectedResourceOptions: Array<{ id: string; name: string; type: 'doc' | 'video' }>;
  renderWordList: (
    field: DigitalHumanWordField,
    label: string,
    placeholder: string,
    maxLength: number,
  ) => JSX.Element;
  renderSelectedSummary: (
    items: Array<{ id: string; name: string; type: 'doc' | 'qa' | 'video' }>,
    field: 'knowledgeBases' | 'resourceLibraries',
    emptyText: string,
  ) => JSX.Element;
  renderKnowledgeSelector: () => JSX.Element;
  renderResourceSelector: () => JSX.Element;
  onUpdateField: <K extends keyof DigitalHumanFormState>(
    field: K,
    value: DigitalHumanFormState[K],
  ) => void;
}
