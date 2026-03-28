import { useState, type ImgHTMLAttributes } from 'react';
import { getFullImageUrl } from '@/utils/image';
import './index.scss';

interface ImageDisplayProps extends Omit<ImgHTMLAttributes<HTMLImageElement>, 'src'> {
  // 图片 URL（可以是完整URL或后端返回的相对路径）
  src?: string | null;
  // 备用图片 URL
  fallbackSrc?: string;
  // 占位符图标（FontAwesome 类名）
  placeholderIcon?: string;
  // 占位符文本
  placeholderText?: string;
  // 是否显示加载状态
  showLoading?: boolean;
  // 容器类名
  containerClassName?: string;
}

/**
 * 通用图片显示组件
 * 自动处理图片 URL 拼接、加载失败、占位符等
 */
export default function BaseImage({
  src,
  fallbackSrc,
  placeholderIcon = 'fas fa-image',
  placeholderText,
  showLoading = false,
  containerClassName = '',
  alt = '图片',
  className = '',
  ...imgProps
}: ImageDisplayProps) {
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  // 获取完整的图片 URL
  const fullImageUrl = getFullImageUrl(src);
  const fullFallbackUrl = fallbackSrc ? getFullImageUrl(fallbackSrc) : '';

  // 处理图片加载成功
  const handleLoad = () => {
    setIsLoading(false);
    setHasError(false);
  };

  // 处理图片加载失败
  const handleError = (e: React.SyntheticEvent<HTMLImageElement>) => {
    setIsLoading(false);

    // 如果有备用图片且当前不是备用图片，尝试加载备用图片
    if (fullFallbackUrl && e.currentTarget.src !== fullFallbackUrl) {
      e.currentTarget.src = fullFallbackUrl;
      return;
    }

    // 否则显示占位符
    setHasError(true);
  };

  // 如果没有图片 URL，直接显示占位符
  if (!fullImageUrl) {
    return (
      <div className={`image-display-placeholder ${containerClassName}`}>
        <i className={placeholderIcon}></i>
        {placeholderText && <span className="placeholder-text">{placeholderText}</span>}
      </div>
    );
  }

  return (
    <div className={`image-display-container ${containerClassName}`}>
      {/* 加载状态 */}
      {showLoading && isLoading && (
        <div className="image-display-loading">
          <i className="fas fa-spinner fa-spin"></i>
        </div>
      )}

      {/* 图片 */}
      {!hasError && (
        <img
          src={fullImageUrl}
          alt={alt}
          className={`image-display-img ${className}`}
          onLoad={handleLoad}
          onError={handleError}
          style={{ display: isLoading ? 'none' : 'block' }}
          {...imgProps}
        />
      )}

      {/* 加载失败占位符 */}
      {hasError && (
        <div className="image-display-placeholder">
          <i className={placeholderIcon}></i>
          {placeholderText && <span className="placeholder-text">{placeholderText}</span>}
        </div>
      )}
    </div>
  );
}
