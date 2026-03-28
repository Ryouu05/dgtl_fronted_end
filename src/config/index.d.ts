// 类型声明文件 - 为 index.js 提供 TypeScript 类型支持

/**
 * 创建类型枚举值
 */
export const CREATE_TYPE_VALUE: {
  readonly AI: 1;
  readonly UPLOAD: 2;
};

/**
 * 创建类型文本映射
 */
export const CREATE_TYPE_TEXT: {
  readonly [key: number]: string;
  readonly 1: 'AI生成';
  readonly 2: '上传文件';
};
