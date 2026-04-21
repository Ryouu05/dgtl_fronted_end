import type { FileInfo } from '@/components/FileUpload';
import type { FigureUploadVideoGroup, FigureUploadVideosMap } from '@/types/figure.types';
import { type ActionType } from '@/utils/constants';

export type VideoGroup = FigureUploadVideoGroup;

export type UploadVideosMap = FigureUploadVideosMap;

/**
 * 更新动作视频组的文件列表
 */
export function updateVideoFiles(
  uploadVideos: UploadVideosMap,
  actionType: ActionType,
  groupIndex: number,
  files: FileInfo[],
  defaultTriggers?: Record<string, string>
): UploadVideosMap {
  const groups = uploadVideos[actionType] || [];

  if (groups.length === 0) {
    // 如果还没有分组，创建第一个分组，使用文案配置中的默认触发词
    const defaultTrigger = defaultTriggers?.[actionType] || '';
    return {
      ...uploadVideos,
      [actionType]: [{ files, triggers: defaultTrigger }]
    };
  }

  // 更新指定分组的文件
  return {
    ...uploadVideos,
    [actionType]: groups.map((group, idx) =>
      idx === groupIndex ? { ...group, files } : group
    )
  };
}

/**
 * 更新动作视频组的触发词
 */
export function updateVideoTriggers(
  uploadVideos: UploadVideosMap,
  actionType: ActionType,
  groupIndex: number,
  triggers: string
): UploadVideosMap {
  const groups = uploadVideos[actionType] || [];

  if (groups.length === 0) {
    // 如果还没有分组，创建第一个分组（与 updateVideoFiles 行为一致）
    return {
      ...uploadVideos,
      [actionType]: [{ files: [], triggers }]
    };
  }

  return {
    ...uploadVideos,
    [actionType]: groups.map((group, idx) =>
      idx === groupIndex ? { ...group, triggers } : group
    )
  };
}

/**
 * 验证触发词格式
 */
export function validateTriggers(triggers: string): { valid: boolean; error?: string } {
  if (!triggers.trim()) {
    return { valid: true }; // 空值允许
  }

  // 检查危险字符（增加更多潜在危险字符）
  const invalidChars = /[<>"'\\`;|$(){}[\]]/;
  if (invalidChars.test(triggers)) {
    return { valid: false, error: '触发词包含非法字符' };
  }

  // 检查连续逗号
  if (/,{2,}/.test(triggers)) {
    return { valid: false, error: '触发词不能包含连续逗号' };
  }

  // 检查长度
  if (triggers.length > 200) {
    return { valid: false, error: '触发词长度不能超过200字符' };
  }

  // 检查每个触发词的长度（拆分后验证）
  const triggerList = triggers.split(',').map(t => t.trim()).filter(t => t);
  if (triggerList.some(t => t.length > 50)) {
    return { valid: false, error: '单个触发词长度不能超过50字符' };
  }

  return { valid: true };
}
