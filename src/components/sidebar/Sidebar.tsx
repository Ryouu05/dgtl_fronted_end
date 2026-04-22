import { useEffect, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { getCurrentAvatarUrl, getCurrentDisplayName, getCurrentUsername, isAdmin } from '@/utils/auth';
import './Sidebar.scss';

interface MenuItem {
  path: string;
  icon: string;
  label: string;
  title?: string;
  adminOnly?: boolean;
  userOnly?: boolean;
}

interface MenuGroup {
  title: string;
  items: MenuItem[];
  adminOnly?: boolean;
}

export default function Sidebar() {
  const location = useLocation();
  const [, setProfileVersion] = useState(0);
  const admin = isAdmin();
  const userName = getCurrentDisplayName() || '用户';
  const avatarSeed = encodeURIComponent(getCurrentUsername() || userName || 'user');
  const avatarUrl = getCurrentAvatarUrl();

  useEffect(() => {
    const handleProfileUpdated = () => setProfileVersion((value) => value + 1);
    window.addEventListener('auth:profile-updated', handleProfileUpdated);
    return () => window.removeEventListener('auth:profile-updated', handleProfileUpdated);
  }, []);

  const menuGroups: MenuGroup[] = [
    {
      title: '数据统计',
      items: [
        { path: '/home', icon: 'fa-home', label: '个人工作台', userOnly: true },
        { path: '/dashboard', icon: 'fa-chart-pie', label: '数据概览', adminOnly: true },
      ]
    },
    {
      title: '资源管理',
      items: [
        { path: '/figure', icon: 'fa-robot', label: '数字人管理' },
        { path: '/avatar', icon: 'fa-image', label: '形象管理' },
        { path: '/voice', icon: 'fa-microphone', label: '声音管理' },
        { path: '/background', icon: 'fa-photo-video', label: '背景管理' },
        { path: '/knowledge', icon: 'fa-book', label: '知识库管理' },
        { path: '/resource-library', icon: 'fa-folder-open', label: '资源库管理' },
      ]
    },
    {
      title: '系统管理',
      adminOnly: true,
      items: [
        { path: '/content', icon: 'fa-cog', label: '内容管理', adminOnly: true },
        { path: '/user', icon: 'fa-users', label: '用户管理', adminOnly: true },
      ]
    }
  ];

  const isActive = (path: string) => {
    return location.pathname === path || location.pathname.startsWith(path + '/');
  };

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <div className="logo-content">
          <span className="logo-icon">
            <img
              src="./logo.svg"
              alt="avatar"
              className="user-avatar"
            />
          </span>
          <div className="logo-text">
            <div className="logo-title">琥珀AI数字人</div>
          </div>
        </div>
      </div>

      <nav className="sidebar-nav">
        {menuGroups.map((group, groupIndex) => {
          if (group.adminOnly && !admin) return null;

          const filteredItems = group.items.filter((item) => {
            if (item.adminOnly && !admin) return false;
            if (item.userOnly && admin) return false;
            return true;
          });

          if (filteredItems.length === 0) return null;

          return (
            <div key={groupIndex} className="menu-group">
              <div className="menu-group-title">
                {group.title}
              </div>
              <div className="menu-items">
                {filteredItems.map((item) => (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    className={`menu-item ${isActive(item.path) ? 'active' : ''}`}
                  >
                    <i className={`fas ${item.icon} menu-icon`}></i>
                    <span className="menu-label">{item.label}</span>
                    {isActive(item.path) && <div className="menu-indicator"></div>}
                  </NavLink>
                ))}
              </div>
            </div>
          );
        })}
      </nav>

      <div className="sidebar-user">
        <a href="/#/profile" className="user-info">
          <div className="user-avatar">
            <img src={avatarUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${avatarSeed}`} alt="avatar" />
            <div className="avatar-status"></div>
          </div>
          <div className="user-details">
            <div className="user-name">{userName}</div>
            <div className="user-action">查看个人中心</div>
          </div>
          <i className="fas fa-chevron-right user-arrow"></i>
        </a>
      </div>
    </aside>
  );
}
