import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import FormSelect from '@/components/FormSelect';
import Confirm from '@/components/Confirm';
import { GetUserList, ToggleUserStatus, RemoveUser } from '@/api/user';
import './User.scss';

interface User {
  id: string;
  name: string;
  code: string;
  phone: string;
  role: number;  // 0=管理员, 1=普通用户（后端实际定义）
  status: number; // 1=启用, 2=禁用
  createTime: number; // 毫秒时间戳
}

interface PageResult {
  records: User[];  // 后端实际使用 records 字段
  total: number;
  page: number;
  pageSize: number;
}

export default function UserManagement() {
  const [searchKeyword, setSearchKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [roleFilter, setRoleFilter] = useState<string>('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize] = useState(10);
  const [total, setTotal] = useState(0);
  const [userData, setUserData] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteUserId, setDeleteUserId] = useState<string | null>(null);
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [showBatchDeleteModal, setShowBatchDeleteModal] = useState(false);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, unknown> = { page: currentPage, pageSize };
      if (searchKeyword) params.name = searchKeyword;
      if (statusFilter) params.status = Number(statusFilter);
      if (roleFilter) params.role = Number(roleFilter);
      const res = await GetUserList(params) as { result: PageResult };
      if (res?.result) {
        // 后端返回的是 records 字段
        const rawList = res.result.records ?? res.result.content ?? res.result.list ?? [];

        // 处理后端返回的指针类型数据
        const processedList = rawList.map((user: any) => ({
          id: user.id ?? '',
          name: user.name ?? '',
          code: user.code ?? '',
          phone: user.phone ?? '',
          role: user.role ?? 1, // 默认普通用户
          status: user.status ?? 1, // 默认启用
          createTime: user.createTime ?? Date.now()
        }));

        setUserData(processedList);
        setTotal(res.result.total ?? 0);
        console.log('用户列表数据:', { raw: res.result, processed: processedList });
      }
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
    setDeleteUserId(id);
    setShowDeleteModal(true);
  };

  const confirmDelete = async () => {
    if (!deleteUserId) return;
    try {
      await RemoveUser({ id: deleteUserId });
      fetchUsers();
    } catch { /* ignore */ }
    setShowDeleteModal(false);
    setDeleteUserId(null);
  };

  const toggleStatus = async (id: string, currentStatus: number) => {
    try {
      await ToggleUserStatus({ id, status: currentStatus === 1 ? 2 : 1 } as never);
      fetchUsers();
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
    setShowBatchDeleteModal(true);
  };

  const confirmBatchDelete = async () => {
    for (const id of selectedUserIds) {
      try { await RemoveUser({ id }); } catch { /* ignore */ }
    }
    setSelectedUserIds([]);
    setShowBatchDeleteModal(false);
    fetchUsers();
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
                        src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${user.code}`}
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
    </div>
  );
}
