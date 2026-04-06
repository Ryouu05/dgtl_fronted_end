/**
 * 资源库统一新增页面
 * 合并视频资源库和文档资源库的新增功能
 * - 从总览页进入 (/resource-library/add)：显示类型选择器
 * - 从子列表页进入 (/resource-library/add?type=video)：不显示类型选择器，直接预选类型
 * - 从总览页进入时可携带 from=system|mine，用于默认资源归属
 */

import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import LibraryForm from '@/components/ResourceLibrary/LibraryForm';
import { LibraryType } from '@/types/resourceLibrary';
import type { ResourceLibraryOwnerType } from '@/types/resourceLibrary.types';
import { isAdmin } from '@/utils/auth';
import { getCurrentUserId } from '@/utils/resourcePermission';
import './Add.scss';

type ResourceType = 'video' | 'doc';

export default function ResourceLibraryAdd() {
  const [searchParams] = useSearchParams();
  const typeParam = searchParams.get('type') as ResourceType | null;
  const fromParam = searchParams.get('from') || '';
  const isAdminUser = isAdmin();

  // 有 type 参数说明从子列表页进入，不显示类型选择器
  const showTypeSelector = !typeParam;

  const [selectedType, setSelectedType] = useState<ResourceType>(
    typeParam || 'video'
  );

  const libraryType = selectedType === 'video'
    ? LibraryType.VIDEO
    : LibraryType.DOC;
  const defaultOwnerType: ResourceLibraryOwnerType =
    !isAdminUser || fromParam === 'mine' ? 'user' : 'system';
  const defaultUserId = isAdminUser ? undefined : getCurrentUserId();

  // 确定返回路径：从子列表页进入时返回对应的子列表页，否则返回总览页
  const getReturnPath = () => {
    if (fromParam === 'video') return '/resource-library/video';
    if (fromParam === 'doc') return '/resource-library/doc';
    return '/resource-library';
  };

  return (
    <div className="resource-library-add-page">
      <LibraryForm
        libraryType={libraryType}
        isAdmin={isAdminUser}
        returnPath={getReturnPath()}
        showTypeSelector={showTypeSelector}
        onTypeChange={(type: ResourceType) => setSelectedType(type)}
        defaultOwnerType={defaultOwnerType}
        defaultUserId={defaultUserId}
      />
    </div>
  );
}
