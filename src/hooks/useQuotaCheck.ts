/**
 * 额度检查 Hook
 * 用于在用户执行操作前检查是否超出配额限制
 */

import { useState, useCallback } from 'react';
import { GetUserQuotaUsage, CheckCanCreateFigure, CheckCanCloneVoice, CheckStorageSpace } from '@/api/quota';
import { useToast } from '@/hooks/useToast';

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

/**
 * 额度检查 Hook
 */
export const useQuotaCheck = () => {
  const [loading, setLoading] = useState(false);
  const [quotaUsage, setQuotaUsage] = useState<QuotaUsage | null>(null);
  const { show } = useToast();

  /**
   * 获取用户额度使用情况
   */
  const fetchQuotaUsage = useCallback(async () => {
    try {
      const res = await GetUserQuotaUsage() as any;
      if (res?.code === 200 && res?.result) {
        setQuotaUsage(res.result);
        return res.result;
      }
    } catch (error) {
      console.error('获取额度使用情况失败:', error);
    }
    return null;
  }, []);

  /**
   * 检查是否为管理员（管理员不受额度限制）
   */
  const isAdmin = useCallback(() => {
    const userRole = localStorage.getItem('userRole') || 'user';
    return userRole === 'admin';
  }, []);

  /**
   * 通用额度检查
   */
  const checkQuota = useCallback(async (
    checkFn: () => Promise<any>,
    options: QuotaCheckOptions = {}
  ): Promise<boolean> => {
    const { showLoading = true, showAlert = true, customMessage } = options;

    // 管理员直接通过
    if (isAdmin()) {
      console.log('✓ 管理员无需额度检查');
      return true;
    }

    if (showLoading) {
      setLoading(true);
    }

    try {
      const res = await checkFn() as any;
      console.log('额度检查结果:', res);

      if (res?.code === 200) {
        const result = res.result || res;
        if (result.canProceed === false) {
          const message = customMessage || result.message || '已达到使用限制，无法继续操作';
          console.log('❌ 额度检查失败:', message);
          if (showAlert) {
            show(message, { type: 'warning' });
          }
          return false;
        }
        console.log('✓ 额度检查通过');
        return true;
      } else {
        // API 调用失败，默认允许通过（避免阻塞用户）
        console.warn('⚠️ 额度检查失败，默认允许继续:', res?.message);
        return true;
      }
    } catch (error) {
      console.error('❌ 额度检查异常:', error);
      // 检查异常时默认允许通过
      console.warn('⚠️ 额度检查异常，默认允许继续');
      return true;
    } finally {
      if (showLoading) {
        setLoading(false);
      }
    }
  }, [isAdmin, show]);

  /**
   * 检查是否可以创建形象
   */
  const canCreateFigure = useCallback(async (options?: QuotaCheckOptions) => {
    return checkQuota(async () => {
      const res = await CheckCanCreateFigure();
      return res;
    }, {
      ...options,
      customMessage: options?.customMessage || '您已达到形象生成次数限制，无法继续创建新的数字人形象。\n\n建议：\n1. 升级套餐可获得更多形象生成次数\n2. 联系管理员申请额外额度'
    });
  }, [checkQuota]);

  /**
   * 检查是否可以克隆声音
   */
  const canCloneVoice = useCallback(async (options?: QuotaCheckOptions) => {
    return checkQuota(async () => {
      const res = await CheckCanCloneVoice();
      return res;
    }, {
      ...options,
      customMessage: options?.customMessage || '您已达到声音克隆次数限制，无法继续克隆新声音。\n\n建议：\n1. 升级套餐可获得更多声音克隆次数\n2. 联系管理员申请额外额度'
    });
  }, [checkQuota]);

  /**
   * 检查存储空间
   * @param requiredMB 需要的存储空间（MB）
   */
  const hasStorageSpace = useCallback(async (requiredMB: number, options?: QuotaCheckOptions) => {
    return checkQuota(async () => {
      const res = await CheckStorageSpace(requiredMB);
      return res;
    }, {
      ...options,
      customMessage: options?.customMessage || `存储空间不足（需要 ${requiredMB.toFixed(1)} MB）。\n\n建议：\n1. 清理不需要的文件释放空间\n2. 升级套餐可获得更大存储空间\n3. 联系管理员申请额外额度`
    });
  }, [checkQuota]);

  /**
   * 格式化存储空间显示
   */
  const formatStorage = useCallback((mb: number): string => {
    if (mb < 1024) {
      return `${mb.toFixed(1)} MB`;
    }
    return `${(mb / 1024).toFixed(2)} GB`;
  }, []);

  /**
   * 获取存储空间使用百分比
   */
  const getStoragePercentage = useCallback(() => {
    if (!quotaUsage || quotaUsage.storageTotal === 0) return 0;
    return (quotaUsage.storageUsed / quotaUsage.storageTotal) * 100;
  }, [quotaUsage]);

  /**
   * 获取形象生成使用百分比
   */
  const getFigurePercentage = useCallback(() => {
    if (!quotaUsage || quotaUsage.figureGenerationTotal === 0) return 0;
    return (quotaUsage.figureGenerationUsed / quotaUsage.figureGenerationTotal) * 100;
  }, [quotaUsage]);

  /**
   * 获取声音克隆使用百分比
   */
  const getVoicePercentage = useCallback(() => {
    if (!quotaUsage || quotaUsage.voiceCloneTotal === 0) return 0;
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
    getVoicePercentage
  };
};
