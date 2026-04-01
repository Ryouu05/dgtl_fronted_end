/**
 * Token 管理模块
 * 负责Token的刷新、存储和验证
 */
import { RefreshToken } from '@/api/auth';

const TOKEN_KEY = 'token';
const REFRESH_TOKEN_KEY = 'refreshToken';
const AUTH_EXPIRE_AT_KEY = 'authExpireAt';

// Token刷新相关常量
const ACCESS_TOKEN_THRESHOLD = 10 * 60 * 1000; // 10分钟（毫秒）
const REFRESH_COOLDOWN = 60 * 1000; // 刷新冷却时间1分钟

// 刷新状态管理
let isRefreshing = false;
let refreshPromise: Promise<boolean> | null = null;
let lastRefreshTime = 0;

/**
 * 从localStorage或sessionStorage读取认证信息
 */
function readAuthValue(key: string): string {
  return localStorage.getItem(key) || sessionStorage.getItem(key) || '';
}

/**
 * 保存认证信息到指定的存储
 */
function saveAuthValue(key: string, value: string, useLocalStorage: boolean): void {
  if (useLocalStorage) {
    localStorage.setItem(key, value);
  } else {
    sessionStorage.setItem(key, value);
  }
}

/**
 * 获取当前存储类型（localStorage vs sessionStorage）
 */
function getCurrentStorageType(): boolean {
  const token = localStorage.getItem(TOKEN_KEY);
  return !!token; // 如果localStorage中有token，使用localStorage，否则使用sessionStorage
}

/**
 * 检查Access Token是否需要刷新
 * 剩余时间少于阈值时返回true
 */
function shouldRefreshToken(): boolean {
  const expireAt = readAuthValue(AUTH_EXPIRE_AT_KEY);
  if (!expireAt) {
    return false;
  }

  const expireTime = parseInt(expireAt, 10);
  const now = Date.now();
  const remainingTime = expireTime - now;

  // 如果剩余时间少于阈值，需要刷新
  return remainingTime < ACCESS_TOKEN_THRESHOLD;
}

/**
 * 刷新Access Token
 * @returns 刷新是否成功
 */
async function refreshAccessToken(): Promise<boolean> {
  // 检查是否正在刷新
  if (isRefreshing && refreshPromise) {
    return refreshPromise;
  }

  // 检查冷却时间
  const now = Date.now();
  if (now - lastRefreshTime < REFRESH_COOLDOWN) {
    console.log('[TokenManager] 刷新冷却中，跳过本次刷新');
    return false;
  }

  // 获取refresh token
  const refreshToken = readAuthValue(REFRESH_TOKEN_KEY);
  if (!refreshToken) {
    console.error('[TokenManager] 没有找到Refresh Token');
    return false;
  }

  // 开始刷新流程
  isRefreshing = true;
  lastRefreshTime = now;

  refreshPromise = (async () => {
    try {
      console.log('[TokenManager] 开始刷新Access Token');

      const response = await RefreshToken({ refreshToken });

      if (response.code === 200 && response.result) {
        const newToken = response.result.token || response.result.access_token;

        if (newToken) {
          // 保存新的access token
          const useLocalStorage = getCurrentStorageType();
          saveAuthValue(TOKEN_KEY, newToken, useLocalStorage);

          // 更新过期时间（保持原有的过期时间逻辑）
          const expireAt = readAuthValue(AUTH_EXPIRE_AT_KEY);
          if (expireAt) {
            saveAuthValue(AUTH_EXPIRE_AT_KEY, expireAt, useLocalStorage);
          }

          console.log('[TokenManager] Access Token刷新成功');
          return true;
        }
      }

      console.error('[TokenManager] 刷新失败：', response.message);
      return false;

    } catch (error) {
      console.error('[TokenManager] 刷新异常：', error);
      return false;

    } finally {
      // 重置刷新状态
      isRefreshing = false;
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

/**
 * 主动检查并刷新Token
 * 在用户活动时定期调用此函数
 */
export async function checkAndRefreshToken(): Promise<boolean> {
  // 如果没有token或已过期，不进行刷新
  if (!readAuthValue(TOKEN_KEY)) {
    return false;
  }

  // 检查是否需要刷新
  if (shouldRefreshToken()) {
    console.log('[TokenManager] Access Token即将过期，开始刷新');
    return await refreshAccessToken();
  }

  return false;
}

/**
 * 强制刷新Token（忽略冷却时间）
 */
export async function forceRefreshToken(): Promise<boolean> {
  lastRefreshTime = 0; // 重置冷却时间
  return await refreshAccessToken();
}

/**
 * 清除所有认证信息
 */
export function clearAllTokens(): void {
  const keys = [TOKEN_KEY, REFRESH_TOKEN_KEY, AUTH_EXPIRE_AT_KEY, 'isLoggedIn', 'username', 'userRole', 'userId'];
  keys.forEach(key => {
    localStorage.removeItem(key);
    sessionStorage.removeItem(key);
  });
}

/**
 * 获取当前Access Token
 */
export function getAccessToken(): string {
  return readAuthValue(TOKEN_KEY);
}

/**
 * 获取当前Refresh Token
 */
export function getRefreshToken(): string {
  return readAuthValue(REFRESH_TOKEN_KEY);
}
