import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  createDefaultScriptManagementData,
  fetchScriptManagementData,
  saveScriptManagementData,
} from '@/services/copywriting.service';
import { useToast } from '@/hooks/useToast';
import type { ScriptManagementData } from '@/types/copywriting.types';
import './Script.scss';

export default function ScriptManagement() {
  const { show } = useToast();
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'voice' | 'avatar'>('voice');

  const [scriptData, setScriptData] = useState<ScriptManagementData>(() =>
    createDefaultScriptManagementData(),
  );

  useEffect(() => {
    let isMounted = true;

    const loadScriptData = async () => {
      try {
        const data = await fetchScriptManagementData();
        if (isMounted) {
          setScriptData(data);
        }
      } catch (error) {
        console.error('加载文案配置失败:', error);
      }
    };

    void loadScriptData();

    return () => {
      isMounted = false;
    };
  }, []);

  // 处理录制文案更新
  const handleRecordScriptChange = (index: number, value: string) => {
    setScriptData(prev => ({
      ...prev,
      recordScripts: prev.recordScripts.map((item, i) => i === index ? value : item)
    }));
  };

  // 添加录制文案
  const addRecordScript = () => {
    setScriptData(prev => ({
      ...prev,
      recordScripts: [...prev.recordScripts, '']
    }));
  };

  // 删除录制文案
  const removeRecordScript = (index: number) => {
    setScriptData(prev => ({
      ...prev,
      recordScripts: prev.recordScripts.filter((_, i) => i !== index)
    }));
  };

  const handleAvatarPromptChange = (
    key: keyof ScriptManagementData['avatarPrompts'],
    value: string,
  ) => {
    setScriptData(prev => ({
      ...prev,
      avatarPrompts: {
        ...prev.avatarPrompts,
        [key]: value
      }
    }));
  };

  const handleVideoTriggerChange = (
    key: keyof ScriptManagementData['videoTriggers'],
    value: string,
  ) => {
    setScriptData(prev => ({
      ...prev,
      videoTriggers: {
        ...prev.videoTriggers,
        [key]: value
      }
    }));
  };

  // 保存
  const handleSave = async () => {
    setLoading(true);
    try {
      await saveScriptManagementData(scriptData);

      show('文案配置保存成功！', { type: 'success' });
    } catch (error) {
      const message = error instanceof Error ? error.message : '保存失败，请稍后重试';
      show(message, { type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="script-page">
      <div className="page-header">
        <div className="header-left">
          <Link to="/content" className="back-link">
            <i className="fas fa-arrow-left"></i>
            <span>返回</span>
          </Link>
          <div className="header-title-group">
            <h1 className="page-title">文案管理</h1>
            <p className="page-subtitle">管理系统中的各类默认文案和提示词</p>
          </div>
        </div>
      </div>

      <div className="script-container">
        {/* 标签切换 */}
        <div className="tab-container">
          <button
            className={`tab-button ${activeTab === 'voice' ? 'active' : ''}`}
            onClick={() => setActiveTab('voice')}
          >
            <i className="fas fa-microphone"></i>
            <span>声音管理文案</span>
          </button>
          <button
            className={`tab-button ${activeTab === 'avatar' ? 'active' : ''}`}
            onClick={() => setActiveTab('avatar')}
          >
            <i className="fas fa-user"></i>
            <span>形象管理文案</span>
          </button>
        </div>

        {/* 声音管理文案 */}
        {activeTab === 'voice' && (
          <div className="tab-content">
            {/* 录制文案 */}
            <div className="script-section">
              <div className="section-header">
                <h3 className="section-title">
                  <i className="fas fa-file-alt"></i>
                  录制文案
                </h3>
                <p className="section-desc">声音管理模块中，用户选择"录制音频"时显示的示例文本</p>
              </div>
              <div className="script-items">
                {scriptData.recordScripts.map((script, index) => (
                  <div key={index} className="script-item">
                    <div className="item-header">
                      <span className="item-label">示例 {index + 1}</span>
                      {scriptData.recordScripts.length > 1 && (
                        <button
                          className="btn-remove"
                          onClick={() => removeRecordScript(index)}
                          title="删除"
                        >
                          <i className="fas fa-trash"></i>
                        </button>
                      )}
                    </div>
                    <textarea
                      className="script-textarea"
                      value={script}
                      onChange={(e) => handleRecordScriptChange(index, e.target.value)}
                      placeholder="请输入示例文本..."
                      rows={3}
                    />
                  </div>
                ))}
                <button className="btn-add" onClick={addRecordScript}>
                  <i className="fas fa-plus"></i>
                  添加示例文案
                </button>
              </div>
            </div>

            {/* 试听文案 */}
            <div className="script-section">
              <div className="section-header">
                <h3 className="section-title">
                  <i className="fas fa-headphones"></i>
                  试听文案
                </h3>
                <p className="section-desc">声音管理模块中，"试听文本"字段的默认值</p>
              </div>
              <div className="single-script">
                <textarea
                  className="script-textarea"
                  value={scriptData.auditionScript}
                  onChange={(e) => setScriptData(prev => ({ ...prev, auditionScript: e.target.value }))}
                  placeholder="请输入试听文案..."
                  rows={3}
                />
              </div>
            </div>
          </div>
        )}

        {/* 形象管理文案 */}
        {activeTab === 'avatar' && (
          <div className="tab-content">
            {/* 形象生成提示词 */}
            <div className="script-section">
              <div className="section-header">
                <h3 className="section-title">
                  <i className="fas fa-magic"></i>
                  形象生成提示词
                </h3>
                <p className="section-desc">形象管理模块选择"AI生成"方式时，用于生成四个动作视频的提示词</p>
              </div>
              <div className="prompt-grid">
                <div className="prompt-item">
                  <div className="prompt-label">
                    <i className="fas fa-pause-circle"></i>
                    待机动作
                  </div>
                  <textarea
                    className="script-textarea"
                    value={scriptData.avatarPrompts.idle}
                    onChange={(e) => handleAvatarPromptChange('idle', e.target.value)}
                    placeholder="请输入待机动作的生成提示词..."
                    rows={4}
                  />
                </div>
                <div className="prompt-item">
                  <div className="prompt-label">
                    <i className="fas fa-hand-paper"></i>
                    打招呼动作
                  </div>
                  <textarea
                    className="script-textarea"
                    value={scriptData.avatarPrompts.greeting}
                    onChange={(e) => handleAvatarPromptChange('greeting', e.target.value)}
                    placeholder="请输入打招呼动作的生成提示词..."
                    rows={4}
                  />
                </div>
                <div className="prompt-item">
                  <div className="prompt-label">
                    <i className="fas fa-chalkboard-teacher"></i>
                    讲解动作
                  </div>
                  <textarea
                    className="script-textarea"
                    value={scriptData.avatarPrompts.explaining}
                    onChange={(e) => handleAvatarPromptChange('explaining', e.target.value)}
                    placeholder="请输入讲解动作的生成提示词..."
                    rows={4}
                  />
                </div>
                <div className="prompt-item">
                  <div className="prompt-label">
                    <i className="fas fa-star"></i>
                    特定动作
                  </div>
                                   <textarea
                    className="script-textarea"
                    value={scriptData.avatarPrompts.custom}
                    onChange={(e) => handleAvatarPromptChange('custom', e.target.value)}
                    placeholder="请输入特定动作的生成提示词..."
                    rows={4}
                  />
                </div>
              </div>
            </div>

            {/* 动作视频触发词 */}
            <div className="script-section">
              <div className="section-header">
                <h3 className="section-title">
                  <i className="fas fa-bolt"></i>
                  动作视频触发词
                </h3>
                <p className="section-desc">形象管理模块中，每个动作视频对应的默认触发词（多个用逗号分隔）</p>
              </div>
              <div className="prompt-grid single-column">
                <div className="prompt-item">
                  <div className="prompt-label">
                    <i className="fas fa-pause-circle"></i>
                    待机动作
                  </div>
                  <input
                    type="text"
                    className="script-input"
                    value={scriptData.videoTriggers.idle}
                    onChange={(e) => handleVideoTriggerChange('idle', e.target.value)}
                    placeholder="待机动作通常不需要触发词，可以留空"
                  />
                  <span className="input-hint">待机动作通常不需要触发词</span>
                </div>
                <div className="prompt-item">
                  <div className="prompt-label">
                    <i className="fas fa-hand-paper"></i>
                    打招呼动作
                  </div>
                  <input
                    type="text"
                    className="script-input"
                    value={scriptData.videoTriggers.greeting}
                    onChange={(e) => handleVideoTriggerChange('greeting', e.target.value)}
                    placeholder="多个触发词用逗号分隔，如：你好,打招呼,哈喽"
                  />
                </div>
                <div className="prompt-item">
                  <div className="prompt-label">
                    <i className="fas fa-chalkboard-teacher"></i>
                    讲解动作
                  </div>
                  <input
                    type="text"
                    className="script-input"
                    value={scriptData.videoTriggers.explaining}
                    onChange={(e) => handleVideoTriggerChange('explaining', e.target.value)}
                    placeholder="多个触发词用逗号分隔，如：讲解,介绍,说明"
                  />
                </div>
                <div className="prompt-item">
                  <div className="prompt-label">
                    <i className="fas fa-star"></i>
                    特定动作
                  </div>
                  <input
                    type="text"
                    className="script-input"
                    value={scriptData.videoTriggers.custom}
                    onChange={(e) => handleVideoTriggerChange('custom', e.target.value)}
                    placeholder="多个触发词用逗号分隔，如：跳个舞,来一段"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 操作按钮 */}
        <div className="form-actions">
          <button onClick={handleSave} className="btn-submit" disabled={loading}>
            {loading ? (
              <>
                <i className="fas fa-spinner fa-spin"></i>
                保存中...
              </>
            ) : (
              <>
                <i className="fas fa-save"></i>
                保存更改
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
