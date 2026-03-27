# 形象添加页面设计文档

**项目名称：** 数字人管理系统 - 形象管理模块
**文档日期：** 2026-03-26
**设计人员：** 幽浮喵（AI 前端工程师）
**文档状态：** 待审核

---

## 1. 需求概述

### 1.1 业务背景

形象添加页面是数字人管理系统的核心功能之一，支持管理员和用户通过不同方式创建数字人形象：
- **AI生成方式**：上传形象图片 → 系统后台生成4种动作视频 → 消息中心通知用户
- **上传文件方式**：手动上传形象图片和动作视频 → 配置触发词 → 立即可用

### 1.2 用户角色

| 角色 | AI生成方式 | 上传文件方式 | 用户选择器 | 触发词配置 |
|------|-----------|-------------|-----------|-----------|
| 管理员-系统形象 | ✅ | ✅ | ❌ | ✅ |
| 管理员-用户形象 | ✅ | ✅ | ✅ | ✅ |
| 普通用户 | ✅ | ❌ | ❌ | ❌ |

### 1.3 核心功能

1. **基本信息配置**：名称、性别、描述、风格
2. **角色权限控制**：根据登录用户角色动态显示功能
3. **创建方式切换**：AI生成 / 上传文件两种方式
4. **AI生成配置**：AI提示词输入、形象图片上传
5. **动作视频上传**：4种动作类型，待机动作必填，每种最多3个视频
6. **触发词配置**：每个视频配置触发词，逗号分隔多关键词
7. **用户选择器**：管理员添加用户形象时选择目标用户
8. **表单验证**：必填项、文件类型、文件大小、格式限制
9. **视频预览**：上传后显示视频缩略图和播放功能

---

## 2. 架构设计

### 2.1 整体架构

采用**单页面动态渲染**架构：

```
Figure/Add.tsx (主页面组件)
├── 基本信息区块
│   ├── 名称输入（必填，20字限制）
│   ├── 性别选择（保留字段）
│   ├── 描述输入（非必填，100字限制）
│   └── 风格选择（保留字段）
├── 用户选择区块（仅管理员可见）
│   ├── 形象类型切换（系统/用户）
│   └── 用户下拉选择器
├── 创建方式区块
│   ├── 方式切换标签（AI生成/上传文件）
│   ├── AI提示词输入（仅AI生成方式）
│   ├── 形象图片上传（必填）
│   └── 动作视频上传区（仅上传文件方式）
│       └── 每个动作视频卡片
│           ├── 文件上传（WebM格式，≤30MB，最多3个）
│           ├── 视频预览播放器
│           └── 触发词输入框（管理员可见）
└── 状态设置
    └── 创建后立即启用复选框
```

### 2.2 技术栈

- **框架：** React 18.3.1 + Vite 7.1.0
- **路由：** React Router DOM 6.26.2
- **UI框架：** DaisyUI + Tailwind CSS 4.1.11
- **状态管理：** React useState
- **主题支持：** data-theme 属性（dark/light）

### 2.3 复用资源

**已有组件：**
- ✅ `FileUpload` - 文件上传组件
- ✅ `FormSelect` - 下拉选择组件
- ✅ `Toast` - 提示消息组件

**已有样式（unified.scss）：**
- ✅ `.tab-container` / `.tab-button` - 方式切换标签
- ✅ `.form-input` / `.form-textarea` - 表单输入
- ✅ `.form-label` - 表单标签
- ✅ `.btn-submit` / `.btn-cancel` - 操作按钮
- ✅ `.page-header` / `.page-title` - 页面头部

---

## 3. 数据结构设计

### 3.1 表单数据结构

```typescript
interface FormData {
  // 基本信息
  name: string;                          // 形象名称（必填）
  gender: string;                        // 性别（保留字段）
  description: string;                   // 描述（非必填）
  style: string;                         // 风格（保留字段）

  // AI生成相关
  aiPrompt: string;                      // AI提示词
  imageFile: File | null;                // 形象图片（必填）
  autoGenerateVideo: boolean;            // 自动生成视频

  // 上传文件相关
  uploadVideos: {
    [key in ActionType]?: Array<{        // 按动作类型分组
      files: FileInfo[];                 // 视频文件列表
      triggers: string;                  // 逗号分隔的触发词
    }>;
  };

  // 通用
  createType: CreateType;                // 创建方式（ai/upload）
  targetUserType?: 'system' | 'user';    // 管理员选择：系统/用户形象
  selectedUserId?: string;               // 管理员选择的用户ID
  enabled: boolean;                      // 创建后立即启用
}

// 类型定义
type CreateType = 'ai' | 'upload';
type ActionType = 'idle' | 'greeting' | 'explaining' | 'custom';

interface FileInfo {
  name: string;
  size: number;
  file: File;
}
```

