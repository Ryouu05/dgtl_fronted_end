import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useToast } from '@/hooks/useToast';
import { GetQuotaConfig, SaveQuotaConfig } from '@/api/quota';
import { isAdmin } from '@/utils/auth';
import './UserQuota.scss';

interface QuotaConfig {
  id?: string;
  figureCount: number;
  figureEditLimit: number;
  videoGenerationCount: number;
  videoActionLimit: number;
  voiceCloneCount: number;
  storageSpace: number;
}

const defaultConfig: QuotaConfig = {
  figureCount: 1,
  figureEditLimit: 5,
  videoGenerationCount: 1,
  videoActionLimit: 4,
  voiceCloneCount: 1,
  storageSpace: 1024,
};

export default function UserQuota() {
  const { show } = useToast();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [quotaConfig, setQuotaConfig] = useState<QuotaConfig>(defaultConfig);
  const admin = isAdmin();

  const loadQuotaConfig = async () => {
    setLoading(true);
    try {
      const res = await GetQuotaConfig() as any;
      if (res?.code === 200 && res?.result) {
        setQuotaConfig({
          id: res.result.id,
          figureCount: Number(res.result.figureCount ?? defaultConfig.figureCount),
          figureEditLimit: Number(res.result.figureEditLimit ?? defaultConfig.figureEditLimit),
          videoGenerationCount: Number(res.result.videoGenerationCount ?? defaultConfig.videoGenerationCount),
          videoActionLimit: Number(res.result.videoActionLimit ?? defaultConfig.videoActionLimit),
          voiceCloneCount: Number(res.result.voiceCloneCount ?? defaultConfig.voiceCloneCount),
          storageSpace: Number(res.result.storageSpace ?? defaultConfig.storageSpace),
        });
      } else {
        show(res?.message || '加载额度配置失败', { type: 'error' });
      }
    } catch (error: any) {
      show(error?.message || '加载额度配置失败', { type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (field: keyof QuotaConfig, value: number) => {
    setQuotaConfig((prev) => ({ ...prev, [field]: Math.max(0, value) }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await SaveQuotaConfig(quotaConfig as any) as any;
      if (res?.code === 200 && res?.result) {
        show('额度配置保存成功', { type: 'success' });
        setQuotaConfig({
          id: res.result.id,
          figureCount: Number(res.result.figureCount ?? quotaConfig.figureCount),
          figureEditLimit: Number(res.result.figureEditLimit ?? quotaConfig.figureEditLimit),
          videoGenerationCount: Number(res.result.videoGenerationCount ?? quotaConfig.videoGenerationCount),
          videoActionLimit: Number(res.result.videoActionLimit ?? quotaConfig.videoActionLimit),
          voiceCloneCount: Number(res.result.voiceCloneCount ?? quotaConfig.voiceCloneCount),
          storageSpace: Number(res.result.storageSpace ?? quotaConfig.storageSpace),
        });
      } else {
        show(res?.message || '保存失败', { type: 'error' });
      }
    } catch (error: any) {
      show(error?.message || '保存失败', { type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  useEffect(() => {
    loadQuotaConfig();
  }, []);

  if (!admin) {
    return (
      <div className="user-quota-page">
        <div className="page-header">
          <div className="header-left">
            <Link to="/content" className="back-link">
              <i className="fas fa-arrow-left"></i>
              <span>返回</span>
            </Link>
            <div className="header-title-group">
              <h1 className="page-title">无权限访问</h1>
              <p className="page-subtitle">仅管理员可修改新用户额度策略</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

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
      <div className="page-header">
        <div className="header-left">
          <Link to="/content" className="back-link">
            <i className="fas fa-arrow-left"></i>
            <span>返回</span>
          </Link>
          <div className="header-title-group">
            <h1 className="page-title">新用户额度设置</h1>
            <p className="page-subtitle">配置注册后默认可用额度</p>
          </div>
        </div>
      </div>

      <div className="quota-config-form">
        <section className="quota-section">
          <div className="quota-items">
            <div className="quota-item">
              <div className="quota-label"><span>数字人角色数量</span></div>
              <div className="quota-control">
                <input type="number" className="quota-input" min="0" value={quotaConfig.figureCount} onChange={(e) => handleInputChange('figureCount', parseInt(e.target.value, 10) || 0)} />
              </div>
              <div className="quota-unit">个</div>
            </div>

            <div className="quota-item">
              <div className="quota-label"><span>角色编辑次数限制</span></div>
              <div className="quota-control">
                <input type="number" className="quota-input" min="0" value={quotaConfig.figureEditLimit} onChange={(e) => handleInputChange('figureEditLimit', parseInt(e.target.value, 10) || 0)} />
              </div>
              <div className="quota-unit">次/角色</div>
            </div>

            <div className="quota-item">
              <div className="quota-label"><span>视频生成次数</span></div>
              <div className="quota-control">
                <input type="number" className="quota-input" min="0" value={quotaConfig.videoGenerationCount} onChange={(e) => handleInputChange('videoGenerationCount', parseInt(e.target.value, 10) || 0)} />
              </div>
              <div className="quota-unit">次</div>
            </div>

            <div className="quota-item">
              <div className="quota-label"><span>每次视频动作数量限制</span></div>
              <div className="quota-control">
                <input type="number" className="quota-input" min="0" value={quotaConfig.videoActionLimit} onChange={(e) => handleInputChange('videoActionLimit', parseInt(e.target.value, 10) || 0)} />
              </div>
              <div className="quota-unit">个/次</div>
            </div>

            <div className="quota-item">
              <div className="quota-label"><span>声音克隆次数</span></div>
              <div className="quota-control">
                <input type="number" className="quota-input" min="0" value={quotaConfig.voiceCloneCount} onChange={(e) => handleInputChange('voiceCloneCount', parseInt(e.target.value, 10) || 0)} />
              </div>
              <div className="quota-unit">次</div>
            </div>

            <div className="quota-item">
              <div className="quota-label"><span>存储空间</span></div>
              <div className="quota-control">
                <input type="number" className="quota-input" min="0" value={quotaConfig.storageSpace} onChange={(e) => handleInputChange('storageSpace', parseInt(e.target.value, 10) || 0)} />
              </div>
              <div className="quota-unit">MB</div>
            </div>
          </div>
        </section>

        <section className="quota-preview">
          <div className="preview-content">
            <p>新用户默认额度预览：</p>
            <ul>
              <li>{quotaConfig.figureCount} 个角色（每个可编辑 {quotaConfig.figureEditLimit} 次）</li>
              <li>{quotaConfig.videoGenerationCount} 次视频生成（每次最多 {quotaConfig.videoActionLimit} 个动作）</li>
              <li>{quotaConfig.voiceCloneCount} 次声音克隆</li>
              <li>{(quotaConfig.storageSpace / 1024).toFixed(2)} GB 存储空间</li>
            </ul>
          </div>
        </section>

        <div className="form-actions">
          <button onClick={handleSave} className="btn-submit" disabled={saving}>
            {saving ? '保存中...' : '保存配置'}
          </button>
          <Link to="/content" className="btn-cancel">取消</Link>
        </div>
      </div>
    </div>
  );
}
