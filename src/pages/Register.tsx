import { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./Register.scss";

function Register() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    username: "",
    // email: "",
    phone: "",
    password: "",
    confirmPassword: "",
    code: "",
    agreeTerms: false,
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

  const sendSmsCode = () => {
    if (!formData.phone) {
      showToastMessage("请先输入手机号", "error");
      return;
    }
    // 验证手机号格式
    const phoneRegex = /^1[3-9]\d{9}$/;
    if (!phoneRegex.test(formData.phone)) {
      showToastMessage("请输入正确的手机号", "error");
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

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();

    // 表单验证
    if (!formData.username) {
      showToastMessage("请输入用户名", "error");
      return;
    }
    // if (!formData.email) {
    //   showToastMessage("请输入邮箱", "error");
    //   return;
    // }
    // const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    // if (!emailRegex.test(formData.email)) {
    //   showToastMessage("请输入正确的邮箱格式", "error");
    //   return;
    // }
    if (!formData.phone) {
      showToastMessage("请输入手机号", "error");
      return;
    }
    const phoneRegex = /^1[3-9]\d{9}$/;
    if (!phoneRegex.test(formData.phone)) {
      showToastMessage("请输入正确的手机号", "error");
      return;
    }
    if (!formData.password) {
      showToastMessage("请输入密码", "error");
      return;
    }
    if (formData.password.length < 6) {
      showToastMessage("密码长度不能少于6位", "error");
      return;
    }
    if (formData.password !== formData.confirmPassword) {
      showToastMessage("两次输入的密码不一致", "error");
      return;
    }
    if (!formData.code) {
      showToastMessage("请输入验证码", "error");
      return;
    }
    if (!formData.agreeTerms) {
      showToastMessage("请阅读并同意用户协议和隐私政策", "error");
      return;
    }

    setLoading(true);

    // 模拟注册请求
    setTimeout(() => {
      showToastMessage("注册成功！即将跳转到登录页面...", "success");
      setTimeout(() => {
        navigate("/login");
      }, 2000);
      setLoading(false);
    }, 1000);
  };

  return (
    <div className="register-container">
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
          <h2 className="form-title">创建账号</h2>

          <form className="register-form" onSubmit={handleRegister}>
            <div className="form-group">
              <label className="form-label">用户名</label>
              <input
                type="text"
                className="form-input"
                placeholder="请输入用户名"
                value={formData.username}
                onChange={(e) =>
                  setFormData({ ...formData, username: e.target.value })
                }
                required
              />
            </div>

            {/*<div className="form-group">*/}
            {/*  <label className="form-label">邮箱</label>*/}
            {/*  <input*/}
            {/*    type="email"*/}
            {/*    className="form-input"*/}
            {/*    placeholder="请输入邮箱"*/}
            {/*    value={formData.email}*/}
            {/*    onChange={(e) =>*/}
            {/*      setFormData({ ...formData, email: e.target.value })*/}
            {/*    }*/}
            {/*    required*/}
            {/*  />*/}
            {/*</div>*/}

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

            <div className="form-group">
              <label className="form-label">密码</label>
              <input
                type="password"
                className="form-input"
                placeholder="请输入密码（至少6位）"
                value={formData.password}
                onChange={(e) =>
                  setFormData({ ...formData, password: e.target.value })
                }
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">确认密码</label>
              <input
                type="password"
                className="form-input"
                placeholder="请再次输入密码"
                value={formData.confirmPassword}
                onChange={(e) =>
                  setFormData({ ...formData, confirmPassword: e.target.value })
                }
                required
              />
            </div>

            <div className="form-group checkbox-group">
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={formData.agreeTerms}
                  onChange={(e) =>
                    setFormData({ ...formData, agreeTerms: e.target.checked })
                  }
                  required
                />
                <span>
                  我已阅读并同意{" "}
                  <a onClick={(e) => { e.preventDefault(); navigate("/user-agreement"); }} className="inline-link">
                    用户协议
                  </a>{" "}
                  和{" "}
                  <a onClick={(e) => { e.preventDefault(); navigate("/privacy-policy"); }} className="inline-link">
                    隐私政策
                  </a>
                </span>
              </label>
            </div>

            <button
              type="submit"
              className="submit-button"
              disabled={loading}
            >
              {loading ? "注册中..." : "注册"}
            </button>
          </form>

          {/* 返回登录入口 */}
          <div className="login-link">
            已有账号？{" "}
            <a onClick={() => navigate("/login")} className="link">
              立即登录
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Register;
