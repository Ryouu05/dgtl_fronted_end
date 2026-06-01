import { useState, useRef, useEffect, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useTheme } from '../../contexts/ThemeContext';
import { getCurrentAvatarUrl, getCurrentDisplayName, getCurrentUsername, logout } from '@/utils/auth';
import './Header.scss';

interface HeaderProps {
  children?: ReactNode;
}

export default function Header({ children }: HeaderProps) {
  useTheme();
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [, setProfileVersion] = useState(0);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const userName = getCurrentDisplayName() || '用户';
  const avatarSeed = encodeURIComponent(getCurrentUsername() || userName || 'user');
  const avatarUrl = getCurrentAvatarUrl();

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setUserMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const handleProfileUpdated = () => setProfileVersion((value) => value + 1);
    window.addEventListener('auth:profile-updated', handleProfileUpdated);
    return () => window.removeEventListener('auth:profile-updated', handleProfileUpdated);
  }, []);

  const handleLogout = () => {
    logout();
  };

  return (
    <header className="header">
      <div className="header-left">
        {children || (
          <button className="menu-toggle" aria-label="切换菜单">
            <i className="fas fa-bars"></i>
          </button>
        )}
      </div>

      <div className="header-right">
        {/*<button*/}
        {/*  className="header-button"*/}
        {/*  onClick={toggleTheme}*/}
        {/*  aria-label="主题切换"*/}
        {/*  title={theme === 'dark' ? '切换到明亮模式' : '切换到暗黑模式'}*/}
        {/*>*/}
        {/*  <i className={`fas ${theme === 'dark' ? 'fa-moon' : 'fa-sun'}`}></i>*/}
        {/*</button>*/}

        {/*<MessageDropdown />*/}

        <div className={`dropdown ${userMenuOpen ? 'open' : ''}`} ref={userMenuRef}>
          <button
            className="dropdown-trigger user-dropdown-trigger"
            onClick={() => setUserMenuOpen(!userMenuOpen)}
          >
            <img
              src={avatarUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${avatarSeed}`}
              alt="avatar"
              className="user-avatar"
            />
            <i className="fas fa-chevron-down dropdown-arrow"></i>
          </button>
          <div className="dropdown-menu">
            <Link to="/profile" className="dropdown-item">
              <i className="fas fa-user"></i>
              <span>个人中心</span>
            </Link>
            <div className="dropdown-divider"></div>
            <a className="dropdown-item danger" onClick={handleLogout}>
              <i className="fas fa-sign-out-alt"></i>
              <span>退出登录</span>
            </a>
          </div>
        </div>
      </div>
    </header>
  );
}
