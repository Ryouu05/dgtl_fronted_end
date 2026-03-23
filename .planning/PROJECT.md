# Manager

## What This Is

这是一个基于 React + TypeScript 的前端管理后台原型项目，当前聚焦数字人管理相关页面与交互实现。现阶段主要服务于前端界面开发与组件沉淀，优先把页面内零散实现整理成可复用的 UI 能力。

## Core Value

在不引入后端依赖的前提下，让数字人管理后台的核心交互可复用、可维护，并能快速落地到现有页面。

## Requirements

### Validated

- ✓ 已具备后台管理台基础页面框架与路由承载能力 — existing
- ✓ 已具备数字人相关页面的本地状态驱动交互原型 — existing
- ✓ 已具备文件上传等少量共享组件复用基础 — existing

### Active

- [ ] 以 `src/pages/Background/index.tsx` 为基准抽取通用 Confirm 组件
- [ ] 优先基于 DaisyUI 能力实现确认弹窗的结构与交互
- [ ] 在 Background 页面完成 Confirm 组件接入，验证可替换现有弹窗实现

### Out of Scope

- 后端接口联调与真实数据提交 — 项目当前明确为纯前端 UI/UX 开发阶段
- 本次初始化阶段之外的大规模页面重构 — 当前先围绕确认弹窗组件化推进，避免范围扩散
- 非当前目录项目的任何改动（如 `../Server/`）— 项目规范明确限制仅修改当前前端目录

## Context

- 项目采用 React 19、TypeScript 5、Vite 7、React Router 7。
- 样式体系为 SCSS + Tailwind CSS v4 + DaisyUI 混合模式，当前页面仍以 SCSS 为主。
- 架构偏“页面驱动 + 本地状态驱动 + 轻复用组件”，已有 `src/components/FileUpload` 等共享组件，但整体复用程度有限。
- 当前用户目标非常聚焦：从 `src/pages/Background/index.tsx` 的已有弹窗出发，提炼出通用 Confirm 组件，并优先使用 DaisyUI。

## Constraints

- **Tech stack**: 必须基于现有 React + TypeScript 前端栈实现 — 保持与现有工程一致
- **Scope**: 仅修改当前仓库前端文件 — 项目规范禁止跨项目操作
- **Architecture**: 当前阶段不接入真实后端 API — 所有交互继续以前端模拟为主
- **UI**: 优先使用 DaisyUI，但需兼容现有页面风格与 SCSS 体系 — 避免引入割裂的视觉与实现方式

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| 以确认弹窗组件化作为当前项目初始化的核心目标 | 用户当前需求明确且范围集中，适合作为第一阶段建设目标 | — Pending |
| 先在 Background 页面落地通用 Confirm 组件 | 以现有页面为样板，先验证抽象是否合适，再考虑横向复用 | — Pending |
| 尽量使用 DaisyUI 构建 Confirm 组件 | 项目已安装 DaisyUI，符合用户偏好且有助于统一交互基础 | — Pending |

## Evolution

This document evolves at phase transitions and milestone boundaries.

**After each phase transition** (via `/gsd:transition`):
1. Requirements invalidated? → Move to Out of Scope with reason
2. Requirements validated? → Move to Validated with phase reference
3. New requirements emerged? → Add to Active
4. Decisions to log? → Add to Key Decisions
5. "What This Is" still accurate? → Update if drifted

**After each milestone** (via `/gsd:complete-milestone`):
1. Full review of all sections
2. Core Value check — still the right priority?
3. Audit Out of Scope — reasons still valid?
4. Update Context with current state

---
*Last updated: 2026-03-23 after initialization*
