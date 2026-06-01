import FormSelect from '@/components/FormSelect';
import type { VoiceBasicInfoSectionProps } from '../addShared';

export default function BasicInfoSection({
  formData,
  onInputChange,
}: VoiceBasicInfoSectionProps) {
  return (
    <div className="form-section">
      <div className="section-title">基本信息</div>
      <div className="form-row">
        <div className="form-group">
          <label className="form-label">
            名称 <span className="required">*</span>
          </label>
          <input
            type="text"
            className="form-input"
            placeholder="请输入声音名称"
            value={formData.name}
            onChange={(event) => onInputChange('name', event.target.value)}
            required
          />
        </div>
      </div>
      <div className="form-group">
        <label className="form-label">描述</label>
        <textarea
          className="form-textarea"
          placeholder="请输入声音描述"
          rows={3}
          value={formData.description}
          onChange={(event) => onInputChange('description', event.target.value)}
        />
      </div>
      <div className="form-group">
        <label className="form-label">控制指令</label>
        <FormSelect
          value={formData.controlCmd}
          onChange={(event) => onInputChange('controlCmd', event.target.value)}
        >
          <option value="">不使用预设指令</option>
          <option value="mandarin">请用普通话表达</option>
          <option value="calm">请用平静的语调</option>
          <option value="cheerful">请用欢快的语调</option>
        </FormSelect>
      </div>
    </div>
  );
}
