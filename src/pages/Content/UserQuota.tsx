import { useEffect, useMemo, useState } from 'react';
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

  const quotaItems = useMemo(() => ([
    {
      key: 'figureCount' as const,
      title: '数字人角色数量',
      desc: '新用户可创建的数字人角色总数',
      icon: 'fas fa-user',
      unit: '个',
      accent: 'purple',
    },
    {
      key: 'figureEditLimit' as const,
      title: '角色编辑次数限制',
      desc: '单个角色可编辑的最大次数',
      icon: 'fas fa-pen-ruler',
      unit: '次/角色',
      accent: 'blue',
    },
    {
      key: 'videoGenerationCount' as const,
      title: '视频生成次数',
      desc: '新用户可用的视频生成总次数',
      icon: 'fas fa-video',
      unit: '次',
      accent: 'pink',
    },
    {
      key: 'videoActionLimit' as const,
      title: '每次视频动作数量限制',
      desc: '每次视频生成可配置的动作上限',
      icon: 'fas fa-film',
      unit: '个/次',
      accent: 'orange',
    },
    {
      key: 'voiceCloneCount' as const,
      title: '声音克隆次数',
      desc: '新用户可用的声音克隆总次数',
      icon: 'fas fa-microphone',
      unit: '次',
      accent: 'green',
    },
    {
      key: 'storageSpace' as const,
      title: '存储空间',
      desc: '新用户默认可用的资源存储空间',
      icon: 'fas fa-database',
      unit: 'MB',
      accent: 'cyan',
    },
  ]), []);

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
            <p className="page-subtitle">统一配置新用户注册后的默认体验额度与资源上限</p>
          </div>
        </div>
      </div>

      <div className="quota-overview">
        <div className="overview-card">
          <div className="overview-icon purple">
            <i className="fas fa-user-check"></i>
          </div>
          <div className="overview-copy">
            <span className="overview-label">数字人角色</span>
            <strong className="overview-value">{quotaConfig.figureCount}</strong>
          </div>
        </div>
        <div className="overview-card">
          <div className="overview-icon pink">
            <i className="fas fa-video"></i>
          </div>
          <div className="overview-copy">
            <span className="overview-label">视频生成</span>
            <strong className="overview-value">{quotaConfig.videoGenerationCount}</strong>
          </div>
        </div>
        <div className="overview-card">
          <div className="overview-icon green">
            <i className="fas fa-microphone"></i>
          </div>
          <div className="overview-copy">
            <span className="overview-label">声音克隆</span>
            <strong className="overview-value">{quotaConfig.voiceCloneCount}</strong>
          </div>
        </div>
        <div className="overview-card">
          <div className="overview-icon cyan">
            <i className="fas fa-database"></i>
          </div>
          <div className="overview-copy">
            <span className="overview-label">存储空间</span>
            <strong className="overview-value">{(quotaConfig.storageSpace / 1024).toFixed(1)} GB</strong>
          </div>
        </div>
      </div>

      <div className="quota-layout">
        <section className="quota-panel quota-config-panel">
          <div className="panel-header">
            <div className="panel-icon">
              <i className="fas fa-sliders-h"></i>
            </div>
            <div>
              <h2 className="panel-title">额度配置</h2>
              <p className="panel-desc">所有配置即时影响新注册用户的默认额度，不影响存量用户已生成的数据。</p>
            </div>
          </div>

          <div className="quota-grid">
            {quotaItems.map((item) => (
              <div className={`quota-card accent-${item.accent}`} key={item.key}>
                <div className="quota-card-head">
                  <div className={`quota-card-icon accent-${item.accent}`}>
                    <i className={item.icon}></i>
                  </div>
                  <div className="quota-card-copy">
                    <h3>{item.title}</h3>
                    <p>{item.desc}</p>
                  </div>
                </div>

                <div className="quota-card-control">
                  <input
                    type="number"
                    className="quota-input"
                    min="0"
                    value={quotaConfig[item.key]}
                    onChange={(e) => handleInputChange(item.key, parseInt(e.target.value, 10) || 0)}
                  />
                  <span className="quota-unit">{item.unit}</span>
                </div>
              </div>
            ))}
          </div>
        </section>

        <aside className="quota-panel quota-preview-panel">
          <div className="panel-header compact">
            <div className="panel-icon preview">
              <i className="fas fa-eye"></i>
            </div>
            <div>
              <h2 className="panel-title">额度预览</h2>
              <p className="panel-desc">这是新用户注册后立即可见的初始权益。</p>
            </div>
          </div>

          <div className="preview-list">
            <div className="preview-row">
              <span className="preview-label">数字人角色</span>
              <span className="preview-value">{quotaConfig.figureCount} 个</span>
            </div>
            <div className="preview-row detail">
              <span className="preview-label">角色编辑限制</span>
              <span className="preview-value muted">每角色 {quotaConfig.figureEditLimit} 次</span>
            </div>
            <div className="preview-row">
              <span className="preview-label">视频生成次数</span>
              <span className="preview-value">{quotaConfig.videoGenerationCount} 次</span>
            </div>
            <div className="preview-row detail">
              <span className="preview-label">单次动作上限</span>
              <span className="preview-value muted">每次最多 {quotaConfig.videoActionLimit} 个</span>
            </div>
            <div className="preview-row">
              <span className="preview-label">声音克隆次数</span>
              <span className="preview-value">{quotaConfig.voiceCloneCount} 次</span>
            </div>
            <div className="preview-row">
              <span className="preview-label">存储空间</span>
              <span className="preview-value">{quotaConfig.storageSpace} MB</span>
            </div>
          </div>

          <div className="preview-highlight">
            <div className="highlight-title">默认体验摘要</div>
            <p>
              新用户默认拥有 <strong>{quotaConfig.figureCount}</strong> 个角色创建名额、
              <strong>{quotaConfig.videoGenerationCount}</strong> 次视频生成机会、
              <strong>{quotaConfig.voiceCloneCount}</strong> 次声音克隆机会，以及
              <strong>{(quotaConfig.storageSpace / 1024).toFixed(1)}GB</strong> 存储空间。
            </p>
          </div>
        </aside>
      </div>

      <div className="form-actions">
        <button onClick={handleSave} className="btn-submit" disabled={saving}>
          {saving ? '保存中...' : '保存配置'}
        </button>
      </div>
    </div>
  );
}
