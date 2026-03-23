# ARCHITECTURE

## 组件边界

建议新增一个通用 Confirm 组件，职责仅包括：
- 根据 `open` 渲染确认弹窗
- 展示标题、描述、按钮
- 将确认/取消事件回传给页面
- 封装 DaisyUI 结构与最小交互

不负责：
- 业务数据删除逻辑
- 页面列表刷新
- 全局弹窗调度
- 跨页面状态管理

## 建议目录

推荐位置：
- `src/components/Confirm/index.tsx`
- 如需样式：`src/components/Confirm/index.scss`

这样与 `src/components/FileUpload` 的现有组织方式保持一致。

## 数据与事件流

页面侧：
1. 页面持有 `showDeleteModal`、`deleteBgId` 等状态
2. 点击删除按钮 → 页面更新状态 → `open=true`
3. Confirm 组件触发 `onCancel` → 页面关闭弹窗
4. Confirm 组件触发 `onConfirm` → 页面执行删除逻辑并关闭弹窗

组件侧：
- 仅消费 props
- 不持有业务状态
- 最多持有非常轻量的渲染辅助逻辑

## 低风险演进路径

### 第一步
在 `src/components` 下新增 Confirm 组件，先满足删除确认场景。

### 第二步
在 `src/pages/Background/index.tsx` 中替换现有删除确认弹窗，保持预览弹窗不动。

### 第三步
验证组件 API 是否足够简单、是否与现有页面风格兼容。

### 第四步（后续可选）
若其他页面也出现同类确认场景，再横向复用并按真实需要扩展 API。

## 建议的 Build Order

1. 明确 Background 当前删除弹窗结构与交互点
2. 抽出 Confirm 组件最小版本
3. Background 页面接入
4. 做 lint / build 或最小回归验证

## 架构结论

当前项目最合适的方案不是“重做全局弹窗体系”，而是先沉淀一个**页面受控、最小 props、可渐进复用**的 Confirm 组件，作为共享组件层的新增基石。
