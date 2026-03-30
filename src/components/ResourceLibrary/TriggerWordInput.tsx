/**
 * 触发词输入组件
 * 支持标签式输入多个触发词
 */

import { useState, KeyboardEvent } from 'react';
import { useToast } from '@/hooks/useToast';
import './TriggerWordInput.scss';

interface TriggerWordInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  maxLength?: number;
}

export default function TriggerWordInput({
  value,
  onChange,
  placeholder = '输入触发词后按回车添加',
  maxLength = 20
}: TriggerWordInputProps) {
  const [inputValue, setInputValue] = useState('');
  const { show } = useToast();

  // 解析触发词数组
  const tags = value
    .split(',')
    .map(tag => tag.trim())
    .filter(Boolean);

  // 添加触发词
  const addTag = (tag: string) => {
    const trimmedTag = tag.trim();
    if (!trimmedTag) return;
    if (tags.includes(trimmedTag)) {
      show('该触发词已存在', { type: 'warning' });
      return;
    }
    if (tags.length >= 10) {
      show('最多只能添加10个触发词', { type: 'warning' });
      return;
    }
    onChange([...tags, trimmedTag].join(','));
    setInputValue('');
  };

  // 删除触发词
  const removeTag = (index: number) => {
    const newTags = tags.filter((_, i) => i !== index);
    onChange(newTags.join(','));
  };

  // 处理键盘事件
  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addTag(inputValue);
    } else if (e.key === 'Backspace' && !inputValue && tags.length > 0) {
      removeTag(tags.length - 1);
    }
  };

  return (
    <div className="trigger-word-input">
      <div className="tags-container">
        {tags.map((tag, index) => (
          <span key={index} className="tag-item">
            {tag}
            <button
              type="button"
              className="tag-remove"
              onClick={() => removeTag(index)}
              aria-label="删除"
            >
              <i className="fas fa-times"></i>
            </button>
          </span>
        ))}
        <input
          type="text"
          className="tag-input"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value.slice(0, maxLength))}
          onKeyDown={handleKeyDown}
          onBlur={() => {
            if (inputValue.trim()) {
              addTag(inputValue);
            }
          }}
          placeholder={tags.length === 0 ? placeholder : ''}
          maxLength={maxLength}
        />
      </div>
      <div className="input-hint">
        按回车添加，最多10个，每个不超过{maxLength}字
      </div>
    </div>
  );
}
