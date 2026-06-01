interface UploadProcessingProgressSectionProps {
  uploadAvatarId: string;
  uploadProcessedVideoCount: number;
  uploadExpectedVideoCount: number;
  uploadTaskActive: boolean;
  uploadTaskError: string;
  from: string;
  navigate: (path: string) => void;
}

export default function UploadProcessingProgressSection({
  uploadAvatarId,
  uploadProcessedVideoCount,
  uploadExpectedVideoCount,
  uploadTaskActive,
  uploadTaskError,
  from,
  navigate,
}: UploadProcessingProgressSectionProps) {
  return (
    <div className="form-section generation-progress-view">
      <div className="section-title">上传处理进度</div>
      <p className="summary-text">
        <i className="fas fa-circle-notch"></i>
        当前形象 ID：{uploadAvatarId}，已完成 {uploadProcessedVideoCount}/{uploadExpectedVideoCount} 个动作视频处理
      </p>

      <div className="tasks-container" style={{ width: '100%', marginTop: 20 }}>
        <div className={`task-progress-card ${uploadTaskActive ? 'task-generating' : 'task-completed'}`}>
          <div className="task-icon">
            <i className="fas fa-upload"></i>
          </div>
          <div className="task-info">
            <div className="task-name">上传视频处理</div>
            <div className="task-status">{uploadTaskActive ? '处理中' : '已完成'}</div>
          </div>
          <div className="task-progress-bar">
            <progress
              className="progress-bar"
              max={Math.max(uploadExpectedVideoCount, 1)}
              value={Math.min(uploadProcessedVideoCount, uploadExpectedVideoCount)}
            />
          </div>
        </div>
      </div>

      {uploadTaskError && (
        <div className="config-summary" style={{ width: '100%', marginTop: 20 }}>
          <p className="summary-text">
            <i className="fas fa-clock"></i>
            {uploadTaskError}
          </p>
        </div>
      )}

      <div className="form-actions">
        <button
          type="button"
          className="btn-cancel"
          onClick={() => navigate(`/avatar?tab=${from}&t=${Date.now()}`)}
        >
          返回形象列表
        </button>
      </div>
    </div>
  );
}
