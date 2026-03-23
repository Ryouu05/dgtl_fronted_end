import { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./Login.scss";

type LoginType = "password" | "sms" | "wechat";
type ToastType = "success" | "error" | "info";

type MockUser = {
  username: string;
  password: string;
  displayName: string;
  role: "admin" | "user";
  phone: string;
};

const MOCK_USERS_STORAGE_KEY = "mockUsers";
const DEFAULT_MOCK_USERS: MockUser[] = [
  {
    username: "admin",
    password: "123456",
    displayName: "管理员",
    role: "admin",
    phone: "13800138000",
  },
  {
    username: "user",
    password: "123456",
    displayName: "普通用户",
    role: "user",
    phone: "13900139000",
  },
];

const getMockUsers = (): MockUser[] => {
  const savedUsers = localStorage.getItem(MOCK_USERS_STORAGE_KEY);

  if (!savedUsers) {
    localStorage.setItem(MOCK_USERS_STORAGE_KEY, JSON.stringify(DEFAULT_MOCK_USERS));
    return DEFAULT_MOCK_USERS;
  }

  try {
    const parsedUsers = JSON.parse(savedUsers) as MockUser[];
    if (Array.isArray(parsedUsers) && parsedUsers.length > 0) {
      return parsedUsers;
    }
  } catch {
    // 忽略解析失败，回退到默认数据
  }

  localStorage.setItem(MOCK_USERS_STORAGE_KEY, JSON.stringify(DEFAULT_MOCK_USERS));
  return DEFAULT_MOCK_USERS;
};

const saveMockUsers = (users: MockUser[]) => {
  localStorage.setItem(MOCK_USERS_STORAGE_KEY, JSON.stringify(users));
};

const isValidPhone = (phone: string) => /^1\d{10}$/.test(phone);

function Login() {
  const navigate = useNavigate();
  const [loginType, setLoginType] = useState<LoginType>("password");
  const [formData, setFormData] = useState({
    username: "",
    password: "",
    phone: "",
    code: "",
    remember: false,
  });
  const [loading, setLoading] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState("");
  const [toastType, setToastType] = useState<ToastType>("info");
  const [forgotPasswordVisible, setForgotPasswordVisible] = useState(false);
  const [resetPhone, setResetPhone] = useState("");
  const [resetCode, setResetCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [resetCountdown, setResetCountdown] = useState(0);

  const showToastMessage = (
    message: string,
    type: "success" | "error" | "info",
  ) => {
    setToastMessage(message);
    setToastType(type);
    setShowToast(true);
    setTimeout(() => setShowToast(false), 3000);
  };

  const resetForgotPasswordState = () => {
    setForgotPasswordVisible(false);
    setResetPhone("");
    setResetCode("");
    setNewPassword("");
    setResetCountdown(0);
  };

  const handleForgotPasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!resetPhone || !resetCode || !newPassword) {
      showToastMessage("请填写完整信息", "error");
      return;
    }

    if (!isValidPhone(resetPhone)) {
      showToastMessage("请输入正确的11位手机号", "error");
      return;
    }

    if (!/^\d{4,6}$/.test(resetCode)) {
      showToastMessage("请输入正确的验证码", "error");
      return;
    }

    if (newPassword.length < 6) {
      showToastMessage("密码长度不能少于6位", "error");
      return;
    }

    const matchedUser = getMockUsers().find((user) => user.phone === resetPhone);

    if (!matchedUser) {
      showToastMessage("该手机号未绑定账号", "error");
      return;
    }

    const updatedUsers = getMockUsers().map((user) =>
      user.phone === resetPhone ? { ...user, password: newPassword } : user,
    );

    saveMockUsers(updatedUsers);
    setFormData({
      ...formData,
      username: matchedUser.username,
      password: "",
    });
    resetForgotPasswordState();
    showToastMessage("密码修改成功，请重新登录", "success");
  };

  const sendResetCode = () => {
    if (!resetPhone) {
      showToastMessage("请先输入手机号", "error");
      return;
    }

    if (!isValidPhone(resetPhone)) {
      showToastMessage("请输入正确的11位手机号", "error");
      return;
    }

    const matchedUser = getMockUsers().find((user) => user.phone === resetPhone);

    if (!matchedUser) {
      showToastMessage("该手机号未绑定账号", "error");
      return;
    }

    showToastMessage("验证码已发送", "success");
    setResetCountdown(60);
    const timer = setInterval(() => {
      setResetCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    // 模拟登录验证
    setTimeout(() => {
      const matchedUser = getMockUsers().find(
        (user) =>
          (user.username === formData.username || user.phone === formData.username) &&
          user.password === formData.password,
      );

      if (matchedUser) {
        showToastMessage("登录成功！", "success");
        localStorage.setItem("isLoggedIn", "true");
        localStorage.setItem("username", matchedUser.displayName);
        localStorage.setItem("userRole", matchedUser.role);
        setTimeout(() => {
          navigate("/dashboard");
        }, 1000);
      } else {
        showToastMessage("账号或密码错误", "error");
      }
      setLoading(false);
    }, 500);
  };

  const handleSmsLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    setTimeout(() => {
      if (!formData.phone || !formData.code) {
        showToastMessage("请填写完整信息", "error");
        setLoading(false);
        return;
      }

      if (!isValidPhone(formData.phone)) {
        showToastMessage("请输入正确的11位手机号", "error");
        setLoading(false);
        return;
      }

      if (!/^\d{4,6}$/.test(formData.code)) {
        showToastMessage("请输入正确的验证码", "error");
        setLoading(false);
        return;
      }

      const users = getMockUsers();
      const matchedUser = users.find((user) => user.phone === formData.phone);

      if (matchedUser) {
        showToastMessage("登录成功！", "success");
        localStorage.setItem("isLoggedIn", "true");
        localStorage.setItem("username", matchedUser.displayName);
        localStorage.setItem("userRole", matchedUser.role);
      } else {
        const newUser: MockUser = {
          username: `user${Date.now()}`,
          password: "123456",
          displayName: `用户${users.length + 1}`,
          role: "user",
          phone: formData.phone,
        };
        saveMockUsers([...users, newUser]);
        showToastMessage("验证通过，已自动注册并登录", "success");
        localStorage.setItem("isLoggedIn", "true");
        localStorage.setItem("username", newUser.displayName);
        localStorage.setItem("userRole", newUser.role);
      }

      setTimeout(() => {
        navigate("/dashboard");
      }, 1000);
      setLoading(false);
    }, 500);
  };

  const sendSmsCode = () => {
    if (!formData.phone) {
      showToastMessage("请先输入手机号", "error");
      return;
    }
    showToastMessage("验证码已发送", "success");
    setCountdown(60);
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  return (
    <div className="login-container">
      {/* Toast 提示 */}
      {showToast && (
        <div className={`toast toast-${toastType}`}>{toastMessage}</div>
      )}

      {/* 左侧视觉区 */}
      <div className="visual-section">
        <div className="visual-content">
          <div className="logo-circle">
            <img src="./logo.svg" alt="琥珀AI数字人" className="logo-image" />
          </div>
          <div className="loading-bar"></div>
          <h1 className="main-title">琥珀AI数字人</h1>
          <p className="sub-title">智能交互 · 无限可能</p>
        </div>
      </div>

      {/* 右侧表单区 */}
      <div className="form-section">
        <div className="form-card">
          <h2 className="form-title">
            {forgotPasswordVisible && loginType === "password" ? "忘记密码" : "登录"}
          </h2>
          {/* 登录方式切换标签 */}
          <div className="login-tabs">
            <button
              className={`tab-button ${loginType === "password" ? "active" : ""}`}
              onClick={() => {
                setLoginType("password");
                setForgotPasswordVisible(false);
              }}
            >
              密码登录
            </button>
            <button
              className={`tab-button ${loginType === "sms" ? "active" : ""}`}
              onClick={() => {
                setLoginType("sms");
                setForgotPasswordVisible(false);
              }}
            >
              短信登录
            </button>
            <button
              className={`tab-button ${loginType === "wechat" ? "active" : ""}`}
              onClick={() => {
                setLoginType("wechat");
                setForgotPasswordVisible(false);
              }}
            >
              微信登录
            </button>
          </div>

          {loginType === "password" && (
            forgotPasswordVisible ? (
              <form className="login-form" onSubmit={handleForgotPasswordSubmit}>
                <div className="form-group">
                  <label className="form-label">手机号</label>
                  <input
                    type="tel"
                    className="form-input"
                    placeholder="请输入绑定手机号"
                    value={resetPhone}
                    onChange={(e) => setResetPhone(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">验证码</label>
                  <div className="code-input-group">
                    <input
                      type="text"
                      className="form-input code-input"
                      placeholder="请输入验证码"
                      value={resetCode}
                      onChange={(e) => setResetCode(e.target.value)}
                      required
                    />
                    <button
                      type="button"
                      className="code-button"
                      onClick={sendResetCode}
                      disabled={resetCountdown > 0}
                    >
                      {resetCountdown > 0 ? `${resetCountdown}s后重新获取` : "获取验证码"}
                    </button>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">新密码</label>
                  <input
                    type="password"
                    className="form-input"
                    placeholder="请输入新密码"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                  />
                </div>
                <button
                  type="submit"
                  className="submit-button"
                  disabled={loading}
                >
                  {loading ? "提交中..." : "提交"}
                </button>
                <button
                  type="button"
                  className="back-to-login-button"
                  onClick={resetForgotPasswordState}
                >
                  返回登录
                </button>
              </form>
            ) : (
              <form className="login-form" onSubmit={handlePasswordLogin}>
                <div className="form-group">
                  <label className="form-label">账号</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="请输入账号/手机号"
                    value={formData.username}
                    onChange={(e) =>
                      setFormData({ ...formData, username: e.target.value })
                    }
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">密码</label>
                  <input
                    type="password"
                    className="form-input"
                    placeholder="请输入密码"
                    value={formData.password}
                    onChange={(e) =>
                      setFormData({ ...formData, password: e.target.value })
                    }
                    required
                  />
                </div>
                <div className="form-group checkbox-group">
                  <label className="checkbox-label">
                    <input
                      type="checkbox"
                      checked={formData.remember}
                      onChange={(e) =>
                        setFormData({ ...formData, remember: e.target.checked })
                      }
                    />
                    <span>记住我（30天免登录）</span>
                  </label>
                  <button
                    type="button"
                    className="forgot-password-button"
                    onClick={() => {
                      setLoginType("password");
                      setResetPhone(formData.username);
                      setResetCode("");
                      setNewPassword("");
                      setResetCountdown(0);
                      setForgotPasswordVisible(true);
                    }}
                  >
                    忘记密码
                  </button>
                </div>
                <button
                  type="submit"
                  className="submit-button"
                  disabled={loading}
                >
                  {loading ? "登录中..." : "登录"}
                </button>
              </form>
            )
          )}

          {/* 短信登录模块 */}
          {loginType === "sms" && (
            <form className="login-form" onSubmit={handleSmsLogin}>
              <div className="form-group">
                <label className="form-label">手机号</label>
                <input
                  type="tel"
                  className="form-input"
                  placeholder="请输入手机号"
                  value={formData.phone}
                  onChange={(e) =>
                    setFormData({ ...formData, phone: e.target.value })
                  }
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">验证码</label>
                <div className="code-input-group">
                  <input
                    type="text"
                    className="form-input code-input"
                    placeholder="请输入验证码"
                    value={formData.code}
                    onChange={(e) =>
                      setFormData({ ...formData, code: e.target.value })
                    }
                    required
                  />
                  <button
                    type="button"
                    className="code-button"
                    onClick={sendSmsCode}
                    disabled={countdown > 0}
                  >
                    {countdown > 0 ? `${countdown}s后重新获取` : "获取验证码"}
                  </button>
                </div>
              </div>
              <div className="form-group checkbox-group">
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={formData.remember}
                    onChange={(e) =>
                      setFormData({ ...formData, remember: e.target.checked })
                    }
                  />
                  <span>记住我（30天免登录）</span>
                </label>
              </div>
              <button
                type="submit"
                className="submit-button"
                disabled={loading}
              >
                {loading ? "登录中..." : "登录"}
              </button>
              <div className="register-link">未注册手机号验证通过后将自动注册</div>
            </form>
          )}

          {/* 微信登录模块 */}
          {loginType === "wechat" && (
            <div className="wechat-login">
              <div className="qrcode-container">
                <div className="qrcode-placeholder">
                  <div className="qrcode-icon">
                    <svg viewBox="0 0 1024 1024" width="120" height="120">
                      <path
                        d="M664.250054 362.351868c11.787462-4.806834 24.378633-7.52566 37.567618-7.52566 62.606396 0 113.381467 50.775071 113.381467 113.381467s-50.775071 113.381467-113.381467 113.381467c-13.188985 0-25.780156-2.718826-37.567618-7.52566l-37.567618 22.576981 7.52566-30.102641c-40.567842-20.482908-67.856903-60.897445-67.856903-108.330147 0-62.606396 50.775071-113.381467 113.381467-113.381467 13.188985 0 25.780156 2.718826 37.567618 7.52566l37.567618-22.576981-7.52566 30.102641c40.567842 20.482908 67.856903 60.897445 67.856903 108.330147 0 62.606396-50.775071 113.381467-113.381467 113.381467-13.188985 0-25.780156-2.718826-37.567618-7.52566"
                        fill="#1AAD19"
                      />
                      <path
                        d="M320.010987 237.985936c-119.717264 0-216.781009 89.489649-216.781009 199.862014 0 63.892385 35.091284 118.020368 86.02856 152.547411l-21.532057 77.614859 90.080657-45.271688c20.207508 3.859821 38.918481 7.273649 61.995866 7.273649 119.717264 0 216.781009-89.489649 216.781009-199.862014 0-110.372365-97.063745-199.862014-216.781009-199.862014z"
                        fill="#1AAD19"
                      />
                    </svg>
                  </div>
                  <span>扫码登录</span>
                </div>
              </div>
              <p className="wechat-tip">请使用微信扫码登录</p>
            </div>
          )}

          {/* 底部条款 */}
          <div className="terms">
            登录即表示同意{" "}
            <a onClick={() => navigate("/user-agreement")} className="link">
              用户协议
            </a>{" "}
            和{" "}
            <a onClick={() => navigate("/privacy-policy")} className="link">
              隐私政策
            </a>
          </div>

          {/* 注册入口 */}
          {loginType === "password" && !forgotPasswordVisible && (
            <div className="register-link">
              还没有账号？{" "}
              <a onClick={() => navigate("/register")} className="link">
                立即注册
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default Login;
