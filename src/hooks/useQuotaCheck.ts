import { useCallback, useState } from 'react';
import {
  CheckCanCloneVoice,
  CheckCanCreateFigure,
  CheckStorageSpace,
  GetUserQuotaUsage,
} from '@/api/quota';
import { useToast } from '@/hooks/useToast';
import { isAdmin } from '@/utils/auth';

export interface QuotaUsage {
  figureUsed: number;
  figureTotal: number;
  figureGenerationUsed: number;
  figureGenerationTotal: number;
  voiceCloneUsed: number;
  voiceCloneTotal: number;
  storageUsed: number;
  storageTotal: number;
}

export interface QuotaCheckOptions {
  showLoading?: boolean;
  showAlert?: boolean;
  customMessage?: string;
}

export const useQuotaCheck = () => {
  const [loading, setLoading] = useState(false);
  const [quotaUsage, setQuotaUsage] = useState<QuotaUsage | null>(null);
  const { show } = useToast();

  const fetchQuotaUsage = useCallback(async () => {
    try {
      const res = await GetUserQuotaUsage() as any;
      if (res?.code === 200 && res?.result) {
        setQuotaUsage(res.result);
        return res.result;
      }
    } catch (error) {
      console.error('Failed to fetch quota usage:', error);
    }

    return null;
  }, []);

  const checkQuota = useCallback(async (
    checkFn: () => Promise<any>,
    options: QuotaCheckOptions = {},
  ): Promise<boolean> => {
    const { showLoading = true, showAlert = true, customMessage } = options;

    if (isAdmin()) {
      return true;
    }

    if (showLoading) {
      setLoading(true);
    }

    try {
      const res = await checkFn() as any;
      if (res?.code === 200) {
        const result = res.result || res;
        if (result.canProceed === false) {
          const message = customMessage || result.message || '已达到额度限制，无法继续操作';
          if (showAlert) {
            show(message, { type: 'warning' });
          }
          return false;
        }

        return true;
      }

      const message = customMessage || res?.message || '额度检查失败，请稍后重试';
      if (showAlert) {
        show(message, { type: 'error' });
      }
      return false;
    } catch (error) {
      console.error('Quota check failed:', error);
      const message = customMessage || '额度检查异常，请稍后重试';
      if (showAlert) {
        show(message, { type: 'error' });
      }
      return false;
    } finally {
      if (showLoading) {
        setLoading(false);
      }
    }
  }, [show]);

  const canCreateFigure = useCallback(async (options?: QuotaCheckOptions) => {
    return checkQuota(
      async () => CheckCanCreateFigure(),
      {
        ...options,
        customMessage: options?.customMessage ||
          '您已达到形象生成次数限制，无法继续创建新的数字人形象。\n\n建议：\n1. 升级套餐可获得更多形象生成次数\n2. 联系管理员申请额外额度',
      },
    );
  }, [checkQuota]);

  const canCloneVoice = useCallback(async (options?: QuotaCheckOptions) => {
    return checkQuota(
      async () => CheckCanCloneVoice(),
      {
        ...options,
        customMessage: options?.customMessage ||
          '您已达到声音克隆次数限制，无法继续克隆新声音。\n\n建议：\n1. 升级套餐可获得更多声音克隆次数\n2. 联系管理员申请额外额度',
      },
    );
  }, [checkQuota]);

  const hasStorageSpace = useCallback(async (
    requiredMB: number,
    options?: QuotaCheckOptions,
  ) => {
    return checkQuota(
      async () => CheckStorageSpace({ required: requiredMB }),
      {
        ...options,
        customMessage: options?.customMessage ||
          `存储空间不足（需要 ${requiredMB.toFixed(1)} MB）。\n\n建议：\n1. 清理不需要的文件释放空间\n2. 升级套餐可获得更大存储空间\n3. 联系管理员申请额外额度`,
      },
    );
  }, [checkQuota]);

  const formatStorage = useCallback((mb: number): string => {
    if (mb < 1024) {
      return `${mb.toFixed(1)} MB`;
    }

    return `${(mb / 1024).toFixed(2)} GB`;
  }, []);

  const getStoragePercentage = useCallback(() => {
    if (!quotaUsage || quotaUsage.storageTotal === 0) {
      return 0;
    }

    return (quotaUsage.storageUsed / quotaUsage.storageTotal) * 100;
  }, [quotaUsage]);

  const getFigurePercentage = useCallback(() => {
    if (!quotaUsage || quotaUsage.figureGenerationTotal === 0) {
      return 0;
    }

    return (quotaUsage.figureGenerationUsed / quotaUsage.figureGenerationTotal) * 100;
  }, [quotaUsage]);

  const getVoicePercentage = useCallback(() => {
    if (!quotaUsage || quotaUsage.voiceCloneTotal === 0) {
      return 0;
    }

    return (quotaUsage.voiceCloneUsed / quotaUsage.voiceCloneTotal) * 100;
  }, [quotaUsage]);

  return {
    loading,
    quotaUsage,
    isAdmin,
    fetchQuotaUsage,
    canCreateFigure,
    canCloneVoice,
    hasStorageSpace,
    formatStorage,
    getStoragePercentage,
    getFigurePercentage,
    getVoicePercentage,
  };
};
