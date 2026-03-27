/**
 * 创建方式常量
 */
export const CREATE_TYPE = {
  AI: 'ai',
  UPLOAD: 'upload'
} as const;

export type CreateType = typeof CREATE_TYPE[keyof typeof CREATE_TYPE];

/**
 * 创建方式显示文本映射
 */
export const CREATE_TYPE_LABELS: Record<CreateType, string> = {
  [CREATE_TYPE.AI]: 'AI生成',
  [CREATE_TYPE.UPLOAD]: '上传文件'
};

/**
 * 动作类型常量
 */
export const ACTION_TYPE = {
  IDLE: 'idle',
  GREETING: 'greeting',
  EXPLAINING: 'explaining',
  CUSTOM: 'custom'
} as const;

export type ActionType = typeof ACTION_TYPE[keyof typeof ACTION_TYPE];

/**
 * 动作类型显示文本映射
 */
export const ACTION_TYPE_LABELS: Record<ActionType, string> = {
  [ACTION_TYPE.IDLE]: '待机动作',
  [ACTION_TYPE.GREETING]: '打招呼动作',
  [ACTION_TYPE.EXPLAINING]: '讲解动作',
  [ACTION_TYPE.CUSTOM]: '特定动作'
};
