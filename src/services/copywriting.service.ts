import {
  GetCopywritingList,
  SaveCopywriting,
  UpdateCopywriting,
} from '@/services/api/copywriting';
import {
  createDefaultScriptManagementData,
  mapScriptManagementData,
  toScriptManagementPayloads,
} from '@/services/mappers/copywriting.mapper';
import type { CopywritingDto, ScriptManagementData } from '@/types/copywriting.types';

const COPYWRITING_LIST_PARAMS = {
  page: 1,
  pageSize: 100,
};

const buildCopywritingNameMap = (items: CopywritingDto[]): Map<string, CopywritingDto> => {
  return new Map(items.map((item) => [item.name, item]));
};

export { createDefaultScriptManagementData };

export const fetchScriptManagementData = async (): Promise<ScriptManagementData> => {
  try {
    const response = await GetCopywritingList(COPYWRITING_LIST_PARAMS);
    return mapScriptManagementData(response?.result?.records ?? []);
  } catch {
    return createDefaultScriptManagementData();
  }
};

export const saveScriptManagementData = async (
  data: ScriptManagementData,
): Promise<void> => {
  const response = await GetCopywritingList(COPYWRITING_LIST_PARAMS);
  const existingItems = buildCopywritingNameMap(response?.result?.records ?? []);

  for (const payload of toScriptManagementPayloads(data)) {
    const existingItem = existingItems.get(payload.name);

    if (existingItem?.id) {
      await UpdateCopywriting({
        id: existingItem.id,
        ...payload,
      });
      continue;
    }

    await SaveCopywriting(payload);
  }
};
