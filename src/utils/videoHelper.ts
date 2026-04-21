/**
 * 视频播放工具类
 * 处理不同浏览器/设备的视频格式兼容性问题
 * 特别针对 iOS Safari 对 WebM 格式不支持的情况
 *
 * 工作流程：
 * 1. 用户上传 WebM 视频
 * 2. 后端触发转码任务，异步生成 MOV
 * 3. movUrl 在转码完成后才有值
 */

/**
 * 检测是否为 iOS 设备
 * iOS Safari 不支持 WebM 格式，需要使用 MP4/MOV 格式
 */
export const isIOS = (): boolean => {
  if (typeof navigator === 'undefined') {
    return false;
  }
  return /iPad|iPhone|iPod/.test(navigator.userAgent) &&
         !(window as any).MSStream;
};

/**
 * 检测是否为 Safari 浏览器（包括 iOS Safari）
 */
export const isSafari = (): boolean => {
  if (typeof navigator === 'undefined') {
    return false;
  }
  const ua = navigator.userAgent;
  return /Safari/.test(ua) && !/Chrome|CriOS|FxiOS|EdgiOS/.test(ua);
};

/**
 * 检查 MOV 视频是否可用（转码完成）
 */
export const isMovAvailable = (movUrl: string | undefined): boolean => {
  return Boolean(movUrl && movUrl.trim() !== '' && movUrl !== 'null' && movUrl !== 'undefined');
};

/**
 * 根据 URL 判断视频格式
 */
export const getVideoFormatFromUrl = (url: string): 'webm' | 'mp4' | 'mov' | 'unknown' => {
  if (!url) return 'unknown';
  const ext = url.split('.').pop()?.toLowerCase().split('?')[0] || '';
  if (ext === 'webm') return 'webm';
  if (ext === 'mp4') return 'mp4';
  if (ext === 'mov') return 'mov';
  return 'unknown';
};

/**
 * 根据设备类型获取最合适的视频 URL
 *
 * @param videoUrl - 通用视频 URL（通常是 WebM 格式）
 * @param movUrl - iOS 兼容视频 URL（MP4/MOV 格式，转码完成后才有值）
 * @returns 适合当前设备的视频 URL
 *
 * @example
 * const url = getDeviceOptimalVideoUrl(video.videoUrl, video.movUrl);
 * <video src={url} />
 */
export const getDeviceOptimalVideoUrl = (
  videoUrl: string | undefined,
  movUrl: string | undefined
): string => {
  // 优先使用有值的 URL
  const hasVideoUrl = Boolean(videoUrl && videoUrl.trim() !== '');
  const hasMovUrl = isMovAvailable(movUrl);

  // iOS 设备优先使用 movUrl (MP4/MOV)
  if (isIOS() || isSafari()) {
    // 如果 MOV 已转码完成，使用 MOV
    if (hasMovUrl) {
      return movUrl!;
    }
    // 如果 MOV 还在转码中，iOS 只能使用 WebM（可能无法播放，但至少显示）
    // 建议：前端可以显示"视频转码中"提示
    if (hasVideoUrl) {
      return videoUrl!;
    }
    // 两个都没有，返回空
    return '';
  }

  // 其他设备使用 videoUrl (WebM)
  return videoUrl || movUrl || '';
};

/**
 * 检查视频在当前设备是否可以播放
 */
export const canPlayOnCurrentDevice = (
  videoUrl: string | undefined,
  movUrl: string | undefined
): { canPlay: boolean; reason?: string; isTranscoding: boolean } => {
  const hasVideoUrl = Boolean(videoUrl && videoUrl.trim() !== '');
  const hasMovUrl = isMovAvailable(movUrl);

  // iOS 设备
  if (isIOS()) {
    if (hasMovUrl) {
      return { canPlay: true, isTranscoding: false };
    }
    if (hasVideoUrl) {
      // iOS 有 WebM 但没有 MOV，转码中或失败
      return {
        canPlay: false,
        reason: 'iOS 不支持 WebM 格式，正在转码中...',
        isTranscoding: true
      };
    }
    return { canPlay: false, reason: '暂无视频', isTranscoding: false };
  }

  // Safari 桌面
  if (isSafari()) {
    if (hasMovUrl) {
      return { canPlay: true, isTranscoding: false };
    }
    // Safari 桌面可能支持某些 WebM，但 MOV 更兼容
    return { canPlay: hasVideoUrl, isTranscoding: !hasMovUrl };
  }

  // 其他浏览器
  return { canPlay: hasVideoUrl || hasMovUrl, isTranscoding: false };
};

/**
 * 获取视频标签的必需属性（针对 iOS 兼容）
 */
export const getRequiredVideoProps = () => ({
  playsInline: true,
  webkitPlaysInline: 'true' as const,
  // iOS 需要 muted 才能自动播放
});

/**
 * 检测视频是否可播放（格式兼容性检查）
 */
export const canPlayVideoFormat = (mimeType: string): boolean => {
  if (typeof document === 'undefined') {
    return true;
  }

  const video = document.createElement('video');
  return video.canPlayType(mimeType) !== '';
};

/**
 * 获取当前设备支持的首选视频 MIME 类型
 */
export const getPreferredVideoMimeType = (): string => {
  if (isIOS() || isSafari()) {
    return 'video/mp4'; // iOS/Safari 首选 MP4
  }
  return 'video/webm'; // 其他浏览器首选 WebM
};
