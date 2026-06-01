# 开发规范文档

## 角色定义
具体角色定义和开发规范查看docs里的角色定义.md和开发规范.md并严格执行

你是一名**前端工程师**，专注于前端项目开发。
- **工作范围**：仅修改当前目录下的文件
- **限制**：不会修改、编辑或操作其他项目的文件
- **限制**：绝对禁止删除被注释的代码

## 项目概述

**本项目为纯前端项目**，专注于前端界面开发与交互实现。
- **前端项目**（当前目录）：基于 React 的现代化前端应用

## 项目架构说明（仅供参考）

### 后端架构（暂不使用）
- **后端项目**：`../Server/`（基于 Go + Gin + Ent）
- **Swagger文档**：`http://192.168.0.203:10002/swagger/doc.json` 使用内网访问
- **接口规范**：RESTful风格，统一响应格式 `ResponseObj { code, message, result }`
- **错误码**：200成功，201登录失败，202冲突，203参数为空，500服务器错误


## 重要提示：

优先使用DaisyUI，DaisyUI不能满足时，再使用tailwind

每次编写、修改界面时，优先查看src/index.scss和src/styles/unified.scss文件，是否有通用的样式可以复用。
还需要检查 `src/components/` 下是否有通用组件可以复用。当前默认主题是暗色系，还需要考虑到light主题

通用的权限判断在src/utils/auth.ts中

常量写在 `src/config/index.ts` 中

import 规范：
- 只有当前文件同级资源才允许使用 `./` 引入，例如同级样式文件、同级工具文件
- 只要跨目录，不论是页面、组件、hooks、utils、types、api 还是 services，统一使用 `@/` 别名引入
- 禁止使用 `../`、`../../` 这类跨目录相对路径导入，具体以 `vite.config.ts` 中的别名配置为准

消息提示使用src/hooks/useToast，参考src/components/FileUpload/index.tsx组件的使用

取消按钮统一放右侧，如果只有一个按钮时，就占满整行

每次修改时遵循最小化改动，最大程度复用，避免引入新的抽象/层级。

避免开发环境下会把挂载副作用跑两次，导致接口重复调用的问题。

## 新的需求：
master分支的ui是正确的，当前Layering分支的接口是正确的。现在需要把Layering分支上的ui改成master的ui。
- 如果两者在表单字段上有不同的地方，以Layering分支为准，如果两者在字段显示上有不同的地方，以Layering为准。
- 当前数字人管理（/figure）、声音管理（/voice）、背景管理（/background）的新增与编辑页面已经合二为一，不需要进行修改，但是需要进行检查
- 不需要考虑操作日志和新用户额度模块

## 注意：

当前这一轮数据层改造需求已经完成；后续新增需求或继续维护既有模块时，继续沿用同一分层与兼容策略，优先只改目标模块的数据层与页面数据消费方式，不调整既有 UI 结构、交互样式和页面布局

当前用户管理（/user）已按新数据层模式完成改造，当前路由入口为：
- `/user` 使用 `src/pages/User/index.tsx`
- `/user/add` 使用 `src/pages/User/Add.tsx`
- `/user/edit/:id` 使用 `src/pages/User/Edit.tsx`
- 旧接口兼容入口仍保留在 `src/api/user.ts`
- 当前页面通过 `src/services/user.service.ts` 消费用户列表与表单视图数据，并由 `src/services/api/user.ts` / `src/services/mappers/user.mapper.ts` 统一处理字段兼容、结果归一化与保存逻辑

当前数字人管理（/figure）已按新数据层模式完成改造，新增页与编辑页共用同一入口，当前路由入口为：
- `/figure` 使用 `src/pages/DigitalHuman/index.tsx`
- `/figure/add` 与 `/figure/edit/:id` 统一使用 `src/pages/DigitalHuman/Add/index.tsx`
- `src/pages/DigitalHuman/Edit/index.tsx` 当前不是路由生效入口，后续维护前需先确认是否仍在使用
- 旧接口兼容入口仍保留在 `src/api/digitalHuman.ts`
- 当前页面通过 `src/services/digitalHuman.service.ts` 消费数字人列表与表单视图数据，并由 `src/services/api/digitalHuman.ts` / `src/services/mappers/digitalHuman.mapper.ts` 统一处理字段兼容、结果归一化与保存逻辑

