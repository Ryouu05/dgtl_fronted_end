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
  role?: string; // 用户角色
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
    wechatAvatar: '',
    role: localStorage.getItem('userRole') || 'admin'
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

  // 账号注销相关状态
  const [cancelAccountData, setCancelAccountData] = useState({
    confirmText: '',
    agreedToPolicy: false
  });
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [showPolicyModal, setShowPolicyModal] = useState(false);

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

  // 注销账号 - 第一步验证
  const handleCancelAccount = async (e: React.FormEvent) => {
    e.preventDefault();

    // 验证确认文本
    if (cancelAccountData.confirmText !== '确认注销') {
      showToastMessage('请输入"确认注销"以继续', 'error');
      return;
    }

    // 验证协议勾选
    if (!cancelAccountData.agreedToPolicy) {
      showToastMessage('请阅读并同意账号注销协议', 'error');
      return;
    }

    // 显示二次确认弹窗
    setShowCancelConfirm(true);
  };

  // 注销账号 - 最终确认
  const confirmCancelAccount = () => {
    setLoading(true);

    // 模拟API调用
    setTimeout(() => {
      showToastMessage('账号注销成功，即将退出登录...', 'success');
      setLoading(false);
      setShowCancelConfirm(false);

      // 清除本地存储并跳转到登录页
      setTimeout(() => {
        localStorage.clear();
        navigate('/login');
      }, 2000);
    }, 1000);
  };

  // 取消注销
  const cancelDeleteAccount = () => {
    setShowCancelConfirm(false);
    setCancelAccountData({
      confirmText: '',
      agreedToPolicy: false
    });
  };

  return (
    <div className="profile-page">
      {/* Toast 提示 */}
      {showToast && (
        <div className={`toast toast-${toastType}`}>{toastMessage}</div>
      )}

      {/* 账号注销二次确认弹窗 */}
      {showCancelConfirm && (
        <div className="modal-overlay">
          <div className="cancel-confirm-modal">
            <div className="modal-header">
              <i className="fas fa-exclamation-triangle modal-icon"></i>
              <h2 className="modal-title">最终确认</h2>
            </div>
            <div className="modal-body">
              <p className="modal-message">
                您确定要注销账号吗？此操作<strong className="highlight">无法撤销</strong>！
              </p>
              <p className="modal-sub-message">
                注销后，账号内的所有数据将被永久删除，包括您创建的数字人、配置信息和历史记录。
              </p>
            </div>
            <div className="modal-footer">
              <button
                className="btn-modal-cancel"
                onClick={cancelDeleteAccount}
                disabled={loading}
              >
                <i className="fas fa-times"></i>
                再想想
              </button>
              <button
                className="btn-modal-confirm"
                onClick={confirmCancelAccount}
                disabled={loading}
              >
                <i className="fas fa-check"></i>
                {loading ? '注销中...' : '确认注销'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 账号注销协议弹窗 */}
      {showPolicyModal && (
        <div className="modal-overlay" onClick={() => setShowPolicyModal(false)}>
          <div className="policy-modal" onClick={(e) => e.stopPropagation()}>
            <div className="policy-modal-header">
              <h2 className="policy-modal-title">
                <i className="fas fa-file-contract"></i>
                账号注销协议
              </h2>
              <button
                className="policy-modal-close"
                onClick={() => setShowPolicyModal(false)}
              >
                <i className="fas fa-times"></i>
              </button>
            </div>
            <div className="policy-modal-body">
              <div className="policy-content">
                <h3>一、注销须知</h3>
                <p>1. 您可自愿申请注销账号</p>
                <p>2. 注销后账号将无法恢复，请谨慎操作</p>

                <h3>二、注销后果</h3>
                <p>1. 账号注销后，您将无法登录使用本系统</p>
                <p>2. 账号内的所有数据将被永久删除</p>
                <p>3. 已产生的交易记录无法恢复</p>

                <h3>三、注销流程</h3>
                <p>1. 用户主动提交注销申请</p>
                <p>2. 系统验证身份信息</p>
                <p>3. 确认注销后，账号将于7-15个工作日内完成注销</p>

                <h3>四、特别提醒</h3>
                <p>1. 请在注销前备份重要数据</p>
                <p>2. 如有未完成的订单或服务，请先处理完毕</p>
                <p>3. 注销申请提交后，可在正式注销前撤销</p>
              </div>
            </div>
            <div className="policy-modal-footer">
              <button
                className="btn-policy-close"
                onClick={() => setShowPolicyModal(false)}
              >
                <i className="fas fa-check"></i>
                我已阅读
              </button>
            </div>
          </div>
        </div>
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
          {/* 仅用户端显示账号注销标签 */}
          {userInfo.role !== 'admin' && (
            <button
              className={`tab-button ${activeTab === 'cancel' ? 'active' : ''}`}
              onClick={() => setActiveTab('cancel')}
            >
              <i className="fas fa-user-times"></i>
              <span>注销账号</span>
            </button>
          )}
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

      {/* 注销账号（仅用户端） */}
      {activeTab === 'cancel' && userInfo.role !== 'admin' && (
        <form className="profile-form" onSubmit={handleCancelAccount}>
          {/* 警告提示 */}
          <div className="cancel-warning-section">
            <div className="warning-icon">
              <i className="fas fa-exclamation-triangle"></i>
            </div>
            <div className="warning-content">
              <h3 className="warning-title">危险操作警告</h3>
              <p className="warning-text">账号注销是不可逆的操作，请谨慎考虑</p>
            </div>
          </div>

          {/* 注销后果说明 */}
          <div className="cancel-consequences">
            <h4 className="consequences-title">
              <i className="fas fa-info-circle"></i>
              注销后，您将失去：
            </h4>
            <ul className="consequences-list">
              <li><i className="fas fa-times-circle"></i>账号的所有数据和记录</li>
              <li><i className="fas fa-times-circle"></i>已创建的数字人和相关资源</li>
              <li><i className="fas fa-times-circle"></i>未完成的订单和服务</li>
              <li><i className="fas fa-times-circle"></i>所有历史记录和配置</li>
            </ul>
          </div>

          {/* 确认文本 */}
          <div className="form-group">
            <label className="form-label">
              <i className="fas fa-keyboard"></i>
              确认注销
            </label>
            <input
              type="text"
              className="form-input"
              value={cancelAccountData.confirmText}
              onChange={(e) => setCancelAccountData({ ...cancelAccountData, confirmText: e.target.value })}
              placeholder='请输入"确认注销"'
              required
            />
            <span className="input-hint">请输入"确认注销"以继续</span>
          </div>

          {/* 协议同意 */}
          <div className="form-group">
            <label className="checkbox-label">
              <input
                type="checkbox"
                className="form-checkbox"
                checked={cancelAccountData.agreedToPolicy}
                onChange={(e) => setCancelAccountData({ ...cancelAccountData, agreedToPolicy: e.target.checked })}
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

          {/* 最终警告 */}
          <div className="final-warning">
            <i className="fas fa-exclamation-circle"></i>
            <span>此操作不可撤销，请再次确认</span>
          </div>

          {/* 操作按钮 */}
          <div className="form-actions">
            <button
              type="submit"
              className="btn-danger"
              disabled={loading || !cancelAccountData.agreedToPolicy || cancelAccountData.confirmText !== '确认注销'}
            >
              <i className="fas fa-user-times"></i>
              {loading ? '注销中...' : '确认注销账号'}
            </button>
          </div>
        </form>
      )}
      </div>
    </div>
  );
}
