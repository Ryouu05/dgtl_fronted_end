import type { ResourceConfigSectionProps } from '../addShared';

export default function ResourceConfigSection({
  formData,
  isAdminUser,
  isEdit,
  ownerType,
  selectedUserId,
  knowledgeOptions,
  resourceOptions,
  selectedKnowledgeOptions,
  selectedResourceOptions,
  renderWordList,
  renderSelectedSummary,
  renderKnowledgeSelector,
  renderResourceSelector,
  onUpdateField,
}: ResourceConfigSectionProps) {
  const shouldPromptSelectUser = isAdminUser && !isEdit && ownerType === 'user' && !selectedUserId;
  const shouldShowSystemHint = isAdminUser && !isEdit && ownerType === 'system';

  return (
    <div className="form-section">
      <div className="section-title">终端与资源配置</div>
      <div className="form-group">
        <label className="form-label">终端版本</label>
        <div className="owner-type-wrapper">
          <button
            type="button"
            className={`type-option ${formData.terminalVersion === 'mobile' ? 'active' : ''}`}
            onClick={() => onUpdateField('terminalVersion', 'mobile')}
          >
            <i className="fas fa-mobile-alt"></i>
            <span>移动端</span>
          </button>
          <button
            type="button"
            className={`type-option ${formData.terminalVersion === 'pc' ? 'active' : ''}`}
            onClick={() => onUpdateField('terminalVersion', 'pc')}
          >
            <i className="fas fa-desktop"></i>
            <span>PC端</span>
          </button>
        </div>
      </div>

      {formData.terminalVersion === 'pc' && (
        <>
          {renderWordList('wakeWords', '唤醒词', '请输入唤醒词', 30)}
          <div className="form-group">
            <label className="form-label">唤醒词灵敏度</label>
            <input
              type="range"
              className="form-slider"
              min="0"
              max="1"
              step="0.05"
              value={formData.wakeSensitivity}
              onChange={(event) => onUpdateField('wakeSensitivity', parseFloat(event.target.value))}
            />
            <div className="slider-labels">
              <span>0</span>
              <span className="slider-value">{formData.wakeSensitivity.toFixed(2)}</span>
              <span>1</span>
            </div>
          </div>
          {renderWordList('interruptWords', '打断词', '请输入打断词', 30)}
          <div className="form-group">
            <label className="form-label">打断词灵敏度</label>
            <input
              type="range"
              className="form-slider"
              min="0"
              max="1"
              step="0.05"
              value={formData.interruptSensitivity}
              onChange={(event) => onUpdateField('interruptSensitivity', parseFloat(event.target.value))}
            />
            <div className="slider-labels">
              <span>0</span>
              <span className="slider-value">{formData.interruptSensitivity.toFixed(2)}</span>
              <span>1</span>
            </div>
          </div>
        </>
      )}

      {renderWordList('openingWords', '开场白', '请输入开场白（不超过200字）', 200)}
      {renderWordList('waitingWords', '等待词', '请输入等待词（不超过20字）', 20)}

      <div className="form-group">
        <label className="form-label">关联知识库</label>
        {knowledgeOptions.length === 0 && shouldPromptSelectUser ? (
          <div className="form-hint" style={{ color: '#f59e0b' }}>请先选择用户</div>
        ) : knowledgeOptions.length === 0 && shouldShowSystemHint ? (
          <div className="form-hint" style={{ color: '#f59e0b' }}>系统数字人不显示用户私人资源</div>
        ) : (
          <div className="checkbox-group">
            {renderSelectedSummary(selectedKnowledgeOptions, 'knowledgeBases', '当前还没有关联知识库')}
            {renderKnowledgeSelector()}
          </div>
        )}
      </div>

      <div className="form-group">
        <label className="form-label">关联资源库</label>
        {resourceOptions.length === 0 && shouldPromptSelectUser ? (
          <div className="form-hint" style={{ color: '#f59e0b' }}>请先选择用户</div>
        ) : resourceOptions.length === 0 && shouldShowSystemHint ? (
          <div className="form-hint" style={{ color: '#f59e0b' }}>系统数字人不显示用户私人资源</div>
        ) : (
          <div className="checkbox-group">
            {renderSelectedSummary(selectedResourceOptions, 'resourceLibraries', '当前还没有关联资源库')}
            {renderResourceSelector()}
          </div>
        )}
      </div>
    </div>
  );
}
