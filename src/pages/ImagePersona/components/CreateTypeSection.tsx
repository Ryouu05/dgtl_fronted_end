import { Fragment, type Dispatch, type SetStateAction } from 'react';
import FileUpload from '@/components/FileUpload';
import MobileCirclePreview from '@/components/MobileCirclePreview';
import type { FileInfo } from '@/components/FileUpload';
import { ACTION_TYPE, ACTION_TYPE_LABELS, CREATE_TYPE, type ActionType } from '@/utils/constants';
import { updateVideoFiles, updateVideoTriggers } from '../helpers';
import type { FigureAddFormData } from '../addShared';

interface ScriptConfig {
  videoTriggers: Record<string, string>;
}

interface CreateTypeSectionProps {
  formData: FigureAddFormData;
  showUploadOption: boolean;
  showTriggerFields: boolean;
  imagePreviewUrl: string;
  scriptConfig: ScriptConfig;
  onFieldChange: <K extends keyof FigureAddFormData>(field: K, value: FigureAddFormData[K]) => void;
  onImageUpload: (files: FileInfo[]) => void;
  onResetAIGenerationState: () => void;
  onResetUploadProcessingState: () => void;
  isActionRequired: (actionType: ActionType) => boolean;
  setFormData: Dispatch<SetStateAction<FigureAddFormData>>;
}

