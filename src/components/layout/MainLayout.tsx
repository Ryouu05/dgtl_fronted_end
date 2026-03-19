import { Outlet } from 'react-router-dom';
import Sidebar from '../sidebar/Sidebar';
import Header from './Header';
import './MainLayout.scss';

interface MainLayoutProps {
  children?: React.ReactNode;
}

export default function MainLayout({ children }: MainLayoutProps) {
  return (
    <div className="main-layout">
      <div className="layout-sidebar">
        <Sidebar />
      </div>
      <div className="layout-content">
        <Header />
        <div className="layout-scroll-container">
          <main className="layout-main">
            {children || <Outlet />}
          </main>
          <footer className="layout-footer">
            <div className="footer-content">
                <div className="logo">
                    <img
                        src="./public/logo.svg"
                        alt="avatar"
                        className="user-avatar"
                    />
                    <p className="footer-title"> 琥珀AI数字人服务平台</p>
                </div>
              <p className="footer-copyright">Copyright © 2026 - All rights reserved</p>
            </div>
          </footer>
        </div>
      </div>
    </div>
  );
}
