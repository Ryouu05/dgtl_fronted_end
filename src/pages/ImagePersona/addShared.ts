import type { FigureEditViewData, FigureGender, FigureUploadVideosMap, MobileCirclePosition } from '@/types/figure.types';
import { ACTION_TYPE, type ActionType, type CreateType } from '@/utils/constants';

export const AI_TASK_POLL_INTERVAL_MS = 15000;
export const UPLOAD_TASK_POLL_INTERVAL_MS = 5000;
export const AI_TASK_STATUS_PENDING = 0;
export const AI_TASK_STATUS_RUNNING = 1;
export const AI_TASK_STATUS_DONE = 2;
export const AI_TASK_STATUS_FAILED = 3;

export interface FigureAddFormData {
  name: string;
  gender: FigureGender;
  description: string;
  imageFile: File | null;
  removeBackground: boolean;
  createType: CreateType;
  uploadVideos: FigureUploadVideosMap;
  targetUserType: 'system' | 'user';
  selectedUserId: string;
  enabled: boolean;
  mobileCirclePosition: MobileCirclePosition;
}

export const getAiTaskStatusText = (status: number | null): string => {
  if (status === AI_TASK_STATUS_DONE) return '已完成';
  if (status === AI_TASK_STATUS_FAILED) return '生成失败';
  if (status === AI_TASK_STATUS_RUNNING) return '生成中';
  if (status === AI_TASK_STATUS_PENDING) return '排队中';
  return '准备中';
};

export const getAiTaskProgressValue = (status: number | null): number => {
  if (status === AI_TASK_STATUS_DONE || status === AI_TASK_STATUS_FAILED) return 100;
  if (status === AI_TASK_STATUS_RUNNING) return 65;
  if (status === AI_TASK_STATUS_PENDING) return 20;
  return 5;
};

export const getAiTaskCardClassName = (status: number | null): string => {
  if (status === AI_TASK_STATUS_DONE) return 'task-completed';
  if (status === AI_TASK_STATUS_FAILED) return 'task-failed';
  if (status === AI_TASK_STATUS_RUNNING) return 'task-generating';
  return 'task-pending';
};

export const AI_PROGRESS_STEPS = [
  {
    key: 'submit',
    title: '任务创建',
    resolveStatus: () => AI_TASK_STATUS_DONE,
  },
  {
    key: 'generate',
    title: '视频生成',
    resolveStatus: (taskStatus: number | null) => {
      if (taskStatus === AI_TASK_STATUS_FAILED) return AI_TASK_STATUS_FAILED;
      if (taskStatus === AI_TASK_STATUS_DONE) return AI_TASK_STATUS_DONE;
      if (taskStatus === AI_TASK_STATUS_RUNNING) return AI_TASK_STATUS_RUNNING;
      return AI_TASK_STATUS_PENDING;
    },
  },
  {
    key: 'archive',
    title: '结果回写',
    resolveStatus: (taskStatus: number | null, hasResult: boolean) => {
      if (taskStatus === AI_TASK_STATUS_FAILED) return AI_TASK_STATUS_FAILED;
      if (taskStatus === AI_TASK_STATUS_DONE && hasResult) return AI_TASK_STATUS_DONE;
      if (taskStatus === AI_TASK_STATUS_DONE) return AI_TASK_STATUS_RUNNING;
      return AI_TASK_STATUS_PENDING;
    },
  },
] as const;

export const hasAllAiVideosReady = (result: FigureEditViewData | null): boolean => {
  if (!result) {
    return false;
  }

  return [
    ACTION_TYPE.IDLE,
    ACTION_TYPE.GREETING,
    ACTION_TYPE.EXPLAINING,
    ACTION_TYPE.CUSTOM,
  ].every((actionType) => (result.videosMap[actionType] || []).length > 0);
};

export const getExpectedUploadVideoCount = (uploadVideos: FigureUploadVideosMap): number =>
  Object.values(uploadVideos).reduce((total, groups) => (
    total + (groups || []).reduce((sum, group) => sum + group.files.length, 0)
  ), 0);

export const getProcessedUploadVideoCount = (result: FigureEditViewData | null): number => {
  if (!result) {
    return 0;
  }

  return Object.values(result.videosMap)
    .flat()
    .filter((video) => Boolean(video.movUrl?.trim() || video.zipUrl?.trim()))
    .length;
};

export const hasAllUploadedVideosReady = (
  result: FigureEditViewData | null,
  expectedCount: number,
): boolean => {
  if (!result || expectedCount <= 0) {
    return false;
  }

  const totalCount = Object.values(result.videosMap).flat().length;
  const processedCount = getProcessedUploadVideoCount(result);

  return totalCount >= expectedCount && processedCount >= expectedCount;
};

export const isActionRequired = (actionType: ActionType): boolean => actionType === ACTION_TYPE.IDLE;
