import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import './UserQuota.scss';

// 额度配置接口
interface QuotaConfig {
  id?: string;
  // 数字人角色
  figureCount: number;           // 数字人角色数量
  figureEditLimit: number;       // 每个角色的编辑次数限制

  // 形象视频生成
  videoGenerationCount: number;  // 视频生成次数
  videoActionLimit: number;      // 每次视频的动作数量限制

  // 声音克隆
  voiceCloneCount: number;       // 声音克隆次数

  // 存储空间
  storageSpace: number;          // 存储空间（MB）
}

export default function UserQuota() {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastType, setToastType] = useState<'success' | 'error' | 'info'>('info');

  const [quotaConfig, setQuotaConfig] = useState<QuotaConfig>({
    figureCount: 1,
    figureEditLimit: 5,
    videoGenerationCount: 1,
    videoActionLimit: 4,
    voiceCloneCount: 1,
    storageSpace: 1024 // 1GB = 1024MB
  });

  const showToastMessage = (message: string, type: 'success' | 'error' | 'info') => {
    setToastMessage(message);
    setToastType(type);
    setShowToast(true);
    setTimeout(() => setShowToast(false), 3000);
  };

  const loadQuotaConfig = async () => {
    setLoading(true);
    try {
      console.log('===== 开始加载额度配置 =====');
      // TODO: 调用API获取配置
      // const res = await GetQuotaConfig() as any;

      // 模拟从后端获取配置
      const mockConfig: QuotaConfig = {
        id: '1',
        figureCount: 1,
        figureEditLimit: 5,
        videoGenerationCount: 1,
        videoActionLimit: 4,
        voiceCloneCount: 1,
        storageSpace: 1024
      };

      console.log('额度配置:', mockConfig);
      setQuotaConfig(mockConfig);
    } catch (error) {
      console.error('加载额度配置失败:', error);
      showToastMessage('加载配置失败', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    // 验证
    if (quotaConfig.figureCount < 0) {
      showToastMessage('数字人角色数量不能为负数', 'error');
      return;
    }
    if (quotaConfig.figureEditLimit < 0) {
      showToastMessage('编辑次数限制不能为负数', 'error');
      return;
    }
    if (quotaConfig.videoGenerationCount < 0) {
      showToastMessage('视频生成次数不能为负数', 'error');
      return;
    }
    if (quotaConfig.videoActionLimit < 0) {
      showToastMessage('动作数量限制不能为负数', 'error');
      return;
    }
    if (quotaConfig.voiceCloneCount < 0) {
      showToastMessage('声音克隆次数不能为负数', 'error');
      return;
    }
    if (quotaConfig.storageSpace < 0) {
      showToastMessage('存储空间不能为负数', 'error');
      return;
    }

    setSaving(true);
    try {
      console.log('===== 保存额度配置 =====');
      console.log('配置数据:', quotaConfig);

      // TODO: 调用API保存配置
      // const res = await SaveQuotaConfig(quotaConfig) as any;

      // 模拟保存成功
      await new Promise(resolve => setTimeout(resolve, 500));

      console.log('✓ 保存成功！');
      showToastMessage('额度配置保存成功！', 'success');
    } catch (error: any) {
      console.error('保存失败:', error);
      showToastMessage(error.message || '保存失败', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleInputChange = (field: keyof QuotaConfig, value: number) => {
    setQuotaConfig(prev => ({ ...prev, [field]: value }));
  };

  useEffect(() => {
    loadQuotaConfig();
  }, []);

  if (loading) {
    return (
      <div className="user-quota-page">
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>加载中...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="user-quota-page">
      {showToast && (
        <div className={`toast toast-${toastType}`}>{toastMessage}</div>
      )}

      <div className="page-header">
        <div className="header-left">
          <Link to="/content" className="back-link">
            <i className="fas fa-arrow-left"></i>
            <span>返回</span>
          </Link>
          <div className="header-title-group">
            <h1 className="page-title">新用户额度设置</h1>
            <p className="page-subtitle">配置新用户注册后的免费使用额度</p>
          </div>
        </div>
      </div>

      <div className="quota-config-form">
        {/* 数字人角色额度 */}
        <section className="quota-section">
          <div className="section-header">
            <div className="section-icon">
              <i className="fas fa-user-circle"></i>
            </div>
            <div className="section-title-group">
              <h3 className="section-title">数字人角色</h3>
              <p className="section-desc">配置用户可创建的数字人角色数量及编辑权限</p>
            </div>
          </div>

          <div className="quota-items">
            <div className="quota-item">
              <div className="quota-label">
                <i className="fas fa-users"></i>
                <span>角色数量</span>
              </div>
              <div className="quota-control">
                <button
                  className="quota-btn"
                  onClick={() => handleInputChange('figureCount', Math.max(0, quotaConfig.figureCount - 1))}
                  disabled={quotaConfig.figureCount <= 0}
                >
                  <i className="fas fa-minus"></i>
                </button>
                <input
                  type="number"
                  className="quota-input"
                  value={quotaConfig.figureCount}
                  onChange={(e) => handleInputChange('figureCount', parseInt(e.target.value) || 0)}
                  min="0"
                />
                <button
                  className="quota-btn"
                  onClick={() => handleInputChange('figureCount', quotaConfig.figureCount + 1)}
                >
                  <i className="fas fa-plus"></i>
                </button>
              </div>
              <div className="quota-unit">个</div>
            </div>

            <div className="quota-item">
              <div className="quota-label">
                <i className="fas fa-edit"></i>
                <span>编辑次数限制</span>
              </div>
              <div className="quota-control">
                <button
                  className="quota-btn"
                  onClick={() => handleInputChange('figureEditLimit', Math.max(0, quotaConfig.figureEditLimit - 1))}
                  disabled={quotaConfig.figureEditLimit <= 0}
                >
                  <i className="fas fa-minus"></i>
                </button>
                <input
                  type="number"
                  className="quota-input"
                  value={quotaConfig.figureEditLimit}
                  onChange={(e) => handleInputChange('figureEditLimit', parseInt(e.target.value) || 0)}
                  min="0"
                />
                <button
                  className="quota-btn"
                  onClick={() => handleInputChange('figureEditLimit', quotaConfig.figureEditLimit + 1)}
                >
                  <i className="fas fa-plus"></i>
                </button>
              </div>
              <div className="quota-unit">次/角色</div>
            </div>
          </div>
        </section>

        {/* 视频生成额度 */}
        <section className="quota-section">
          <div className="section-header">
            <div className="section-icon video">
              <i className="fas fa-video"></i>
            </div>
            <div className="section-title-group">
              <h3 className="section-title">形象视频生成</h3>
              <p className="section-desc">配置用户可生成的视频次数及动作数量</p>
            </div>
          </div>

          <div className="quota-items">
            <div className="quota-item">
              <div className="quota-label">
                <i className="fas fa-film"></i>
                <span>视频生成次数</span>
              </div>
              <div className="quota-control">
                <button
                  className="quota-btn"
                  onClick={() => handleInputChange('videoGenerationCount', Math.max(0, quotaConfig.videoGenerationCount - 1))}
                  disabled={quotaConfig.videoGenerationCount <= 0}
                >
                  <i className="fas fa-minus"></i>
                </button>
                <input
                  type="number"
                  className="quota-input"
                  value={quotaConfig.videoGenerationCount}
                  onChange={(e) => handleInputChange('videoGenerationCount', parseInt(e.target.value) || 0)}
                  min="0"
                />
                <button
                  className="quota-btn"
                  onClick={() => handleInputChange('videoGenerationCount', quotaConfig.videoGenerationCount + 1)}
                >
                  <i className="fas fa-plus"></i>
                </button>
              </div>
              <div className="quota-unit">次</div>
            </div>

            <div className="quota-item">
              <div className="quota-label">
                <i className="fas fa-running"></i>
                <span>每次动作数量</span>
              </div>
              <div className="quota-control">
                <button
                  className="quota-btn"
                  onClick={() => handleInputChange('videoActionLimit', Math.max(0, quotaConfig.videoActionLimit - 1))}
                  disabled={quotaConfig.videoActionLimit <= 0}
                >
                  <i className="fas fa-minus"></i>
                </button>
                <input
                  type="number"
                  className="quota-input"
                  value={quotaConfig.videoActionLimit}
                  onChange={(e) => handleInputChange('videoActionLimit', parseInt(e.target.value) || 0)}
                  min="0"
                />
                <button
                  className="quota-btn"
                  onClick={() => handleInputChange('videoActionLimit', quotaConfig.videoActionLimit + 1)}
                >
                  <i className="fas fa-plus"></i>
                </button>
              </div>
              <div className="quota-unit">个/次</div>
            </div>
          </div>
        </section>

        {/* 声音克隆额度 */}
        <section className="quota-section">
          <div className="section-header">
            <div className="section-icon voice">
              <i className="fas fa-microphone"></i>
            </div>
            <div className="section-title-group">
              <h3 className="section-title">声音克隆</h3>
              <p className="section-desc">配置用户可克隆的声音次数</p>
            </div>
          </div>

          <div className="quota-items">
            <div className="quota-item">
              <div className="quota-label">
                <i className="fas fa-clone"></i>
                <span>声音克隆次数</span>
              </div>
              <div className="quota-control">
                <button
                  className="quota-btn"
                  onClick={() => handleInputChange('voiceCloneCount', Math.max(0, quotaConfig.voiceCloneCount - 1))}
                  disabled={quotaConfig.voiceCloneCount <= 0}
                >
                  <i className="fas fa-minus"></i>
                </button>
                <input
                  type="number"
                  className="quota-input"
                  value={quotaConfig.voiceCloneCount}
                  onChange={(e) => handleInputChange('voiceCloneCount', parseInt(e.target.value) || 0)}
                  min="0"
                />
                <button
                  className="quota-btn"
                  onClick={() => handleInputChange('voiceCloneCount', quotaConfig.voiceCloneCount + 1)}
                >
                  <i className="fas fa-plus"></i>
                </button>
              </div>
              <div className="quota-unit">次</div>
            </div>
          </div>
        </section>

        {/* 存储空间额度 */}
        <section className="quota-section">
          <div className="section-header">
            <div className="section-icon storage">
              <i className="fas fa-database"></i>
            </div>
            <div className="section-title-group">
              <h3 className="section-title">存储空间</h3>
              <p className="section-desc">配置用户可使用的存储空间大小</p>
            </div>
          </div>

          <div className="quota-items">
            <div className="quota-item">
              <div className="quota-label">
                <i className="fas fa-hdd"></i>
                <span>存储空间大小</span>
              </div>
              <div className="quota-control">
                <button
                  className="quota-btn"
                  onClick={() => handleInputChange('storageSpace', Math.max(0, quotaConfig.storageSpace - 256))}
                  disabled={quotaConfig.storageSpace <= 0}
                >
                  <i className="fas fa-minus"></i>
                </button>
                <input
                  type="number"
                  className="quota-input"
                  value={quotaConfig.storageSpace}
                  onChange={(e) => handleInputChange('storageSpace', parseInt(e.target.value) || 0)}
                  min="0"
                  step="256"
                />
                <button
                  className="quota-btn"
                  onClick={() => handleInputChange('storageSpace', quotaConfig.storageSpace + 256)}
                >
                  <i className="fas fa-plus"></i>
                </button>
              </div>
              <div className="quota-unit">MB ({(quotaConfig.storageSpace / 1024).toFixed(2)} GB)</div>
            </div>
          </div>
        </section>

        {/* 配置预览 */}
        <section className="quota-preview">
          <div className="preview-header">
            <i className="fas fa-eye"></i>
            <h3>配置预览</h3>
          </div>
          <div className="preview-content">
            <p>新用户注册后将获得以下免费额度：</p>
            <ul>
              <li><strong>{quotaConfig.figureCount}</strong> 个数字人角色（每个角色可编辑 <strong>{quotaConfig.figureEditLimit}</strong> 次）</li>
              <li><strong>{quotaConfig.videoGenerationCount}</strong> 次数字人形象视频生成（每次包括 <strong>{quotaConfig.videoActionLimit}</strong> 个动作）</li>
              <li><strong>{quotaConfig.voiceCloneCount}</strong> 次声音克隆</li>
              <li><strong>{(quotaConfig.storageSpace / 1024).toFixed(2)}</strong> GB 存储空间</li>
            </ul>
          </div>
        </section>

        {/* 操作按钮 */}
        <div className="form-actions">
          <button onClick={handleSave} className="btn-submit" disabled={saving}>
            {saving ? (
              <>
                <i className="fas fa-spinner fa-spin"></i>
                保存中...
              </>
            ) : (
              <>
                <i className="fas fa-save"></i>
                保存配置
              </>
            )}
          </button>
          <Link to="/content" className="btn-cancel">取消</Link>
        </div>
      </div>
    </div>
  );
}
