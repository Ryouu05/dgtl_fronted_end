import React from 'react';

interface TypeSelectProps {
  type: 'system' | 'user' | '';
  onChange: (type: 'system' | 'user') => void;
  disabled?: boolean;
  systemLabel?: string;
  userLabel?: string;
}

export default function TypeSelect({
  type,
  onChange,
  disabled = false,
  systemLabel = '系统',
  userLabel = '用户'
}: TypeSelectProps) {
  return (
    <div className="type-select">
      <div className="type-options">
        <button
          type="button"
          className={`type-option ${type === 'system' ? 'active' : ''} ${disabled ? 'disabled' : ''}`}
          onClick={() => !disabled && onChange('system')}
          disabled={disabled}
        >
          <div className="type-icon">
            <i className="fas fa-server"></i>
          </div>
          <div className="type-content">
            <div className="type-label">{systemLabel}</div>
            <div className="type-desc">所有用户可见，系统管理员管理</div>
          </div>
          {type === 'system' && (
            <div className="type-check">
              <i className="fas fa-check"></i>
            </div>
          )}
        </button>

        <button
          type="button"
          className={`type-option ${type === 'user' ? 'active' : ''} ${disabled ? 'disabled' : ''}`}
          onClick={() => !disabled && onChange('user')}
          disabled={disabled}
        >
          <div className="type-icon">
            <i className="fas fa-user"></i>
          </div>
          <div className="type-content">
            <div className="type-label">{userLabel}</div>
            <div className="type-desc">仅特定用户可见和使用</div>
          </div>
          {type === 'user' && (
            <div className="type-check">
              <i className="fas fa-check"></i>
            </div>
          )}
        </button>
      </div>
    </div>
  );
}