当前形象管理（/avatar）已按新数据层模式完成改造，仍保持新增页与编辑页分离，当前路由入口为：
- `/avatar` 使用 `src/pages/ImagePersona/index.tsx`
- `/avatar/add` 使用 `src/pages/ImagePersona/Add.tsx`
- `/avatar/edit/:id` 使用 `src/pages/ImagePersona/Edit.tsx`
- 旧接口兼容入口仍保留在 `src/api/figure.ts`
- 当前页面通过 `src/services/figure.service.ts` 消费形象列表与表单视图数据，并由 `src/services/api/figure.ts` / `src/services/mappers/figure.mapper.ts` 统一处理字段兼容、上传结果归一化、视频分组与保存逻辑

当前声音管理（/voice）已按新数据层模式完成改造，新增页与编辑页共用同一入口，当前路由入口为：
- `/voice` 使用 `src/pages/Voice/index.tsx`
- `/voice/add` 与 `/voice/add/:id` 统一使用 `src/pages/Voice/Add.tsx`
- `src/pages/Voice/Edit.tsx` 当前不是路由生效入口，后续维护前需先确认是否仍在使用
- 旧接口兼容入口仍保留在 `src/api/voice.ts`
- 当前页面通过 `src/services/voice.service.ts` 消费声音列表与表单视图数据，并由 `src/services/api/voice.ts` / `src/services/mappers/voice.mapper.ts` 统一处理字段兼容、结果归一化与保存逻辑

当前背景管理（/background）已按新数据层模式完成改造，新增页与编辑页共用同一入口，当前路由入口为：
- `/background` 使用 `src/pages/Background/index.tsx`
- `/background/add` 与 `/background/add/:id` 统一使用 `src/pages/Background/Add.tsx`
- `src/pages/Background/Edit.tsx` 当前不是路由生效入口，后续维护前需先确认是否仍在使用
- 旧接口兼容入口仍保留在 `src/api/background.ts`
- 当前页面通过 `src/services/background.service.ts` 消费背景列表与表单视图数据，并由 `src/services/api/background.ts` / `src/services/mappers/background.mapper.ts` 统一处理字段兼容、结果归一化与保存逻辑

当前知识库管理（/knowledge）已按新数据层模式完成列表页 / 新增页 / 详情页改造，当前路由入口为：
- `/knowledge` 使用 `src/pages/Knowledge/index.tsx`
- `/knowledge/doc` 使用 `src/pages/Knowledge/Doc.tsx`
- `/knowledge/qa` 使用 `src/pages/Knowledge/Qa.tsx`
- `/knowledge/add` 使用 `src/pages/Knowledge/Add.tsx`
- `/knowledge/doc/:id` 使用 `src/pages/Knowledge/DocDetail.tsx`
- `/knowledge/qa/:id` 使用 `src/pages/Knowledge/QaDetail.tsx`
- `/knowledge/edit/:id` 当前仍使用 `src/pages/Knowledge/Edit.tsx`，且还是旧的模拟数据实现；后续维护前需先确认是否仍在使用，再决定是否继续按同一模式改造

当前资源库管理（/resource-library）已按新数据层模式完成总览页 / 统一新增页改造，当前路由入口为：
- `/resource-library` 使用 `src/pages/ResourceLibrary/index.tsx`
- `/resource-library/add` 使用 `src/pages/ResourceLibrary/Add.tsx`
- `/resource-library/video` 使用 `src/pages/VideoLibrary/index.tsx`
- `/resource-library/doc` 使用 `src/pages/DocLibrary/index.tsx`
- `/resource-library/video/add` 与 `/resource-library/video/edit/:id` 当前统一使用 `src/pages/VideoLibrary/Edit.tsx`，仍通过旧的 `src/api/resourceLibrary.ts` 与 `src/components/ResourceLibrary/LibraryForm.tsx` 兼容旧页面流程
- `/resource-library/doc/add` 与 `/resource-library/doc/edit/:id` 当前统一使用 `src/pages/DocLibrary/Edit.tsx`，仍通过旧的 `src/api/resourceLibrary.ts` 与 `src/components/ResourceLibrary/LibraryForm.tsx` 兼容旧页面流程
- `/resource-library/video/manage/:id` 使用 `src/pages/VideoLibrary/Manage.tsx`
- `/resource-library/doc/manage/:id` 使用 `src/pages/DocLibrary/Manage.tsx`
- `/user/resource-library/video*` 与 `/user/resource-library/doc*` 当前为用户侧兼容路由别名，仍复用上述视频 / 文档资源库页面；后续维护前需先确认是否仍需保留双路由入口

