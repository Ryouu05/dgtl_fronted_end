/**
 * 视频资源库列表页
 * 管理员端和用户端共用
 */

import { useNavigate, useParams, useSearchParams, Link } from 'react-router-dom';
import { useCallback, useMemo } from 'react';
import LibraryList from '@/components/ResourceLibrary/LibraryList';
import type { BaseLibrary } from '@/types/resourceLibrary';
import { LibraryType, LibrarySource } from '@/types/resourceLibrary';
import { isAdmin } from '@/utils/auth';
import './index.scss';

export default function VideoLibraryList() {
  const navigate = useNavigate();
  const { '*': path } = useParams();
  const [searchParams] = useSearchParams();
  const fromParam = searchParams.get('from') || 'system';

  const isUserPage = path?.startsWith('user/');

  // 根据from参数确定初始tab
  const initialTab = useMemo((): LibrarySource => {
    if (fromParam === 'mine' || fromParam === 'user') {
      return LibrarySource.USER;
    }
    if (fromParam === 'system' || fromParam === 'sys') {
      return LibrarySource.SYSTEM;
    }
    // 根据角色决定默认tab
    return isAdmin() ? LibrarySource.SYSTEM : LibrarySource.USER;
  }, [fromParam]);

  // 根据角色确定页面标题和副标题
  const pageTitle = useMemo(() => isAdmin() ? '视频资源库管理' : '我的视频资源库', []);
  const pageSubtitle = useMemo(() =>
    isAdmin()
      ? '管理系统和用户创建的视频资源库'
      : '管理我的视频资源库'
  , []);

  // 处理管理视频
  const handleManage = useCallback((library: BaseLibrary) => {
    // 根据资源库类型和当前页面决定正确的 fromParam
    const isSystemLibrary = !library.userId;
    const manageFromParam = isSystemLibrary ? 'system' : (isUserPage ? 'user' : fromParam);
    navigate(`/${isUserPage ? 'user/' : ''}resource-library/video/manage/${library.id}?from=${manageFromParam}`);
  }, [navigate, isUserPage, fromParam]);

  // 处理编辑
  const handleEdit = useCallback((library: BaseLibrary) => {
    // 系统资源库只有管理员可以编辑
    const isSystemLibrary = !library.userId;
    if (isSystemLibrary && !isAdmin()) {
      return;
    }
    // 根据资源库类型和当前页面决定正确的 fromParam
    const editFromParam = isSystemLibrary ? 'system' : (isUserPage ? 'user' : fromParam);
    navigate(`/${isUserPage ? 'user/' : ''}resource-library/video/edit/${library.id}?from=${editFromParam}`);
  }, [navigate, isUserPage, fromParam]);

  return (
    <div className="video-library-page">
      {/* 页面标题 */}
      <div className="page-header">
        <div className="header-left">
          <Link to={`/resource-library?from=${fromParam}`} className="back-link">
            <i className="fas fa-arrow-left"></i>
            <span>返回</span>
          </Link>
          <div className="header-title-group">
            <h1 className="page-title">{pageTitle}</h1>
            <p className="page-subtitle">{pageSubtitle}</p>
          </div>
        </div>
        <Link to={`/resource-library/add?type=video&from=${fromParam}`} className="btn-primary">
          <i className="fas fa-plus"></i> 新增资源库
        </Link>
      </div>

      <LibraryList
        libraryType={LibraryType.VIDEO}
        isAdmin={isAdmin() && !isUserPage}
        onManage={handleManage}
        onEdit={handleEdit}
        initialTab={initialTab}
      />
    </div>
  );
}
