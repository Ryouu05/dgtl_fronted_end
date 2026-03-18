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
              <p className="footer-title">💎 琥珀AI数字人系统</p>
              <p className="footer-copyright">Copyright © 2026 - All rights reserved</p>
            </div>
          </footer>
        </div>
      </div>
    </div>
  );
}