### 3.2 数据流向

```
用户输入
  ↓
更新 formData 状态
  ↓
触发 UI 重新渲染
  ↓
点击"创建"按钮
  ↓
validateAllFields() 验证
  ↓
构建 submitData
  ↓
提交（前端模拟/后端API）
  ↓
显示成功提示
  ↓
跳转到列表页（1.5秒延迟）
```

---

## 4. 组件设计

### 4.1 主组件结构（Add.tsx）

```typescript
export default function FigureAdd() {
  // 状态管理
  const [formData, setFormData] = useState<FormData>({...});
  const [toast, setToast] = useState({...});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // 用户角色（假设从 context/store 获取）
  const userRole = useUserRole(); // 'admin' | 'user'

  // 工具函数
  const updateField = (field: keyof FormData, value: any) => {...};
  const showToast = (message: string, type: 'success' | 'error' | 'info') => {...};

  // 验证函数
  const validateAllFields = (): boolean => {...};

  // 提交处理
  const handleSubmit = async () => {...};

  // 渲染
  return (
    <div className="figure-add-page">
      <Toast {...toast} />
      <PageHeader />
      <form className="form-container">
        <BasicInfoSection />
        {userRole === 'admin' && <UserSelectorSection />}
        <CreateTypeSection />
        <StatusSection />
        <FormActions />
      </form>
    </div>
  );
}
```

### 4.2 用户选择器组件

**功能描述：**
- 仅管理员可见
- 切换"添加系统形象"和"添加用户形象"
- 选择用户形象时显示用户下拉选择器

**实现要点：**
```tsx
<div className="form-section user-selector-section">
  <h2 className="section-title">目标用户</h2>

  <div className="form-group">
    <label className="form-label">形象类型</label>
    <div className="tab-container">
      <button
        className={`tab-button ${targetUserType === 'system' ? 'active' : ''}`}
        onClick={() => updateField('targetUserType', 'system')}
      >
        添加系统形象
      </button>
      <button
        className={`tab-button ${targetUserType === 'user' ? 'active' : ''}`}
        onClick={() => updateField('targetUserType', 'user')}
      >
        添加用户形象
      </button>
    </div>
  </div>

  {targetUserType === 'user' && (
    <div className="form-group">
      <label className="form-label required">选择用户</label>
      <FormSelect
        value={selectedUserId}
        onChange={(e) => updateField('selectedUserId', e.target.value)}
      >
        <option value="">请选择用户</option>
        {users.map(user => (
          <option key={user.id} value={user.id}>{user.name}</option>
        ))}
      </FormSelect>
    </div>
  )}
</div>
```

### 4.3 创建方式区块组件

**功能描述：**
- AI生成 / 上传文件 两种方式切换
- 用户端只显示 AI生成方式

**AI生成方式：**
```tsx
{createType === CREATE_TYPE.AI && (
  <>
    {/* AI提示词输入 */}
    <div className="form-group">
      <label className="form-label">AI提示词</label>
      <textarea
        className="form-textarea"
        placeholder="请输入AI生成提示词，如：专业主播风格、友好亲切..."
        value={formData.aiPrompt}
        onChange={(e) => updateField('aiPrompt', e.target.value)}
        rows={3}
      />
      <div className="form-hint">提示词将用于指导AI生成动作视频的风格和效果</div>
    </div>

    {/* 形象图片上传 */}
    <FileUpload
      accept="image/jpeg,image/jpg,image/png"
      maxSize={10 * 1024 * 1024}
      maxImageCount={1}
      showImagePreview={true}
      uploadText="拖拽图片到此处或点击上传"
      uploadHint="支持 JPG、JPEG、PNG 格式，推荐9:16竖屏尺寸，绿幕背景，不超过10MB"
    />
  </>
)}
```

**上传文件方式：**
```tsx
{createType === CREATE_TYPE.UPLOAD && (
  <>
    {/* 形象图片上传 */}
    <FileUpload {...imageUploadProps} />

    {/* 动作视频上传区 */}
    <ActionVideosSection
      videos={formData.uploadVideos}
      onChange={handleVideosChange}
      showTriggers={userRole === 'admin'}
    />
  </>
)}
```

