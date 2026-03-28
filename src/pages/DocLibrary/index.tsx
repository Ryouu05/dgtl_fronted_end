/**
 * 文档资源库列表页
 * 管理员端和用户端共用
 */

import { useNavigate, useParams } from 'react-router-dom';
import LibraryList from '@/components/ResourceLibrary/LibraryList';
import type { BaseLibrary } from '@/types/resourceLibrary';
import { LibraryType } from '@/types/resourceLibrary';
import './index.scss';

export default function DocLibraryList() {
  const navigate = useNavigate();
  const { '*': path } = useParams();
  const userRole = localStorage.getItem('userRole') || 'user';
  // 后端定义: 0=管理员, 1=普通用户
  const isAdmin = userRole === '0' || userRole === 'admin';
  const isUserPage = path?.startsWith('user/');

  // 处理管理文档
  const handleManage = (library: BaseLibrary) => {
    navigate(`/${isUserPage ? 'user/' : ''}doc-library/manage/${library.id}`);
  };

  // 处理编辑
  const handleEdit = (library: BaseLibrary) => {
    // 系统资源库只有管理员可以编辑
    if (library.isSystem && !isAdmin) {
      return;
    }
    navigate(`/${isUserPage ? 'user/' : ''}doc-library/edit/${library.id}`);
  };

  return (
    <div className="doc-library-page">
      <LibraryList
        libraryType={LibraryType.DOC}
        isAdmin={isAdmin && !isUserPage}
        onManage={handleManage}
        onEdit={handleEdit}
      />
    </div>
  );
}
