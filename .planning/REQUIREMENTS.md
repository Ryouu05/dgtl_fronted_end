# Requirements: Manager

**Defined:** 2026-03-23
**Core Value:** 在不引入后端依赖的前提下，让数字人管理后台的核心交互可复用、可维护，并能快速落地到现有页面。

## v1 Requirements

### Confirm

- [ ] **CONF-01**: 页面可以通过布尔状态控制 Confirm 组件打开与关闭
- [ ] **CONF-02**: Confirm 组件可展示标题与描述文案
- [ ] **CONF-03**: Confirm 组件提供取消与确认两个操作按钮
- [ ] **CONF-04**: 页面可以通过 `onCancel` 与 `onConfirm` 接收用户操作结果
- [ ] **CONF-05**: Confirm 组件支持删除类场景的危险态按钮样式
- [ ] **CONF-06**: Background 页面可以使用 Confirm 组件替换现有删除确认弹窗实现
- [ ] **CONF-07**: Confirm 组件优先基于 DaisyUI 的 modal/button 能力实现基础结构

## v2 Requirements

### Confirm Enhancements

- **CNFH-01**: Confirm 组件支持 loading 状态，避免重复确认
- **CNFH-02**: Confirm 组件支持可配置图标类型（如 warning/info/success）
- **CNFH-03**: Confirm 组件支持更丰富的正文内容布局
- **CNFH-04**: Confirm 组件支持更细粒度的关闭策略配置（如是否允许点击遮罩关闭）

## Out of Scope

| Feature | Reason |
|---------|--------|
| 全局命令式 confirm service | 当前项目仍以页面内本地状态为主，过早引入会增加复杂度 |
| 通用万能弹窗平台 | 当前目标聚焦确认弹窗，不应过度扩展范围 |
| 新增第三方弹窗库 | 现有 DaisyUI 已能满足当前需求，无需增加依赖 |
| 本轮改造中批量替换多个页面 | 第一阶段只要求在 Background 页面验证抽象有效 |

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| CONF-01 | Phase 1 | Pending |
| CONF-02 | Phase 1 | Pending |
| CONF-03 | Phase 1 | Pending |
| CONF-04 | Phase 1 | Pending |
| CONF-05 | Phase 1 | Pending |
| CONF-06 | Phase 1 | Pending |
| CONF-07 | Phase 1 | Pending |

**Coverage:**
- v1 requirements: 7 total
- Mapped to phases: 0
- Unmapped: 7 ⚠️

---
*Requirements defined: 2026-03-23*
*Last updated: 2026-03-23 after initial definition*
