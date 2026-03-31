import React, { Children, cloneElement, isValidElement } from 'react';
import type { ReactElement } from 'react';
import { isAdmin } from '@/utils/auth';
import './ReadOnlyWrapper.scss';

interface ReadOnlyWrapperProps {
  children: React.ReactNode;
  /** 资源所属用户ID，传入后若与当前用户匹配则允许编辑 */
  ownerId?: string | null;
}

/**
 * ReadOnlyWrapper - 只读包装器组件
 *
 * 非管理员用户自动进入只读模式：
 * - 将所有表单控件转换为只读显示
 * - 隐藏所有提交/保存按钮
 * - 禁用所有交互操作
 *
 * 但若传入 ownerId 且与当前用户ID匹配，则跳过只读模式
 */
export default function ReadOnlyWrapper({ children, ownerId }: ReadOnlyWrapperProps) {
  // 管理员始终可编辑；非管理员在 owner 为自身时也可编辑
  const currentUserId = localStorage.getItem('userId') || '';
  const isOwner = !!ownerId && ownerId === currentUserId;
  const readOnly = !isAdmin() && !isOwner;

  // 如果不是只读模式，直接返回原内容
  if (!readOnly) {
    return <>{children}</>;
  }

  /**
   * 处理单个元素，转换为只读模式
   */
  const processElement = (node: React.ReactNode): React.ReactNode => {
    // 如果不是有效的 React 元素，直接返回
    if (!isValidElement(node)) {
      return node;
    }

    const element = node as ReactElement;
    const { type, props } = element;
    const typedProps = props as Record<string, unknown> | undefined;

    // 跳过已经标记为忽略的元素
    if (typedProps?.dataReadOnlyIgnore) {
      return element;
    }

    // 处理表单控件
    if (isFormControl(type, typedProps)) {
      return cloneFormControl(element);
    }

    // 隐藏按钮
    if (isActionButton(type, typedProps)) {
      return null;
    }

    // 处理 FileUpload 组件
    if (typeof typedProps?.className === 'string' && typedProps.className.includes('file-upload') ||
        typeof type === 'object' && type !== null && 'displayName' in type && type.displayName === 'FileUpload') {
      return cloneElement(element, {
        ...props,
        disabled: true,
        className: `${typedProps.className || ''} read-only-mode`.trim()
      });
    }

    // 递归处理子元素
    if (typedProps?.children) {
      const processedChildren = Children.map(typedProps.children, processElement);
      return cloneElement(element, { ...props, children: processedChildren });
    }

    return element;
  };

  /**
   * 判断是否为表单控件
   */
  const isFormControl = (type: React.ElementType | string | undefined, props: Record<string, unknown> | undefined): boolean => {
    if (!type) return false;

    const tagName = typeof type === 'string' ? type : (type as { name?: string }).name;
    const formControlTypes = ['input', 'textarea', 'select', 'Input', 'Textarea', 'Select'];

    return formControlTypes.some(t =>
      tagName?.toLowerCase().includes(t.toLowerCase())
    ) || !!props?.onChange || !!props?.onFilesChange;
  };

  /**
   * 克隆表单控件，添加只读属性
   */
  const cloneFormControl = (element: ReactElement): ReactElement => {
    const { type, props } = element;

    // 原生表单控件使用 readonly 和 disabled 确保完全禁用
    const isNative = typeof type === 'string';
    const readOnlyProps = isNative
      ? { readOnly: true, disabled: true }
      : { disabled: true };

    return cloneElement(element, {
      ...props,
      ...readOnlyProps,
      className: `${props.className || ''} read-only-mode`.trim(),
      onClick: undefined,
      onChange: undefined,
      onFilesChange: undefined,
      onFocus: (e: React.FocusEvent) => {
        // 阻止聚焦，防止某些情况下可以通过焦点输入
        e.target.blur();
      }
    });
  };

  /**
   * 判断是否为操作按钮
   */
  const isActionButton = (type: React.ElementType | string | undefined, props: Record<string, unknown> | undefined): boolean => {
    if (!type) return false;

    const tagName = typeof type === 'string' ? type : (type as { name?: string }).name;
    const isButton = tagName?.toLowerCase().includes('button');
    const isSubmitType = props?.type === 'submit';
    const hasActionClass = typeof props?.className === 'string' && (
      props.className.includes('btn-submit') || props.className.includes('action-btn')
    );

    return isButton && (isSubmitType || hasActionClass);
  };

  // 处理所有子元素
  const processedChildren = Children.map(children, processElement);

  return (
    <div className="read-only-wrapper">
      {processedChildren}
    </div>
  );
}
