import type { BasicInfoSectionProps } from '../addShared';

export default function BasicInfoSection({
  formData,
  isEdit,
  onUpdateField,
  onUpdateTextFieldWithValidation,
}: BasicInfoSectionProps) {
  return (
    <div className="form-section">
      <div className="section-title">基本信息</div>
      <div className="form-group">
        <label className="form-label">
          名称 <span className="required">*</span>
        </label>
        <input
          id="name-input"
          type="text"
          className="form-input"
          placeholder="请输入数字人名称（不超过10字）"
          value={formData.name}
          onChange={(event) => onUpdateField('name', event.target.value)}
          maxLength={10}
        />
        <div className="char-count">{formData.name.length}/10</div>
      </div>
      <div className="form-group">
        <label className="form-label">描述</label>
        <textarea
          className="form-textarea"
          placeholder="请输入描述（不超过50字）"
          value={formData.description}
          onChange={(event) => onUpdateField('description', event.target.value)}
          maxLength={50}
          rows={3}
        />
        <div className="char-count">{formData.description.length}/50</div>
      </div>
      <div className="form-group">
        <label className="form-label">
          设定 {isEdit && <span className="required">*</span>}
        </label>
        {isEdit && (
          <div className="form-hint">
            编辑后不能完全清空，但可以删除部分内容或替换全部文字。
          </div>
        )}
        <textarea
          className="form-textarea"
          placeholder="请输入数字人设定（不超过2000字）"
          value={formData.setting}
          onChange={(event) => onUpdateTextFieldWithValidation('setting', event.target.value, '设定')}
          maxLength={2000}
          rows={6}
        />
        <div className="char-count">{formData.setting.length}/2000</div>
      </div>
      <div className="form-group">
        <label className="form-label">
          自我介绍 {isEdit && <span className="required">*</span>}
        </label>
        {isEdit && (
          <div className="form-hint">
            编辑后不能完全清空，但可以删除部分内容或替换全部文字。
          </div>
        )}
        <textarea
          className="form-textarea"
          placeholder="请输入自我介绍（不超过500字）"
          value={formData.intro}
          onChange={(event) => onUpdateTextFieldWithValidation('intro', event.target.value, '自我介绍')}
          maxLength={500}
          rows={4}
        />
        <div className="char-count">{formData.intro.length}/500</div>
      </div>
    </div>
  );
}
