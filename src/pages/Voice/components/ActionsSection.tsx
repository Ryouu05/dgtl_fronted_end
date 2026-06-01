import { Link } from 'react-router-dom';
import type { VoiceActionsSectionProps } from '../addShared';

export default function ActionsSection({
  isEdit,
  loading,
  saving,
  voiceListPath,
}: VoiceActionsSectionProps) {
  return (
    <div className="form-actions">
      {isEdit ? (
        <button type="submit" className="btn-submit" disabled={saving}>
          {saving ? (
            <>
              <i className="fas fa-spinner fa-spin"></i>
              保存中...
            </>
          ) : (
            <>
              <i className="fas fa-save"></i>
              保存修改
            </>
          )}
        </button>
      ) : (
        <button type="submit" className="btn-submit" disabled={loading}>
          {loading ? (
            <>
              <i className="fas fa-spinner fa-spin"></i>
              保存并克隆中...
            </>
          ) : (
            <>
              <i className="fas fa-save"></i>
              保存并开始克隆
            </>
          )}
        </button>
      )}
      <Link to={voiceListPath} className="btn-cancel">
        取消
      </Link>
    </div>
  );
}
