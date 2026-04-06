import type {
  AgreementContentState,
  AgreementDto,
  AgreementIdState,
  AgreementKey,
  AgreementManagementData,
  AgreementMutationPayload,
} from '@/types/agreement.types';

type RecordLike = Record<string, unknown>;

const DEFAULT_USER_AGREEMENT = `欢迎使用琥珀AI数字人系统！

本协议是您与琥珀AI数字人系统之间就使用本服务所订立的协议。

一、服务内容
1. 本系统提供数字人创建、管理等相关服务
2. 用户应遵守相关法律法规，不得利用本系统从事违法活动

二、用户权利与义务
1. 用户有权使用本系统提供的各项功能
2. 用户应妥善保管账号信息，不得转借他人使用

三、隐私保护
1. 我们重视用户隐私保护
2. 未经用户同意，不会向第三方泄露用户信息`;

const DEFAULT_PRIVACY_POLICY = `隐私政策

一、信息收集
1. 我们收集您主动提供的信息（如注册信息）
2. 我们收集使用服务过程中产生的信息

二、信息使用
1. 用于提供服务、改进产品质量
2. 用于安全防范、欺诈检测

三、信息保护
1. 我们采取合理的安全措施保护您的信息
2. 但互联网环境并非绝对安全`;

const asRecord = (value: unknown): RecordLike => {
  if (typeof value === 'object' && value !== null) {
    return value as RecordLike;
  }

  return {};
};

const getByPath = (source: unknown, path: string): unknown => {
  return path.split('.').reduce<unknown>((current, segment) => {
    if (typeof current !== 'object' || current === null) {
      return undefined;
    }

    return (current as RecordLike)[segment];
  }, source);
};

const pickValue = (source: unknown, paths: string[]): unknown => {
  for (const path of paths) {
    const value = getByPath(source, path);
    if (value !== undefined && value !== null && value !== '') {
      return value;
    }
  }

  return undefined;
};

const pickString = (
  source: unknown,
  paths: string[],
  fallback = '',
): string => {
  const value = pickValue(source, paths);
  if (value === undefined) {
    return fallback;
  }

  return String(value);
};

const pickNumber = (
  source: unknown,
  paths: string[],
  fallback = 0,
): number => {
  const value = pickValue(source, paths);
  if (value === undefined) {
    return fallback;
  }

  const numericValue = Number(value);
  return Number.isFinite(numericValue) ? numericValue : fallback;
};

export const createDefaultAgreementManagementData = (): AgreementManagementData => ({
  agreements: {
    userAgreement: DEFAULT_USER_AGREEMENT,
    privacyPolicy: DEFAULT_PRIVACY_POLICY,
  },
  agreementIds: {
    userAgreementId: '',
    privacyPolicyId: '',
  },
});

export const mapAgreementDto = (input: unknown): AgreementDto => {
  const record = asRecord(input);

  return {
    ...record,
    id: pickString(record, ['id', 'Id', 'agreementId', 'AgreementId', 'baseEntity.id']),
    title: pickString(record, ['title', 'Title', 'name', 'Name']),
    type: pickString(record, ['type', 'Type'], 'user_privacy') as AgreementDto['type'],
    content: pickString(record, ['content', 'Content']),
    version: pickString(record, ['version', 'Version'], '1.0.0'),
    summary: pickString(record, ['summary', 'Summary']),
    isCurrent: pickValue(record, ['isCurrent', 'IsCurrent']) !== false,
    effectiveDate: pickNumber(record, ['effectiveDate', 'EffectiveDate'], 0),
    createTime: pickNumber(record, ['createTime', 'CreateTime', 'createAt', 'CreateAt'], 0),
    updateTime: pickNumber(record, ['updateTime', 'UpdateTime', 'updateAt', 'UpdateAt'], 0),
  };
};

export const isVisibleAgreement = (agreement: AgreementDto): boolean => {
  return agreement.id.trim() !== '' || agreement.content.trim() !== '';
};

const getAgreementKey = (type: AgreementDto['type']): AgreementKey => {
  return type === 'privacy_policy' ? 'privacyPolicy' : 'userAgreement';
};

const getAgreementIdKey = (type: AgreementDto['type']): keyof AgreementIdState => {
  return type === 'privacy_policy' ? 'privacyPolicyId' : 'userAgreementId';
};

export const mapAgreementManagementData = (
  agreements: Array<AgreementDto | null>,
): AgreementManagementData => {
  const data = createDefaultAgreementManagementData();

  agreements.forEach((agreement) => {
    if (!agreement) {
      return;
    }

    const contentKey = getAgreementKey(agreement.type);
    const idKey = getAgreementIdKey(agreement.type);

    data.agreements[contentKey] = agreement.content || data.agreements[contentKey];
    data.agreementIds[idKey] = agreement.id || '';
  });

  return data;
};

export const toAgreementMutationPayloads = (
  agreements: AgreementContentState,
): Array<{ key: AgreementKey; payload: AgreementMutationPayload }> => {
  const effectiveDate = Date.now();

  return [
    {
      key: 'userAgreement',
      payload: {
        title: '用户协议',
        type: 'user_privacy',
        content: agreements.userAgreement,
        version: '1.0.0',
        isCurrent: true,
        effectiveDate,
      },
    },
    {
      key: 'privacyPolicy',
      payload: {
        title: '隐私政策',
        type: 'privacy_policy',
        content: agreements.privacyPolicy,
        version: '1.0.0',
        isCurrent: true,
        effectiveDate,
      },
    },
  ];
};
