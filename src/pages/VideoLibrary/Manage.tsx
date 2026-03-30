/**
 * 视频资源库文件管理页
 * 管理员端和用户端共用
 */

import { useNavigate, useParams } from 'react-router-dom';
import FileManager from '@/components/ResourceLibrary/FileManager';
import type { BaseLibrary } from '@/types/resourceLibrary';
import { LibraryType } from '@/types/resourceLibrary';
import { GetLibraryList } from '@/api/resourceLibrary';
import { useToast } from '@/hooks/useToast';
import { useState, useEffect } from 'react';
import './Manage.scss';

export default function VideoLibraryManage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { show } = useToast();
  const userRole = localStorage.getItem('userRole') || 'user';
  const isAdmin = userRole === '0' || userRole === 'admin' /* 管理员 */;
  const [library, setLibrary] = useState<BaseLibrary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id) {
      loadLibraryInfo();
    }
  }, [id]);

  const loadLibraryInfo = async () => {
    setLoading(true);
    try {
      const res = await GetLibraryList(
        { page: 1, pageSize: 100 },
        LibraryType.VIDEO,
        isAdmin
      );

      if (res?.code === 200 && res?.result?.records) {
        const found = res.result.records.find(lib => lib.id === id);
        if (found) {
          setLibrary(found);
        } else {
          show('未找到该资源库', { type: 'error' });
          navigate('/resource-library/video');
        }
      }
    } catch (error) {
      console.error('加载资源库信息失败:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="loading-page">
        <i className="fas fa-spinner fa-spin"></i>
        <span>加载中...</span>
      </div>
    );
  }

  if (!library) {
    return (
      <div className="error-page">
        <i className="fas fa-exclamation-circle"></i>
        <span>资源库不存在</span>
      </div>
    );
  }

  return (
    <div className="video-library-manage-page">
      <FileManager
        libraryId={library.id}
        libraryName={library.name}
        libraryType={LibraryType.VIDEO}
        isAdmin={isAdmin}
      />
    </div>
  );
}
