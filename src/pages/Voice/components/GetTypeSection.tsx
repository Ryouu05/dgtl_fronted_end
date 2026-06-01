import type { VoiceGetTypeSectionProps } from '../addShared';

export default function GetTypeSection({ getType, onChange }: VoiceGetTypeSectionProps) {
  return (
    <div className="form-section">
      <div className="section-title">获取方式</div>
      <div className="get-type-wrapper">
        <button
          type="button"
          className={`type-option ${getType === 'upload' ? 'active' : ''}`}
          onClick={() => onChange('upload')}
        >
          <i className="fas fa-cloud-upload-alt"></i>
          <span>上传音频</span>
        </button>
        <button
          type="button"
          className={`type-option ${getType === 'record' ? 'active' : ''}`}
          onClick={() => onChange('record')}
        >
          <i className="fas fa-microphone"></i>
          <span>录制音频</span>
        </button>
      </div>
    </div>
  );
}
