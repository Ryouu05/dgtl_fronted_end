import { useState } from 'react';
import { Link } from 'react-router-dom';
import './User.scss';

interface User {
  id: number;
  username: string;
  realName: string;
  phone: string;
  role: 'admin' | 'user';
  status: 'enabled' | 'disabled';
  avatarCount: number;
  createTime: string;
}

export default function UserManagement() {
  const [searchKeyword, setSearchKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [roleFilter, setRoleFilter] = useState<string>('');
  const [currentPage, setCurrentPage] = useState(1);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteUserId, setDeleteUserId] = useState<number | null>(null);
  const [selectedUserIds, setSelectedUserIds] = useState<number[]>([]);
  const [showBatchDeleteModal, setShowBatchDeleteModal] = useState(false);

  // 模拟数据
  const userData: User[] = [
    { id: 1, username: 'admin', realName: '系统管理员', phone: '13800138000', role: 'admin', status: 'enabled', avatarCount: 5, createTime: '2024-01-01 10:00:00' },
    { id: 2, username: 'user001', realName: '张三', phone: '13900139001', role: 'user', status: 'enabled', avatarCount: 3, createTime: '2024-02-15 14:30:00' },
    { id: 3, username: 'user002', realName: '李四', phone: '13900139002', role: 'user', status: 'enabled', avatarCount: 2, createTime: '2024-03-20 09:15:00' },
    { id: 4, username: 'user003', realName: '王五', phone: '13900139003', role: 'user', status: 'disabled', avatarCount: 1, createTime: '2024-04-10 16:45:00' },
    { id: 5, username: 'user004', realName: '赵六', phone: '13900139004', role: 'user', status: 'enabled', avatarCount: 4, createTime: '2024-05-05 11:20:00' }
  ];

  const pageSize = 10;
  const getFilteredUsers = (): User[] => {
    return userData.filter(user => {
      const matchKeyword = !searchKeyword ||
        user.username.toLowerCase().includes(searchKeyword.toLowerCase()) ||
        user.realName.toLowerCase().includes(searchKeyword.toLowerCase()) ||
        user.phone.includes(searchKeyword);
      const matchStatus = !statusFilter || user.status === statusFilter;
      const matchRole = !roleFilter || user.role === roleFilter;
      return matchKeyword && matchStatus && matchRole;
    });
  };

  const filteredData = getFilteredUsers();
  const totalPages = Math.ceil(filteredData.length / pageSize);
  const start = (currentPage - 1) * pageSize;
  const end = start + pageSize;
  const pageData = filteredData.slice(start, end);

  const handleDelete = (id: number) => {
    setDeleteUserId(id);
    setShowDeleteModal(true);
  };

  const confirmDelete = () => {
    setShowDeleteModal(false);
    setDeleteUserId(null);
  };

  const toggleStatus = (id: number) => {
    const user = userData.find(u => u.id === id);
    if (user) {
      user.status = user.status === 'enabled' ? 'disabled' : 'enabled';
    }
  };

  const resetPassword = (id: number) => {
    console.log('重置用户密码:', id);
  };

  // 全选/取消全选
  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedUserIds(pageData.map(user => user.id));
    } else {
      setSelectedUserIds([]);
    }
  };

  // 单个选择
  const handleSelectOne = (id: number, checked: boolean) => {
    if (checked) {
      setSelectedUserIds(prev => [...prev, id]);
    } else {
      setSelectedUserIds(prev => prev.filter(userId => userId !== id));
    }
  };

  // 判断是否全选
  const isAllSelected = pageData.length > 0 && selectedUserIds.length === pageData.length;

  // 判断是否部分选中
  const isPartiallySelected = selectedUserIds.length > 0 && selectedUserIds.length < pageData.length;

  // 批量删除
  const handleBatchDelete = () => {
    if (selectedUserIds.length === 0) return;
    setShowBatchDeleteModal(true);
  };

  const confirmBatchDelete = () => {
    console.log('批量删除用户:', selectedUserIds);
    setSelectedUserIds([]);
    setShowBatchDeleteModal(false);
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
          <button className="search-btn">
            <i className="fas fa-search"></i>
          </button>
        </div>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setCurrentPage(1);
          }}
          className="filter-dropdown"
        >
          <option value="">全部状态</option>
          <option value="enabled">已启用</option>
          <option value="disabled">已禁用</option>
        </select>
        <select
          value={roleFilter}
          onChange={(e) => {
            setRoleFilter(e.target.value);
            setCurrentPage(1);
          }}
          className="filter-dropdown"
        >
          <option value="">全部角色</option>
          <option value="admin">管理员</option>
          <option value="user">普通用户</option>
        </select>
      </div>

      {/* 用户列表 */}
      <div className="table-container">
        <table className="user-table">
          <thead>
            <tr>
              <th>
                <input
                  type="checkbox"
                  className="checkbox"
                  checked={isAllSelected}
                  ref={input => {
                    if (input) {
                      input.indeterminate = isPartiallySelected;
                    }
                  }}
                  onChange={(e) => handleSelectAll(e.target.checked)}
                />
              </th>
              <th>用户信息</th>
              {/*<th>角色</th>*/}
              <th>状态</th>
              <th>数字人数量</th>
              <th>创建时间</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {pageData.map(user => (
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
                        src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${user.username}`}
                        alt="avatar"
                      />
                    </div>
                    <div className="user-info">
                      <div className="user-name">{user.realName}</div>
                      <div className="user-username">{user.username}</div>
                    </div>
                  </div>
                </td>
                {/*<td>*/}
                {/*  <span className={`role-badge ${user.role === 'admin' ? 'role-admin' : 'role-user'}`}>*/}
                {/*    {user.role === 'admin' ? '管理员' : '普通用户'}*/}
                {/*  </span>*/}
                {/*</td>*/}
                <td>
                  <span className={`status-badge ${user.status === 'enabled' ? 'status-enabled' : 'status-disabled'}`}>
                    {user.status === 'enabled' ? '已启用' : '已禁用'}
                  </span>
                </td>
                <td>{user.avatarCount} 个</td>
                <td className="table-text-secondary">{user.createTime}</td>
                <td>
                  <div className="action-group">
                    <Link to={`/user/edit/${user.id}`} className="action-btn" title="编辑">
                      <i className="fas fa-edit"></i>
                    </Link>
                    <button
                      onClick={() => resetPassword(user.id)}
                      className="action-btn"
                      title="重置密码"
                    >
                      <i className="fas fa-key"></i>
                    </button>
                    <button
                      onClick={() => toggleStatus(user.id)}
                      className={`action-btn ${user.status === 'enabled' ? 'btn-warning' : 'btn-success'}`}
                      title={user.status === 'enabled' ? '禁用' : '启用'}
                    >
                      <i className={`fas fa-${user.status === 'enabled' ? 'ban' : 'check'}`}></i>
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

        {/* 分页 */}
        <div className="pagination">
          <div className="pagination-info">
            共 <span className="count-number">{filteredData.length}</span> 条记录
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

      {/* 删除确认弹窗 */}
      {showDeleteModal && (
        <div className="modal-backdrop" onClick={() => setShowDeleteModal(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-title-row">
              <i className="fas fa-exclamation-triangle warning-icon"></i>
              <h3 className="modal-title">确认删除</h3>
            </div>
            <p className="modal-text">确定要删除该用户吗？此操作不可恢复。</p>
            <div className="modal-buttons">
              <button
                className="btn-cancel"
                onClick={() => setShowDeleteModal(false)}
              >
                取消
              </button>
              <button className="btn-danger" onClick={confirmDelete}>
                确认删除
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 批量删除确认弹窗 */}
      {showBatchDeleteModal && (
        <div className="modal-backdrop" onClick={() => setShowBatchDeleteModal(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-title-row">
              <i className="fas fa-exclamation-triangle warning-icon"></i>
              <h3 className="modal-title">批量删除确认</h3>
            </div>
            <p className="modal-text">
              确定要删除选中的 <span className="count-number">{selectedUserIds.length}</span> 个用户吗？此操作不可恢复。
            </p>
            <div className="modal-buttons">
              <button
                className="btn-cancel"
                onClick={() => setShowBatchDeleteModal(false)}
              >
                取消
              </button>
              <button className="btn-danger" onClick={confirmBatchDelete}>
                确认删除
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
