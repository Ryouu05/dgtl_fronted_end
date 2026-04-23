/**
 * 资源库表单组件
 * 用于添加/编辑资源库的表单
 * 参考 src/pages/Voice/Add.tsx 的表单布局
 */

import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import FormSelect from '@/components/FormSelect';
import Confirm from '@/components/Confirm';
import type { BaseLibrary } from '@/types/resourceLibrary';
import { LibraryType } from '@/types/resourceLibrary';
import { useToast } from '@/hooks/useToast';
import {
  createResourceLibrary,
  updateResourceLibrary,
} from '@/services/resourceLibrary.service';
import { fetchUserSelectOptions } from '@/services/user.service';
import type { ResourceLibraryOwnerType } from '@/types/resourceLibrary.types';
import type { UserSelectOption } from '@/types/user.types';
import { getCurrentUserId } from '@/utils/resourcePermission';
import { extractErrorMessage } from '@/utils/error';
import './LibraryForm.scss';

interface LibraryFormProps {
  libraryType: LibraryType;
  initialData?: BaseLibrary;
  isAdmin: boolean;
  returnPath?: string;
  showTypeSelector?: boolean;
  onTypeChange?: (type: 'video' | 'doc') => void;
  defaultOwnerType?: ResourceLibraryOwnerType;
  defaultUserId?: string;
}

