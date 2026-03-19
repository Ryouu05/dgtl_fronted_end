import { useState, useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import './Add.scss';

interface Permission {
  id: string;
  label: string;
  checked: boolean;
}

export default function UserEdit() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [formData, setFormData] = useState({
    name: '张三',
    username: 'user001',
    phone: '13900139001',
    email: 'zhangsan@example.com',
    role: 'user'
  });
  const [permissions, setPermissions] = useState<Permission[]>([
    { id: 'avatar', label: '数字人管理', checked: true },
    { id: 'figure', label: '形象管理', checked: true },
    { id: 'background', label: '背景管理', checked: true },
    { id: 'voice', label: '声音管理', checked: false },
    { id: 'knowledge', label: '知识库管理', checked: false },
    { id: 'resource', label: '资源管理', checked: false }
    // { id: 'content', label: '内容管理', checked: false },
    // { id: 'user', label: '用户管理', checked: false }
  ]);

  useEffect(() => {
    console.log('加载用户 ID:', id);
  }, [id]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    console.log('更新用户数据:', formData);
    console.log('权限配置:', permissions);
    navigate('/user');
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
            <h1 className="page-title">编辑用户</h1>
            <p className="page-subtitle">修改用户信息和权限</p>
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
                disabled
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
        </div>

        {/* 角色权限 */}
        <div className="form-section">
          <div className="section-title">角色权限</div>
          {/*<div className="form-group">*/}
          {/*  <label className="form-label">用户角色</label>*/}
          {/*  <select*/}
          {/*    className="form-select"*/}
          {/*    value={formData.role}*/}
          {/*    onChange={(e) => handleInputChange('role', e.target.value)}*/}
          {/*  >*/}
          {/*    <option value="user">普通用户</option>*/}
          {/*    <option value="admin">管理员</option>*/}
          {/*  </select>*/}
          {/*</div>*/}
          <div className="form-group">
            <label className="form-label">权限配置</label>
            <div className="permissions-grid">
              {permissions.map(permission => (
                <label key={permission.id} className="permission-item">
                  <input
                    type="checkbox"
                    className="permission-checkbox"
                    checked={permission.checked}
                    onChange={() => togglePermission(permission.id)}
                  />
                  <span className="permission-label">{permission.label}</span>
                </label>
              ))}
            </div>
          </div>
        </div>

        {/* 操作按钮 */}
        <div className="form-actions">
          <button type="submit" className="btn-submit">
            <i className="fas fa-save"></i>
            保存更改
          </button>
          <Link to="/user" className="btn-cancel">
            取消
          </Link>
        </div>
      </form>
    </div>
  );
}
