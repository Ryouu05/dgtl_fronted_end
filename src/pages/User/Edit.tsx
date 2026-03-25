import { useState, useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { GetUser, UpdateUser } from '@/api/user';
import './Add.scss';

export default function UserEdit() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [loading, setLoading] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastType, setToastType] = useState<'success' | 'error' | 'info'>('info');

  const [formData, setFormData] = useState({
    name: '',
    username: '',
    phone: '',
    email: '',
    role: '1'
  });

  useEffect(() => {
    loadUserInfo();
  }, [id]);

  const showToastMessage = (message: string, type: 'success' | 'error' | 'info') => {
    setToastMessage(message);
    setToastType(type);
    setShowToast(true);
    setTimeout(() => setShowToast(false), 3000);
  };

  const loadUserInfo = async () => {
    if (!id) return;
    try {
      const res = await GetUser({ id }) as any;
      if (res?.code === 200 && res?.result) {
        const user = res.result;
        setFormData({
          name: user.name || '',
          username: user.code || '',
          phone: user.phone || '',
          email: user.email || '',
          role: String(user.role ?? 1)
        });
      }
    } catch (error) {
      console.error('加载用户信息失败:', error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.name) {
      showToastMessage('请输入姓名', 'error');
      return;
    }
    if (!formData.phone) {
      showToastMessage('请输入手机号', 'error');
      return;
    }
    if (!/^1[3-9]\d{9}$/.test(formData.phone)) {
      showToastMessage('请输入正确的手机号', 'error');
      return;
    }

    setLoading(true);

    try {
      const response = await UpdateUser({
        id: id,
        name: formData.name,
        phone: formData.phone,
        email: formData.email || undefined,
        role: parseInt(formData.role)
      }) as any;

      if (response.code === 200) {
        showToastMessage('用户更新成功！', 'success');
        setTimeout(() => navigate('/user'), 1500);
      } else {
        showToastMessage(response.message || '更新失败', 'error');
      }
    } catch (error: any) {
      showToastMessage(error.message || '更新失败，请稍后重试', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  return (
    <div className="user-add-page">
      {showToast && (
        <div className={`toast toast-${toastType}`}>{toastMessage}</div>
      )}

      <div className="page-header">
        <div className="header-left">
          <Link to="/user" className="back-link">
            <i className="fas fa-arrow-left"></i>
            <span>返回</span>
          </Link>
          <div className="header-title-group">
            <h1 className="page-title">编辑用户</h1>
            <p className="page-subtitle">修改用户信息和角色</p>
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
                账号
              </label>
              <input
                type="text"
                className="form-input"
                value={formData.username}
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
                保存中...
              </>
            ) : (
              <>
                <i className="fas fa-save"></i>
                保存更改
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