export default function LibraryForm({
  libraryType,
  initialData,
  isAdmin,
  returnPath,
  showTypeSelector = false,
  onTypeChange,
  defaultOwnerType,
  defaultUserId,
}: LibraryFormProps) {
  const navigate = useNavigate();
  const { show } = useToast();
  const isEditMode = !!initialData;

  const [formData, setFormData] = useState({
    name: initialData?.name || '',
    description: initialData?.description || ''
  });

  const [ownerType, setOwnerType] = useState<ResourceLibraryOwnerType>(
    initialData?.userId
      ? 'user'
      : defaultOwnerType || (isAdmin ? 'system' : 'user')
  );
  const [userList, setUserList] = useState<UserSelectOption[]>([]);
  const [selectedUserId, setSelectedUserId] = useState(
    initialData?.userId || defaultUserId || (isAdmin ? '' : getCurrentUserId())
  );
  const [loading, setLoading] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);

  // 加载用户列表
  useEffect(() => {
    if (isAdmin && !isEditMode) {
      loadUserList();
    }
  }, [isAdmin, isEditMode]);

  const loadUserList = async () => {
    try {
      const users = await fetchUserSelectOptions('', 1000);
      setUserList(users);
    } catch (error) {
      console.error('加载用户列表失败:', error);
    }
  };

  const resolveOwnerId = (): string | undefined => {
    if (isAdmin) {
      if (ownerType === 'system') {
        // 公共资源库返回空字符串，后端会识别为公共资源库
        return '';
      }

      const targetUserId = selectedUserId.trim();
      if (!targetUserId) {
        throw new Error('请选择用户');
      }

      return targetUserId;
    }

    const currentUserId = (selectedUserId || defaultUserId || getCurrentUserId()).trim();
    if (!currentUserId) {
      throw new Error('用户信息获取失败，请重新登录');
    }

    return currentUserId;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // 验证
    if (!formData.name.trim()) {
      show('请输入资源库名称', { type: 'error' });
      return;
    }

    if (formData.name.length > 50) {
      show('资源库名称不能超过50个字符', { type: 'error' });
      return;
    }

    if (isAdmin && ownerType === 'user' && !selectedUserId.trim()) {
      show('请选择用户', { type: 'error' });
      return;
    }

    setLoading(true);
    try {
      if (isEditMode && initialData) {
        // 编辑模式
        await updateResourceLibrary({
          id: initialData.id,
          name: formData.name,
          description: formData.description,
          type: libraryType
        });
        show('编辑成功', { type: 'success' });
      } else {
        const ownerId = resolveOwnerId();

        // 新增模式
        await createResourceLibrary({
          name: formData.name,
          description: formData.description,
          // 明确传递 userId 字段，空字符串表示公共资源库
          ...(ownerId !== undefined ? { userId: ownerId } : {}),
          type: libraryType
        });
        show('新增成功', { type: 'success' });
      }

      // 返回列表页
      const defaultPath = libraryType === LibraryType.VIDEO ? '/resource-library/video' : '/resource-library/doc';
      const listPath = returnPath || defaultPath;
      navigate(`${listPath}?t=${Date.now()}`);
    } catch (error) {
      console.error('保存失败:', error);
      show(extractErrorMessage(error, '保存失败'), { type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    const defaultPath = libraryType === LibraryType.VIDEO ? '/resource-library/video' : '/resource-library/doc';
    const listPath = returnPath || defaultPath;
    if (formData.name || formData.description) {
      setShowCancelModal(true);
    } else {
      navigate(listPath);
    }
  };

  const confirmCancel = () => {
    const defaultPath = libraryType === LibraryType.VIDEO ? '/resource-library/video' : '/resource-library/doc';
    const listPath = returnPath || defaultPath;
    navigate(listPath);
  };

  return (
    <div className="library-form-page">
      {/* 页面标题 */}
      <div className="page-header">
        <div className="header-left">
          <button className="back-btn" onClick={handleCancel}>
            <i className="fas fa-arrow-left"></i>
          </button>
          <h1 className="page-title">
            {isEditMode ? '编辑' : '新增'}{libraryType === LibraryType.VIDEO ? '视频' : '文档'}资源库
          </h1>
        </div>
      </div>

      {/* 表单内容 */}
      <form onSubmit={handleSubmit} className="library-form">
        {/* 资源库类型选择（仅从总览页新增时显示） */}
        {showTypeSelector && !isEditMode && (
          <div className="form-section">
            <div className="section-title">资源库类型</div>
            <div className="rl-type-wrapper">
              <button
                type="button"
                className={`type-option ${libraryType === LibraryType.VIDEO ? 'active' : ''}`}
                onClick={() => onTypeChange?.('video')}
              >
                <i className="fas fa-video"></i>
                <span>视频资源库</span>
              </button>
              <button
                type="button"
                className={`type-option ${libraryType === LibraryType.DOC ? 'active' : ''}`}
                onClick={() => onTypeChange?.('doc')}
              >
                <i className="fas fa-file-pdf"></i>
                <span>文档资源库</span>
              </button>
            </div>
          </div>
        )}

        {/* 资源所有者（仅管理员新增时可见） */}
        {isAdmin && !isEditMode && (
          <div className="form-section">
            <div className="section-title">资源所有者</div>
            <div className="owner-type-wrapper">
              <button
                type="button"
                className={`type-option ${ownerType === 'system' ? 'active' : ''}`}
                onClick={() => setOwnerType('system')}
              >
                <i className="fas fa-globe"></i>
                <span>公共资源</span>
              </button>
              <button
                type="button"
                className={`type-option ${ownerType === 'user' ? 'active' : ''}`}
                onClick={() => setOwnerType('user')}
              >
                <i className="fas fa-user"></i>
                <span>指定用户</span>
              </button>
            </div>

            {ownerType === 'user' && (
              <div className="form-group" style={{ marginTop: '16px' }}>
                <label className="form-label">
                  用户 <span className="required">*</span>
                </label>
                <FormSelect
                  value={selectedUserId}
                  onChange={(e) => setSelectedUserId(e.target.value)}
                >
                  <option value="">请选择用户</option>
                  {userList.map(user => (
                    <option key={user.id} value={user.id}>
                      {user.name || user.username} ({user.phone || user.email || '无联系方式'})
                    </option>
                  ))}
                </FormSelect>
              </div>
            )}
          </div>
        )}

        {/* 编辑模式显示来源信息 */}
        {isEditMode && initialData && (
          <div className="form-section">
            <div className="section-title">来源信息</div>
            <div className="form-group">
              <div className="readonly-value">
                {!initialData.userId ? (
                  <span className="system-badge">
                    <i className="fas fa-globe"></i> 公共资源库
                  </span>
                ) : (
                  <span className="user-badge">
                    <i className="fas fa-user"></i> 私有资源库
                    {initialData.userName && ` (${initialData.userName})`}
                  </span>
                )}
              </div>
            </div>
          </div>
        )}

        {/* 基本信息 */}
        <div className="form-section">
          <div className="section-title">基本信息</div>

          <div className="form-group">
            <label className="form-label">
              资源库名称 <span className="required">*</span>
            </label>
            <input
              type="text"
              className="form-input"
              placeholder={`请输入${libraryType === LibraryType.VIDEO ? '视频' : '文档'}资源库名称`}
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              maxLength={50}
            />
            <div className="char-count">
              {formData.name.length} / 50
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">描述</label>
            <textarea
              className="form-textarea"
              placeholder="请输入资源库描述（非必填）"
              rows={4}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            />
          </div>
        </div>

        {/* 操作按钮 */}
        <div className="form-actions">
          <button type="submit" className="btn-submit" disabled={loading}>
            {loading ? (
              <>
                <i className="fas fa-spinner fa-spin"></i>
                保存中...
              </>
            ) : (
              <>
                <i className="fas fa-check"></i>
                确定
              </>
            )}
          </button>
          <button type="button" className="btn-cancel" onClick={handleCancel}>
            取消
          </button>
        </div>
      </form>

      {/* 取消确认弹窗 */}
      <Confirm
        open={showCancelModal}
        title="确认取消"
        description="您有未保存的内容，确定要取消吗？"
        cancelText="继续编辑"
        confirmText="确认取消"
        variant="danger"
        onCancel={() => setShowCancelModal(false)}
        onConfirm={confirmCancel}
      />
    </div>
  );
}
