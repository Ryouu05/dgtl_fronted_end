import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  createDefaultAgreementManagementData,
  fetchAgreementManagementData,
  saveAgreementManagementData,
} from '@/services/agreement.service';
import { useToast } from '@/hooks/useToast';
import type { AgreementContentState, AgreementIdState } from '@/types/agreement.types';
import './Agreement.scss';

export default function AgreementManagement() {
  const { show } = useToast();
  const [loading, setLoading] = useState(false);

  const [agreements, setAgreements] = useState<AgreementContentState>(() =>
    createDefaultAgreementManagementData().agreements,
  );
  const [agreementIds, setAgreementIds] = useState<AgreementIdState>(() =>
    createDefaultAgreementManagementData().agreementIds,
  );

  const [activeTab, setActiveTab] = useState<'user' | 'privacy'>('user');

  // 加载协议数据
  useEffect(() => {
    let isMounted = true;

    const loadAgreements = async () => {
      try {
        const data = await fetchAgreementManagementData();
        if (!isMounted) {
          return;
        }

        setAgreements(data.agreements);
        setAgreementIds(data.agreementIds);
      } catch (error) {
        console.error('加载协议失败:', error);
      }
    };

    void loadAgreements();

    return () => {
      isMounted = false;
    };
  }, []);

  const handleSave = async () => {
    setLoading(true);

    try {
      const nextAgreementIds = await saveAgreementManagementData({
        agreements,
        agreementIds,
      });
      setAgreementIds(nextAgreementIds);

      show('协议保存成功！', { type: 'success' });
    } catch (error) {
      console.error('保存协议失败:', error);
      const message = error instanceof Error ? error.message : '保存失败，请稍后重试';
      show(message, { type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="agreement-page">
      <div className="page-header">
        <div className="header-left">
          <Link to="/content" className="back-link">
            <i className="fas fa-arrow-left"></i>
            <span>返回</span>
          </Link>
          <div className="header-title-group">
            <h1 className="page-title">协议管理</h1>
            <p className="page-subtitle">编辑用户协议和隐私政策</p>
          </div>
        </div>
      </div>

      <div className="agreement-container">
        {/* 标签切换 */}
        <div className="tab-container">
          <button
            className={`tab-button ${activeTab === 'user' ? 'active' : ''}`}
            onClick={() => setActiveTab('user')}
          >
            用户协议
          </button>
          <button
            className={`tab-button ${activeTab === 'privacy' ? 'active' : ''}`}
            onClick={() => setActiveTab('privacy')}
          >
            隐私政策
          </button>
        </div>

        {/* 编辑器 */}
        <div className="editor-section">
          {activeTab === 'user' ? (
            <div className="agreement-editor">
              <h2 className="editor-title">用户协议</h2>
              <textarea
                className="agreement-textarea"
                value={agreements.userAgreement}
                onChange={(e) => setAgreements(prev => ({ ...prev, userAgreement: e.target.value }))}
                placeholder="请输入用户协议内容..."
              />
            </div>
          ) : (
            <div className="agreement-editor">
              <h2 className="editor-title">隐私政策</h2>
              <textarea
                className="agreement-textarea"
                value={agreements.privacyPolicy}
                onChange={(e) => setAgreements(prev => ({ ...prev, privacyPolicy: e.target.value }))}
                placeholder="请输入隐私政策内容..."
              />
            </div>
          )}
        </div>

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
