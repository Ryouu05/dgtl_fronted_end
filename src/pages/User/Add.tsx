import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { SaveUser } from '@/api/user';
import { useToast } from '@/hooks/useToast';
import './Add.scss';

interface Permission {
  id: string;
  label: string;
  checked: boolean;
}

export default function UserAdd() {
  const navigate = useNavigate();
  const { show } = useToast();
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    username: '',
    phone: '',
    password: '',
    email: '',
    role: '1' // 1=普通用户, 0=管理员（后端实际定义）
  });
  const [permissions, setPermissions] = useState<Permission[]>([
    { id: 'avatar', label: '形象管理', checked: true },
    { id: 'figure', label: '数字人管理', checked: true },
    { id: 'background', label: '背景管理', checked: true },
    { id: 'voice', label: '声音管理', checked: true },
    { id: 'knowledge', label: '知识库管理', checked: true },
    { id: 'resource', label: '资源管理', checked: false }
    // { id: 'content', label: '内容管理', checked: false },
    // { id: 'user', label: '用户管理', checked: false }
  ]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // 表单验证
    if (!formData.name) {
      show('请输入姓名', { type: 'error' });
      return;
    }
    if (!formData.username) {
      show('请输入账号', { type: 'error' });
      return;
    }
    if (!formData.phone) {
      show('请输入手机号', { type: 'error' });
      return;
    }
    if (!/^1[3-9]\d{9}$/.test(formData.phone)) {
      show('请输入正确的手机号', { type: 'error' });
      return;
    }
    if (!formData.password) {
      show('请输入密码', { type: 'error' });
      return;
    }
    if (formData.password.length < 6) {
      show('密码长度不能少于6位', { type: 'error' });
      return;
    }

    setLoading(true);

    try {
      const response = await SaveUser({
        name: formData.name,
        code: formData.username,
        phone: formData.phone,
        password: formData.password,
        email: formData.email || undefined,
        role: parseInt(formData.role) // 转换为数字：0=管理员，1=普通用户
      }) as any;

      if (response.code === 200) {
        show('用户创建成功！', { type: 'success' });
        setTimeout(() => {
          navigate('/user');
        }, 1500);
      } else {
        show(response.message || '创建失败', { type: 'error' });
      }
    } catch (error: any) {
      show(error.message || '创建失败，请稍后重试', { type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const togglePermission = (id: string) => {
    setPermissions(prev => prev.map(p =>
      p.id === id ? { ...p, checked: !p.checked } : p
    ));
  };

  return (
    <div className="user-add-page">
      <div className="page-header">
        <div className="header-left">
          <Link to="/user" className="back-link">
            <i className="fas fa-arrow-left"></i>
            <span>返回</span>
          </Link>
          <div className="header-title-group">
            <h1 className="page-title">新增用户</h1>
            <p className="page-subtitle">创建新的系统用户</p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="user-form">
        {/* 基本信息 */}
        <div className="form-section">
          <div className="section-title">基本信息</div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">
                姓名 <span className="required">*</span>
              </label>
              <input
                type="text"
                className="form-input"
                placeholder="请输入姓名"
                value={formData.name}
                onChange={(e) => handleInputChange('name', e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">
                账号 <span className="required">*</span>
              </label>
              <input
                type="text"
                className="form-input"
                placeholder="请输入登录账号"
                value={formData.username}
                onChange={(e) => handleInputChange('username', e.target.value)}
                required
              />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">
                手机号 <span className="required">*</span>
              </label>
              <input
                type="tel"
                className="form-input"
                placeholder="请输入手机号"
                value={formData.phone}
                onChange={(e) => handleInputChange('phone', e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">
                密码 <span className="required">*</span>
              </label>
              <input
                type="password"
                className="form-input"
                placeholder="请输入密码"
                value={formData.password}
                onChange={(e) => handleInputChange('password', e.target.value)}
                required
              />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">邮箱</label>
            <input
              type="email"
              className="form-input"
              placeholder="请输入邮箱"
              value={formData.email}
              onChange={(e) => handleInputChange('email', e.target.value)}
            />
          </div>
        </div>

        {/* 角色权限 */}
        <div className="form-section">
          <div className="section-title">角色权限</div>
          <div className="form-group">
            <label className="form-label">用户角色</label>
            <select
              className="form-select"
              value={formData.role}
              onChange={(e) => handleInputChange('role', e.target.value)}
            >
              <option value="1">普通用户</option>
              <option value="0">管理员</option>
            </select>
            <span className="form-hint">管理员拥有所有权限，普通用户只能使用基础功能</span>
          </div>
        </div>

        {/* 操作按钮 */}
        <div className="form-actions">
          <button type="submit" className="btn-submit" disabled={loading}>
            {loading ? (
              <>
                <i className="fas fa-spinner fa-spin"></i>
                创建中...
              </>
            ) : (
              <>
                <i className="fas fa-user-plus"></i>
                创建用户
              </>
            )}
          </button>
          <Link to="/user" className="btn-cancel">
            取消
          </Link>
        </div>
      </form>
    </div>
  );
}