### 4.4 动作视频区块组件

**功能描述：**
- 4种动作类型：待机、打招呼、讲解、特定动作
- 待机动作必填，其他可选
- 每种动作最多上传3个视频
- 每个视频配置触发词（仅管理员可见）

**数据结构：**
```typescript
<ActionVideosSection>
  {[
    ACTION_TYPE.IDLE,       // 待机动作（必填）
    ACTION_TYPE.GREETING,   // 打招呼动作
    ACTION_TYPE.EXPLAINING, // 讲解动作
    ACTION_TYPE.CUSTOM      // 特定动作
  ].map(actionType => {
    const videos = formData.uploadVideos[actionType] || [];
    const isRequired = actionType === ACTION_TYPE.IDLE;
    const actionName = ACTION_TYPE_LABELS[actionType];

    return (
      <div key={actionType} className="action-video-card">
        <h3 className="action-section-title">
          {actionName}
          {isRequired && <span className="required"> *</span>}
        </h3>

        {videos.map((videoGroup, groupIndex) => (
          <div key={groupIndex} className="video-group">
            {/* WebM视频上传 */}
            <FileUpload
              accept="video/webm"
              maxSize={30 * 1024 * 1024}
              maxFiles={3}
              multiple={true}
              uploadText={`上传${actionName}视频`}
              uploadHint="支持 WebM 格式，单个视频不超过30MB，最多3个"
              files={videoGroup.files}
              onFilesChange={(files) =>
                handleVideoChange(actionType, groupIndex, files)
              }
            />

            {/* 视频预览 */}
            {videoGroup.files.length > 0 && (
              <VideoPreview files={videoGroup.files} />
            )}

            {/* 触发词输入框（仅管理员可见） */}
            {userRole === 'admin' && (
              <div className="form-group">
                <label className="form-label">触发词</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="多个关键词用逗号分隔，如：你好,嗨,hello"
                  value={videoGroup.triggers}
                  onChange={(e) =>
                    handleTriggerChange(actionType, groupIndex, e.target.value)
                  }
                />
                <div className="form-hint">
                  触发词用于激活该动作视频，可输入多个关键词用逗号分隔
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    );
  })}
</ActionVideosSection>
```

---

## 5. 表单验证设计

### 5.1 验证策略

**分层验证：**
1. **基本信息验证**：名称必填
2. **文件验证**：形象图片必填
3. **方式特定验证**：
   - AI生成：无额外验证
   - 上传文件：待机动作必填
4. **用户选择验证**：管理员添加用户形象时必须选择用户

### 5.2 验证函数实现

```typescript
const validateAllFields = (): boolean => {
  // 1. 基本信息验证
  if (!formData.name.trim()) {
    showToast('请输入形象名称', 'error');
    const nameInput = document.getElementById('name-input');
    if (nameInput) {
      nameInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
      nameInput.focus();
    }
    return false;
  }

  // 2. 形象图片必填
  if (!formData.imageFile) {
    showToast('请上传形象图片', 'error');
    const createTypeSection = document.getElementById('create-type-section');
    if (createTypeSection) {
      createTypeSection.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    return false;
  }

  // 3. 上传文件方式：待机动作必填
  if (formData.createType === CREATE_TYPE.UPLOAD) {
    const idleVideos = formData.uploadVideos[ACTION_TYPE.IDLE] || [];
    if (idleVideos.length === 0 || idleVideos[0].files.length === 0) {
      showToast('请至少上传1个待机动作视频', 'error');
      const createTypeSection = document.getElementById('create-type-section');
      if (createTypeSection) {
        createTypeSection.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      return false;
    }
  }

  // 4. 管理员添加用户形象：必须选择用户
  if (userRole === 'admin' && formData.targetUserType === 'user' && !formData.selectedUserId) {
    showToast('请选择要添加形象的用户', 'error');
    const userSelector = document.getElementById('user-selector');
    if (userSelector) {
      userSelector.scrollIntoView({ behavior: 'smooth', block: 'center' });
      userSelector.focus();
    }
    return false;
  }

  return true;
};
```

### 5.3 文件验证规则