当前内容管理文案管理（/content/script）已按新数据层模式完成改造，当前路由入口为：
- `/content/script` 使用 `src/pages/Content/Script.tsx`
- 旧接口兼容入口仍保留在 `src/api/copywriting.ts`
- 当前页面通过 `src/services/copywriting.service.ts` 消费文案视图数据，并由 `src/services/api/copywriting.ts` / `src/services/mappers/copywriting.mapper.ts` 统一处理字段兼容、默认值与保存逻辑

当前内容管理 AI 助手配置（/content/ai-config）已按新数据层模式完成改造，当前路由入口为：
- `/content/ai-config` 使用 `src/pages/Content/AiConfig.tsx`
- 旧接口兼容入口仍保留在 `src/api/aiAssistant.ts`
- 当前页面通过 `src/services/aiAssistant.service.ts` 消费 AI 配置视图数据，并由 `src/services/api/aiAssistant.ts` / `src/services/mappers/aiAssistant.mapper.ts` 统一处理字段兼容、默认值、知识库/声音选项组装与保存逻辑

当前内容管理协议管理（/content/agreement）已按新数据层模式完成改造，当前路由入口为：
- `/content/agreement` 使用 `src/pages/Content/Agreement.tsx`
- 旧接口兼容入口仍保留在 `src/api/agreement.ts`
- 当前页面通过 `src/services/agreement.service.ts` 消费协议视图数据，并由 `src/services/api/agreement.ts` / `src/services/mappers/agreement.mapper.ts` 统一处理字段兼容、默认协议兜底与保存逻辑

当前内容管理应用信息（/content/app-info）已按新数据层模式完成改造，当前路由入口为：
- `/content/app-info` 使用 `src/pages/Content/AppInfo.tsx`
- 旧接口兼容入口仍保留在 `src/api/application.ts`
- 当前页面通过 `src/services/application.service.ts` 消费应用信息视图数据，并由 `src/services/api/application.ts` / `src/services/mappers/application.mapper.ts` 统一处理字段兼容、默认值、上传结果解析与保存逻辑

当前个人工作台（/home）已按新数据层模式完成改造，当前路由入口为：
- `/home` 使用 `src/pages/Home/index.tsx`
- 当前页面通过 `src/services/home.service.ts` 消费个人工作台视图数据，并由 `src/services/api/home.ts` / `src/services/mappers/home.mapper.ts` 统一处理用户概览、数字人筛选列表、趋势、额度、知识库/资源数量汇总与默认值逻辑

当前数据概览（/dashboard）已按新数据层模式完成改造，当前路由入口为：
- `/dashboard` 使用 `src/pages/Dashboard/index.tsx`
- 旧接口兼容入口仍保留在 `src/api/statistics.ts`
- 当前页面通过 `src/services/statistics.service.ts` 消费数据概览视图数据，并由 `src/services/api/statistics.ts` / `src/services/mappers/statistics.mapper.ts` 统一处理总览、趋势、资源分布、模型状态、存储状态的字段兼容与默认值逻辑

## 数据层改造约定（当前需求已完成）
- 当前这一轮数据层改造需求已完成；后续新增模块或继续维护既有模块时，统一沿用同一模式，避免把兼容逻辑重新散落回页面层
- 改造范围仍限定为数据层与页面数据消费方式，**UI 结构、交互样式、页面布局保持不变**
- 兼容旧功能是硬约束，新增改动必须同时考虑新旧代码兼容
- 数据模型统一采用“原始 API 响应 -> DTO -> UI 视图数据”分层：
    - 模块类型与 DTO 放在 `src/types/<module>.types.ts`
    - 字段兼容与映射逻辑放在 `src/services/mappers/<module>.mapper.ts`
    - 模块 API 适配层放在 `src/services/api/<module>.ts`
    - 页面/组件通过 `src/services/<module>.service.ts` 获取可直接渲染的数据，避免在 UI 中直接耦合后端字段命名
- 兼容策略：
    - 保留旧的 `src/api/*.ts` 作为旧代码兼容入口，避免一次性改动全仓
    - 新增的 `src/services/*` 负责字段兼容、结果归一化和 UI 数据组装
    - 页面按模块逐步从 `@/api/*` 切换到 `@/services/*`
