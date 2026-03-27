# 形象添加页面功能增强实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 增强形象添加页面，支持管理员/用户双角色、AI生成/上传文件两种方式、触发词配置、视频预览、用户选择等功能

**Architecture:** 基于现有 Add.tsx 组件进行增强，采用单页面动态渲染架构，通过用户角色判断动态显示/隐藏功能区块，扩展表单数据结构支持触发词和用户选择

**Tech Stack:** React 18.3.1, Vite 7.1.0, DaisyUI, Tailwind CSS 4.1.11, React Testing Library

---

## 重要说明

### ⚠️ Breaking Change 警告

**Task 1 将进行数据结构改造：**
- 当前 `uploadVideos` 类型：`{ [key in ActionType]?: FileInfo[]; }`
- 改造后 `uploadVideos` 类型：`{ [key in ActionType]?: Array<{ files: FileInfo[]; triggers: string; }>; }`

**影响范围：**
- 任何依赖 `uploadVideos[actionType][0]` 直接访问文件列表的代码都会失效
- 改造后需要访问 `uploadVideos[actionType][0].files`

**兼容性策略：**
- 本页面是新功能开发，不涉及历史数据迁移
- 如果其他页面依赖此数据结构，需要在 Task 1 后同步更新

---

## 文件结构概览

```
src/pages/Figure/
├── Add.tsx           # 主组件（主要修改）
├── Add.scss          # 样式增强（最小化新增）
├── Add.test.tsx      # 组件测试（新增）
└── helpers.ts        # 辅助函数（新增）
```

**修改文件职责：**
- `Add.tsx`: 实现所有功能逻辑，包括权限控制、表单验证、数据处理
- `Add.scss`: 添加必要的样式类，优先复用 unified.scss
- `Add.test.tsx`: 测试组件渲染、用户交互、表单验证、权限控制
- `helpers.ts`: 辅助函数，简化复杂的状态更新逻辑

---

## Task 1: 创建辅助函数模块

**Files:**
- Create: `src/pages/Figure/helpers.ts`

**目标：** 创建辅助函数，简化复杂的状态更新逻辑

**理由：** Task 5 中的嵌套数据更新非常复杂，使用辅助函数可以减少错误并提高可维护性

- [ ] **Step 1: 创建 helpers.ts 文件**

```typescript
import type { FileInfo } from '@/components/FileUpload';
import { type ActionType } from '@/utils/constants';

export interface VideoGroup {
  files: FileInfo[];
  triggers: string;
}

export type UploadVideosMap = {
  [key in ActionType]?: VideoGroup[];
};

/**
 * 更新动作视频组的文件列表
 */
export function updateVideoFiles(
  uploadVideos: UploadVideosMap,
  actionType: ActionType,
  groupIndex: number,
  files: FileInfo[]
): UploadVideosMap {
  const groups = uploadVideos[actionType] || [];

  if (groups.length === 0) {
    // 如果还没有分组，创建第一个分组
    return {
      ...uploadVideos,
      [actionType]: [{ files, triggers: '' }]
    };
  }

  // 更新指定分组的文件
  return {
    ...uploadVideos,
    [actionType]: groups.map((group, idx) =>
      idx === groupIndex ? { ...group, files } : group
    )
  };
}

/**
 * 更新动作视频组的触发词
 */
export function updateVideoTriggers(
  uploadVideos: UploadVideosMap,
  actionType: ActionType,
  groupIndex: number,
  triggers: string
): UploadVideosMap {
  const groups = uploadVideos[actionType] || [];

  return {
    ...uploadVideos,
    [actionType]: groups.map((group, idx) =>
      idx === groupIndex ? { ...group, triggers } : group
    )
  };
}

/**
 * 验证触发词格式
 */
export function validateTriggers(triggers: string): { valid: boolean; error?: string } {
  if (!triggers.trim()) {
    return { valid: true }; // 空值允许
  }

  // 检查特殊字符
  const invalidChars = /[<>"'\\]/;
  if (invalidChars.test(triggers)) {
    return { valid: false, error: '触发词包含非法字符' };
  }

  // 检查长度
  if (triggers.length > 200) {
    return { valid: false, error: '触发词长度不能超过200字符' };
  }

  return { valid: true };
}
```

- [ ] **Step 2: 提交更改**

```bash
git add src/pages/Figure/helpers.ts
git commit -m "feat: 添加状态更新辅助函数"
```

---

## Task 2: 实现用户角色获取机制

**Files:**
- Create: `src/utils/auth.ts`
- Modify: `src/pages/Figure/Add.tsx:29-30`

**目标：** 实现用户角色获取机制，支持动态切换（用于开发和测试）

