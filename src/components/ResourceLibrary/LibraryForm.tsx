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
import { CreateLibrary, UpdateLibrary } from '@/api/resourceLibrary';
import { GetUserList } from '@/api/user';
import './LibraryForm.scss';

interface LibraryFormProps {
  libraryType: LibraryType;
  initialData?: BaseLibrary;
  isAdmin: boolean;
}

export default function LibraryForm({
  libraryType,
  initialData,
  isAdmin
}: LibraryFormProps) {
  const navigate = useNavigate();
  const isEditMode = !!initialData;

  const [formData, setFormData] = useState({
    name: initialData?.name || '',
    description: initialData?.description || ''
  });

  const [ownerType, setOwnerType] = useState<'system' | 'user'>(
    initialData?.isSystem ? 'system' : 'user'
  );
  const [userList, setUserList] = useState<any[]>([]);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [loading, setLoading] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);

  // 加载用户列表
  useEffect(() => {
    if (isAdmin) {
      loadUserList();
    }
  }, [isAdmin]);

  const loadUserList = async () => {
    try {
      const res = await GetUserList({ page: 1, pageSize: 1000 }) as any;
      if (res?.code === 200) {
        const records = res?.result?.records || res?.result?.list || [];
        setUserList(records);
      }
    } catch (error) {
      console.error('加载用户列表失败:', error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // 验证
    if (!formData.name.trim()) {
      alert('请输入资源库名称');
      return;
    }

    if (formData.name.length > 50) {
      alert('资源库名称不能超过50个字符');
      return;
    }

    if (ownerType === 'user' && !selectedUserId) {
      alert('请选择用户');
      return;
    }

    setLoading(true);
    try {
      if (isEditMode && initialData) {
        // 编辑模式
        await UpdateLibrary({
          id: initialData.id,
          name: formData.name,
          description: formData.description
        });
      } else {
        // 新增模式
        await CreateLibrary({
          name: formData.name,
          description: formData.description,
          isSystem: ownerType === 'system',
          userId: ownerType === 'user' ? selectedUserId : undefined
        });
      }

      // 返回列表页
      navigate(`/${libraryType}-library?t=${Date.now()}`);
    } catch (error: any) {
      console.error('保存失败:', error);
      alert(error.message || '保存失败');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    if (formData.name || formData.description) {
      setShowCancelModal(true);
    } else {
      navigate(`/${libraryType}-library`);
    }
  };

  const confirmCancel = () => {
    navigate(`/${libraryType}-library`);
  };

  return (
    <div className="library-form-page">
      <div className="form-header">
        <button className="back-btn" onClick={handleCancel}>
          <i className="fas fa-arrow-left"></i>
        </button>
        <h1 className="page-title">
          {isEditMode ? '编辑' : '添加'}{libraryType === LibraryType.VIDEO ? '视频' : '文档'}资源库
        </h1>
      </div>

      <form onSubmit={handleSubmit} className="library-form">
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

          {/* 管理员添加资源库时显示资源所有者选项 */}
          {isAdmin && !isEditMode && (
            <>
              <div className="form-group">
                <label className="form-label">资源所有者</label>
                <div className="radio-group" style={{ display: 'flex', gap: '20px' }}>
                  <label className="radio-item">
                    <input
                      type="radio"
                      name="ownerType"
                      value="system"
                      checked={ownerType === 'system'}
                      onChange={(e) => setOwnerType(e.target.value as 'system' | 'user')}
                    />
                    <span>公共资源</span>
                  </label>
                  <label className="radio-item">
                    <input
                      type="radio"
                      name="ownerType"
                      value="user"
                      checked={ownerType === 'user'}
                      onChange={(e) => setOwnerType(e.target.value as 'system' | 'user')}
                    />
                    <span>指定用户</span>
                  </label>
                </div>
              </div>

              {ownerType === 'user' && (
                <div className="form-group">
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
                        {user.name || user.code} ({user.phone || user.email || '无联系方式'})
                      </option>
                    ))}
                  </FormSelect>
                </div>
              )}
            </>
          )}

          {/* 编辑模式显示来源信息 */}
          {isEditMode && initialData && (
            <div className="form-group">
              <label className="form-label">来源</label>
              <div className="readonly-value">
                {initialData.isSystem ? (
                  <span className="system-badge">
                    <i className="fas fa-globe"></i> 系统资源库
                  </span>
                ) : (
                  <span className="user-badge">
                    <i className="fas fa-user"></i> 用户资源库
                    {initialData.userName && ` (${initialData.userName})`}
                  </span>
                )}
              </div>
            </div>
          )}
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
        variant="default"
        onCancel={() => setShowCancelModal(false)}
        onConfirm={confirmCancel}
      />
    </div>
  );
}
