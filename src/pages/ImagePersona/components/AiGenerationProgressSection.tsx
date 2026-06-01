import type { FigureEditViewData } from '@/types/figure.types';
import { ACTION_TYPE_LABELS } from '@/utils/constants';
import {
  AI_PROGRESS_STEPS,
  AI_TASK_STATUS_DONE,
  AI_TASK_STATUS_FAILED,
  getAiTaskCardClassName,
  getAiTaskProgressValue,
  getAiTaskStatusText,
} from '../addShared';

interface GeneratedVideoSummary {
  id: string;
  title: string;
  triggerWords?: string;
}

interface AiGenerationProgressSectionProps {
  aiAvatarId: string;
  aiTaskStatus: number | null;
  aiTaskError: string;
  aiVideosReady: boolean;
  aiGeneratedResult: FigureEditViewData | null;
  generatedVideoSummaries: GeneratedVideoSummary[];
  from: string;
  navigate: (path: string) => void;
  onRetry: () => void;
}

export default function AiGenerationProgressSection({
  aiAvatarId,
  aiTaskStatus,
  aiTaskError,
  aiVideosReady,
  aiGeneratedResult,
  generatedVideoSummaries,
  from,
  navigate,
  onRetry,
}: AiGenerationProgressSectionProps) {
  return (
    <div className="form-section generation-progress-view">
      <div className="section-title">AI 生成进度</div>
      <p className="summary-text">
        <i className="fas fa-circle-notch"></i>
        当前形象 ID：{aiAvatarId}，状态：{getAiTaskStatusText(aiTaskStatus)}
      </p>

      <div className="tasks-container" style={{ width: '100%', marginTop: 20 }}>
        {AI_PROGRESS_STEPS.map((step) => {
          const stepStatus = step.resolveStatus(aiTaskStatus, aiVideosReady);
          return (
            <div key={step.key} className={`task-progress-card ${getAiTaskCardClassName(stepStatus)}`}>
              <div className="task-icon">
                <i className="fas fa-film"></i>
              </div>
              <div className="task-info">
                <div className="task-name">{step.title}</div>
                <div className="task-status">{getAiTaskStatusText(stepStatus)}</div>
              </div>
              <div className="task-progress-bar">
                <progress className="progress-bar" max={100} value={getAiTaskProgressValue(stepStatus)} />
              </div>
            </div>
          );
        })}
      </div>

      {aiTaskError && (
        <div className="config-summary" style={{ width: '100%', marginTop: 20 }}>
          <p className="summary-text">
            <i className="fas fa-triangle-exclamation"></i>
            {aiTaskError}
          </p>
        </div>
      )}

      {aiTaskStatus === AI_TASK_STATUS_DONE && aiVideosReady && aiGeneratedResult && (
        <div className="ai-triggers-config-view" style={{ width: '100%', marginTop: 24 }}>
          <h3 className="config-view-title">生成结果</h3>
          <div className="generated-videos-container">
            {generatedVideoSummaries.map((video) => (
              <div key={video.id} className="generated-video-card">
                <div className="video-header">
                  <div className="video-icon-wrapper">
                    <i className="fas fa-video video-icon"></i>
                  </div>
                  <div className="video-info">
                    <h4 className="video-title">{video.title || ACTION_TYPE_LABELS.idle}</h4>
                    <span className="video-status-badge status-completed">已生成</span>
                  </div>
                </div>
                <div className="trigger-config-section">
                  <span className="triggers-label">触发词</span>
                  <span className="triggers-value">{video.triggerWords?.trim() || '未配置触发词'}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="form-actions">
            <button
              type="button"
              className="btn-submit"
              onClick={() => navigate(`/avatar/edit/${aiAvatarId}?from=${from}`)}
            >
              继续完善形象
            </button>
            <button
              type="button"
              className="btn-cancel"
              onClick={() => navigate(`/avatar?tab=${from}&t=${Date.now()}`)}
            >
              返回形象列表
            </button>
          </div>
        </div>
      )}

      {aiTaskStatus === AI_TASK_STATUS_FAILED && (
        <div className="form-actions" style={{ marginTop: 20 }}>
          <button type="button" className="btn-submit" onClick={onRetry}>
            重新提交
          </button>
          <button
            type="button"
            className="btn-cancel"
            onClick={() => navigate(`/avatar?tab=${from}&t=${Date.now()}`)}
          >
            返回形象列表
          </button>
        </div>
      )}
    </div>
  );
}
