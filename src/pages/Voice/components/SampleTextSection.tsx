import type { VoiceSampleTextSectionProps } from '../addShared';

export default function SampleTextSection({
  formData,
  auditionScript,
  isEdit,
  cloneTaskStatus,
  onInputChange,
}: VoiceSampleTextSectionProps) {
  return (
    <div className="form-section">
      <div className="section-title">试听文本</div>
      <div className="form-group">
        <label className="form-label">试听文本</label>
        <textarea
          className="form-textarea"
          placeholder={`默认值：${auditionScript}`}
          rows={2}
          value={formData.sampleText}
          onChange={(event) => onInputChange('sampleText', event.target.value)}
        />
        {isEdit && cloneTaskStatus !== 0 && (
          <div className="preview-hint" style={{ marginTop: '8px', fontSize: '14px', color: '#888' }}>
            {cloneTaskStatus === 1 && '克隆任务进行中...'}
            {cloneTaskStatus === 2 && '克隆完成'}
            {cloneTaskStatus === 3 && '克隆失败'}
          </div>
        )}
      </div>
    </div>
  );
}
