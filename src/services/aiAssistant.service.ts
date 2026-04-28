import {
  GetAIAssistantList,
  SaveAIAssistant,
  UpdateAIAssistant,
} from '@/services/api/aiAssistant';
import {
  GetKBKnowledgeBaseFileList,
  GetKBKnowledgeBaseList,
  GetQAKnowledgeItemList,
  GetQAKnowledgeList,
} from '@/services/api/knowledge';
import { GetVoiceList } from '@/services/api/voice';
import { GetFigureList } from '@/services/api/figure';
import {
  createDefaultAIAssistantConfigState,
  createDefaultAIAssistantPresetQAs,
  isVisibleAIAssistant,
  mapAIAssistantAvatarOption,
  mapAIAssistantConfigState,
  mapAIAssistantKnowledgeBaseFile,
  mapAIAssistantKnowledgeBaseOption,
  mapAIAssistantQAKnowledgeItemFile,
  mapAIAssistantPresetQuestionItems,
  mapAIAssistantVoiceOption,
  toSaveAIAssistantPayload,
} from '@/services/mappers/aiAssistant.mapper';
import { isVisibleKnowledge } from '@/services/mappers/knowledge.mapper';
import { isVisibleVoice } from '@/services/mappers/voice.mapper';
import type {
  AIAssistantAvatarOption,
  AIAssistantConfigState,
  AIAssistantConfigViewData,
  AIAssistantKnowledgeBaseFile,
  AIAssistantKnowledgeBaseOption,
  AIAssistantPresetQuestionItem,
  AIAssistantVoiceOption,
} from '@/types/aiAssistant.types';

const AI_ASSISTANT_LIST_PARAMS = {
  page: 1,
  pageSize: 100,
};

const VOICE_LIST_PARAMS = {
  page: 1,
  pageSize: 500,
  tab: 'system',
};

const AVATAR_LIST_PARAMS = {
  page: 1,
  pageSize: 500,
  tab: 'system',
};

const uniqueIds = (items: string[]): string[] => {
  return Array.from(new Set(items.map((item) => item.trim()).filter(Boolean)));
};

const getAssistantUpdatedAt = (timestampA: number, timestampB: number): number => {
  return Math.max(timestampA, timestampB, 0);
};

const isSystemKnowledgeOption = (item: { userId?: string | null }): boolean => {
  return (item.userId ?? '').trim() === '';
};

export {
  createDefaultAIAssistantConfigState,
  createDefaultAIAssistantPresetQAs,
};

export const fetchAIAssistantConfigViewData = async (): Promise<AIAssistantConfigViewData> => {
  const response = await GetAIAssistantList(AI_ASSISTANT_LIST_PARAMS);
  const assistants = (response?.result?.records ?? []).filter(isVisibleAIAssistant);
  const publicAssistants = assistants.filter((assistant) => assistant.isPublic);
  const availableAssistants = publicAssistants.length > 0 ? publicAssistants : assistants;

  if (availableAssistants.length === 0) {
    return {
      config: createDefaultAIAssistantConfigState(),
      presetQAs: createDefaultAIAssistantPresetQAs(),
    };
  }

  const latestAssistant = [...availableAssistants].sort((assistantA, assistantB) => {
    return (
      getAssistantUpdatedAt(assistantB.updateTime, assistantB.createTime) -
      getAssistantUpdatedAt(assistantA.updateTime, assistantA.createTime)
    );
  })[0];

  return {
    config: mapAIAssistantConfigState(latestAssistant),
    presetQAs: mapAIAssistantPresetQuestionItems(latestAssistant.presetQuestions),
  };
};

export const fetchAIAssistantKnowledgeBaseOptions = async (): Promise<
  AIAssistantKnowledgeBaseOption[]
> => {
  const [docResponse, qaResponse] = await Promise.allSettled([
    GetKBKnowledgeBaseList({ tab: 'system' }),
    GetQAKnowledgeList({ tab: 'system' }),
  ]);

  const docResult = docResponse.status === 'fulfilled' ? docResponse.value : null;
  const qaResult = qaResponse.status === 'fulfilled' ? qaResponse.value : null;

  const docOptions = (docResult?.result?.records ?? [])
    .filter((item) => isVisibleKnowledge(item) && isSystemKnowledgeOption(item))
    .map(mapAIAssistantKnowledgeBaseOption);
  const qaOptions = (qaResult?.result?.records ?? [])
    .filter((item) => isVisibleKnowledge(item) && isSystemKnowledgeOption(item))
    .map(mapAIAssistantKnowledgeBaseOption);

  return [...docOptions, ...qaOptions];
};

export const fetchAIAssistantVoiceOptions = async (): Promise<AIAssistantVoiceOption[]> => {
  const response = await GetVoiceList(VOICE_LIST_PARAMS);

  return (response?.result?.records ?? [])
    .filter(isVisibleVoice)
    .map(mapAIAssistantVoiceOption);
};

export const fetchAIAssistantAvatarOptions = async (): Promise<AIAssistantAvatarOption[]> => {
  const response = await GetFigureList(AVATAR_LIST_PARAMS);

  return (response?.result?.records ?? [])
    .filter((item) => item.id && item.id.trim() !== '')
    .map(mapAIAssistantAvatarOption);
};

export const fetchAIAssistantKnowledgeBaseFiles = async (
  knowledgeBaseIds: string[],
  knowledgeBaseOptions: AIAssistantKnowledgeBaseOption[] = [],
): Promise<AIAssistantKnowledgeBaseFile[]> => {
  const uniqueKnowledgeBaseIds = uniqueIds(knowledgeBaseIds);
  const knowledgeTypeMap = new Map(knowledgeBaseOptions.map((item) => [item.id, item.type]));
  const fileGroups = await Promise.all(
    uniqueKnowledgeBaseIds.map(async (kbId) => {
      const knowledgeType = knowledgeTypeMap.get(kbId);

      if (knowledgeType === 'qa') {
        const response = await GetQAKnowledgeItemList({ kbId });
        return (response?.result?.records ?? [])
          .filter((item) => item.id.trim() !== '' || item.question.trim() !== '')
          .map((item) => mapAIAssistantQAKnowledgeItemFile(item, kbId));
      }

      const response = await GetKBKnowledgeBaseFileList({ kbId });
      return (response?.result?.records ?? [])
        .filter((file) => file.id.trim() !== '' || file.name.trim() !== '')
        .map((file) => mapAIAssistantKnowledgeBaseFile(file, kbId));
    }),
  );

  return fileGroups.flat();
};

export const saveAIAssistantConfig = async (
  config: AIAssistantConfigState,
  presetQAs: AIAssistantPresetQuestionItem[],
): Promise<string> => {
  const payload = toSaveAIAssistantPayload({
    ...config,
    presetQuestions: presetQAs.map(({ question, answer }) => ({ question, answer })),
  });

  if (config.id.trim()) {
    await UpdateAIAssistant({
      id: config.id,
      ...payload,
    });

    return config.id;
  }

  const response = await SaveAIAssistant(payload);
  const assistantId = response?.result?.trim() || '';

  if (!assistantId) {
    throw new Error('保存 AI 配置失败');
  }

  return assistantId;
};
