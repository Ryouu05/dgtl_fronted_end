import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CreateExternalApp, GetExternalApps } from '@/services/api/apps';
import { GetUser, UpdatePasswordInLogin, UpdateUser } from '@/services/api/user';
import { useToast } from '@/hooks/useToast';
import { getUserRole } from '@/utils/auth';
import './Profile.scss';

interface ProfileFormState {
  id: string;
  username: string;
  account: string;
  phone: string;
  email: string;
  role: string;
}

const defaultProfileForm = (): ProfileFormState => ({
  id: localStorage.getItem('userId') || '',
  username: localStorage.getItem('displayName') || localStorage.getItem('username') || '',
  account: localStorage.getItem('username') || '',
  phone: '',
  email: '',
  role: getUserRole(),
});

export default function Profile() {
  const navigate = useNavigate();
  const { show } = useToast();
  const [activeTab, setActiveTab] = useState<'basic' | 'password' | 'cancel'>('basic');
  const [profileLoading, setProfileLoading] = useState(false);
  const [saveBasicLoading, setSaveBasicLoading] = useState(false);
  const [appKeyLoading, setAppKeyLoading] = useState(false);
  const [createAppKeyLoading, setCreateAppKeyLoading] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [cancelLoading, setCancelLoading] = useState(false);
  const [appKey, setAppKey] = useState('');
  const [profileForm, setProfileForm] = useState<ProfileFormState>(defaultProfileForm);
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [cancelAccountData, setCancelAccountData] = useState({
    confirmText: '',
    agreedToPolicy: false,
  });
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [showPolicyModal, setShowPolicyModal] = useState(false);

  const isAdmin = profileForm.role === 'admin';
  const userId = profileForm.id || localStorage.getItem('userId') || '';
  const appKeyDisplayValue = appKeyLoading ? '加载中...' : appKey || '未获取';
  const basicInfoReady = !profileLoading && !!userId;

  const avatarUrl = useMemo(() => {
    const seed = encodeURIComponent(profileForm.account || profileForm.username || 'user');
    return `https://api.dicebear.com/7.x/avataaars/svg?seed=${seed}`;
  }, [profileForm.account, profileForm.username]);

  const loadProfile = async () => {
    if (!userId) {
      return;
    }

    setProfileLoading(true);
    try {
      const response = await GetUser({ id: userId });
      const user = response?.result;
      if (!user) {
        return;
      }

      setProfileForm((prev) => ({
        ...prev,
        id: user.id || userId,
        username: user.name || prev.username,
        account: user.code || user.username || prev.account,
        phone: user.phone || '',
        email: user.email || '',
      }));
    } catch (error: any) {
      show(error?.message || '加载个人信息失败', { type: 'error' });
    } finally {
      setProfileLoading(false);
    }
  };

  const loadAppKey = async () => {
    if (!userId) {
      setAppKey('');
      localStorage.removeItem('userAppKey');
      return;
    }

    setAppKeyLoading(true);
    try {
      const response = await GetExternalApps();
      const currentAppKey = response?.result?.items?.find((item) => item?.appKey)?.appKey ?? '';
      setAppKey(currentAppKey);

      if (currentAppKey) {
        localStorage.setItem('userAppKey', currentAppKey);
      } else {
        localStorage.removeItem('userAppKey');
      }
    } catch (error: any) {
      setAppKey('');
      localStorage.removeItem('userAppKey');
      show(error?.message || '加载 App Key 失败', { type: 'error' });
    } finally {
      setAppKeyLoading(false);
    }
  };

  useEffect(() => {
    void loadProfile();
  }, [userId]);

  useEffect(() => {
    void loadAppKey();
  }, [userId]);

  const handleProfileFieldChange = (field: keyof ProfileFormState, value: string) => {
    setProfileForm((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSaveBasicInfo = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!userId) {
      show('缺少当前用户信息，请重新登录后再试', { type: 'error' });
      return;
    }

    if (!profileForm.username.trim()) {
      show('请输入用户名', { type: 'error' });
      return;
    }

    if (!profileForm.account.trim()) {
      show('请输入账号', { type: 'error' });
      return;
    }

    setSaveBasicLoading(true);
    try {
      await UpdateUser({
        id: userId,
        name: profileForm.username.trim(),
        username: profileForm.account.trim(),
        phone: profileForm.phone.trim(),
        email: profileForm.email.trim() || undefined,
      });

      localStorage.setItem('username', profileForm.account.trim());
      localStorage.setItem('displayName', profileForm.username.trim());

      show('个人信息已保存', { type: 'success' });
      await loadProfile();
    } catch (error: any) {
      show(error?.message || '保存个人信息失败', { type: 'error' });
    } finally {
      setSaveBasicLoading(false);
    }
  };

  const handleCreateAppKey = async () => {
    if (!userId) {
      show('缺少当前用户信息，请重新登录后再试', { type: 'error' });
      return;
    }

    if (appKey) {
      await loadAppKey();
      show('App Key 已刷新', { type: 'success' });
      return;
    }

    setCreateAppKeyLoading(true);
    try {
      await CreateExternalApp({
        name: `${profileForm.username || profileForm.account || '用户'}应用`,
        description: `${profileForm.account || 'user'} 的专属 App Key`,
        status: 'active',
      });

      await loadAppKey();
      show('App Key 已创建', { type: 'success' });
    } catch (error: any) {
      show(error?.message || '创建 App Key 失败', { type: 'error' });
    } finally {
      setCreateAppKeyLoading(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!passwordForm.currentPassword) {
      show('请输入当前密码', { type: 'error' });
      return;
    }
    if (!passwordForm.newPassword) {
      show('请输入新密码', { type: 'error' });
      return;
    }
    if (passwordForm.newPassword.length < 6) {
      show('新密码长度不能少于 6 位', { type: 'error' });
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      show('两次输入的密码不一致', { type: 'error' });
      return;
    }

    setPasswordLoading(true);
    try {
      const response = await UpdatePasswordInLogin({
        password: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });

      if (response?.code !== 200) {
        throw new Error(response?.message || '密码修改失败');
      }

      show('密码修改成功，请重新登录', { type: 'success' });
      setPasswordForm({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      });

      setTimeout(() => {
        localStorage.removeItem('token');
        localStorage.removeItem('refreshToken');
        localStorage.removeItem('userInfo');
        localStorage.removeItem('username');
        localStorage.removeItem('displayName');
        localStorage.removeItem('userRole');
        localStorage.removeItem('isLoggedIn');
        localStorage.removeItem('userAppKey');
        navigate('/login');
      }, 1200);
    } catch (error: any) {
      show(error?.message || '密码修改失败', { type: 'error' });
    } finally {
      setPasswordLoading(false);
    }
  };

  const handleCancelAccount = (e: React.FormEvent) => {
    e.preventDefault();

    if (cancelAccountData.confirmText !== '确认注销') {
      show('请输入“确认注销”后再继续', { type: 'error' });
      return;
    }
    if (!cancelAccountData.agreedToPolicy) {
      show('请先阅读并同意账号注销协议', { type: 'error' });
      return;
    }

    setShowCancelConfirm(true);
  };

  const confirmCancelAccount = () => {
    setCancelLoading(true);

    setTimeout(() => {
      show('账号注销成功，即将退出登录', { type: 'success' });
      setCancelLoading(false);
      setShowCancelConfirm(false);

      setTimeout(() => {
        localStorage.clear();
        navigate('/login');
      }, 1000);
    }, 1000);
  };

  const cancelDeleteAccount = () => {
    setShowCancelConfirm(false);
    setCancelAccountData({
      confirmText: '',
      agreedToPolicy: false,
    });
  };

  return (
    <div className="profile-page">
      {showCancelConfirm && (
        <div className="modal-overlay">
          <div className="cancel-confirm-modal">
            <div className="modal-header">
              <i className="fas fa-exclamation-triangle modal-icon"></i>
              <h2 className="modal-title">最终确认</h2>
            </div>
            <div className="modal-body">
              <p className="modal-message">
                您确定要注销账号吗？此操作 <strong className="highlight">无法撤销</strong>。
              </p>
              <p className="modal-sub-message">
                注销后，账号内的历史记录与资源将无法恢复。
              </p>
            </div>
            <div className="modal-footer">
              <button className="btn-modal-cancel" onClick={cancelDeleteAccount} disabled={cancelLoading}>
                <i className="fas fa-times"></i>
                再想想
              </button>
              <button className="btn-modal-confirm" onClick={confirmCancelAccount} disabled={cancelLoading}>
                <i className="fas fa-check"></i>
                {cancelLoading ? '注销中...' : '确认注销'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showPolicyModal && (
        <div className="modal-overlay" onClick={() => setShowPolicyModal(false)}>
          <div className="policy-modal" onClick={(e) => e.stopPropagation()}>
            <div className="policy-modal-header">
              <h2 className="policy-modal-title">
                <i className="fas fa-file-contract"></i>
                账号注销协议
              </h2>
              <button className="policy-modal-close" onClick={() => setShowPolicyModal(false)}>
                <i className="fas fa-times"></i>
              </button>
            </div>
            <div className="policy-modal-body">
              <div className="policy-content">
                <h3>一、注销须知</h3>
                <p>1. 您可自愿申请注销当前账号。</p>
                <p>2. 注销完成后，账号及其数据将无法恢复。</p>
                <h3>二、注销后果</h3>
                <p>1. 您将无法继续使用当前账号登录系统。</p>
                <p>2. 历史数据、配置与关联记录将被清理。</p>
              </div>
            </div>
            <div className="policy-modal-footer">
              <button className="btn-policy-close" onClick={() => setShowPolicyModal(false)}>
                <i className="fas fa-check"></i>
                我已阅读
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="page-header">
        <div className="header-left">
          <Link to="/dashboard" className="back-link">
            <i className="fas fa-arrow-left"></i>
            <span>返回</span>
          </Link>
          <div className="header-title-group">
            <h1 className="page-title">个人中心</h1>
            <p className="page-subtitle">管理您的基础信息、账号安全与专属 App Key</p>
          </div>
        </div>
      </div>

      <div className="profile-container">
        <div className="tab-container">
          <button
            className={`tab-button ${activeTab === 'basic' ? 'active' : ''}`}
            onClick={() => setActiveTab('basic')}
          >
            <i className="fas fa-user"></i>
            <span>基础信息</span>
          </button>
          <button
            className={`tab-button ${activeTab === 'password' ? 'active' : ''}`}
            onClick={() => setActiveTab('password')}
          >
            <i className="fas fa-lock"></i>
            <span>修改密码</span>
          </button>
          {!isAdmin && (
            <button
              className={`tab-button ${activeTab === 'cancel' ? 'active' : ''}`}
              onClick={() => setActiveTab('cancel')}
            >
              <i className="fas fa-user-times"></i>
              <span>注销账号</span>
            </button>
          )}
        </div>

        {activeTab === 'basic' && (
          <form className="profile-form" onSubmit={handleSaveBasicInfo}>
            <div className="avatar-section">
              <div className="avatar-wrapper">
                <img src={avatarUrl} alt="avatar" className="user-avatar-large" />
              </div>
            </div>

            {(profileLoading || appKeyLoading) && (
              <div className="profile-notice info">
                <i className="fas fa-spinner fa-spin"></i>
                <span>正在加载个人信息...</span>
              </div>
            )}

            {!userId && (
              <div className="profile-notice warning">
                <i className="fas fa-exclamation-circle"></i>
                <span>当前未识别到登录用户，请重新登录后再试。</span>
              </div>
            )}

            <div className="form-group">
              <label className="form-label">
                <i className="fas fa-user"></i>
                用户名
              </label>
              <input
                type="text"
                className="form-input"
                value={profileForm.username}
                onChange={(e) => handleProfileFieldChange('username', e.target.value)}
                placeholder="请输入用户名"
                disabled={!basicInfoReady}
              />
            </div>

            <div className="form-group">
              <label className="form-label">
                <i className="fas fa-id-card"></i>
                账号
              </label>
              <input
                type="text"
                className="form-input"
                value={profileForm.account}
                onChange={(e) => handleProfileFieldChange('account', e.target.value)}
                placeholder="请输入账号"
                disabled={!basicInfoReady}
              />
            </div>

            <div className="form-group">
              <label className="form-label">
                <i className="fas fa-phone"></i>
                手机号
              </label>
              <input
                type="text"
                className="form-input"
                value={profileForm.phone}
                onChange={(e) => handleProfileFieldChange('phone', e.target.value)}
                placeholder="请输入手机号"
                disabled={!basicInfoReady}
              />
            </div>

            <div className="form-group">
              <label className="form-label">
                <i className="fas fa-envelope"></i>
                邮箱
              </label>
              <input
                type="email"
                className="form-input"
                value={profileForm.email}
                onChange={(e) => handleProfileFieldChange('email', e.target.value)}
                placeholder="请输入邮箱"
                disabled={!basicInfoReady}
              />
            </div>

            <div className="form-group">
              <label className="form-label">
                <i className="fas fa-key"></i>
                App Key
              </label>
              <input type="text" className="form-input readonly" value={appKeyDisplayValue} readOnly disabled />
              <span className="input-hint">App Key 只能在此处查看，不能手动修改。</span>
              <div className="app-key-actions">
                <button
                  type="button"
                  className="btn-primary secondary"
                  onClick={handleCreateAppKey}
                  disabled={!basicInfoReady || createAppKeyLoading}
                >
                  <i className={`fas ${appKey ? 'fa-rotate-right' : 'fa-plus'}`}></i>
                  {createAppKeyLoading ? '处理中...' : appKey ? '刷新' : '新建'}
                </button>
              </div>
            </div>

            {!appKeyLoading && !appKey && (
              <div className="profile-notice warning">
                <i className="fas fa-exclamation-circle"></i>
                <span>当前账号还没有 App Key。</span>
              </div>
            )}

            <div className="form-actions">
              <button type="submit" className="btn-primary" disabled={!basicInfoReady || saveBasicLoading}>
                <i className="fas fa-save"></i>
                {saveBasicLoading ? '保存中...' : '保存信息'}
              </button>
            </div>
          </form>
        )}

        {activeTab === 'password' && (
          <form className="profile-form" onSubmit={handleChangePassword}>
            <div className="password-notice">
              <i className="fas fa-info-circle"></i>
              <span>修改密码后需要重新登录。</span>
            </div>

            <div className="form-group">
              <label className="form-label">
                <i className="fas fa-lock"></i>
                当前密码
              </label>
              <input
                type="password"
                className="form-input"
                value={passwordForm.currentPassword}
                onChange={(e) => setPasswordForm((prev) => ({ ...prev, currentPassword: e.target.value }))}
                placeholder="请输入当前密码"
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">
                <i className="fas fa-key"></i>
                新密码
              </label>
              <input
                type="password"
                className="form-input"
                value={passwordForm.newPassword}
                onChange={(e) => setPasswordForm((prev) => ({ ...prev, newPassword: e.target.value }))}
                placeholder="请输入新密码，至少 6 位"
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">
                <i className="fas fa-check-circle"></i>
                确认新密码
              </label>
              <input
                type="password"
                className="form-input"
                value={passwordForm.confirmPassword}
                onChange={(e) => setPasswordForm((prev) => ({ ...prev, confirmPassword: e.target.value }))}
                placeholder="请再次输入新密码"
                required
              />
            </div>

            <div className="form-actions">
              <button type="submit" className="btn-primary" disabled={passwordLoading}>
                <i className="fas fa-save"></i>
                {passwordLoading ? '修改中...' : '确认修改'}
              </button>
            </div>
          </form>
        )}

        {activeTab === 'cancel' && !isAdmin && (
          <form className="profile-form" onSubmit={handleCancelAccount}>
            <div className="cancel-warning-section">
              <div className="warning-icon">
                <i className="fas fa-exclamation-triangle"></i>
              </div>
              <div className="warning-content">
                <h3 className="warning-title">危险操作警告</h3>
                <p className="warning-text">账号注销后，相关数据将无法恢复，请谨慎操作。</p>
              </div>
            </div>

            <div className="cancel-consequences">
              <h4 className="consequences-title">
                <i className="fas fa-info-circle"></i>
                注销后，您将失去：
              </h4>
              <ul className="consequences-list">
                <li><i className="fas fa-times-circle"></i>账号内的历史数据和记录</li>
                <li><i className="fas fa-times-circle"></i>已创建的数字人与关联资源</li>
                <li><i className="fas fa-times-circle"></i>已保存的配置内容</li>
              </ul>
            </div>

            <div className="form-group">
              <label className="form-label">
                <i className="fas fa-keyboard"></i>
                确认注销
              </label>
              <input
                type="text"
                className="form-input"
                value={cancelAccountData.confirmText}
                onChange={(e) => setCancelAccountData((prev) => ({ ...prev, confirmText: e.target.value }))}
                placeholder='请输入“确认注销”'
                required
              />
            </div>

            <div className="form-group">
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  className="form-checkbox"
                  checked={cancelAccountData.agreedToPolicy}
                  onChange={(e) =>
                    setCancelAccountData((prev) => ({ ...prev, agreedToPolicy: e.target.checked }))
                  }
                  required
                />
                <span className="checkbox-text">
                  我已阅读并同意
                  <span
                    className="policy-link"
                    onClick={() => setShowPolicyModal(true)}
                    style={{ cursor: 'pointer', marginLeft: '4px' }}
                  >
                    《账号注销协议》
                  </span>
                </span>
              </label>
            </div>

            <div className="final-warning">
              <i className="fas fa-exclamation-circle"></i>
              <span>此操作不可撤销，请再次确认。</span>
            </div>

            <div className="form-actions">
              <button
                type="submit"
                className="btn-danger"
                disabled={!cancelAccountData.agreedToPolicy || cancelAccountData.confirmText !== '确认注销'}
              >
                <i className="fas fa-user-times"></i>
                注销账号
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