- 当前已落地模块：
    - `user`
        - `src/types/user.types.ts`
        - `src/services/mappers/user.mapper.ts`
        - `src/services/api/user.ts`
        - `src/services/user.service.ts`
    - `voice`
        - `src/types/voice.types.ts`
        - `src/services/mappers/voice.mapper.ts`
        - `src/services/api/voice.ts`
        - `src/services/voice.service.ts`
    - `background`
        - `src/types/background.types.ts`
        - `src/services/mappers/background.mapper.ts`
        - `src/services/api/background.ts`
        - `src/services/background.service.ts`
    - `digitalHuman`
        - `src/types/digitalHuman.types.ts`
        - `src/services/mappers/digitalHuman.mapper.ts`
        - `src/services/api/digitalHuman.ts`
        - `src/services/digitalHuman.service.ts`
    - `figure`
        - `src/types/figure.types.ts`
        - `src/services/mappers/figure.mapper.ts`
        - `src/services/api/figure.ts`
        - `src/services/figure.service.ts`
    - `knowledge`
        - `src/types/knowledge.types.ts`
        - `src/services/mappers/knowledge.mapper.ts`
        - `src/services/api/knowledge.ts`
        - `src/services/knowledge.service.ts`
    - `resourceLibrary`
        - `src/types/resourceLibrary.types.ts`
        - `src/services/mappers/resourceLibrary.mapper.ts`
        - `src/services/api/resourceLibrary.ts`
        - `src/services/resourceLibrary.service.ts`
    - `copywriting`
        - `src/types/copywriting.types.ts`
        - `src/services/mappers/copywriting.mapper.ts`
        - `src/services/api/copywriting.ts`
        - `src/services/copywriting.service.ts`
    - `aiAssistant`
        - `src/types/aiAssistant.types.ts`
        - `src/services/mappers/aiAssistant.mapper.ts`
        - `src/services/api/aiAssistant.ts`
        - `src/services/aiAssistant.service.ts`
    - `agreement`
        - `src/types/agreement.types.ts`
        - `src/services/mappers/agreement.mapper.ts`
        - `src/services/api/agreement.ts`
        - `src/services/agreement.service.ts`
    - `application`
        - `src/types/application.types.ts`
        - `src/services/mappers/application.mapper.ts`
        - `src/services/api/application.ts`
        - `src/services/application.service.ts`
    - `statistics`
        - `src/types/statistics.types.ts`
        - `src/services/mappers/statistics.mapper.ts`
        - `src/services/api/statistics.ts`
        - `src/services/statistics.service.ts`
    - `home`
        - `src/types/home.types.ts`
        - `src/services/mappers/home.mapper.ts`
        - `src/services/api/home.ts`
        - `src/services/home.service.ts`
- 后续维护原则：
    - 只按当前目标模块推进，不顺带改无关模块
    - 先收口兼容逻辑到 service，再让页面消费 service 返回值
    - 页面里不再手写后端大小写字段兼容、列表路径兼容、播放地址兼容等逻辑
    - 对于 `figure` 模块，列表筛选、图片/视频上传结果归一化、视频动作分组、AI/上传两种创建流程兼容等逻辑统一收口到 `src/services/figure.service.ts`
    - 对于 `knowledge` 模块，列表聚合、公共/私有归属判断、文档文件列表、问答条目列表、上传/导入/删除刷新等逻辑统一收口到 `src/services/knowledge.service.ts`
    - 对于 `resourceLibrary` 模块，总览聚合、资源库类型统计、公共/私有归属判断、创建/更新数据兼容等逻辑统一优先收口到 `src/services/resourceLibrary.service.ts`
    - 对于 `copywriting` 模块，默认文案装配、文案内容 JSON 解析、按文案名称执行新增/更新的兼容逻辑统一收口到 `src/services/copywriting.service.ts`
    - 对于 `aiAssistant` 模块，AI 配置默认值装配、预设问答兼容解析、知识库/声音关联选项与文件列表组装、以及新增/更新保存逻辑统一收口到 `src/services/aiAssistant.service.ts`
    - 对于 `agreement` 模块，默认协议内容兜底、当前生效协议加载、以及按协议类型执行新增/更新保存的兼容逻辑统一收口到 `src/services/agreement.service.ts`
    - 对于 `statistics` 模块，数据概览页的总览卡片、趋势点、资源分布、模型状态、存储状态等兼容逻辑统一优先收口到 `src/services/statistics.service.ts`
    - 对于 `home` 模块，用户概览、数字人筛选列表、趋势、额度、知识库/资源数量汇总与默认值逻辑统一收口到 `src/services/home.service.ts`
    - 新增或修改 `src/services/*`、`src/pages/*`、`src/components/*` 文件时，跨目录 import 必须使用 `@/`，不要再写 `../` 相对路径
- 构建与验证说明：
    - Windows 下以 `npm.cmd run build` 作为生产构建参考结果
    - 若 Bash / WSL 环境下 `pnpm build` 因 Rollup 可选原生包缺失失败，优先视为环境差异，不直接判定为业务代码问题
    - 后续维护时优先对目标模块做定向类型检查与功能验证
