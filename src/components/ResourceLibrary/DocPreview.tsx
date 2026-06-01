import { useEffect, useMemo, useState } from 'react';
import type { DocFile } from '@/types/resourceLibrary';
import { getFullImageUrl } from '@/utils/image';
import { buildKkFileViewPreviewUrl } from '@/utils/kkFileView';
import './DocPreview.scss';

interface DocPreviewProps {
  file: DocFile;
  onClose: () => void;
}

type PreviewState =
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'pdf'; url: string }
  | { kind: 'text'; content: string }
  | { kind: 'office'; url: string };

function getFileExtension(file: DocFile): string {
  const fileName = `${file.originalName || file.name || file.fileUrl || ''}`.toLowerCase();
  const pureName = fileName.split('?')[0];
  return pureName.includes('.') ? pureName.substring(pureName.lastIndexOf('.') + 1) : '';
}

export default function DocPreview({ file, onClose }: DocPreviewProps) {
  const [previewState, setPreviewState] = useState<PreviewState>({ kind: 'loading' });
  const extension = useMemo(() => getFileExtension(file), [file]);

  useEffect(() => {
    let objectUrl = '';
    let cancelled = false;

    const load = async () => {
      const fileUrl = getFullImageUrl(file.fileUrl);
      if (!fileUrl) {
        setPreviewState({ kind: 'error', message: '未找到可预览链接' });
        return;
      }

      try {
        setPreviewState({ kind: 'loading' });

        if (extension === 'doc' || extension === 'docx' || extension === 'xls' || extension === 'xlsx') {
          const officePreviewUrl = buildKkFileViewPreviewUrl(
            fileUrl,
            file.originalName || file.name || '',
          );
          if (!officePreviewUrl) {
            throw new Error('未找到可预览链接');
          }
          if (!cancelled) {
            setPreviewState({ kind: 'office', url: officePreviewUrl });
          }
          return;
        }

        const response = await fetch(fileUrl);
        if (!response.ok) {
          throw new Error('文件加载失败');
        }

        if (extension === 'pdf') {
          const blob = await response.blob();
          objectUrl = URL.createObjectURL(blob);
          if (!cancelled) {
            setPreviewState({ kind: 'pdf', url: objectUrl });
          }
          return;
        }

        if (extension === 'txt' || extension === 'md') {
          const text = await response.text();
          if (!cancelled) {
            setPreviewState({ kind: 'text', content: text });
          }
          return;
        }

        setPreviewState({ kind: 'error', message: `${extension.toUpperCase()} 暂不支持在线预览` });
      } catch (error) {
        if (!cancelled) {
          setPreviewState({
            kind: 'error',
            message: error instanceof Error ? error.message : '文档预览失败',
          });
        }
      }
    };

    void load();

    return () => {
      cancelled = true;
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [extension, file]);

  return (
    <div className="doc-preview-overlay" onClick={onClose}>
      <div className="doc-preview-modal" onClick={(e) => e.stopPropagation()}>
        <div className="preview-header">
          <h3 className="preview-title">{file.name}</h3>
          <button className="close-btn" onClick={onClose}>
            <i className="fas fa-times"></i>
          </button>
        </div>

        <div className="preview-content">
          {previewState.kind === 'loading' && <div className="preview-loading">正在加载预览...</div>}
          {previewState.kind === 'error' && <div className="preview-error">{previewState.message}</div>}
          {previewState.kind === 'pdf' && (
            <iframe className="preview-frame" src={previewState.url} title={file.name} />
          )}
          {previewState.kind === 'text' && (
            <pre className="preview-text">{previewState.content || '文档内容为空'}</pre>
          )}
          {previewState.kind === 'office' && (
            <iframe 
              className="preview-frame" 
              src={previewState.url} 
              title={file.name}
              sandbox="allow-same-origin allow-scripts allow-popups allow-forms"
            />
          )}
        </div>

        <div className="preview-info">
          <div className="info-row">
            <span className="info-label">文件名：</span>
            <span className="info-value">{file.originalName}</span>
          </div>
          <div className="info-row">
            <span className="info-label">文件大小：</span>
            <span className="info-value">{(file.fileSize / 1024 / 1024).toFixed(2)} MB</span>
          </div>
          <div className="info-row">
            <span className="info-label">文件类型：</span>
            <span className="info-value">{extension.toUpperCase()}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
