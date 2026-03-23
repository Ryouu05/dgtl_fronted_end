import type { SelectHTMLAttributes } from 'react';
import './index.scss';

export interface FormSelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  /** 外层容器类名 */
  className?: string;
  /** select 元素类名 */
  selectClassName?: string;
}

/**
 * 通用原生下拉选择组件
 */
export default function FormSelect({
  children,
  className = '',
  selectClassName = '',
  ...selectProps
}: FormSelectProps) {
  const wrapperClassName = ['form-select-wrap', className].filter(Boolean).join(' ');
  const selectClassNames = ['form-select', selectClassName].filter(Boolean).join(' ');

  return (
    <div className={wrapperClassName}>
      <select className={selectClassNames} {...selectProps}>
        {children}
      </select>
    </div>
  );
}
