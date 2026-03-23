# FileUpload 组件使用文档

## 概述

`FileUpload` 是一个通用的文件上传组件，支持拖拽上传、点击上传、文件列表显示和文件删除功能。

## 特性

- ✅ 拖拽上传
- ✅ 点击上传
- ✅ 文件列表显示
- ✅ 文件删除
- ✅ 文件类型验证
- ✅ 文件大小验证
- ✅ 支持单文件和多文件上传
- ✅ 完全可定制的样式和文案

## 基础用法

```tsx
import { useState } from 'react';
import FileUpload, { FileInfo } from '@/components/FileUpload';

function MyComponent() {
  const [files, setFiles] = useState<FileInfo[]>([]);

  return (
    <FileUpload
      accept="image/*"
      files={files}
      onFilesChange={setFiles}
      uploadText="拖拽图片到此处或点击上传"
      uploadHint="支持 JPG、PNG 格式，建议尺寸 200x200px"
    />
  );
}
```

## Props 说明

| 属性 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `accept` | `string` | `'*'` | 文件类型限制（如 `'image/*'`, `'.pdf,.doc'`） |
| `multiple` | `boolean` | `false` | 是否支持多文件上传 |
| `maxFiles` | `number` | `10` | 最大文件数量 |
| `maxSize` | `number` | `10485760` | 单个文件最大大小（字节），默认10MB |
| `files` | `FileInfo[]` | `[]` | 当前文件列表（受控） |
| `onFilesChange` | `(files: FileInfo[]) => void` | - | 文件变化回调 |
| `onFileDelete` | `(index: number) => void` | - | 文件删除回调 |
| `onFileUploaded` | `(file: File) => void` | - | 文件上传成功回调 |
| `icon` | `ReactNode` | - | 自定义上传区域图标 |
| `uploadText` | `string` | `'拖拽文件到此处或点击上传'` | 上传提示文字 |
| `uploadHint` | `string` | - | 上传提示详情 |
| `extraTip` | `ReactNode` | - | 额外提示内容（如提示下载模板等） |
| `disabled` | `boolean` | `false` | 是否禁用 |
| `className` | `string` | `''` | 自定义类名 |

## 使用场景

### 1. 图片上传

```tsx
<FileUpload
  accept="image/*"
  uploadText="拖拽图片到此处或点击上传"
  uploadHint="支持 JPG、PNG 格式，建议尺寸 200x200px"
  files={uploadedFiles}
  onFilesChange={setUploadedFiles}
/>
```

### 2. 文档上传

```tsx
<FileUpload
  accept=".pdf,.doc,.docx,.txt,.md"
  uploadText="拖拽文件到此处或点击上传"
  uploadHint="支持 PDF、DOC、DOCX、TXT、MD 格式，单个文件不超过10MB"
  multiple
  maxFiles={5}
  files={uploadedFiles}
  onFilesChange={setUploadedFiles}
/>
```

### 3. Excel上传（带模板下载提示）

```tsx
<FileUpload
  accept=".xlsx,.csv"
  uploadText="拖拽Excel文件到此处或点击上传"
  uploadHint="支持 .xlsx、.csv 格式，单个文件不超过10MB"
  extraTip={
    <span>
      <i className="fas fa-lightbulb"></i>
      请先下载模板，按模板格式填写后上传
    </span>
  }
  multiple
  files={uploadedFiles}
  onFilesChange={setUploadedFiles}
/>
```

### 4. 自定义图标

```tsx
<FileUpload
  accept="image/*"
  icon={<i className="fas fa-image"></i>}
  uploadText="点击或拖拽上传预览图"
  files={uploadedFiles}
  onFilesChange={setUploadedFiles}
/>
```

### 5. 监听上传事件

```tsx
<FileUpload
  accept="image/*"
  files={uploadedFiles}
  onFilesChange={(files) => {
    console.log('文件列表已更新:', files);
    setUploadedFiles(files);
  }}
  onFileUploaded={(file) => {
    console.log('新文件已上传:', file.name);
    // 这里可以调用API上传文件到服务器
  }}
  onFileDelete={(index) => {
    console.log('文件已删除，索引:', index);
  }}
/>
```

## FileInfo 接口

```typescript
interface FileInfo {
  name: string;    // 文件名
  size: number;    // 文件大小（字节）
  file: File;      // 原始File对象
}
```

## 样式定制

组件使用了 SCSS，可以通过以下方式定制样式：

### 1. 使用 className

```tsx
<FileUpload className="my-custom-upload" {...props} />
```

### 2. 覆盖样式变量

在你的样式文件中覆盖组件样式：

```scss
.my-custom-upload {
  .upload-area {
    border-color: #custom-color;
  }
}
```

## 常见问题

### Q: 如何限制文件大小？

A: 使用 `maxSize` 属性：

```tsx
<FileUpload maxSize={5 * 1024 * 1024} />  // 限制为5MB
```

### Q: 如何获取上传的文件？

A: 使用 `onFileUploaded` 回调或从 `files` 状态中获取：

```tsx
// 方式1：使用回调
<FileUpload
  onFileUploaded={(file) => {
    // 处理单个文件
    uploadToServer(file);
  }}
/>

// 方式2：从状态获取
const handleSubmit = () => {
  files.forEach(fileInfo => {
    uploadToServer(fileInfo.file);
  });
};
```

### Q: 如何自定义文件图标？

A: 使用 `icon` 属性或修改文件列表中的图标：

```tsx
// 自定义上传区域图标
<FileUpload
  icon={<i className="fas fa-file-excel"></i>}
  {...props}
/>

// 自定义文件列表图标需要修改组件代码
```

## 重构示例

### 重构前（Voice/Add.tsx）

```tsx
// 大量的状态管理和事件处理代码
const [isDragging, setIsDragging] = useState(false);
const [uploadedFiles, setUploadedFiles] = useState<FileInfo[]>([]);

const handleDragOver = (e: React.DragEvent) => { /* ... */ };
const handleDragLeave = (e: React.DragEvent) => { /* ... */ };
const handleDrop = (e: React.DragEvent) => { /* ... */ };
const formatFileSize = (bytes: number) => { /* ... */ };

// JSX
<div className="upload-area">...</div>
{uploadedFiles.length > 0 && (
  <div className="uploaded-files-list">...</div>
)}
```

### 重构后

```tsx
// 只需要简单的状态管理
const [uploadedFiles, setUploadedFiles] = useState<FileInfo[]>([]);

// JSX
<FileUpload
  accept="image/*"
  files={uploadedFiles}
  onFilesChange={setUploadedFiles}
  uploadText="点击或拖拽上传预览图"
  uploadHint="支持 JPG、PNG 格式，建议尺寸 200x200px"
/>
```

代码量减少约 80%，更加简洁易维护！
