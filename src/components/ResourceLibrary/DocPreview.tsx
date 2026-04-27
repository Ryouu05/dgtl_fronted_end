import { useEffect, useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import { renderAsync } from 'docx-preview';
import type { DocFile } from '@/types/resourceLibrary';
import { getFullImageUrl } from '@/utils/image';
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
  | { kind: 'docx'; sourceExt: 'doc' | 'docx' }
  | { kind: 'sheet'; rows: string[][] };

function getFileExtension(file: DocFile): string {
  const fileName = `${file.originalName || file.name || file.fileUrl || ''}`.toLowerCase();
  const pureName = fileName.split('?')[0];
  return pureName.includes('.') ? pureName.substring(pureName.lastIndexOf('.') + 1) : '';
}

export default function DocPreview({ file, onClose }: DocPreviewProps) {
  const [previewState, setPreviewState] = useState<PreviewState>({ kind: 'loading' });
  const docxContainerRef = useRef<HTMLDivElement | null>(null);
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

        if (extension === 'docx' || extension === 'doc') {
          const buffer = await response.arrayBuffer();
          if (cancelled) {
            return;
          }
          setPreviewState({
            kind: 'docx',
            sourceExt: extension === 'doc' ? 'doc' : 'docx',
          });
          requestAnimationFrame(async () => {
            if (!docxContainerRef.current || cancelled) {
              return;
            }
            docxContainerRef.current.innerHTML = '';
            try {
              await renderAsync(buffer, docxContainerRef.current, undefined, {
                inWrapper: false,
              });
            } catch (error) {
              if (!cancelled) {
                setPreviewState({
                  kind: 'error',
                  message:
                    extension === 'doc'
                      ? 'DOC 文件已按 DOCX 方式尝试预览，但当前文件仍无法正常渲染'
                      : (error instanceof Error ? error.message : '文档预览失败'),
                });
              }
            }
          });
          return;
        }

        if (extension === 'xlsx' || extension === 'xls') {
          const buffer = await response.arrayBuffer();
          const workbook = XLSX.read(buffer, { type: 'array' });
          const firstSheet = workbook.SheetNames[0];
          if (!firstSheet) {
            throw new Error('表格内容为空');
          }
          const worksheet = workbook.Sheets[firstSheet];
          const rows = XLSX.utils.sheet_to_json<string[]>(worksheet, {
            header: 1,
            raw: false,
            defval: '',
          }) as string[][];
          if (!cancelled) {
            setPreviewState({ kind: 'sheet', rows });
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
          {previewState.kind === 'docx' && (
            <>
              {previewState.sourceExt === 'doc' && (
                <div className="preview-doc-warning">
                  当前为 `.doc` 老格式，已按 `docx` 方式尝试预览，显示效果可能不完整。
                </div>
              )}
              <div className="preview-docx" ref={docxContainerRef} />
            </>
          )}
          {previewState.kind === 'sheet' && (
            <div className="preview-sheet-wrapper">
              <table className="preview-sheet">
                <tbody>
                  {previewState.rows.map((row, rowIndex) => (
                    <tr key={rowIndex}>
                      {row.map((cell, cellIndex) => (
                        <td key={`${rowIndex}-${cellIndex}`}>{cell}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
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
