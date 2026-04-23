/**
 * 视频资源库编辑页
 * 新增和编辑共用，通过 :id 参数判断
 * 管理员端和用户端共用
 */

import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import LibraryForm from '@/components/ResourceLibrary/LibraryForm';
import type { BaseLibrary } from '@/types/resourceLibrary';
import { LibraryType } from '@/types/resourceLibrary';
import { GetLibraryList } from '@/api/resourceLibrary';
import { isAdmin } from '@/utils/auth';
import { useToast } from '@/hooks/useToast';
import './Edit.scss';

export default function VideoLibraryEdit() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { show } = useToast();
  const isEditMode = !!id;
  const [libraryData, setLibraryData] = useState<BaseLibrary | undefined>(undefined);
  const [loading, setLoading] = useState(false);
  const fromParam = searchParams.get('from') || 'system';

  // 加载资源库详情（编辑模式）
  const loadLibraryDetails = useCallback(async () => {
    setLoading(true);
    try {
      const res = await GetLibraryList(
        { page: 1, pageSize: 1 },
        LibraryType.VIDEO,
        isAdmin()
      );

      if (res?.code === 200 && res?.result?.records) {
        const library = res.result.records.find(lib => lib.id === id);
        if (library) {
          setLibraryData(library);
        } else {
          show('未找到该资源库', { type: 'error' });
          navigate(`/resource-library/video?from=${fromParam}`);
        }
      }
    } catch (error) {
      console.error('加载资源库详情失败:', error);
      show('加载失败，请重试', { type: 'error' });
      navigate(`/resource-library/video?from=${fromParam}`);
    } finally {
      setLoading(false);
    }
  }, [id, fromParam, show, navigate]);

  useEffect(() => {
    if (isEditMode && id) {
      loadLibraryDetails();
    }
  }, [id, isEditMode, loadLibraryDetails]);

  if (loading) {
    return (
      <div className="loading-page">
        <i className="fas fa-spinner fa-spin"></i>
        <span>加载中...</span>
      </div>
    );
  }

  return (
    <div className="video-library-edit-page">
      <LibraryForm
        libraryType={LibraryType.VIDEO}
        initialData={libraryData}
        isAdmin={isAdmin()}
        returnPath={`/resource-library/video?from=${fromParam}`}
      />
    </div>
  );
}
