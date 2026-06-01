import FormSelect from '@/components/FormSelect';
import type { VoiceOwnerSectionProps } from '../addShared';

export default function OwnerSection({
  ownerType,
  userList,
  selectedUserId,
  onSelectSystem,
  onSelectUserOwner,
  onUserChange,
}: VoiceOwnerSectionProps) {
  return (
    <div className="form-section">
      <div className="section-title">资源所有者</div>
      <div className="owner-type-wrapper">
        <button
          type="button"
          className={`type-option ${ownerType === 'system' ? 'active' : ''}`}
          onClick={onSelectSystem}
        >
          <i className="fas fa-globe"></i>
          <span>公共资源</span>
        </button>
        <button
          type="button"
          className={`type-option ${ownerType === 'user' ? 'active' : ''}`}
          onClick={onSelectUserOwner}
        >
          <i className="fas fa-user"></i>
          <span>指定用户</span>
        </button>
      </div>
      {ownerType === 'user' && (
        <div className="form-group" style={{ marginTop: '16px' }}>
          <label className="form-label">
            用户 <span className="required">*</span>
          </label>
          <FormSelect value={selectedUserId} onChange={(event) => onUserChange(event.target.value)}>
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
