import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Link } from 'react-router-dom';
import './Profile.scss';
import { UpdatePasswordInLogin } from '../../api/user';

interface UserProfile {
  username: string;
  account: string;
  phone: string;
  wechatBound: boolean;
  wechatNickname?: string;
  wechatAvatar?: string;
}

export default function Profile() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'basic' | 'password' | 'security'>('basic');
  const [loading, setLoading] = useState(false);

  // 获取用户信息
  const [userInfo, setUserInfo] = useState<UserProfile>({
    username: localStorage.getItem('username') || '管理员',
    account: 'admin', // 账号不能修改
    phone: '13800138000',
    wechatBound: false,
    wechatNickname: '',
    wechatAvatar: ''
  });

  // 表单状态
  const [formData, setFormData] = useState({
    username: userInfo.username,
    phone: userInfo.phone,
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastType, setToastType] = useState<'success' | 'error' | 'info'>('info');

  useEffect(() => {
    setFormData({
      username: userInfo.username,
      phone: userInfo.phone,
      currentPassword: '',
      newPassword: '',
      confirmPassword: ''
    });
  }, [userInfo]);

  const showToastMessage = (
    message: string,
    type: 'success' | 'error' | 'info',
  ) => {
    setToastMessage(message);
    setToastType(type);
    setShowToast(true);
    setTimeout(() => setShowToast(false), 3000);
  };

  // 更新基本信息
  const handleUpdateBasic = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    // 模拟API调用
    setTimeout(() => {
      setUserInfo({
        ...userInfo,
        username: formData.username,
        phone: formData.phone
      });
      localStorage.setItem('username', formData.username);
      showToastMessage('个人信息更新成功！', 'success');
      setLoading(false);
    }, 500);
  };

  // 修改密码
  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();

    // 验证
    if (!formData.currentPassword) {
      showToastMessage('请输入当前密码', 'error');
      return;
    }
    if (!formData.newPassword) {
      showToastMessage('请输入新密码', 'error');
      return;
    }
    if (formData.newPassword.length < 6) {
      showToastMessage('新密码长度不能少于6位', 'error');
      return;
    }
    if (formData.newPassword !== formData.confirmPassword) {
      showToastMessage('两次输入的密码不一致', 'error');
      return;
    }

    setLoading(true);

    try {
      // 调用真实API
      const response = await UpdatePasswordInLogin({
        password: formData.currentPassword,
        newPassword: formData.newPassword
      });

      if (response.code === 200) {
        showToastMessage('密码修改成功！请重新登录', 'success');
        setFormData({
          ...formData,
          currentPassword: '',
          newPassword: '',
          confirmPassword: ''
        });
        
        // 清除登录状态并跳转到登录页
        setTimeout(() => {
          localStorage.removeItem('token');
          localStorage.removeItem('refreshToken');
          localStorage.removeItem('userInfo');
          localStorage.removeItem('username');
          localStorage.removeItem('userRole');
          localStorage.removeItem('isLoggedIn');
          navigate('/login');
        }, 2000);
      } else {
        showToastMessage(response.message || '密码修改失败', 'error');
      }
    } catch (error: any) {
      console.error('修改密码失败:', error);
      showToastMessage(error?.message || '密码修改失败，请检查网络连接', 'error');
    } finally {
      setLoading(false);
    }
  };

  // 绑定微信
  const handleBindWechat = () => {
    // 模拟绑定微信
    showToastMessage('微信绑定功能开发中...', 'info');
  };

  // 解绑微信
  const handleUnbindWechat = () => {
    setUserInfo({
      ...userInfo,
      wechatBound: false,
      wechatNickname: '',
      wechatAvatar: ''
    });
    showToastMessage('微信已解绑', 'success');
  };

  return (
    <div className="profile-page">
      {/* Toast 提示 */}
      {showToast && (
        <div className={`toast toast-${toastType}`}>{toastMessage}</div>
      )}

      {/* 页面标题 */}
      <div className="page-header">
        <div className="header-left">
          <Link to="/dashboard" className="back-link">
            <i className="fas fa-arrow-left"></i>
            <span>返回</span>
          </Link>
          <div className="header-title-group">
            <h1 className="page-title">个人设置</h1>
            <p className="page-subtitle">管理您的个人信息和账户设置</p>
          </div>
        </div>
      </div>

      <div className="profile-container">
        {/* 标签切换 */}
        <div className="tab-container">
          <button
            className={`tab-button ${activeTab === 'basic' ? 'active' : ''}`}
            onClick={() => setActiveTab('basic')}
          >
            <i className="fas fa-user"></i>
            <span>基本信息</span>
          </button>
          <button
            className={`tab-button ${activeTab === 'password' ? 'active' : ''}`}
            onClick={() => setActiveTab('password')}
          >
            <i className="fas fa-lock"></i>
            <span>修改密码</span>
          </button>
        </div>

        {/* 基本信息 */}
      {activeTab === 'basic' && (
          <form className="profile-form" onSubmit={handleUpdateBasic}>
            {/* 头像区域 */}
            <div className="avatar-section">
              <div className="avatar-wrapper">
                <img
                  src="https://api.dicebear.com/7.x/avataaars/svg?seed=admin"
                  alt="avatar"
                  className="user-avatar-large"
                />
                <button type="button" className="avatar-change-btn">
                  <i className="fas fa-camera"></i>
                  更换头像
                </button>
              </div>
            </div>

            {/* 用户名 */}
            <div className="form-group">
              <label className="form-label">
                <i className="fas fa-user"></i>
                用户名
              </label>
              <input
                type="text"
                className="form-input"
                value={formData.username}
                onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                placeholder="请输入用户名"
              />
            </div>

            {/* 账号（只读） */}
            <div className="form-group">
              <label className="form-label">
                <i className="fas fa-id-card"></i>
                账号
              </label>
              <input
                type="text"
                className="form-input readonly"
                value={userInfo.account}
                readOnly
                disabled
              />
              <span className="input-hint">账号不可修改</span>
            </div>

            {/* 手机号 */}
            <div className="form-group">
              <label className="form-label">
                <i className="fas fa-phone"></i>
                手机号
              </label>
              <input
                type="tel"
                className="form-input"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                placeholder="请输入手机号"
              />
            </div>

            {/* 微信绑定 */}
            <div className="form-group">
              <label className="form-label">
                <i className="fab fa-weixin"></i>
                微信绑定
              </label>
              <div className="wechat-bind-section">
                {userInfo.wechatBound ? (
                  <div className="wechat-bound">
                    <img
                      src={userInfo.wechatAvatar}
                      alt="微信头像"
                      className="wechat-avatar"
                    />
                    <div className="wechat-info">
                      <span className="wechat-nickname">{userInfo.wechatNickname}</span>
                      <span className="wechat-status">已绑定</span>
                    </div>
                    <button
                      type="button"
                      className="btn-unbind"
                      onClick={handleUnbindWechat}
                    >
                      解绑
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    className="btn-bind-wechat"
                    onClick={handleBindWechat}
                  >
                    <i className="fab fa-weixin"></i>
                    绑定微信
                  </button>
                )}
              </div>
            </div>

            {/* 操作按钮 */}
            <div className="form-actions">
              <button type="submit" className="btn-primary" disabled={loading}>
                <i className="fas fa-save"></i>
                {loading ? '保存中...' : '保存更改'}
              </button>
            </div>
          </form>
      )}

      {/* 修改密码 */}
      {activeTab === 'password' && (
          <form className="profile-form" onSubmit={handleChangePassword}>
            <div className="password-notice">
              <i className="fas fa-info-circle"></i>
              <span>修改密码后需要重新登录</span>
            </div>

            {/* 当前密码 */}
            <div className="form-group">
              <label className="form-label">
                <i className="fas fa-lock"></i>
                当前密码
              </label>
              <input
                type="password"
                className="form-input"
                value={formData.currentPassword}
                onChange={(e) => setFormData({ ...formData, currentPassword: e.target.value })}
                placeholder="请输入当前密码"
                required
              />
            </div>

            {/* 新密码 */}
            <div className="form-group">
              <label className="form-label">
                <i className="fas fa-key"></i>
                新密码
              </label>
              <input
                type="password"
                className="form-input"
                value={formData.newPassword}
                onChange={(e) => setFormData({ ...formData, newPassword: e.target.value })}
                placeholder="请输入新密码（至少6位）"
                required
              />
              <span className="input-hint">密码长度不能少于6位</span>
            </div>

            {/* 确认新密码 */}
            <div className="form-group">
              <label className="form-label">
                <i className="fas fa-check-circle"></i>
                确认新密码
              </label>
              <input
                type="password"
                className="form-input"
                value={formData.confirmPassword}
                onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                placeholder="请再次输入新密码"
                required
              />
            </div>

            {/* 操作按钮 */}
            <div className="form-actions">
              <button type="submit" className="btn-primary" disabled={loading}>
                <i className="fas fa-save"></i>
                {loading ? '修改中...' : '确认修改'}
              </button>
            </div>
          </form>
      )}
      </div>
    </div>
  );
}
