import { useState, type ImgHTMLAttributes } from 'react';
import { getFullImageUrl } from '@/utils/image';
import { withoutUploadSubdir } from '@/utils/upload-url';
import './index.scss';

interface ImageDisplayProps extends Omit<ImgHTMLAttributes<HTMLImageElement>, 'src'> {
  src?: string | null;
  fallbackSrc?: string;
  placeholderIcon?: string;
  placeholderText?: string;
  showLoading?: boolean;
  containerClassName?: string;
}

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
  const [hasTriedAltSrc, setHasTriedAltSrc] = useState(false);

  const fullImageUrl = getFullImageUrl(src);
  const fullFallbackUrl = fallbackSrc ? getFullImageUrl(fallbackSrc) : '';
  const altImageUrl = getFullImageUrl(withoutUploadSubdir(src));

  const handleLoad = () => {
    setIsLoading(false);
    setHasError(false);
    setHasTriedAltSrc(false);
  };

  const handleError = (e: React.SyntheticEvent<HTMLImageElement>) => {
    setIsLoading(false);

    if (!hasTriedAltSrc && altImageUrl && altImageUrl !== e.currentTarget.src) {
      setHasTriedAltSrc(true);
      e.currentTarget.src = altImageUrl;
      return;
    }

    if (fullFallbackUrl && e.currentTarget.src !== fullFallbackUrl) {
      e.currentTarget.src = fullFallbackUrl;
      return;
    }

    setHasError(true);
  };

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
      {showLoading && isLoading && (
        <div className="image-display-loading">
          <i className="fas fa-spinner fa-spin"></i>
        </div>
      )}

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

      {hasError && (
        <div className="image-display-placeholder">
          <i className={placeholderIcon}></i>
          {placeholderText && <span className="placeholder-text">{placeholderText}</span>}
        </div>
      )}
    </div>
  );
}
