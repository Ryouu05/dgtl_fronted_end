export const CREATE_TYPE_VALUE = {
  AI: 1,
  UPLOAD: 2,
} as const;

export const CREATE_TYPE_TEXT: Record<number, string> = {
  [CREATE_TYPE_VALUE.AI]: 'AI生成',
  [CREATE_TYPE_VALUE.UPLOAD]: '上传文件',
};

// 背景方向配置
export const BACKGROUND_ORIENTATION = {
  HORIZONTAL: 'horizontal',
  VERTICAL: 'vertical',
} as const;

export const BACKGROUND_ORIENTATION_TEXT: Record<string, string> = {
  [BACKGROUND_ORIENTATION.HORIZONTAL]: '横版',
  [BACKGROUND_ORIENTATION.VERTICAL]: '竖版',
};
