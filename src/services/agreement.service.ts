import {
  GetCurrentAgreement,
  SaveAgreement,
  UpdateAgreement,
} from '@/services/api/agreement';
import {
  createDefaultAgreementManagementData,
  isVisibleAgreement,
  mapAgreementManagementData,
  toAgreementMutationPayloads,
} from '@/services/mappers/agreement.mapper';
import type {
  AgreementIdState,
  AgreementManagementData,
  AgreementType,
} from '@/types/agreement.types';

const isAgreementNotFoundError = (error: unknown): boolean => {
  if (typeof error !== 'object' || error === null) {
    return false;
  }

  const record = error as Record<string, unknown>;
  const message = String(record.message ?? '');

  return message.toLowerCase().includes('agreement not found');
};

const fetchOptionalCurrentAgreement = async (type: AgreementType) => {
  try {
    const response = await GetCurrentAgreement({ type });
    const agreement = response?.result ?? null;
    return agreement && isVisibleAgreement(agreement) ? agreement : null;
  } catch (error) {
    if (isAgreementNotFoundError(error)) {
      return null;
    }

    throw error;
  }
};

export { createDefaultAgreementManagementData };

export const fetchAgreementManagementData = async (): Promise<AgreementManagementData> => {
  const [userAgreement, privacyPolicy] = await Promise.all([
    fetchOptionalCurrentAgreement('user_privacy'),
    fetchOptionalCurrentAgreement('privacy_policy'),
  ]);

  return mapAgreementManagementData([userAgreement, privacyPolicy]);
};

export const saveAgreementManagementData = async (
  data: AgreementManagementData,
): Promise<AgreementIdState> => {
  const nextAgreementIds: AgreementIdState = { ...data.agreementIds };

  for (const { key, payload } of toAgreementMutationPayloads(data.agreements)) {
    const agreementIdKey = key === 'userAgreement' ? 'userAgreementId' : 'privacyPolicyId';
    const existingId = data.agreementIds[agreementIdKey].trim();

    if (existingId) {
      await UpdateAgreement({
        id: existingId,
        ...payload,
      });
      nextAgreementIds[agreementIdKey] = existingId;
      continue;
    }

    const response = await SaveAgreement(payload);
    const agreementId = response?.result?.trim() || '';

    if (!agreementId) {
      throw new Error(`${payload.title}保存失败`);
    }

    nextAgreementIds[agreementIdKey] = agreementId;
  }

  return nextAgreementIds;
};
