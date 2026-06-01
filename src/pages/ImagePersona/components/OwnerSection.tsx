import FormSelect from '@/components/FormSelect';
import type { UserSelectOption } from '@/types/user.types';
import type { FigureAddFormData } from '../addShared';

interface OwnerSectionProps {
  formData: FigureAddFormData;
  userList: UserSelectOption[];
  onFieldChange: <K extends keyof FigureAddFormData>(field: K, value: FigureAddFormData[K]) => void;
}

export default function OwnerSection({ formData, userList, onFieldChange }: OwnerSectionProps) {
  return (
    <div className="form-section">
      <div className="section-title">资源归属</div>
      <div className="owner-type-wrapper">
        <button
          type="button"
          className={`type-option ${formData.targetUserType === 'system' ? 'active' : ''}`}
          onClick={() => onFieldChange('targetUserType', 'system')}
        >
          <i className="fas fa-globe"></i>
          <span>公共资源</span>
        </button>
        <button
          type="button"
          className={`type-option ${formData.targetUserType === 'user' ? 'active' : ''}`}
          onClick={() => onFieldChange('targetUserType', 'user')}
        >
          <i className="fas fa-user"></i>
          <span>指定用户</span>
        </button>
      </div>

      {formData.targetUserType === 'user' && (
        <div className="form-group" style={{ marginTop: 16 }}>
          <label className="form-label">
            选择用户 <span className="required">*</span>
          </label>
          <FormSelect
            id="user-selector"
            value={formData.selectedUserId}
            onChange={(event) => onFieldChange('selectedUserId', event.target.value)}
          >
            <option value="">请选择用户</option>
            {userList.map((user) => (
              <option key={user.id} value={user.id}>
                {user.name || user.username} ({user.phone || user.email || '无联系方式'})
              </option>
            ))}
          </FormSelect>
        </div>
      )}
    </div>
  );
}
