import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Login as ApiLogin } from "@/api/auth";
import { isAdmin } from "@/utils/auth";
import { useToast } from "@/hooks/useToast";
import "./Login.scss";

type LoginType = "password" | "sms" | "wechat";

interface ApiResponse<T = unknown> {
  code: number;
  message: string;
  result: T;
}

const AUTH_EXPIRE_AT_KEY = "authExpireAt";
const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

function saveLoginResult(result: Record<string, unknown>, remember: boolean) {
  const rawRole = String(result.role ?? "");
  const normalizedRole = rawRole === "0" || rawRole.toLowerCase() === "admin" ? "admin" : "user";
  const token = String(result.access_token ?? result.accessToken ?? "");
  const refreshToken = String(result.refresh_token ?? result.refreshToken ?? "");
  const username = String(result.name ?? "");
  const userId = String(result.id ?? "");

  sessionStorage.removeItem("token");
  sessionStorage.removeItem("refreshToken");
  sessionStorage.removeItem("isLoggedIn");
  sessionStorage.removeItem(AUTH_EXPIRE_AT_KEY);

  if (remember) {
    localStorage.setItem("token", token);
    localStorage.setItem("refreshToken", refreshToken);
    localStorage.setItem("isLoggedIn", "true");
    localStorage.setItem(AUTH_EXPIRE_AT_KEY, String(Date.now() + THIRTY_DAYS_MS));
  } else {
    localStorage.removeItem("token");
    localStorage.removeItem("refreshToken");
    localStorage.removeItem("isLoggedIn");
    localStorage.removeItem(AUTH_EXPIRE_AT_KEY);
    sessionStorage.setItem("token", token);
    sessionStorage.setItem("refreshToken", refreshToken);
    sessionStorage.setItem("isLoggedIn", "true");
  }

  // Keep profile info in both storages for compatibility with existing reads.
  localStorage.setItem("username", username);
  localStorage.setItem("userRole", normalizedRole);
  localStorage.setItem("userId", userId);
  sessionStorage.setItem("username", username);
  sessionStorage.setItem("userRole", normalizedRole);
  sessionStorage.setItem("userId", userId);
}

function Login() {
  const navigate = useNavigate();
  const { show } = useToast();
  const [loginType, setLoginType] = useState<LoginType>("password");
  const [formData, setFormData] = useState({
    username: "",
    password: "",
    remember: false,
  });
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.username || !formData.password) {
      show("请填写账号和密码", { type: "error" });
      return;
    }

    setLoading(true);
    try {
      const res = (await ApiLogin({
        code: formData.username,
        password: formData.password,
      })) as ApiResponse<Record<string, unknown>>;

      if (res.code === 200) {
        saveLoginResult(res.result, formData.remember);
        show("登录成功", { type: "success" });
        const targetPath = isAdmin() ? "/dashboard" : "/home";
        // 延迟跳转，确保token存储完成
        setTimeout(() => navigate(targetPath), 100);
      } else {
        show(res.message || "账号或密码错误", { type: "error" });
      }
    } catch (err: unknown) {
      const e = err as { message?: string };
      show(e?.message || "网络错误，请检查连接", { type: "error" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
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

      <div className="form-section">
        <div className="form-card">
          <h2 className="form-title">登录</h2>

          <div className="login-tabs">
            <button className={`tab-button ${loginType === "password" ? "active" : ""}`} onClick={() => setLoginType("password")}>
              密码登录
            </button>
            <button className={`tab-button ${loginType === "sms" ? "active" : ""}`} onClick={() => setLoginType("sms")}>
              短信登录
            </button>
            <button className={`tab-button ${loginType === "wechat" ? "active" : ""}`} onClick={() => setLoginType("wechat")}>
              微信登录
            </button>
          </div>

          {loginType === "password" && (
            <form className="login-form" onSubmit={handlePasswordLogin}>
              <div className="form-group">
                <label className="form-label">账号</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="请输入账号/手机号"
                  value={formData.username}
                  onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">密码</label>
                <div className="password-input-wrapper">
                  <input
                    type={showPassword ? "text" : "password"}
                    className="form-input"
                    placeholder="请输入密码"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    required
                  />
                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? "隐藏密码" : "显示密码"}
                    title={showPassword ? "隐藏密码" : "显示密码"}
                  >
                    <i className={`fas ${showPassword ? "fa-eye-slash" : "fa-eye"}`}></i>
                  </button>
                </div>
              </div>

              <div className="form-group checkbox-group">
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={formData.remember}
                    onChange={(e) => setFormData({ ...formData, remember: e.target.checked })}
                  />
                  <span>记住我（30天免登录）</span>
                </label>
              </div>

              <button type="submit" className="submit-button" disabled={loading}>
                {loading ? "登录中..." : "登录"}
              </button>
            </form>
          )}

          {loginType === "sms" && (
            <div className="coming-soon">
              <div className="coming-soon-icon">
                <i className="fas fa-comment-dots"></i>
              </div>
              <p className="coming-soon-text">短信登录功能暂未开放</p>
              <p className="coming-soon-sub">请使用账号密码登录</p>
            </div>
          )}

          {loginType === "wechat" && (
            <div className="coming-soon">
              <div className="coming-soon-icon">
                <i className="fab fa-weixin"></i>
              </div>
              <p className="coming-soon-text">微信登录功能暂未开放</p>
              <p className="coming-soon-sub">请使用账号密码登录</p>
            </div>
          )}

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

          {loginType === "password" && (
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
