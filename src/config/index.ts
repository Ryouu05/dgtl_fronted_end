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

// 数字人客户端链接的统一前缀，旧接口返回相对路径时由 mapper/service 补全
export const DIGITAL_HUMAN_CLIENT_BASE_URL = 'https://192.168.0.198/upload/websrc/a8970bd5d4d34ba183f911d617b6b839/';
export const DIGITAL_HUMAN_PC_CLIENT_BASE_URL = 'https://192.168.0.198/upload/websrc/d2f7498d203b4af7abb2bcde839bde0f/';