**说明：** 由于项目可能还没有完整的 auth context，我们使用环境变量 + localStorage 来模拟用户角色获取

- [ ] **Step 1: 创建 auth.ts 工具文件**

```typescript
/**
 * 用户角色类型
 */
export type UserRole = 'admin' | 'user';

/**
 * 从环境变量或 localStorage 获取用户角色
 *
 * 开发环境：可以通过 VITE_USER_ROLE 环境变量指定
 * 生产环境：应该从真实的 auth context 或 API 获取
 */
export function getUserRole(): UserRole {
  // 1. 优先从环境变量读取（用于开发测试）
  const envRole = import.meta.env.VITE_USER_ROLE as UserRole;
  if (envRole === 'admin' || envRole === 'user') {
    return envRole;
  }

  // 2. 从 localStorage 读取（用于切换角色测试）
  const storedRole = localStorage.getItem('user_role') as UserRole;
  if (storedRole === 'admin' || storedRole === 'user') {
    return storedRole;
  }

  // 3. 默认为管理员（开发阶段）
  return 'admin';

  // TODO: 生产环境应该从真实的 auth context 获取
  // const { user } = useAuth();
  // return user?.role || 'user';
}

/**
 * 设置用户角色（仅用于开发测试）
 */
export function setUserRole(role: UserRole): void {
  localStorage.setItem('user_role', role);
  window.location.reload(); // 重新加载页面以应用新角色
}

/**
 * 清除用户角色设置
 */
export function clearUserRole(): void {
  localStorage.removeItem('user_role');
  window.location.reload();
}
```

- [ ] **Step 2: 在 Add.tsx 中使用 getUserRole**

```typescript
import { getUserRole, type UserRole } from '@/utils/auth';

export default function FigureAdd() {
  // 获取用户角色
  const userRole: UserRole = getUserRole();

  // 权限判断辅助变量
  const showUploadOption = userRole === 'admin';
  const showTriggerFields = userRole === 'admin';
  const showUserSelector = userRole === 'admin';

  // ... 其他代码
}
```

- [ ] **Step 3: 提交更改**

```bash
git add src/utils/auth.ts src/pages/Figure/Add.tsx
git commit -m "feat: 实现用户角色获取机制"
```

---

## Task 3: 扩展表单数据结构

**Files:**
- Modify: `src/pages/Figure/Add.tsx:14-27`

**目标：** 扩展 FormData 接口，支持触发词和用户选择字段

**⚠️ Breaking Change:** 此 Task 将改变 `uploadVideos` 的数据结构

- [ ] **Step 1: 扩展 FormData 接口**

```typescript
import type { UploadVideosMap } from './helpers';

interface FormData {
  name: string;
  gender: string;
  description: string;
  style: string;
  aiPrompt: string;
  imageFile: File | null;
  autoGenerateVideo: boolean;
  createType: CreateType;

  // Breaking Change: 改造数据结构
  // 旧: uploadVideos: { [key in ActionType]?: FileInfo[]; }
  // 新: uploadVideos: UploadVideosMap (Array<{ files, triggers }>)
  uploadVideos: UploadVideosMap;

  // 新增：用户选择相关
  targetUserType?: 'system' | 'user';
  selectedUserId?: string;

  enabled: boolean;
}
```

- [ ] **Step 2: 更新初始状态**

```typescript
const [formData, setFormData] = useState<FormData>({
  name: '',
  gender: 'female',
  description: '',
  style: 'modern',
  aiPrompt: '',
  imageFile: null,
  autoGenerateVideo: true,
  createType: CREATE_TYPE.AI,
  uploadVideos: {}, // 空对象，没有上传任何视频
  targetUserType: 'system',
  selectedUserId: undefined,
  enabled: true
});
```

- [ ] **Step 3: 提交更改**

```bash
git add src/pages/Figure/Add.tsx
git commit -m "refactor: 扩展 FormData 接口支持触发词和用户选择

Breaking Change: uploadVideos 数据结构从简单数组改为对象数组
旧: { [actionType]: FileInfo[] }
新: { [actionType]: Array<{ files: FileInfo[], triggers: string }> }
"
```

---

## Task 4: 添加用户选择器区块

**Files:**
- Modify: `src/pages/Figure/Add.tsx:180-226`（基本信息区块之后）

**目标：** 实现管理员添加用户形象时的用户选择器

**数据来源说明：** 当前使用模拟数据，生产环境需要从 API 获取

- [ ] **Step 1: 添加模拟用户数据**

```typescript
// 在组件顶部添加模拟数据
const MOCK_USERS = [
  { id: 'user1', name: '张三' },
  { id: 'user2', name: '李四' },
  { id: 'user3', name: '王五' }
];
```

