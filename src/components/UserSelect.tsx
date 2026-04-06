import React, { useState, useEffect } from 'react';
import { fetchUserSelectOptions } from '@/services/user.service';
import type { UserSelectOption } from '@/types/user.types';

interface UserSelectProps {
  value?: string;
  onChange?: (userId: string, user?: UserSelectOption) => void;
  disabled?: boolean;
  placeholder?: string;
  className?: string;
}

export default function UserSelect({
  value,
  onChange,
  disabled = false,
  placeholder = '请选择用户',
  className = ''
}: UserSelectProps) {
  const [users, setUsers] = useState<UserSelectOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    try {
      setLoading(true);
      const options = await fetchUserSelectOptions(search, 50);
      setUsers(options);
    } catch (error) {
      console.error('加载用户列表失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value);
  };

  const handleSearchSubmit = () => {
    loadUsers();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleSearchSubmit();
    }
  };

  const handleSelectUser = (user: UserSelectOption) => {
    if (onChange) {
      onChange(user.id, user);
    }
    setIsOpen(false);
    setSearch('');
  };

  const getSelectedUser = () => {
    if (!value) return null;
    return users.find(user => user.id === value);
  };

  const selectedUser = getSelectedUser();

  return (
    <div className={`user-select ${className}`}>
      <div className="user-select-control">
        <div 
          className={`user-select-input ${disabled ? 'disabled' : ''}`}
          onClick={() => !disabled && setIsOpen(!isOpen)}
        >
          {selectedUser ? (
            <div className="selected-user">
              <span className="user-name">{selectedUser.realName || selectedUser.username}</span>
              {selectedUser.username && (
                <span className="user-username">({selectedUser.username})</span>
              )}
            </div>
          ) : (
            <span className="placeholder">{placeholder}</span>
          )}
          <i className={`fas fa-chevron-${isOpen ? 'up' : 'down'}`}></i>
        </div>
      </div>

      {isOpen && !disabled && (
        <div className="user-select-dropdown">
          <div className="user-search">
            <input
              type="text"
              className="search-input"
              placeholder="搜索用户名、姓名或手机号"
              value={search}
              onChange={handleSearchChange}
              onKeyDown={handleKeyDown}
            />
            <button 
              className="search-btn"
              onClick={handleSearchSubmit}
              disabled={loading}
            >
              <i className={`fas ${loading ? 'fa-spinner fa-spin' : 'fa-search'}`}></i>
            </button>
          </div>

          <div className="user-list">
            {loading ? (
              <div className="loading">加载中...</div>
            ) : users.length === 0 ? (
              <div className="empty">暂无用户数据</div>
            ) : (
              users.map(user => (
                <div
                  key={user.id}
                  className={`user-item ${value === user.id ? 'selected' : ''}`}
                  onClick={() => handleSelectUser(user)}
                >
                  <div className="user-info">
                    <div className="user-main">
                      <span className="user-realname">{user.realName || user.username}</span>
                      {user.realName && (
                        <span className="user-username">({user.username})</span>
                      )}
                    </div>
                    <div className="user-contact">
                      {user.email && <span className="user-email">{user.email}</span>}
                      {user.phone && <span className="user-phone">{user.phone}</span>}
                    </div>
                  </div>
                  {value === user.id && (
                    <i className="fas fa-check"></i>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