| 文件类型 | 支持格式 | 大小限制 | 数量限制 |
|---------|---------|---------|---------|
| 形象图片 | JPG、JPEG、PNG | ≤10MB | 1个 |
| 动作视频 | WebM | ≤30MB/个 | 每动作最多3个 |

---

## 6. 权限控制设计

### 6.1 角色判断逻辑

```typescript
// 假设从 context 或 store 获取当前用户角色
const userRole = useUserRole(); // 'admin' | 'user'

// 权限判断
const showUploadOption = userRole === 'admin';           // 是否显示上传文件方式
const showTriggerFields = userRole === 'admin';           // 是否显示触发词字段
const showUserSelector = userRole === 'admin';            // 是否显示用户选择器
const canEditAllFields = userRole === 'admin';            // 是否可编辑所有字段
```

### 6.2 功能可见性矩阵

| 功能模块 | 管理员-系统形象 | 管理员-用户形象 | 普通用户 |
|---------|---------------|---------------|---------|
| 基本信息区块 | ✅ | ✅ | ✅ |
| 用户选择器 | ❌ | ✅ | ❌ |
| AI生成方式 | ✅ | ✅ | ✅ |
| 上传文件方式 | ✅ | ✅ | ❌ |
| AI提示词输入 | ✅ | ✅ | ✅ |
| 动作视频上传 | ✅ | ✅ | ❌ |
| 触发词配置 | ✅ | ✅ | ❌ |
| 视频预览 | ✅ | ✅ | ✅ |

---

## 7. 样式设计

### 7.1 样式优先级

1. **DaisyUI 组件类**（80%）- 优先使用
2. **unified.scss 通用类**（15%）- 次选复用
3. **Tailwind CSS 工具类**（4%）- 补充调整
4. **自定义 SCSS**（1%）- 最后选择

### 7.2 主题适配

**主题切换：**
```tsx
<div className="figure-add-page" data-theme={theme}>
  {/* 页面内容 */}
</div>
```

**语义化颜色使用：**
```scss
// ✅ 推荐（语义化）
color: oklch(var(--bc));
background: oklch(var(--b1));
border-color: oklch(var(--bc) / 0.2);

// ❌ 避免（硬编码）
color: #ffffff;
background: #1C2739;
```

**强调色保持不变：**
```scss
border-color: #605DFF;  // 强调色在暗色/亮色模式下保持一致
```

### 7.3 响应式设计

**断点策略：**
- 桌面端（≥1024px）：表单最大宽度800px，居中显示
- 平板端（768px-1023px）：表单宽度自适应
- 移动端（<768px）：表单全宽，按钮纵向堆叠

**实现示例：**
```tsx
<div className="form-container max-w-2xl mx-auto px-4">
  {/* 表单内容 */}
</div>

<div className="flex flex-col md:flex-row gap-4">
  <button className="btn btn-primary flex-1">创建</button>
  <button className="btn btn-ghost flex-1">取消</button>
</div>
```

### 7.4 交互状态

**输入框焦点状态：**
```scss
.form-input:hover,
.form-input:focus {
  border-color: #605DFF;
  background: rgba(255, 255, 255, 0.08); // 暗色模式
  background: rgba(0, 0, 0, 0.04);       // 亮色模式
}
```

**按钮悬停效果：**
```scss
.btn-submit:hover {
  background: #5048e8;
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(96, 93, 255, 0.3);
}
```

---

## 8. 错误处理设计

### 8.1 文件上传错误处理

**（1）文件类型验证**
```typescript
const validateFileType = (file: File): boolean => {
  const accept = "image/jpeg,image/jpg,image/png,video/webm";
  // 验证逻辑...
};

if (!validateFileType(file)) {
  showToast(`"${file.name}" 文件类型不支持`, 'error');
  return;
}
```

**（2）文件大小验证**
```typescript
const validateFileSize = (file: File, maxSize: number): boolean => {
  return file.size <= maxSize;
};

if (!validateFileSize(file, 10 * 1024 * 1024)) {
  showToast('图片大小不能超过10MB', 'error');
  return;
}
```

**（3）文件数量限制**
```typescript
if (videos.length >= 3) {
  showToast('每种动作最多上传3个视频', 'error');
  return;
}
```

### 8.2 提交流程错误处理

