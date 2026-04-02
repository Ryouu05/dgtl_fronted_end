import { Outlet, useLocation } from 'react-router-dom';
import { useEffect, useRef, useCallback } from 'react';
import Sidebar from '../sidebar/Sidebar';
import Header from './Header';
import { checkAndRefreshToken } from '@/utils/tokenManager';
import './MainLayout.scss';

interface MainLayoutProps {
  children?: React.ReactNode;
}

export default function MainLayout({ children }: MainLayoutProps) {
  const { pathname } = useLocation();
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const tokenCheckIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Token检查函数
  const checkToken = useCallback(async () => {
    try {
      await checkAndRefreshToken();
    } catch (error) {
      console.error('Token检查失败:', error);
    }
  }, []);

  // 初始化Token检查
  useEffect(() => {
    // 页面加载时立即检查一次
    checkToken();

    // 每5分钟检查一次Token状态
    tokenCheckIntervalRef.current = setInterval(() => {
      checkToken();
    }, 5 * 60 * 1000);

    // 清理定时器
    return () => {
      if (tokenCheckIntervalRef.current) {
        clearInterval(tokenCheckIntervalRef.current);
      }
    };
  }, [checkToken]);

  // 页面切换时滚动到顶部
  useEffect(() => {
    scrollContainerRef.current?.scrollTo({
      top: 0,
      left: 0,
      behavior: 'auto'
    });
  }, [pathname]);

  return (
    <div className="main-layout">
      <div className="layout-sidebar">
        <Sidebar />
      </div>
      <div className="layout-content">
        <Header />
        <div className="layout-scroll-container" ref={scrollContainerRef}>
          <main className="layout-main">
            {children || <Outlet />}
          </main>
          <footer className="layout-footer">
            <div className="footer-content">
                <div className="logo">
                    <img
                        src="./logo.svg"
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
