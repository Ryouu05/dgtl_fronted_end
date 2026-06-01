import FormSelect from '@/components/FormSelect';
import type { AppearanceSectionProps } from '../addShared';

export default function AppearanceSection({
  formData,
  figures,
  backgrounds,
  voices,
  isAdminUser,
  isEdit,
  ownerType,
  selectedUserId,
  getBackgroundOptionText,
  getSliderValuePosition,
  onUpdateField,
}: AppearanceSectionProps) {
  const shouldPromptSelectUser = isAdminUser && !isEdit && ownerType === 'user' && !selectedUserId;
  const shouldShowSystemHint = isAdminUser && !isEdit && ownerType === 'system';

  return (
    <div className="form-section" id="appearance-section">
      <div className="section-title">形象与声音</div>
      <div className="form-group">
        <label className="form-label">
          选择形象 <span className="required">*</span>
        </label>
        {figures.length === 0 && shouldPromptSelectUser ? (
          <div className="form-hint" style={{ color: '#f59e0b' }}>请先选择用户</div>
        ) : figures.length === 0 && shouldShowSystemHint ? (
          <div className="form-hint" style={{ color: '#f59e0b' }}>系统数字人不显示用户私人资源</div>
        ) : (
          <FormSelect value={formData.figure} onChange={(event) => onUpdateField('figure', event.target.value)}>
            <option value="">请选择形象</option>
            {figures.map((figure) => (
              <option key={figure.id} value={figure.id}>
                {figure.name}
              </option>
            ))}
          </FormSelect>
        )}
      </div>
      <div className="form-group">
        <label className="form-label">
          选择背景 <span className="required">*</span>
        </label>
        {backgrounds.length === 0 && shouldPromptSelectUser ? (
          <div className="form-hint" style={{ color: '#f59e0b' }}>请先选择用户</div>
        ) : backgrounds.length === 0 && shouldShowSystemHint ? (
          <div className="form-hint" style={{ color: '#f59e0b' }}>系统数字人不显示用户私人资源</div>
        ) : (
          <FormSelect value={formData.background} onChange={(event) => onUpdateField('background', event.target.value)}>
            <option value="">请选择背景</option>
            {backgrounds.map((background) => (
              <option key={background.id} value={background.id}>
                {getBackgroundOptionText(background)}
              </option>
            ))}
          </FormSelect>
        )}
      </div>
      <div className="form-group">
        <label className="form-label">
          选择声音 <span className="required">*</span>
        </label>
        {voices.length === 0 && shouldPromptSelectUser ? (
          <div className="form-hint" style={{ color: '#f59e0b' }}>请先选择用户</div>
        ) : voices.length === 0 && shouldShowSystemHint ? (
          <div className="form-hint" style={{ color: '#f59e0b' }}>系统数字人不显示用户私人资源</div>
        ) : (
          <FormSelect value={formData.voice} onChange={(event) => onUpdateField('voice', event.target.value)}>
            <option value="">请选择声音</option>
            {voices.map((voice) => (
              <option key={voice.id} value={voice.id}>
                {voice.name}
              </option>
            ))}
          </FormSelect>
        )}
      </div>
      <div className="form-group">
        <label className="form-label">语速</label>
        <div className="slider-track-group">
          <input
            type="range"
            className="form-slider"
            min="0.5"
            max="2"
            step="0.1"
            value={formData.voiceSpeed}
            onChange={(event) => onUpdateField('voiceSpeed', parseFloat(event.target.value))}
          />
          <span
            className="slider-floating-value"
            style={{ left: getSliderValuePosition(formData.voiceSpeed) }}
          >
            {formData.voiceSpeed.toFixed(1)}
          </span>
        </div>
        <div className="slider-labels slider-labels-with-value">
          <span>0.5</span>
          <span
            className="slider-inline-value"
            style={{ left: getSliderValuePosition(formData.voiceSpeed) }}
          >
            {formData.voiceSpeed.toFixed(1)}
          </span>
          <span>2.0</span>
        </div>
      </div>
      <div className="form-group">
        <label className="form-label">音高</label>
        <div className="slider-track-group">
          <input
            type="range"
            className="form-slider"
            min="0.5"
            max="2"
            step="0.1"
            value={formData.voicePitch}
            onChange={(event) => onUpdateField('voicePitch', parseFloat(event.target.value))}
          />
          <span
            className="slider-floating-value"
            style={{ left: getSliderValuePosition(formData.voicePitch) }}
          >
            {formData.voicePitch.toFixed(1)}
          </span>
        </div>
        <div className="slider-labels slider-labels-with-value">
          <span>0.5</span>
          <span
            className="slider-inline-value"
            style={{ left: getSliderValuePosition(formData.voicePitch) }}
          >
            {formData.voicePitch.toFixed(1)}
          </span>
          <span>2.0</span>
        </div>
      </div>
    </div>
  );
}
