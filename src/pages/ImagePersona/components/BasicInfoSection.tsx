import type { FigureAddFormData } from '../addShared';

interface BasicInfoSectionProps {
  formData: FigureAddFormData;
  onFieldChange: <K extends keyof FigureAddFormData>(field: K, value: FigureAddFormData[K]) => void;
}

export default function BasicInfoSection({ formData, onFieldChange }: BasicInfoSectionProps) {
  return (
    <div className="form-section" id="basic-info-section">
      <div className="section-title">基本信息</div>

      <div className="form-group">
        <label className="form-label">
          名称 <span className="required">*</span>
        </label>
        <input
          id="name-input"
          type="text"
          className="form-input"
          placeholder="请输入形象名称（不超过 20 字）"
          value={formData.name}
          onChange={(event) => onFieldChange('name', event.target.value)}
          maxLength={20}
        />
        <div className="char-count">{formData.name.length}/20</div>
      </div>

      <div className="form-group">
        <label className="form-label">描述</label>
        <textarea
          className="form-textarea"
          placeholder="请输入形象描述（不超过 100 字）"
          value={formData.description}
          onChange={(event) => onFieldChange('description', event.target.value)}
          maxLength={100}
          rows={3}
        />
        <div className="char-count">{formData.description.length}/100</div>
      </div>
    </div>
  );
}