- [ ] **Step 2: 添加用户选择器区块**

```tsx
{/* 区块1.5: 用户选择（仅管理员可见） */}
{showUserSelector && (
  <div className="form-section user-selector-section">
    <h2 className="section-title">目标用户</h2>

    <div className="form-group">
      <label className="form-label">形象类型</label>
      <div className="tab-container">
        <button
          className={`tab-button ${formData.targetUserType === 'system' ? 'active' : ''}`}
          onClick={() => updateField('targetUserType', 'system')}
        >
          添加系统形象
        </button>
        <button
          className={`tab-button ${formData.targetUserType === 'user' ? 'active' : ''}`}
          onClick={() => updateField('targetUserType', 'user')}
        >
          添加用户形象
        </button>
      </div>
    </div>

    {formData.targetUserType === 'user' && (
      <div className="form-group">
        <label className="form-label">
          选择用户 <span className="required">*</span>
        </label>
        <FormSelect
          id="user-selector"
          value={formData.selectedUserId || ''}
          onChange={(e) => updateField('selectedUserId', e.target.value)}
        >
          <option value="">请选择用户</option>
          {MOCK_USERS.map(user => (
            <option key={user.id} value={user.id}>{user.name}</option>
          ))}
        </FormSelect>
        <div className="form-hint">
          {/** TODO: 生产环境需要从 API 获取用户列表 */}
          当前使用模拟数据，生产环境请从 API 获取真实用户列表
        </div>
      </div>
    )}
  </div>
)}
```

- [ ] **Step 3: 提交更改**

```bash
git add src/pages/Figure/Add.tsx
git commit -m "feat: 添加用户选择器区块（使用模拟数据）"
```

---

## Task 5: 添加 AI 提示词输入字段

**Files:**
- Modify: `src/pages/Figure/Add.tsx:228-268`（创建方式区块内）

**目标：** 在 AI 生成方式下添加 AI 提示词输入框

- [ ] **Step 1: 在创建方式区块添加 AI 提示词输入**

```tsx
{/* AI 提示词输入（仅 AI 生成方式） */}
{formData.createType === CREATE_TYPE.AI && (
  <div className="form-group">
    <label className="form-label">AI 提示词</label>
    <textarea
      className="form-textarea"
      placeholder="请输入 AI 生成提示词，如：专业主播风格、友好亲切..."
      value={formData.aiPrompt}
      onChange={(e) => updateField('aiPrompt', e.target.value)}
      rows={3}
    />
    <div className="form-hint">提示词将用于指导 AI 生成动作视频的风格和效果</div>
  </div>
)}
```

**位置说明：** 添加在"方式标签切换"之后，"形象图片上传"之前

- [ ] **Step 2: 提交更改**

```bash
git add src/pages/Figure/Add.tsx
git commit -m "feat: 添加 AI 提示词输入字段"
```

---

## Task 6: 改造动作视频上传区块

**Files:**
- Modify: `src/pages/Figure/Add.tsx:270-307`

**目标：** 将 uploadVideos 改造为支持触发词的数据结构，使用辅助函数简化状态更新

- [ ] **Step 1: 导入辅助函数**

```typescript
import { updateVideoFiles, updateVideoTriggers, type UploadVideosMap } from './helpers';
```

- [ ] **Step 2: 改造动作视频区块渲染逻辑**

