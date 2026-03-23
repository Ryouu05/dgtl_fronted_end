# STACK

## 结论

对于当前这个 React + TypeScript 前端后台项目，抽取 Confirm 组件**不需要新增第三方弹窗库**，应优先复用现有技术栈：React 状态控制 + DaisyUI 的 modal/dialog 结构 + 少量本地样式补充。

## 推荐方案

### 1. 组件技术基础
- **React 受控组件模式**：由页面通过 `open` 控制弹窗显隐
- **TypeScript Props**：显式声明标题、描述、确认文案、取消文案、危险态等参数
- **DaisyUI modal/button 类**：优先承担结构、按钮语义和基础视觉
- **少量 SCSS/Tailwind 补充**：仅用于适配现有项目风格，不单独引入新弹窗方案

### 2. 建议 API 形态
```ts
interface ConfirmProps {
  open: boolean;
  title: string;
  description?: string;
  confirmText?: string;
  cancelText?: string;
  variant?: 'danger' | 'primary';
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}
```

推荐保持**最小 API**，先满足删除确认场景，再按需要扩展。

### 3. DaisyUI 适用边界
适合使用 DaisyUI 的部分：
- modal/dialog 主容器结构
- 按钮基础样式（普通按钮 / 危险按钮）
- 标题、操作区等通用布局语义

不建议完全依赖 DaisyUI 的部分：
- 与当前页面高度耦合的颜色、间距、阴影
- 特定业务图标和文案排布
- 复杂动画与多层遮罩策略

## 不建议的做法

- **不建议新增专门弹窗库**：当前需求过小，会增加维护成本
- **不建议做全局 confirm service**：项目当前仍是页面内本地状态驱动，直接做全局服务会过度设计
- **不建议一开始支持过多插槽/自定义内容**：当前目标明确是确认弹窗，不必演变成通用弹窗平台
- **不建议做非受控模式优先**：页面现有代码已用 `useState` 管理弹窗，受控方式更贴合当前架构

## 与当前仓库的契合点

- 仓库已有 DaisyUI，可直接利用，不增加依赖
- 页面主要是本地状态驱动，适合用受控 Confirm 组件渐进替换
- 当前共享组件较少，Confirm 组件可以作为新的低风险复用入口

## 结论建议

v1 应采用：
1. `src/components` 下新增通用 `Confirm` 组件
2. Props 仅覆盖删除确认所需最小能力
3. `src/pages/Background/index.tsx` 先接入并替换现有删除确认弹窗
4. DaisyUI 负责基础结构，现有样式体系负责细节适配
