import { useCallback, useEffect, useRef, useState } from 'react';
import type { MobileCirclePosition } from '@/types/figure.types';
import './index.scss';

export interface MobileCirclePreviewProps {
  imageSrc: string;
  position: MobileCirclePosition;
  onPositionChange: (position: MobileCirclePosition) => void;
  disabled?: boolean;
}

/**
 * 圆圈尺寸参考 DHLiveWebsite/src/ui-presets/default/DigitalHumanChat.vue:
 *   --circle-border-size: 55vw  → 55% 容器宽度
 *   border: 9px solid #b7d2fc
 *   默认位置: top 41%, left 50%
 *   只允许上下拖动
 */
const CIRCLE_SIZE = 0.55;
const CIRCLE_CENTER_X = 0.5;
const DEFAULT_CIRCLE_Y = 0.41;

/** 移动端画布宽高比（Figma: 393 × 852） */
const MOBILE_ASPECT = '393 / 852';

export const DEFAULT_MOBILE_CIRCLE_POSITION: MobileCirclePosition = {
  x: CIRCLE_CENTER_X,
  y: DEFAULT_CIRCLE_Y,
  size: CIRCLE_SIZE,
};

/**
 * 移动端圆圈定位预览组件
 *
 * 以移动端屏幕比例展示图片，叠加可上下拖动的圆形框，
 * 用于设定移动端 App 中头像区域在图片上的垂直位置。
 */
export default function MobileCirclePreview({
  imageSrc,
  position,
  onPositionChange,
  disabled = false,
}: MobileCirclePreviewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const dragRef = useRef({
    startClientY: 0,
    startY: 0,
  });

  const circleSize = position.size || CIRCLE_SIZE;

  // ---- 拖拽：仅 Y 轴 ----

  const handleDragStart = useCallback(
    (_clientX: number, clientY: number) => {
      if (disabled) return;
      setIsDragging(true);
      dragRef.current = { startClientY: clientY, startY: position.y };
    },
    [disabled, position.y],
  );

  const handleDragMove = useCallback(
    (clientY: number) => {
      if (!isDragging || !containerRef.current) return;

      const h = containerRef.current.clientHeight;
      // 像素偏移 → 百分比
      const deltaY = (clientY - dragRef.current.startClientY) / h;

      // 圆圈高度占容器高度的比例（用于上下限位）
      const circleHeightRatio = circleSize * (containerRef.current.clientWidth / h);
      const minY = circleHeightRatio / 2;

      const newY = clamp(dragRef.current.startY + deltaY, minY, 1 - minY);
      onPositionChange({ ...position, y: newY });
    },
    [isDragging, circleSize, position, onPositionChange],
  );

  const handleDragEnd = useCallback(() => {
    setIsDragging(false);
  }, []);

  useEffect(() => {
    if (!isDragging) return;

    const onMouseMove = (e: MouseEvent) => {
      e.preventDefault();
      handleDragMove(e.clientY);
    };
    const onTouchMove = (e: TouchEvent) => {
      e.preventDefault();
      handleDragMove(e.touches[0].clientY);
    };
    const onUp = () => handleDragEnd();

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onUp);
    window.addEventListener('touchmove', onTouchMove, { passive: false });
    window.addEventListener('touchend', onUp);

    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onUp);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onUp);
    };
  }, [isDragging, handleDragMove, handleDragEnd]);

  const onMouseDown = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      handleDragStart(e.clientX, e.clientY);
    },
    [handleDragStart],
  );

  const onTouchStart = useCallback(
    (e: React.TouchEvent) => {
      const t = e.touches[0];
      handleDragStart(t.clientX, t.clientY);
    },
    [handleDragStart],
  );

  return (
    <div className="mobile-circle-preview">
      <div className="preview-tip">
        <i className="fas fa-arrows-alt-v" />
        <span>上下拖动圆圈，调整人物在移动端头像区域的显示高度</span>
      </div>

      <div
        className="preview-frame"
        ref={containerRef}
        style={{ aspectRatio: MOBILE_ASPECT }}
      >
        <img
          src={imageSrc}
          alt="形象预览"
          className="frame-image"
          draggable={false}
        />

        {/* 圆圈：水平居中固定，仅 Y 可拖动 */}
        <div
          className={`drag-circle${isDragging ? ' is-dragging' : ''}${disabled ? ' is-disabled' : ''}`}
          style={{
            left: '50%',
            top: `${position.y * 100}%`,
            width: `${circleSize * 100}%`,
          }}
          onMouseDown={onMouseDown}
          onTouchStart={onTouchStart}
        >
          <span className="circle-label">{Math.round(position.y * 100)}%</span>
        </div>
      </div>

      <div className="preview-hint">
        圆圈垂直位置：{Math.round(position.y * 100)}%
      </div>
    </div>
  );
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}
