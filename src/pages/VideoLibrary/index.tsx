/**
 * 视频资源库列表页
 * 管理员端和用户端共用
 */

import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import LibraryList from '@/components/ResourceLibrary/LibraryList';
import type { BaseLibrary } from '@/types/resourceLibrary';
import { LibraryType } from '@/types/resourceLibrary';
import './index.scss';

export default function VideoLibraryList() {
  const navigate = useNavigate();
  const { '*': path } = useParams();
  const userRole = localStorage.getItem('userRole') || 'user';
  const isAdmin = userRole === '0' || userRole === 'admin' /* 管理员 */;
  const isUserPage = path?.startsWith('user/');

  // 处理管理视频
  const handleManage = (library: BaseLibrary) => {
    navigate(`/${isUserPage ? 'user/' : ''}video-library/manage/${library.id}`);
  };

  // 处理编辑
  const handleEdit = (library: BaseLibrary) => {
    // 系统资源库只有管理员可以编辑
    if (library.isSystem && !isAdmin) {
      return;
    }
    navigate(`/${isUserPage ? 'user/' : ''}video-library/edit/${library.id}`);
  };

  return (
    <div className="video-library-page">
      <LibraryList
        libraryType={LibraryType.VIDEO}
        isAdmin={isAdmin && !isUserPage}
        onManage={handleManage}
        onEdit={handleEdit}
      />
    </div>
  );
}