```typescript
const handleSubmit = async () => {
  if (!validateAllFields()) return;

  setIsSubmitting(true);
  try {
    // 构建提交数据
    const submitData = { ...formData };

    // 模拟 API 调用
    // const response = await api.createFigure(submitData);
    console.log('提交数据:', submitData);

    // 根据创建方式显示不同提示
    if (formData.createType === CREATE_TYPE.AI) {
      showToast('创建成功！视频正在后台生成中，请稍后查看消息中心...', 'success');
    } else {
      showToast('创建成功！', 'success');
    }

    setTimeout(() => {
      navigate('/figure');
    }, 1500);

  } catch (error) {
    // 错误分类处理
    if (error.response?.status === 401) {
      showToast('登录已过期，请重新登录', 'error');
    } else if (error.response?.status === 403) {
      showToast('无权限操作', 'error');
    } else if (error.response?.status === 409) {
      showToast('形象名称已存在', 'error');
    } else {
      console.error('提交失败:', error);
      showToast('创建失败，请重试', 'error');
    }
  } finally {
    setIsSubmitting(false);
  }
};
```

### 8.3 用户体验优化

**（1）输入防抖**
```typescript
const [triggerInput, setTriggerInput] = useState('');
const [debouncedTrigger, setDebouncedTrigger] = useState('');

useEffect(() => {
  const timer = setTimeout(() => {
    setDebouncedTrigger(triggerInput);
  }, 300);

  return () => clearTimeout(timer);
}, [triggerInput]);
```

**（2）提交按钮状态**
```tsx
<button
  className="btn-submit"
  onClick={handleSubmit}
  disabled={isSubmitting}
>
  {isSubmitting ? '创建中...' : '创建'}
</button>
```

**（3）自动滚动定位**
```typescript
const scrollToSection = (sectionId: string) => {
  const element = document.getElementById(sectionId);
  if (element) {
    element.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
};

const focusInput = (inputId: string) => {
  const input = document.getElementById(inputId);
  if (input) {
    input.focus();
    scrollToSection(inputId);
  }
};
```

---

## 9. 测试策略

### 9.1 功能测试用例

**测试用例1：管理员 - 系统形象（AI生成）**
```
前置条件：以管理员身份登录
测试步骤：
  1. 访问 /figure/add 页面
  2. 选择"添加系统形象"
  3. 选择"AI生成"方式
  4. 输入名称、描述、AI提示词
  5. 上传形象图片
  6. 点击"创建"

预期结果：
  ✅ 验证通过
  ✅ 显示"创建成功！视频正在后台生成中..."
  ✅ 跳转到列表页
```

**测试用例2：管理员 - 用户形象（上传文件）**
```
前置条件：以管理员身份登录
测试步骤：
  1. 访问 /figure/add 页面
  2. 选择"添加用户形象"
  3. 选择目标用户
  4. 选择"上传文件"方式
  5. 上传形象图片和动作视频
  6. 配置触发词
  7. 点击"创建"

预期结果：
  ✅ 验证通过
  ✅ 显示"创建成功！"
  ✅ 跳转到列表页
```

**测试用例3：用户 - AI生成**
```
前置条件：以普通用户身份登录
测试步骤：
  1. 访问 /figure/add 页面
  2. 验证只显示"AI生成"方式
  3. 验证不显示触发词字段
  4. 填写信息并提交

预期结果：
  ✅ 只显示AI生成方式
  ✅ 无触发词字段
  ✅ 提交成功
```

### 9.2 验证测试

**必填字段验证：**
- 名称为空 → "请输入形象名称"
- 形象图片未上传 → "请上传形象图片"
- 待机动作未上传 → "请至少上传1个待机动作视频"
- 未选择用户 → "请选择要添加形象的用户"

**文件格式验证：**
- 上传非图片格式 → "文件类型不支持"
- 上传非WebM视频 → "请上传 WebM 格式的视频"
- 超大文件 → "文件大小超过限制"

**边界值测试：**
- 名称21个字符 → 限制在20字符
- 上传4个视频 → "每种动作最多上传3个视频"
- 触发词特殊字符 → "触发词包含非法字符"

### 9.3 权限测试

```
测试用例1：用户端隐藏上传文件方式
  操作：以用户身份访问 /figure/add
  预期：只显示"AI生成"标签

测试用例2：用户端隐藏触发词字段
  操作：以用户身份访问 /figure/add
  预期：不显示触发词输入框

测试用例3：管理员端显示所有功能
  操作：以管理员身份访问 /figure/add
  预期：显示所有功能区块
```

### 9.4 主题兼容性测试

