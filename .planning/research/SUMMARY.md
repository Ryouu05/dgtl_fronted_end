# SUMMARY

## 研究摘要

本项目当前最合适的方向，是在现有 React + TypeScript + DaisyUI + SCSS 体系内，抽取一个**受控、最小 API、低侵入接入**的 Confirm 组件，先落地到 `src/pages/Background/index.tsx` 的删除确认场景。

## Key Findings

### Stack
- 无需新增弹窗库
- 使用 React 受控状态 + DaisyUI modal/button 基础结构即可
- 保持组件放在 `src/components/Confirm/`，与当前共享组件组织方式一致

### Table Stakes
- `open` 控制显隐
- 标题与描述文案
- 取消 / 确认按钮
- `onConfirm` / `onCancel` 回调
- 危险态（删除）按钮样式
- Background 页面低侵入替换

### Watch Out For
- 不要把删除业务逻辑塞进 Confirm 组件
- 不要一开始做全局 confirm service 或万能弹窗
- DaisyUI 只承担基础结构，视觉细节需兼容当前 SCSS 风格
- 替换后至少做 lint 或 build 验证

## 建议的 v1 范围
1. 新增通用 Confirm 组件
2. 优先使用 DaisyUI 组织结构与按钮样式
3. 在 `src/pages/Background/index.tsx` 替换删除确认弹窗
4. 保留页面现有本地状态驱动方式
