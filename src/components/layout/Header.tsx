import { useState, useRef, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useTheme } from '../../contexts/ThemeContext';
import './Header.scss';

export default function Header() {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const notificationsRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  const notifications = [
    { id: 1, icon: 'fa-info-circle', type: 'info', title: '系统通知', badge: '新' },
    { id: 2, icon: 'fa-check-circle', type: 'success', title: '任务完成' },
    { id: 3, icon: 'fa-exclamation-circle', type: 'warning', title: '待处理事项' },
  ];

  const [userName] = useState('管理员');

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (notificationsRef.current && !notificationsRef.current.contains(event.target as Node)) {
        setNotificationsOpen(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setUserMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('isLoggedIn');
    localStorage.removeItem('username');
    localStorage.removeItem('userRole');
    navigate('/login');
  };

  return (
    <header className="header">
      <div className="header-left">
        <button className="menu-toggle" aria-label="切换菜单">
          <i className="fas fa-bars"></i>
        </button>
      </div>

      <div className="header-right">
        <button
          className="header-button"
          onClick={toggleTheme}
          aria-label="主题切换"
          title={theme === 'dark' ? '切换到明亮模式' : '切换到暗黑模式'}
        >
          <i className={`fas ${theme === 'dark' ? 'fa-moon' : 'fa-sun'}`}></i>
        </button>

        <div className={`dropdown ${notificationsOpen ? 'open' : ''}`} ref={notificationsRef}>
          <button
            className="header-button"
            onClick={() => setNotificationsOpen(!notificationsOpen)}
            aria-label="通知"
          >
            <i className="fas fa-bell"></i>
            <span className="badge">{notifications.length}</span>
          </button>
          <div className="dropdown-menu notification-menu">
            {notifications.map((notif) => (
              <a key={notif.id} className="notification-item">
                <div className={`notification-icon ${notif.type}`}>
                  <i className={`fas ${notif.icon}`}></i>
                </div>
                <div className="notification-content">
                  <div className="notification-title">
                    {notif.title}
                    {notif.badge && <span className="notification-badge">{notif.badge}</span>}
                  </div>
                </div>
              </a>
            ))}
          </div>
        </div>

        <div className={`dropdown ${userMenuOpen ? 'open' : ''}`} ref={userMenuRef}>
          <button
            className="dropdown-trigger user-dropdown-trigger"
            onClick={() => setUserMenuOpen(!userMenuOpen)}
          >
            <img
              src="https://api.dicebear.com/7.x/avataaars/svg?seed=admin"
              alt="avatar"
              className="user-avatar"
            />
            <i className="fas fa-chevron-down dropdown-arrow"></i>
          </button>
          <div className="dropdown-menu">
            <Link to="/profile" className="dropdown-item">
              <i className="fas fa-user"></i>
              <span>个人设置</span>
            </Link>
            {/*<a className="dropdown-item">*/}
            {/*  <i className="fas fa-cog"></i>*/}
            {/*  <span>设置</span>*/}
            {/*</a>*/}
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