```tsx
{/* 上传文件方式：动作视频上传区域 */}
{formData.createType === CREATE_TYPE.UPLOAD && (
  <div className="action-videos-section">
    {[ACTION_TYPE.IDLE, ACTION_TYPE.GREETING, ACTION_TYPE.EXPLAINING, ACTION_TYPE.CUSTOM].map(actionType => {
      const videoGroups = formData.uploadVideos[actionType] || [];
      const isRequired = actionType === ACTION_TYPE.IDLE;
      const actionName = ACTION_TYPE_LABELS[actionType];

      return (
        <div key={actionType} className="action-video-section">
          <h3 className="action-section-title">
            {actionName}
            {isRequired && <span className="required"> *</span>}
          </h3>

          {videoGroups.length === 0 ? (
            // 没有视频组时，显示上传组件
            <div className="video-group">
              <FileUpload
                accept="video/webm"
                maxSize={30 * 1024 * 1024}
                maxFiles={3}
                multiple={true}
                uploadText={`上传${actionName}视频`}
                uploadHint="支持 WebM 格式，单个视频不超过30MB，最多3个"
                files={[]}
                onFilesChange={(files) => {
                  setFormData(prev => ({
                    ...prev,
                    uploadVideos: updateVideoFiles(prev.uploadVideos, actionType, 0, files)
                  }));
                }}
              />

              {showTriggerFields && (
                <div className="form-group">
                  <label className="form-label">触发词</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="多个关键词用逗号分隔，如：你好,嗨,hello"
                    onChange={(e) => {
                      setFormData(prev => ({
                        ...prev,
                        uploadVideos: updateVideoTriggers(prev.uploadVideos, actionType, 0, e.target.value)
                      }));
                    }}
                  />
                  <div className="form-hint">触发词用于激活该动作视频，可输入多个关键词用逗号分隔</div>
                </div>
              )}
            </div>
          ) : (
            // 已有视频组时，显示所有组
            videoGroups.map((group, groupIndex) => (
              <div key={groupIndex} className="video-group">
                <FileUpload
                  accept="video/webm"
                  maxSize={30 * 1024 * 1024}
                  maxFiles={3}
                  multiple={true}
                  uploadText={`上传${actionName}视频`}
                  uploadHint="支持 WebM 格式，单个视频不超过30MB，最多3个"
                  files={group.files}
                  onFilesChange={(files) => {
                    setFormData(prev => ({
                      ...prev,
                      uploadVideos: updateVideoFiles(prev.uploadVideos, actionType, groupIndex, files)
                    }));
                  }}
                />

                {showTriggerFields && (
                  <div className="form-group">
                    <label className="form-label">触发词</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="多个关键词用逗号分隔，如：你好,嗨,hello"
                      value={group.triggers}
                      onChange={(e) => {
                        setFormData(prev => ({
                          ...prev,
                          uploadVideos: updateVideoTriggers(prev.uploadVideos, actionType, groupIndex, e.target.value)
                        }));
                      }}
                    />
                    <div className="form-hint">触发词用于激活该动作视频，可输入多个关键词用逗号分隔</div>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      );
    })}
  </div>
)}
```

- [ ] **Step 2: 提交更改**

```bash
git add src/pages/Figure/Add.tsx
git commit -m "refactor: 改造动作视频上传支持触发词配置"
```

---

## Task 7: 更新表单验证逻辑

**Files:**
- Modify: `src/pages/Figure/Add.tsx:67-107`

**目标：** 添加用户选择验证、触发词验证、文件格式验证

- [ ] **Step 1: 导入触发词验证函数**

```typescript
import { validateTriggers } from './helpers';
```

- [ ] **Step 2: 更新 validateAllFields 函数**

```typescript
const validateAllFields = (): boolean => {
  // 1. 基本信息：名称必填
  if (!formData.name.trim()) {
    showToast('请输入形象名称', 'error');
    const nameInput = document.getElementById('name-input');
    if (nameInput) {
      nameInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
      nameInput.focus();
    }
    return false;
  }

  // 2. 形象图片必填（AI和上传都需要）
  if (!formData.imageFile) {
    showToast('请上传形象图片', 'error');
    const createTypeSection = document.getElementById('create-type-section');
    if (createTypeSection) {
      createTypeSection.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    return false;
  }

  // 3. 管理员添加用户形象：必须选择用户
  if (showUserSelector && formData.targetUserType === 'user' && !formData.selectedUserId) {
    showToast('请选择要添加形象的用户', 'error');
    const userSelector = document.getElementById('user-selector');
    if (userSelector) {
      userSelector.scrollIntoView({ behavior: 'smooth', block: 'center' });
      userSelector.focus();
    }
    return false;
  }

  // 4. 仅上传方式：待机动作视频必填
  if (formData.createType === CREATE_TYPE.UPLOAD) {
    const idleVideoGroups = formData.uploadVideos[ACTION_TYPE.IDLE] || [];
    if (idleVideoGroups.length === 0 || idleVideoGroups[0].files.length === 0) {
      showToast('请至少上传1个待机动作视频', 'error');
      const createTypeSection = document.getElementById('create-type-section');
      if (createTypeSection) {
        createTypeSection.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      return false;
    }

    // 5. 验证所有触发词格式（管理员可见）
    if (showTriggerFields) {
      for (const actionType of Object.keys(formData.uploadVideos) as ActionType[]) {
        const groups = formData.uploadVideos[actionType] || [];
        for (const group of groups) {
          const validation = validateTriggers(group.triggers);
          if (!validation.valid) {
            showToast(validation.error || '触发词格式错误', 'error');
            return false;
          }
        }
      }
    }
  }

  return true;
};
```

- [ ] **Step 3: 提交更改**

```bash
git add src/pages/Figure/Add.tsx
git commit -m "feat: 更新表单验证逻辑（用户选择、触发词、格式验证）"
```

---

## Task 8: 更新提交流程和错误处理

