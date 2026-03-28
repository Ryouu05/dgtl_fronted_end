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
- **Swagger文档**：`http://192.168.0.203:10002/swagger/doc.json`
- **接口规范**：RESTful风格，统一响应格式 `ResponseObj { code, message, result }`
- **错误码**：200成功，201登录失败，202冲突，203参数为空，500服务器错误


## 重要提示：

优先使用DaisyUI，DaisyUI不能满足时，再使用tailwind

每次编写、修改界面时，优先查看src/index.scss和src/styles/unified.scss文件，是否有通用的样式可以复用，
还需要检查 @src/components/ 下是否有通用组件可以复用。当前默认主题是暗色系，还需要考虑到light主题

通用的权限判断在src/utils/auth.ts中

常量写在src/config/index.js中

### 目前问题
当前master分支与caolufeng进行合并的时候出了问题，合并后的分支为combine。

master分支的ui、表单填写内容是正确的，combine分支的数据字段是正确的，当前在combine分支上。

现在需要将master分支上的ui部分小心的迁移到combine分支上。

master 分支路径：D:\project\web\manager-master
