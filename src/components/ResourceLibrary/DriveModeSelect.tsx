/**
 * 驱动方式选择组件
 * 用于视频资源的驱动方式选择（文字驱动/音频驱动）
 */

import { VideoDriveMode } from '@/types/resourceLibrary';
import './DriveModeSelect.scss';

interface DriveModeSelectProps {
  value: VideoDriveMode;
  onChange: (mode: VideoDriveMode) => void;
  disabled?: boolean;
}

export default function DriveModeSelect({ value, onChange, disabled }: DriveModeSelectProps) {
  return (
    <div className="drive-mode-select">
      <div className="mode-options">
        <button
          type="button"
          className={`mode-option ${value === VideoDriveMode.TEXT ? 'active' : ''}`}
          onClick={() => onChange(VideoDriveMode.TEXT)}
          disabled={disabled}
        >
          <i className="fas fa-font"></i>
          <div className="option-content">
            <span className="option-title">文字驱动</span>
            <span className="option-desc">通过讲解文字驱动数字人说话</span>
          </div>
        </button>
        <button
          type="button"
          className={`mode-option ${value === VideoDriveMode.AUDIO ? 'active' : ''}`}
          onClick={() => onChange(VideoDriveMode.AUDIO)}
          disabled={disabled}
        >
          <i className="fas fa-microphone"></i>
          <div className="option-content">
            <span className="option-title">音频驱动</span>
            <span className="option-desc">自动提取视频音频生成文字</span>
          </div>
        </button>
      </div>
    </div>
  );
}