export default function CreateTypeSection({
  formData,
  showUploadOption,
  showTriggerFields,
  imagePreviewUrl,
  scriptConfig,
  onFieldChange,
  onImageUpload,
  onResetAIGenerationState,
  onResetUploadProcessingState,
  isActionRequired,
  setFormData,
}: CreateTypeSectionProps) {
  return (
    <div className="form-section" id="create-type-section">
      <div className="section-title">创建方式</div>

      <div className="tab-container">
        <button
          type="button"
          className={`tab-button ${formData.createType === CREATE_TYPE.AI ? 'active' : ''}`}
          onClick={() => {
            onFieldChange('createType', CREATE_TYPE.AI);
            onResetAIGenerationState();
            onResetUploadProcessingState();
          }}
        >
          <i className="fas fa-robot"></i>
          AI 生成
        </button>
        {showUploadOption && (
          <button
            type="button"
            className={`tab-button ${formData.createType === CREATE_TYPE.UPLOAD ? 'active' : ''}`}
            onClick={() => {
              onFieldChange('createType', CREATE_TYPE.UPLOAD);
              onResetAIGenerationState();
              onResetUploadProcessingState();
            }}
          >
            <i className="fas fa-upload"></i>
            上传文件
          </button>
        )}
      </div>

      <div className="form-group">
        <label className="form-label">
          形象图片 <span className="required">*</span>
        </label>
        <FileUpload
          accept="image/jpeg,image/jpg,image/png"
          maxSize={10 * 1024 * 1024}
          maxImageCount={1}
          showImagePreview={true}
          uploadText="拖拽图片到此处或点击上传"
          uploadHint="支持 JPG、JPEG、PNG 格式，建议 9:16 竖屏，不超过 10MB"
          files={formData.imageFile ? [{
            name: formData.imageFile.name,
            size: formData.imageFile.size,
            file: formData.imageFile,
          }] : []}
          onFilesChange={onImageUpload}
        />
      </div>

      {formData.imageFile && (
        <div className="form-group" style={{ marginTop: 16 }}>
          <label className="form-label">去除背景</label>
          <div className="remove-background-options">
            <label className={`radio-option ${!formData.removeBackground ? 'active' : ''}`}>
              <input
                type="radio"
                name="removeBackground"
                checked={!formData.removeBackground}
                onChange={() => onFieldChange('removeBackground', false)}
              />
              <span className="radio-label">否</span>
              <span className="radio-desc">数字人使用原图背景，替换背景功能受限</span>
            </label>
            <label className={`radio-option ${formData.removeBackground ? 'active' : ''}`}>
              <input
                type="radio"
                name="removeBackground"
                checked={formData.removeBackground}
                onChange={() => onFieldChange('removeBackground', true)}
              />
              <span className="radio-label">是</span>
              <span className="radio-desc">去除背景后，配置数字人时可更换背景</span>
            </label>
          </div>
        </div>
      )}

      {formData.imageFile && formData.createType === CREATE_TYPE.AI && (
        <div className="form-group" style={{ marginTop: 16 }}>
          <MobileCirclePreview
            imageSrc={imagePreviewUrl}
            position={formData.mobileCirclePosition}
            onPositionChange={(pos) => onFieldChange('mobileCirclePosition', pos)}
          />
        </div>
      )}

      {formData.createType === CREATE_TYPE.UPLOAD && (
        <div className="action-videos-section">
          {[ACTION_TYPE.IDLE, ACTION_TYPE.GREETING, ACTION_TYPE.EXPLAINING, ACTION_TYPE.CUSTOM].map((actionType) => {
            const videoGroups = formData.uploadVideos[actionType] || [];
            const actionName = ACTION_TYPE_LABELS[actionType];
            const isRequired = isActionRequired(actionType);

            return (
              <div key={actionType} className="action-video-section">
                <div className="action-section-title">
                  {actionName}
                  {isRequired && <span className="required">*</span>}
                </div>

                {videoGroups.length === 0 ? (
                  <>
                    <FileUpload
                      accept="video/webm"
                      maxSize={30 * 1024 * 1024}
                      maxFiles={3}
                      multiple={true}
                      uploadText={`上传${actionName}视频`}
                      uploadHint="支持 WebM 格式，单个视频不超过 30MB，最多 3 个"
                      files={[]}
                      onFilesChange={(files) => {
                        setFormData((prev) => ({
                          ...prev,
                          uploadVideos: updateVideoFiles(prev.uploadVideos, actionType, 0, files, scriptConfig.videoTriggers),
                        }));
                      }}
                    />

                    {showTriggerFields && (
                      <div className="form-group">
                        <label className="form-label">触发词</label>
                        <input
                          type="text"
                          className="form-input"
                          placeholder="多个关键词用英文逗号分隔，例如：你好,hello"
                          onChange={(event) => {
                            setFormData((prev) => ({
                              ...prev,
                              uploadVideos: updateVideoTriggers(prev.uploadVideos, actionType, 0, event.target.value),
                            }));
                          }}
                        />
                        <div className="form-hint">触发词用于匹配该动作视频。</div>
                      </div>
                    )}
                  </>
                ) : (
                  videoGroups.map((group, groupIndex) => (
                    <Fragment key={`${actionType}-${groupIndex}`}>
                      <FileUpload
                        accept="video/webm"
                        maxSize={30 * 1024 * 1024}
                        maxFiles={3}
                        multiple={true}
                        uploadText={`上传${actionName}视频`}
                        uploadHint="支持 WebM 格式，单个视频不超过 30MB，最多 3 个"
                        files={group.files}
                        onFilesChange={(files) => {
                          setFormData((prev) => ({
                            ...prev,
                            uploadVideos: updateVideoFiles(prev.uploadVideos, actionType, groupIndex, files),
                          }));
                        }}
                      />

                      {showTriggerFields && (
                        <div className="form-group">
                          <label className="form-label">触发词</label>
                          <input
                            type="text"
                            className="form-input"
                            placeholder="多个关键词用英文逗号分隔，例如：你好,hello"
                            value={group.triggers}
                            onChange={(event) => {
                              setFormData((prev) => ({
                                ...prev,
                                uploadVideos: updateVideoTriggers(
                                  prev.uploadVideos,
                                  actionType,
                                  groupIndex,
                                  event.target.value,
                                ),
                              }));
                            }}
                          />
                          <div className="form-hint">触发词用于匹配该动作视频。</div>
                        </div>
                      )}
                    </Fragment>
                  ))
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
