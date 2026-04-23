import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Register as ApiRegister, SendSmsCode } from "@/api/auth";
import { useToast } from "@/hooks/useToast";
import "./Register.scss";

interface ApiResponse<T = unknown> {
  code: number;
  message: string;
  result: T;
}

function getRequestErrorMessage(err: unknown, fallback: string) {
  if (!err || typeof err !== "object") {
    return fallback;
  }

  const errorRecord = err as Record<string, unknown>;
  const candidate = errorRecord.message || errorRecord.msg || errorRecord.error_description;
  return typeof candidate === "string" && candidate.trim() ? candidate.trim() : fallback;
}

function Register() {
  const navigate = useNavigate();
  const { show } = useToast();
  const [formData, setFormData] = useState({
    username: "",
    phone: "",
    smsCode: "",
    password: "",
    confirmPassword: "",
    agreeTerms: false,
  });
  const [loading, setLoading] = useState(false);
  const [sendingCode, setSendingCode] = useState(false);
  const [countdown, setCountdown] = useState(0);

  useEffect(() => {
    if (countdown <= 0) {
      return;
    }
    const timer = window.setTimeout(() => setCountdown((prev) => prev - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [countdown]);

  const handleSendSmsCode = async () => {
    if (!formData.phone) {
      show("请先输入手机号", { type: "error" });
      return;
    }
    const phoneRegex = /^1[3-9]\d{9}$/;
    if (!phoneRegex.test(formData.phone)) {
      show("请输入正确的手机号", { type: "error" });
      return;
    }

    setSendingCode(true);
    try {
      const res = (await SendSmsCode({
        phone: formData.phone,
        scene: "register",
      })) as ApiResponse;

      if (res.code === 200) {
        show("验证码已发送", { type: "success" });
        setCountdown(60);
      } else {
        show(res.message || "验证码发送失败", { type: "error" });
      }
    } catch (err: unknown) {
      show(getRequestErrorMessage(err, "验证码发送失败，请稍后重试"), { type: "error" });
    } finally {
      setSendingCode(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.username) {
      show("请输入用户名", { type: "error" });
      return;
    }
    if (!formData.phone) {
      show("请输入手机号", { type: "error" });
      return;
    }
    const phoneRegex = /^1[3-9]\d{9}$/;
    if (!phoneRegex.test(formData.phone)) {
      show("请输入正确的手机号", { type: "error" });
      return;
    }
    if (!formData.smsCode) {
      show("请输入短信验证码", { type: "error" });
      return;
    }
    if (!formData.password) {
      show("请输入密码", { type: "error" });
      return;
    }
    if (formData.password.length < 6) {
      show("密码长度不能少于6位", { type: "error" });
      return;
    }
    if (formData.password !== formData.confirmPassword) {
      show("两次输入的密码不一致", { type: "error" });
      return;
    }
    if (!formData.agreeTerms) {
      show("请阅读并同意用户协议和隐私政策", { type: "error" });
      return;
    }

    setLoading(true);
    try {
      const res = (await ApiRegister({
        username: formData.username,
        password: formData.password,
        phone: formData.phone,
        code: formData.smsCode,
      })) as ApiResponse;

      if (res.code === 200) {
        show("注册成功，即将跳转到登录页", { type: "success" });
        // 确保注册成功后再跳转
        setTimeout(() => navigate("/login"), 1500);
      } else {
        show(res.message || "注册失败，请稍后重试", { type: "error" });
      }
    } catch (err: unknown) {
      const message = getRequestErrorMessage(err, "注册失败，请稍后重试");
      show(
        message.includes("手机号已被注册") ? "该手机号已被注册，请直接登录或更换手机号" : message,
        { type: "error" },
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="register-container">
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
          <h2 className="form-title">创建账号</h2>

          <form className="register-form" onSubmit={handleRegister}>
            <div className="form-group">
              <label className="form-label">用户名</label>
              <input
                type="text"
                className="form-input"
                placeholder="请输入用户名"
                value={formData.username}
                onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">手机号</label>
              <input
                type="tel"
                className="form-input"
                placeholder="请输入手机号"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">短信验证码</label>
              <div style={{ display: "flex", gap: "8px" }}>
                <input
                  type="text"
                  className="form-input"
                  placeholder="请输入验证码"
                  value={formData.smsCode}
                  onChange={(e) => setFormData({ ...formData, smsCode: e.target.value })}
                  required
                />
                <button
                  type="button"
                  className="submit-button"
                  onClick={handleSendSmsCode}
                  disabled={sendingCode || countdown > 0}
                  style={{ width: "130px", flexShrink: 0 }}
                >
                  {countdown > 0 ? `${countdown}s` : sendingCode ? "发送中..." : "发送验证码"}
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
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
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
                onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                required
              />
            </div>

            <div className="form-group checkbox-group">
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={formData.agreeTerms}
                  onChange={(e) => setFormData({ ...formData, agreeTerms: e.target.checked })}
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

            <button type="submit" className="submit-button" disabled={loading}>
              {loading ? "注册中..." : "注册"}
            </button>
          </form>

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