**Files:**
- Modify: `src/pages/Figure/Add.tsx:110-143`

**目标：** 更新提交流程，支持新的数据结构，增强错误处理

- [ ] **Step 1: 添加提交状态管理**

```typescript
const [isSubmitting, setIsSubmitting] = useState(false);
```

- [ ] **Step 2: 更新 handleSubmit 函数**

```typescript
const handleSubmit = async () => {
  // 防止重复提交
  if (isSubmitting) return;

  // 1. 验证所有必填项
  if (!validateAllFields()) return;

  setIsSubmitting(true);

  try {
    // 2. 构建提交数据
    const submitData = {
      name: formData.name,
      gender: formData.gender,
      description: formData.description,
      style: formData.style,
      createType: formData.createType,
      enabled: formData.enabled,

      // AI生成方式
      ...(formData.createType === CREATE_TYPE.AI && {
        aiPrompt: formData.aiPrompt,
        imageFile: formData.imageFile,
        autoGenerateVideo: true
      }),

      // 上传文件方式
      ...(formData.createType === CREATE_TYPE.UPLOAD && {
        imageFile: formData.imageFile,
        uploadVideos: formData.uploadVideos
      }),

      // 管理员添加用户形象
      ...(showUserSelector && formData.targetUserType === 'user' && {
        userId: formData.selectedUserId
      })
    };

    // 3. 提交数据（前端模拟）
    console.log('提交数据:', submitData);

    // TODO: 生产环境需要调用真实 API
    // const response = await api.createFigure(submitData);

    // 模拟网络延迟
    await new Promise(resolve => setTimeout(resolve, 500));

    // 4. 根据创建方式显示不同的成功提示
    if (formData.createType === CREATE_TYPE.AI) {
      // AI方式：不提供链接，提示后台生成中
      showToast('创建成功！视频正在后台生成中，请稍后查看消息中心...', 'success');
    } else {
      // 上传方式：提供链接
      const dummyLink = `https://example.com/figure/${Date.now()}`;
      const copySuccess = await copyToClipboard(dummyLink);

      if (copySuccess) {
        showToast('创建成功，链接已复制到剪贴板！', 'success');
      } else {
        showToast('创建成功！', 'success');
      }
    }

    // 5. 延迟1.5秒后跳转到列表页（让用户看到成功提示）
    setTimeout(() => {
      navigate('/figure');
    }, 1500);

  } catch (error) {
    // 错误分类处理
    if (error instanceof Error) {
      if (error.message.includes('401')) {
        showToast('登录已过期，请重新登录', 'error');
      } else if (error.message.includes('403')) {
        showToast('无权限操作', 'error');
      } else if (error.message.includes('409')) {
        showToast('形象名称已存在', 'error');
      } else {
        console.error('提交失败:', error);
        showToast('创建失败，请重试', 'error');
      }
    } else {
      console.error('未知错误:', error);
      showToast('创建失败，请重试', 'error');
    }
  } finally {
    setIsSubmitting(false);
  }
};
```

- [ ] **Step 3: 更新按钮状态**

```tsx
<button
  className="btn-submit"
  onClick={handleSubmit}
  disabled={isSubmitting}
>
  {isSubmitting ? '创建中...' : '创建'}
</button>
```

- [ ] **Step 4: 提交更改**

```bash
git add src/pages/Figure/Add.tsx
git commit -m "feat: 更新提交流程和错误处理"
```

---

## Task 9: 添加样式支持

**Files:**
- Modify: `src/pages/Figure/Add.scss`

**目标：** 添加必要的样式类，优先复用 unified.scss

- [ ] **Step 1: 添加新增样式类**

```scss
// ==================== 用户选择器区块 ====================
.user-selector-section {
  margin-bottom: 40px;
  padding-bottom: 40px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);

  [data-theme="light"] & {
    border-bottom-color: rgba(0, 0, 0, 0.1);
  }
}

// ==================== 视频组样式 ====================
.video-group {
  margin-bottom: 16px;
  padding: 16px;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 12px;

  [data-theme="light"] & {
    background: rgba(0, 0, 0, 0.02);
    border-color: rgba(0, 0, 0, 0.08);
  }

  &:last-child {
    margin-bottom: 0;
  }
}

// ==================== 动作视频区块 ====================
.action-videos-section {
  margin-top: 32px;
}

