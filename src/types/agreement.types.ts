export type AgreementType = 'user_privacy' | 'privacy_policy';

export type AgreementKey = 'userAgreement' | 'privacyPolicy';

export interface AgreementDto {
  id: string;
  title: string;
  type: AgreementType;
  content: string;
  version: string;
  summary: string;
  isCurrent: boolean;
  effectiveDate: number;
  createTime: number;
  updateTime: number;
}

export interface AgreementListDto {
  records: AgreementDto[];
  list: AgreementDto[];
  content: AgreementDto[];
  data: AgreementDto[];
  total: number;
  page: number;
  pageSize: number;
}

export interface AgreementContentState {
  userAgreement: string;
  privacyPolicy: string;
}

export interface AgreementIdState {
  userAgreementId: string;
  privacyPolicyId: string;
}

export interface AgreementManagementData {
  agreements: AgreementContentState;
  agreementIds: AgreementIdState;
}

export interface AgreementMutationPayload {
  title: string;
  type: AgreementType;
  content: string;
  version?: string;
  summary?: string;
  isCurrent?: boolean;
  effectiveDate?: number;
}
