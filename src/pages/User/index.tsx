import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import FormSelect from '@/components/FormSelect';
import Confirm from '@/components/Confirm';
import {
  deleteUser,
  deleteUsers,
  fetchUserListViewData,
  resetUserPassword,
  toggleUserEnabled,
} from '@/services/user.service';
import type { UserListItem } from '@/types/user.types';
import { isAdmin } from '@/utils/auth';
import { getFullImageUrl } from '@/utils/image';
import './User.scss';

export default function UserManagement() {
  const [searchKeyword, setSearchKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [roleFilter, setRoleFilter] = useState<string>('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize] = useState(10);
  const [total, setTotal] = useState(0);
  const [userData, setUserData] = useState<UserListItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteUserId, setDeleteUserId] = useState<string | null>(null);
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [showBatchDeleteModal, setShowBatchDeleteModal] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [passwordUserId, setPasswordUserId] = useState<string | null>(null);
  const [passwordUserName, setPasswordUserName] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchUserListViewData({
        keyword: searchKeyword,
        status: statusFilter,
        role: roleFilter,
        page: currentPage,
        pageSize,
      });

      setUserData(data.items);
      setTotal(data.total);
    } catch (error) {
      console.error('获取用户列表失败:', error);
    } finally {
      setLoading(false);
    }
  }, [currentPage, pageSize, searchKeyword, statusFilter, roleFilter]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const totalPages = Math.ceil(total / pageSize);

  const handleDelete = (id: string) => {
    const target = userData.find(u => u.id === id);
    if (target && target.role === 0) {
      alert('系统管理员账号不允许删除');
      return;
    }
    setDeleteUserId(id);
    setShowDeleteModal(true);
  };

  const confirmDelete = async () => {
    if (!deleteUserId) return;
    try {
      await deleteUser(deleteUserId);
      await fetchUsers();
    } catch { /* ignore */ }
    setShowDeleteModal(false);
    setDeleteUserId(null);
  };

  const toggleStatus = async (id: string, currentStatus: number) => {
    try {
      await toggleUserEnabled(id, currentStatus);
      await fetchUsers();
    } catch { /* ignore */ }
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedUserIds(userData.map(user => user.id));
    } else {
      setSelectedUserIds([]);
    }
  };

  const handleSelectOne = (id: string, checked: boolean) => {
    if (checked) {
      setSelectedUserIds(prev => [...prev, id]);
    } else {
      setSelectedUserIds(prev => prev.filter(uid => uid !== id));
    }
  };

  const isAllSelected = userData.length > 0 && selectedUserIds.length === userData.length;
  const isPartiallySelected = selectedUserIds.length > 0 && selectedUserIds.length < userData.length;

  const handleBatchDelete = () => {
    if (selectedUserIds.length === 0) return;
    const adminIds = selectedUserIds.filter(id => {
      const u = userData.find(u => u.id === id);
      return u && u.role === 0;
    });
    if (adminIds.length > 0) {
      alert('选中的用户中包含系统管理员账号，管理员账号不允许删除，请重新选择');
      return;
    }
    setShowBatchDeleteModal(true);
  };

  const confirmBatchDelete = async () => {
    try {
      await deleteUsers(selectedUserIds);
    } catch { /* ignore */ }
    setSelectedUserIds([]);
    setShowBatchDeleteModal(false);
    await fetchUsers();
  };

  const handleChangePassword = (userId: string, userName: string) => {
    setPasswordUserId(userId);
    setPasswordUserName(userName);
    setNewPassword('');
    setConfirmPassword('');
    setPasswordError('');
    setShowPasswordModal(true);
  };

  const confirmChangePassword = async () => {
    if (!passwordUserId) return;

    // 验证密码
    if (!newPassword.trim()) {
      setPasswordError('请输入新密码');
      return;
    }

    if (newPassword.length < 6) {
      setPasswordError('密码长度至少6位');
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError('两次输入的密码不一致');
      return;
    }

    setChangingPassword(true);
    setPasswordError('');

    try {
      await resetUserPassword(passwordUserId, newPassword);
      setShowPasswordModal(false);
      setPasswordUserId(null);
      setPasswordUserName('');
      setNewPassword('');
      setConfirmPassword('');
      // 可选：显示成功提示
      alert(`用户 "${passwordUserName}" 的密码已成功修改`);
    } catch (error: any) {
      setPasswordError(error?.message || '修改密码失败，请重试');
    } finally {
      setChangingPassword(false);
    }
  };

  const cancelChangePassword = () => {
    setShowPasswordModal(false);
    setPasswordUserId(null);
    setPasswordUserName('');
    setNewPassword('');
    setConfirmPassword('');
    setPasswordError('');
  };

  const formatTime = (ts: number) => {
    if (!ts) return '-';
    return new Date(ts).toLocaleString('zh-CN');
  };

  return (
    <div className="user-page">
      {/* 页面标题 */}
      <div className="page-header">
        <div className="header-title-group">
          <h1 className="page-title">用户管理</h1>
          <p className="page-subtitle">管理系统用户和权限</p>
        </div>
        <div className="header-actions">
          <button
            className="btn-batch-delete"
            onClick={handleBatchDelete}
            disabled={selectedUserIds.length === 0}
          >
            <i className="fas fa-trash"></i>
            批量删除 {selectedUserIds.length > 0 && `(${selectedUserIds.length})`}
          </button>
          <Link to="/user/add" className="btn-primary">
            <i className="fas fa-plus"></i> 新增用户
          </Link>
        </div>
      </div>

      {/* 操作栏 */}
      <div className="toolbar">
        <div className="search-wrapper">
          <input
            type="text"
            placeholder="搜索用户名、手机号..."
            value={searchKeyword}
            onChange={(e) => {
              setSearchKeyword(e.target.value);
              setCurrentPage(1);
            }}
            className="search-input"
          />
          {searchKeyword && (
            <button
              type="button"
              className="search-clear-btn"
              onClick={() => { setSearchKeyword(''); setCurrentPage(1); }}
              aria-label="清空搜索"
              title="清空"
            >
              <i className="fas fa-times"></i>
            </button>
          )}
          <button className="search-btn">
            <i className="fas fa-search"></i>
          </button>
        </div>
        <FormSelect
          value={statusFilter}
          onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(1); }}
          className="toolbar-filter-select"
        >
          <option value="">全部状态</option>
          <option value="1">已启用</option>
          <option value="2">已禁用</option>
        </FormSelect>
        <FormSelect
          value={roleFilter}
          onChange={(e) => { setRoleFilter(e.target.value); setCurrentPage(1); }}
          className="toolbar-filter-select"
        >
          <option value="">全部角色</option>
          <option value="0">管理员</option>
          <option value="1">普通用户</option>
        </FormSelect>
      </div>

      {/* 用户列表 */}
      <div className="table-container">
        {loading ? (
          <div style={{ textAlign: 'center', padding: '40px', color: 'rgba(255,255,255,0.4)' }}>
            <i className="fas fa-spinner fa-spin"></i> 加载中...
          </div>
        ) : (
        <table className="user-table">
          <thead>
            <tr>
              <th>
                <input
                  type="checkbox"
                  className="checkbox"
                  checked={isAllSelected}
                  ref={input => { if (input) input.indeterminate = isPartiallySelected; }}
                  onChange={(e) => handleSelectAll(e.target.checked)}
                />
              </th>
              <th>用户信息</th>
              <th>状态</th>
              <th>创建时间</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {userData.map(user => (
              <tr key={user.id}>
                <td>
                  <input
                    type="checkbox"
                    className="checkbox"
                    checked={selectedUserIds.includes(user.id)}
                    onChange={(e) => handleSelectOne(user.id, e.target.checked)}
                  />
                </td>
                <td>
                  <div className="user-cell">
                    <div className="user-avatar">
                      <img
                        src={getFullImageUrl(user.avatarUrl) || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(user.code || user.name || user.id)}`}
                        alt="avatar"
                      />
                    </div>
                    <div className="user-info">
                      <div className="user-name">{user.name}</div>
                      <div className="user-username">{user.code}</div>
                    </div>
                  </div>
                </td>
                <td>
                  <span className={`status-badge ${user.status === 1 ? 'status-enabled' : 'status-disabled'}`}>
                    {user.status === 1 ? '已启用' : '已禁用'}
                  </span>
                </td>
                <td className="table-text-secondary">{formatTime(user.createTime)}</td>
                <td>
                  <div className="action-group">
                    <Link to={`/user/edit/${user.id}`} className="action-btn" title="编辑">
                      <i className="fas fa-edit"></i>
                    </Link>
                    {isAdmin() && (
                      <button
                        onClick={() => handleChangePassword(user.id, user.name)}
                        className="action-btn btn-password"
                        title="修改密码"
                      >
                        <i className="fas fa-key"></i>
                      </button>
                    )}
                    <button
                      onClick={() => toggleStatus(user.id, user.status)}
                      className={`action-btn ${user.status === 1 ? 'btn-warning' : 'btn-success'}`}
                      title={user.status === 1 ? '禁用' : '启用'}
                    >
                      <i className={`fas fa-${user.status === 1 ? 'ban' : 'check'}`}></i>
                    </button>
                    <button
                      onClick={() => handleDelete(user.id)}
                      className="action-btn delete-btn"
                      title="删除"
                    >
                      <i className="fas fa-trash"></i>
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        )}

        {/* 分页 */}
        <div className="pagination">
          <div className="pagination-info">
            共 <span className="count-number">{total}</span> 条记录
          </div>
          <div className="pagination-controls">
            <button
              className="page-btn"
              onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
              disabled={currentPage === 1}
            >
              <i className="fas fa-chevron-left"></i>
            </button>
            <span className="page-info">{currentPage} / {totalPages || 1}</span>
            <button
              className="page-btn"
              onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
              disabled={currentPage >= totalPages}
            >
              <i className="fas fa-chevron-right"></i>
            </button>
          </div>
        </div>
      </div>

      <Confirm
        open={showDeleteModal}
        title="确认删除"
        description="确定要删除该用户吗？此操作不可恢复。"
        cancelText="取消"
        confirmText="确认删除"
        variant="danger"
        onCancel={() => { setShowDeleteModal(false); setDeleteUserId(null); }}
        onConfirm={confirmDelete}
      />
      <Confirm
        open={showBatchDeleteModal}
        title="批量删除确认"
        description={`确定要删除选中的 ${selectedUserIds.length} 个用户吗？此操作不可恢复。`}
        cancelText="取消"
        confirmText="确认删除"
        variant="danger"
        onCancel={() => setShowBatchDeleteModal(false)}
        onConfirm={confirmBatchDelete}
      />

      {/* 修改密码弹窗 */}
      {showPasswordModal && (
        <div className="modal-overlay" onClick={cancelChangePassword}>
          <div className="password-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>修改用户密码</h3>
              <button
                className="modal-close-btn"
                onClick={cancelChangePassword}
                aria-label="关闭"
              >
                <i className="fas fa-times"></i>
              </button>
            </div>
            <div className="modal-body">
              <div className="user-info-display">
                <i className="fas fa-user"></i>
                <span>用户: <strong>{passwordUserName}</strong></span>
              </div>

              <div className="form-group">
                <label>新密码 *</label>
                <input
                  type="password"
                  className="form-input"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="请输入新密码（至少6位）"
                  disabled={changingPassword}
                />
              </div>

              <div className="form-group">
                <label>确认密码 *</label>
                <input
                  type="password"
                  className="form-input"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="请再次输入新密码"
                  disabled={changingPassword}
                  onKeyPress={(e) => {
                    if (e.key === 'Enter') {
                      confirmChangePassword();
                    }
                  }}
                />
              </div>

              {passwordError && (
                <div className="error-message">
                  <i className="fas fa-exclamation-circle"></i>
                  {passwordError}
                </div>
              )}

              <div className="password-strength-indicator">
                <div className="strength-label">密码强度:</div>
                <div className="strength-bars">
                  <div className={`strength-bar ${newPassword.length >= 6 ? 'active' : ''}`}></div>
                  <div className={`strength-bar ${newPassword.length >= 8 && /[A-Z]/.test(newPassword) ? 'active' : ''}`}></div>
                  <div className={`strength-bar ${newPassword.length >= 8 && /[A-Z]/.test(newPassword) && /[0-9]/.test(newPassword) ? 'active' : ''}`}></div>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button
                className="btn-cancel"
                onClick={cancelChangePassword}
                disabled={changingPassword}
              >
                取消
              </button>
              <button
                className="btn-confirm"
                onClick={confirmChangePassword}
                disabled={changingPassword}
              >
                {changingPassword ? (
                  <>
                    <i className="fas fa-spinner fa-spin"></i>
                    修改中...
                  </>
                ) : (
                  <>
                    <i className="fas fa-key"></i>
                    确认修改
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