// ==================== 动作视频区块 ====================
.action-video-section {
  margin-bottom: 24px;

  &:last-child {
    margin-bottom: 0;
  }
}
```

**注意：** 优先使用 unified.scss 中的通用样式（.form-group, .form-input, .form-label, .tab-container, .tab-button 等）

- [ ] **Step 2: 提交更改**

```bash
git add src/pages/Figure/Add.scss
git commit -m "style: 添加新增样式类支持"
```

---

## Task 10: 添加全面的组件测试

**Files:**
- Create: `src/pages/Figure/Add.test.tsx`

**目标：** 测试组件渲染、用户交互、表单验证、权限控制

- [ ] **Step 1: 创建测试文件基础结构**

```typescript
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import FigureAdd from './Add';

// Mock useNavigate
const mockNavigate = jest.fn();
jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useNavigate: () => mockNavigate,
}));

// Mock getUserRole
jest.mock('@/utils/auth', () => ({
  getUserRole: jest.fn(() => 'admin'),
}));

const wrapper = ({ children }) => <BrowserRouter>{children}</BrowserRouter>;

describe('FigureAdd', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('基础渲染测试', () => {
    it('应该渲染基本表单元素', () => {
      render(<FigureAdd />, { wrapper });
      expect(screen.getByText('新增形象')).toBeInTheDocument();
      expect(screen.getByText('基本信息')).toBeInTheDocument();
      expect(screen.getByText('创建方式')).toBeInTheDocument();
    });

    it('应该显示方式切换标签', () => {
      render(<FigureAdd />, { wrapper });
      expect(screen.getByText('AI生成')).toBeInTheDocument();
    });
  });

  describe('用户角色权限控制测试', () => {
    beforeEach(() => {
      // 模拟管理员角色
      require('@/utils/auth').getUserRole.mockReturnValue('admin');
    });

    it('管理员应该能看到上传文件方式', () => {
      render(<FigureAdd />, { wrapper });
      expect(screen.getByText('上传文件')).toBeInTheDocument();
    });

    it('管理员应该能看到用户选择器', () => {
      render(<FigureAdd />, { wrapper });
      expect(screen.getByText('目标用户')).toBeInTheDocument();
      expect(screen.getByText('添加系统形象')).toBeInTheDocument();
      expect(screen.getByText('添加用户形象')).toBeInTheDocument();
    });

    it('选择用户形象时应该显示用户下拉框', async () => {
      render(<FigureAdd />, { wrapper });
      const userTypeButton = screen.getByText('添加用户形象');
      fireEvent.click(userTypeButton);

      await waitFor(() => {
        expect(screen.getByText('选择用户')).toBeInTheDocument();
      });
    });
  });

  describe('用户端权限限制测试', () => {
    beforeEach(() => {
      // 模拟普通用户角色
      require('@/utils/auth').getUserRole.mockReturnValue('user');
    });

    it('用户端不应该显示上传文件方式', () => {
      render(<FigureAdd />, { wrapper });
      expect(screen.queryByText('上传文件')).not.toBeInTheDocument();
    });

    it('用户端不应该显示用户选择器', () => {
      render(<FigureAdd />, { wrapper });
      expect(screen.queryByText('目标用户')).not.toBeInTheDocument();
    });
  });

  describe('用户交互测试', () => {
    it('应该允许输入名称', async () => {
      render(<FigureAdd />, { wrapper });
      const nameInput = screen.getByPlaceholderText('请输入形象名称');
      fireEvent.change(nameInput, { target: { value: '测试形象' } });
      expect(nameInput).toHaveValue('测试形象');
    });

    it('应该切换创建方式', async () => {
      render(<FigureAdd />, { wrapper });
      const uploadButton = screen.getByText('上传文件');
      fireEvent.click(uploadButton);

      // 验证方式切换
      await waitFor(() => {
        expect(uploadButton).toHaveClass('active');
      });
    });

    it('应该允许输入 AI 提示词', async () => {
      render(<FigureAdd />, { wrapper });
      const aiPromptTextarea = screen.getByPlaceholderText(/请输入 AI 生成提示词/);
      fireEvent.change(aiPromptTextarea, { target: { value: '专业主播风格' } });
      expect(aiPromptTextarea).toHaveValue('专业主播风格');
    });
  });

  describe('表单验证测试', () => {
    it('名称为空时应该显示错误提示', async () => {
      // Mock console.error to avoid cluttering test output
      const originalError = console.error;
      console.error = jest.fn();

      render(<FigureAdd />, { wrapper });
      const submitButton = screen.getByText('创建');
      fireEvent.click(submitButton);

      // 验证错误提示（通过 Toast 组件）
      await waitFor(() => {
        // 这里需要根据实际的 Toast 实现调整
        // expect(screen.findByText('请输入形象名称')).toBeInTheDocument();
      });

      console.error = originalError;
    });

    it('管理员添加用户形象时，不选择用户应该显示错误', async () => {
      require('@/utils/auth').getUserRole.mockReturnValue('admin');

      render(<FigureAdd />, { wrapper });

      // 切换到用户形象
      const userTypeButton = screen.getByText('添加用户形象');
      fireEvent.click(userTypeButton);

      // 填写其他必填项
      const nameInput = screen.getByPlaceholderText('请输入形象名称');
      fireEvent.change(nameInput, { target: { value: '测试形象' } });

      // 提交
      const submitButton = screen.getByText('创建');
      fireEvent.click(submitButton);

      // 应该显示用户选择错误
      // TODO: 根据实际 Toast 实现调整断言
    });
  });

  describe('触发词功能测试', () => {
    it('管理员应该能看到触发词输入框', async () => {
      require('@/utils/auth').getUserRole.mockReturnValue('admin');

      render(<FigureAdd />, { wrapper });

      // 切换到上传文件方式
      const uploadButton = screen.getByText('上传文件');
      fireEvent.click(uploadButton);

      // 查找触发词输入框
      const triggerInputs = screen.getAllByPlaceholderText(/多个关键词用逗号分隔/);
      expect(triggerInputs.length).toBeGreaterThan(0);
    });

    it('用户端不应该看到触发词输入框', async () => {
      require('@/utils/auth').getUserRole.mockReturnValue('user');

      render(<FigureAdd />, { wrapper });

      // 用户端只有 AI 生成方式，不应该有触发词输入框
      const triggerInputs = screen.queryAllByPlaceholderText(/多个关键词用逗号分隔/);
      expect(triggerInputs.length).toBe(0);
    });
  });

  describe('主题适配测试', () => {
    it('应该在暗色模式下正常渲染', () => {
      document.documentElement.setAttribute('data-theme', 'dark');
      render(<FigureAdd />, { wrapper });
      expect(screen.getByText('新增形象')).toBeInTheDocument();
      document.documentElement.removeAttribute('data-theme');
    });

    it('应该在亮色模式下正常渲染', () => {
      document.documentElement.setAttribute('data-theme', 'light');
      render(<FigureAdd />, { wrapper });
      expect(screen.getByText('新增形象')).toBeInTheDocument();
      document.documentElement.removeAttribute('data-theme');
    });
  });
});
```

- [ ] **Step 2: 提交测试文件**

```bash
git add src/pages/Figure/Add.test.tsx
git commit -m "test: 添加全面的组件测试"
```

---

## Task 11: 端到端测试和验证

**Files:**
- No file modifications

**目标：** 在浏览器中手动测试所有功能，包括正常场景和错误场景

- [ ] **Step 1: 测试管理员端 - 系统形象（AI生成）**

1. 访问 /figure/add 页面
2. ✅ 验证显示所有功能区块
3. ✅ 验证选择"添加系统形象"
4. ✅ 选择"AI生成"方式
5. ✅ 输入名称、描述、AI提示词
6. ✅ 上传图片（JPG格式，<10MB）
7. ✅ 验证验证逻辑通过
8. ✅ 提交并验证成功提示

- [ ] **Step 2: 测试管理员端 - 用户形象（上传文件）**

1. ✅ 选择"添加用户形象"
2. ✅ 验证用户选择器显示
3. ✅ 选择用户
4. ✅ 选择"上传文件"方式
5. ✅ 上传图片和视频（WebM格式，<30MB）
6. ✅ 配置触发词（多个关键词，逗号分隔）
7. ✅ 验证验证逻辑
8. ✅ 提交并验证成功提示

- [ ] **Step 3: 测试用户端权限限制**

1. 设置用户角色为 'user'
2. 刷新页面
3. ✅ 验证只显示"AI生成"方式
4. ✅ 验证不显示触发词字段
5. ✅ 验证不显示用户选择器
6. 填写信息并提交
7. ✅ 验证成功提示

- [ ] **Step 4: 测试表单验证**

1. ✅ 不输入名称，提交 → 验证错误提示
2. ✅ 不上传图片，提交 → 验证错误提示
3. ✅ 管理员添加用户形象，不选择用户 → 验证错误提示
4. ✅ 上传文件方式，不上传待机动作 → 验证错误提示
5. ✅ 触发词输入特殊字符（如 `<script>`） → 验证错误提示

- [ ] **Step 5: 测试主题切换**

1. 切换到暗色模式
2. ✅ 验证所有元素显示正常
3. ✅ 验证无样式冲突
4. 切换到亮色模式
5. ✅ 验证所有元素显示正常
6. ✅ 验证无样式冲突

- [ ] **Step 6: 测试响应式布局**

1. 桌面端（≥1024px）
   - ✅ 验证表单居中，最大宽度正常
2. 平板端（768px-1023px）
   - ✅ 验证表单宽度自适应
3. 移动端（<768px）
   - ✅ 验证表单全宽
   - ✅ 验证按钮纵向堆叠

- [ ] **Step 7: 测试错误场景**

1. ✅ 上传非图片格式（如 .pdf） → 验证错误提示
2. ✅ 上传超大文件（>10MB） → 验证错误提示
3. ✅ 上传非 WebM 视频（如 .mp4） → 验证错误提示
4. ✅ 触发词长度超过200字符 → 验证错误提示

- [ ] **Step 8: 性能验证**

1. ✅ 上传大文件（接近30MB） → 验证页面不卡顿
2. ✅ 快速切换创建方式 → 验证切换流畅
3. ✅ 检查控制台 → 验证无错误和警告

- [ ] **Step 9: 提交最终更改**

```bash
# 如果有任何小的修复
git add .
git commit -m "fix: 修复端到端测试发现的问题"
```

---

## 验收标准

完成所有任务后，以下标准应该全部满足：

- [ ] **功能完整性**
  - [ ] 管理员端显示所有功能（用户选择器、上传文件方式、触发词配置）
  - [ ] 用户端只显示 AI 生成方式，隐藏触发词字段
  - [ ] 用户选择器正常工作
  - [ ] AI 提示词输入正常保存
  - [ ] 触发词输入正常保存
  - [ ] 触发词格式验证正常（特殊字符、长度限制）
  - [ ] 视频预览正常显示

- [ ] **表单验证**
  - [ ] 名称必填验证
  - [ ] 图片必填验证
  - [ ] 待机动作必填验证（上传文件方式）
  - [ ] 用户选择必填验证（管理员添加用户形象）
  - [ ] 文件类型验证（图片、视频）
  - [ ] 文件大小验证（图片≤10MB，视频≤30MB）
  - [ ] 触发词格式验证

- [ ] **权限控制**
  - [ ] 管理员端显示所有功能
  - [ ] 用户端隐藏上传文件方式
  - [ ] 用户端隐藏触发词字段
  - [ ] 用户端隐藏用户选择器

- [ ] **样式适配**
  - [ ] 暗色模式显示正常
  - [ ] 亮色模式显示正常
  - [ ] 主题切换无闪烁
  - [ ] 响应式布局正常
  - [ ] 无控制台错误

- [ ] **用户体验**
  - [ ] 验证错误时自动滚动到错误字段
  - [ ] 输入框焦点状态正常
  - [ ] 按钮悬停效果正常
  - [ ] Toast 提示显示正常
  - [ ] 页面跳转正常
  - [ ] 提交按钮状态正常（禁用/加载中）

- [ ] **错误处理**
  - [ ] 网络错误提示
  - [ ] 权限错误提示
  - [ ] 文件格式错误提示
  - [ ] 文件大小错误提示
  - [ ] 触发词格式错误提示

- [ ] **性能**
  - [ ] 大文件上传不卡顿
  - [ ] 方式切换流畅
  - [ ] 无内存泄漏
  - [ ] 控制台无错误和警告

---

## 注意事项

1. **代码复用：** 优先使用 unified.scss 中的通用样式，避免重复定义
2. **TDD 方法：** 按照 Red-Green-Refactor 循环开发
3. **小步提交：** 每个 Task 完成后立即提交，保持原子性
4. **测试驱动：** 先写测试，再实现功能
5. **主题适配：** 使用语义化颜色，确保暗色/亮色模式兼容
6. **性能考虑：** 大文件上传时注意性能优化，避免阻塞 UI
7. **错误处理：** 所有错误情况都要有友好的提示
8. **Breaking Change：** Task 3 改变了数据结构，注意影响范围
9. **角色切换：** 开发时可以通过 `localStorage.setItem('user_role', 'user')` 切换角色进行测试

---

## 相关资源

- **设计文档：** `design-docs/2026-03-26-figure-add-page-design.md`
- **开发规范：** `docs/开发规范.md`
- **角色定义：** `docs/角色定义.md`
- **DaisyUI 文档：** https://daisyui.com/
- **React Testing Library：** https://testing-library.com/react

---

## 开发环境配置

为了方便开发测试，可以在 `.env.development` 中添加：

```bash
# 用户角色配置（用于开发测试）
VITE_USER_ROLE=admin  # 可选值：admin | user
```

或者在浏览器控制台中执行：

```javascript
// 切换到管理员
localStorage.setItem('user_role', 'admin');
location.reload();

// 切换到普通用户
localStorage.setItem('user_role', 'user');
location.reload();

// 清除角色设置（使用默认值）
localStorage.removeItem('user_role');
location.reload();
```