```
测试用例1：暗色模式
  操作：设置 data-theme="dark"
  预期：所有文字清晰，对比度足够，无颜色冲突

测试用例2：亮色模式
  操作：设置 data-theme="light"
  预期：所有文字清晰，对比度足够，无颜色冲突

测试用例3：主题切换
  操作：在页面使用过程中切换主题
  预期：所有元素立即响应，无样式闪烁
```

### 9.5 响应式测试

```
桌面端（≥1024px）：表单居中，最大宽度800px
平板端（768px-1023px）：表单宽度自适应
移动端（<768px）：表单全宽，按钮纵向堆叠
```

### 9.6 自检清单

开发完成后验证：
- [ ] 管理员端所有功能正常
- [ ] 用户端功能限制生效
- [ ] 所有必填字段验证正常
- [ ] 文件类型和大小验证正常
- [ ] 暗色/亮色主题无样式问题
- [ ] 响应式布局在各设备正常
- [ ] 视频预览功能正常
- [ ] 触发词输入和保存正常
- [ ] 用户选择器功能正常
- [ ] 提交流程无错误
- [ ] Toast 提示显示正常
- [ ] 页面跳转正常

---

## 10. 实施计划

### 10.1 实施步骤

1. **数据结构改造**
   - 扩展 `FormData` 接口
   - 添加触发词和用户选择字段

2. **权限控制实现**
   - 添加用户角色判断逻辑
   - 实现动态显示/隐藏功能

3. **用户选择器开发**
   - 创建用户选择器组件
   - 集成到主表单

4. **AI提示词字段**
   - 添加AI提示词输入框
   - 根据创建方式动态显示

5. **动作视频区块改造**
   - 修改数据结构支持触发词
   - 添加视频预览功能
   - 实现触发词输入和保存

6. **表单验证增强**
   - 添加用户选择验证
   - 完善文件格式验证

7. **样式优化**
   - 复用 unified.scss 样式
   - 适配暗色/亮色主题
   - 优化响应式布局

8. **测试验证**
   - 功能测试
   - 权限测试
   - 主题兼容性测试
   - 响应式测试

### 10.2 风险评估

| 风险点 | 影响 | 缓解措施 |
|-------|------|---------|
| 数据结构变更导致兼容性问题 | 中 | 保持向后兼容，使用可选字段 |
| 角色权限判断逻辑复杂 | 中 | 封装权限判断函数，统一管理 |
| 视频预览性能问题 | 低 | 使用懒加载，限制预览数量 |
| 主题切换样式冲突 | 低 | 使用语义化颜色，充分测试 |

### 10.3 后续优化

1. **性能优化**
   - 视频预览懒加载
   - 大文件上传进度显示
   - 防抖优化输入验证

2. **用户体验优化**
   - 拖拽上传增强
   - 批量操作支持
   - 快捷键支持

3. **功能扩展**
   - 触发词预设模板
   - 视频剪辑功能
   - 批量导入导出

---

## 11. 附录

### 11.1 相关文件

- 主组件：`src/pages/Figure/Add.tsx`
- 样式文件：`src/pages/Figure/Add.scss`
- 文件上传组件：`src/components/FileUpload/index.tsx`
- 通用样式：`src/styles/unified.scss`
- 主样式：`src/index.scss`

### 11.2 常量定义

```typescript
// src/utils/constants.ts
export const CREATE_TYPE = {
  AI: 'ai',
  UPLOAD: 'upload'
} as const;

export const ACTION_TYPE = {
  IDLE: 'idle',
  GREETING: 'greeting',
  EXPLAINING: 'explaining',
  CUSTOM: 'custom'
} as const;

export const CREATE_TYPE_LABELS: Record<CreateType, string> = {
  [CREATE_TYPE.AI]: 'AI生成',
  [CREATE_TYPE.UPLOAD]: '上传文件'
};

export const ACTION_TYPE_LABELS: Record<ActionType, string> = {
  [ACTION_TYPE.IDLE]: '待机动作',
  [ACTION_TYPE.GREETING]: '打招呼动作',
  [ACTION_TYPE.EXPLAINING]: '讲解动作',
  [ACTION_TYPE.CUSTOM]: '特定动作'
};
```

### 11.3 参考文档

- 项目开发规范：`docs/开发规范.md`
- 角色定义：`docs/角色定义.md`
- DaisyUI 文档：https://daisyui.com/
- Tailwind CSS 文档：https://tailwindcss.com/

---

**文档结束**
