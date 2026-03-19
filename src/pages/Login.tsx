import { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./Login.scss";

function Login() {
  const navigate = useNavigate();
  const [loginType, setLoginType] = useState<"password" | "sms" | "wechat">(
    "password",
  );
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
  const [toastType, setToastType] = useState<"success" | "error" | "info">(
    "info",
  );

  const showToastMessage = (
    message: string,
    type: "success" | "error" | "info",
  ) => {
    setToastMessage(message);
    setToastType(type);
    setShowToast(true);
    setTimeout(() => setShowToast(false), 3000);
  };

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    // 模拟登录验证
    setTimeout(() => {
      if (formData.username === "admin" && formData.password === "123456") {
        showToastMessage("登录成功！", "success");
        localStorage.setItem("isLoggedIn", "true");
        localStorage.setItem("username", "管理员");
        localStorage.setItem("userRole", "admin");
        setTimeout(() => {
          navigate("/dashboard");
        }, 1000);
      } else if (
        formData.username === "user" &&
        formData.password === "123456"
      ) {
        showToastMessage("登录成功！", "success");
        localStorage.setItem("isLoggedIn", "true");
        localStorage.setItem("username", "普通用户");
        localStorage.setItem("userRole", "user");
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
      if (formData.phone && formData.code) {
        showToastMessage("登录成功！", "success");
        localStorage.setItem("isLoggedIn", "true");
        localStorage.setItem("username", "用户");
        localStorage.setItem("userRole", "user");
        setTimeout(() => {
          navigate("/dashboard");
        }, 1000);
      } else {
        showToastMessage("请填写完整信息", "error");
      }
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
          {/* 登录方式切换标签 */}
          <div className="login-tabs">
            <button
              className={`tab-button ${loginType === "password" ? "active" : ""}`}
              onClick={() => setLoginType("password")}
            >
              密码登录
            </button>
            <button
              className={`tab-button ${loginType === "sms" ? "active" : ""}`}
              onClick={() => setLoginType("sms")}
            >
              短信登录
            </button>
            <button
              className={`tab-button ${loginType === "wechat" ? "active" : ""}`}
              onClick={() => setLoginType("wechat")}
            >
              微信登录
            </button>
          </div>

          {/* 密码登录模块 */}
          {loginType === "password" && (
            <form className="login-form" onSubmit={handlePasswordLogin}>
              <div className="form-group">
                <label className="form-label">账号</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="请输入账号"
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
              </div>
              <button
                type="submit"
                className="submit-button"
                disabled={loading}
              >
                {loading ? "登录中..." : "登录"}
              </button>
            </form>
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
              <button
                type="submit"
                className="submit-button"
                disabled={loading}
              >
                {loading ? "登录中..." : "登录"}
              </button>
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
          <div className="register-link">
            还没有账号？{" "}
            <a onClick={() => navigate("/register")} className="link">
              立即注册
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Login;
