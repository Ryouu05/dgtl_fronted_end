/**
 * axios 封装
 * 适配当前 React + Vite 项目，支持子路径部署与统一错误处理
 */
import axios from 'axios';

const DEFAULT_API_PATH = 'digitalhuman2d-api';
const TOKEN_STORAGE_KEY = 'token';
const AUTH_EXPIRE_AT_KEY = 'authExpireAt';

// Token刷新状态管理
let isRefreshing = false;
let refreshSubscribers = [];
let lastRefreshTime = 0;
const REFRESH_COOLDOWN = 60 * 1000; // 1分钟冷却时间

/**
 * 添加刷新等待订阅者
 */
function subscribeTokenRefresh(callback) {
  refreshSubscribers.push(callback);
}

/**
 * 通知所有订阅者刷新完成
 */
function onRefreshed(newToken) {
  refreshSubscribers.forEach(callback => callback(newToken));
  refreshSubscribers = [];
}

/**
 * 从认证API获取新的access token
 */
async function refreshAccessToken() {
  const refreshToken = localStorage.getItem('refreshToken') || sessionStorage.getItem('refreshToken');

  if (!refreshToken) {
    throw new Error('没有找到Refresh Token');
  }

  try {
    // 使用与主请求相同的baseURL
    const apiUrl = `${getApiBaseUrl()}/UserInfo/refreshToken`;

    const response = await axios.post(apiUrl, {
      refreshToken
    }, {
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (response.data.code === 200 && response.data.result) {
      const newToken = response.data.result.token || response.data.result.access_token;
      if (newToken) {
        // 更新存储的token
        const useLocalStorage = !!localStorage.getItem(TOKEN_STORAGE_KEY);
        if (useLocalStorage) {
          localStorage.setItem(TOKEN_STORAGE_KEY, newToken);
        } else {
          sessionStorage.setItem(TOKEN_STORAGE_KEY, newToken);
        }
        return newToken;
      }
    }
    throw new Error('刷新Token失败');
  } catch (error) {
    console.error('刷新Token异常:', error);
    throw error;
  }
}

function readAuthValue(key) {
  return localStorage.getItem(key) || sessionStorage.getItem(key) || '';
}

function clearAuthValue(key) {
  localStorage.removeItem(key);
  sessionStorage.removeItem(key);
}

function isAbsoluteUrl(url) {
  return /^https?:\/\//i.test(url);
}

function ensureTrailingSlash(url) {
  if (!url) return url;
  return url.endsWith('/') ? url : `${url}/`;
}

function normalizeRequestUrl(url) {
  if (!url) return url;
  if (isAbsoluteUrl(url)) return url;
  return String(url).replace(/^\/+/, '');
}

function withUploadSubdir(url, subdir = 'dhlive2d') {
  if (typeof url !== 'string' || !url) {
    return url;
  }

  const normalizedSubdir = subdir.replace(/^\/+|\/+$/g, '');
  if (!normalizedSubdir) {
    return url;
  }

  // 已包含子目录则直接返回（相对路径和完整URL都检查）
  if (url.includes(`/upload/${normalizedSubdir}/`)) {
    return url;
  }

  if (url.startsWith('/upload/')) {
    return url.replace('/upload/', `/upload/${normalizedSubdir}/`);
  }

  if (/^https?:\/\/[^/]+\/upload\//i.test(url)) {
    return url.replace(/(https?:\/\/[^/]+\/upload\/)/i, `$1${normalizedSubdir}/`);
  }

  return url;
}

function normalizeUploadUrls(value) {
  if (typeof value === 'string') {
    return withUploadSubdir(value);
  }

  if (Array.isArray(value)) {
    return value.map((item) => normalizeUploadUrls(item));
  }

  if (value && typeof value === 'object') {
    const normalized = {};
    Object.keys(value).forEach((key) => {
      normalized[key] = normalizeUploadUrls(value[key]);
    });
    return normalized;
  }

  return value;
}

/**
 * 动态获取 API 基础 URL
 * 支持开发环境、绝对地址、相对地址与子路径部署
 */
function getApiBaseUrl() {
  const envBaseUrl = import.meta.env.VITE_API_URL?.trim();

  if (import.meta.env.DEV) {
    return envBaseUrl || `/${DEFAULT_API_PATH}`;
  }

  if (!envBaseUrl) {
    return `./${DEFAULT_API_PATH}`;
  }

  if (isAbsoluteUrl(envBaseUrl)) {
    return envBaseUrl;
  }

  if (envBaseUrl.startsWith('/')) {
    return `${window.location.origin}${envBaseUrl}`;
  }

  return envBaseUrl;
}

function getErrorMessage(error) {
  if (typeof error === 'string') {
    return error;
  }

  if (!error || typeof error !== 'object') {
    return '请求失败';
  }

  return (
    error.message ||
    error.error_description ||
    error.msg ||
    '请求失败'
  );
}

function shouldAttachAppKey(url) {
  if (!url) {
    return false;
  }

  const normalizedUrl = normalizeRequestUrl(String(url));
  return (
    normalizedUrl.startsWith('dashscope/') ||
    normalizedUrl.startsWith('volcengine/') ||
    normalizedUrl.startsWith('comfyui/') ||
    normalizedUrl === 'apps' ||
    normalizedUrl.startsWith('apps/')
  );
}

function notifyError(message) {
  if (!message) {
    return;
  }

  console.error(`[API] ${message}`);

  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent('api:error', {
        detail: { message },
      }),
    );
  }
}

function handleUnauthorized(message = '登录状态失效，请重新登录') {
  clearAuthValue(TOKEN_STORAGE_KEY);
  clearAuthValue('refreshToken');
  clearAuthValue('isLoggedIn');
  clearAuthValue(AUTH_EXPIRE_AT_KEY);
  notifyError(message);

  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent('auth:expired', {
        detail: { message },
      }),
    );
  }
}

const service = axios.create({
  baseURL: ensureTrailingSlash(getApiBaseUrl()),
  headers: {},
});

service.interceptors.request.use(
  (config) => {
    const token = readAuthValue(TOKEN_STORAGE_KEY);
    const appKey = readAuthValue('userAppKey');

    if (token) {
      // 确保token格式正确
      config.headers.Authorization = token.trim();
      // 同时也设置token字段，兼容后端的不同验证方式
      config.headers.token = token.trim();
    }
    if (appKey && shouldAttachAppKey(config.url)) {
      config.headers['X-App-Key'] = appKey.trim();
    }

    // 构建完整的URL用于调试
    let fullUrl = config.url;
    if (config.params && Object.keys(config.params).length > 0) {
      const url = new URL(config.url, config.baseURL || window.location.origin);
      Object.keys(config.params).forEach(key => url.searchParams.set(key, String(config.params[key])));
      fullUrl = url.toString();
    }

    console.log('[API Request]', config.method?.toUpperCase(), config.url, {
      data: config.data,
      params: config.params,
      baseURL: config.baseURL,
      fullUrl: fullUrl
    });

    return config;
  },
  (error) => {
    console.error('[API Request Error]', error);
    return Promise.reject(error);
  },
);

/**
 * 获取当前用户信息
 */
function getCurrentUser() {
  try {
    return {
      id: readAuthValue('userId') || '',
      username: readAuthValue('username') || 'Anonymous',
      role: readAuthValue('userRole') || 'user'
    };
  } catch (e) {
    console.error('获取用户信息失败:', e);
  }
  return null;
}

/**
 * 记录操作日志
 */
function logOperation(config, response, isError = false) {
  try {
    const method = config.method?.toUpperCase();
    const url = config.url || '';
    
    // 只记录写操作 (POST, PUT, DELETE)
    if (!['POST', 'PUT', 'DELETE'].includes(method)) {
      return;
    }
    
    // 跳过登录和操作日志本身的请求
    if (url.includes('oauth/token') || url.includes('OperationLog')) {
      return;
    }
    
    // 解析模块和操作类型
    const pathParts = url.split('/').filter(p => p);
    const module = pathParts[0] || 'Unknown';
    const action = pathParts[1] || 'Unknown';
    
    // 映射到标准操作类型
    const operationMap = {
      'save': 'Create',
      'create': 'Create',
      'update': 'Update',
      'edit': 'Update',
      'remove': 'Delete',
      'delete': 'Delete',
      'toggle': 'ToggleStatus',
      'toggleStatus': 'ToggleStatus',
      'upload': 'Upload',
      'clone': 'Clone',
    };
    
    const operation = operationMap[action] || (method === 'POST' ? 'Create' : method === 'PUT' ? 'Update' : 'Delete');
    
    // 获取资源信息
    const responseData = response?.data;
    const resourceId = responseData?.result?.id || responseData?.id || config.data?.id || '-';
    const resourceName = responseData?.result?.name || responseData?.name || config.data?.name || '-';
    
    // 获取用户信息
    const user = getCurrentUser();
    
    // 构建日志数据
    const logData = {
      module: module,
      operation: operation,
      resourceId: String(resourceId),
      resourceName: String(resourceName),
      description: `${operation} ${module}: ${resourceName}`,
      status: isError ? 0 : 1,
      operatorId: user?.id || user?.userId || 'anonymous',
      operatorName: user?.username || user?.name || '匿名用户',
      ipAddress: typeof window !== 'undefined' ? (window.clientIP || '') : '',
      errorMessage: isError ? (responseData?.message || '操作失败') : '',
    };
    
    // 异步发送日志，不影响主流程
    service.post('/OperationLog/save', logData).catch(err => {
      console.error('记录操作日志失败:', err);
    });
    
  } catch (e) {
    console.error('构建操作日志失败:', e);
  }
}

service.interceptors.response.use(
  (response) => {
    if (response.config.responseType !== 'blob') {
      response.data = normalizeUploadUrls(response.data);
    }

    console.log('[API Response]', response.config.method?.toUpperCase(), response.config.url, {
      status: response.status,
      data: response.data,
      headers: response.headers
    });

    if (response.config.responseType === 'blob') {
      return response;
    }

    // 保存客户端IP地址到全局变量，用于操作日志记录
    const clientIP = response.headers['x-client-ip'];
    if (clientIP && typeof window !== 'undefined') {
      window.clientIP = clientIP;
    }

    const responseData = response.data;
    const requestUrl = response.config.url || '';

    if (requestUrl.includes('security-uaa/oauth/token')) {
      return response;
    }

    if (
      responseData &&
      typeof responseData === 'object' &&
      'code' in responseData &&
      responseData.code !== 200 &&
      responseData.code !== 0
    ) {
      if (requestUrl.includes('_search')) {
        return response;
      }

      const errorMessage = getErrorMessage(responseData);
      // 协议管理页首次进入时，未配置协议属于可预期场景，页面会使用默认内容兜底
      // 这里避免触发全局错误提示，减少控制台/Toast 噪音
      if (
        requestUrl.includes('Agreement/getCurrent') &&
        typeof errorMessage === 'string' &&
        errorMessage.toLowerCase().includes('agreement not found')
      ) {
        return Promise.reject(responseData);
      }
      notifyError(errorMessage);
      return Promise.reject(responseData);
    }

    // 操作日志由后端统一记录，前端不重复记录
    // logOperation(response.config, response, false);

    return response;
  },
  async (error) => {
    const status = error.response?.status;
    const responseData = error.response?.data;
    const originalRequest = error.config;

    // 处理401错误 - Token过期，尝试刷新
    if (status === 401 && !originalRequest._retry) {
      const refreshToken = readAuthValue('refreshToken');

      if (!refreshToken) {
        // 没有refresh token，直接清除认证并跳转登录
        handleUnauthorized('登录状态失效，请重新登录');
        return Promise.reject(responseData || error);
      }

      // 检查是否正在刷新
      if (isRefreshing) {
        // 如果正在刷新，将请求加入等待队列
        return new Promise((resolve, reject) => {
          subscribeTokenRefresh((newToken) => {
            if (newToken) {
              originalRequest.headers.Authorization = newToken;
              resolve(service(originalRequest));
            } else {
              reject(error);
            }
          });
        });
      }

      // 检查冷却时间
      const now = Date.now();
      if (now - lastRefreshTime < REFRESH_COOLDOWN) {
        console.log('[API] 刷新冷却中，跳过本次刷新');
        handleUnauthorized('登录状态失效，请重新登录');
        return Promise.reject(responseData || error);
      }

      // 标记正在刷新
      isRefreshing = true;
      lastRefreshTime = now;
      originalRequest._retry = true;

      try {
        console.log('[API] Access Token过期，开始刷新');

        // 刷新Token
        const newToken = await refreshAccessToken();

        // 标记刷新完成
        isRefreshing = false;

        // 通知所有等待的请求
        onRefreshed(newToken);

        // 重试当前请求
        originalRequest.headers.Authorization = newToken;
        return service(originalRequest);

      } catch (refreshError) {
        // 刷新失败，清除认证信息
        isRefreshing = false;
        console.error('[API] Token刷新失败:', refreshError);

        // 清除所有认证信息
        clearAuthValue(TOKEN_STORAGE_KEY);
        clearAuthValue('refreshToken');
        clearAuthValue('isLoggedIn');
        clearAuthValue(AUTH_EXPIRE_AT_KEY);
        clearAuthValue('username');
        clearAuthValue('userRole');
        clearAuthValue('userId');

        // 通知用户并跳转登录
        notifyError('登录已过期，请重新登录');

        if (typeof window !== 'undefined') {
          window.dispatchEvent(
            new CustomEvent('auth:expired', {
              detail: { message: '登录已过期，请重新登录' },
            })
          );
        }

        return Promise.reject(refreshError);
      }
    }

    // 非401错误或其他情况
    const errorMessage = getErrorMessage(responseData || error.message);

    if (status === 404) {
      notifyError('请求地址不存在，请检查接口路径');
    } else if (status !== 401) {
      notifyError(errorMessage);
    }

    // 操作日志由后端统一记录，前端不重复记录
    // if (error.config) {
    //   logOperation(error.config, error.response, true);
    // }

    return Promise.reject(responseData || error);
  },
);

/**
 * get 方法，对应 GET 请求
 * @param {string} url 请求地址
 * @param {object} params 请求参数
 * @param {import('axios').ResponseType} [responseType] 响应类型
 */
export function get(url, params, responseType) {
  const normalizedUrl = normalizeRequestUrl(url);
  return service
    .get(normalizedUrl, {
      params,
      responseType,
    })
    .then((response) => response.data)
    .catch((error) => Promise.reject(error));
}

/**
 * post 方法，对应 POST 请求
 * @param {string} url 请求地址
 * @param {object|FormData} params 请求参数
 * @param {import('axios').ResponseType} [responseType] 响应类型
 * @param {import('axios').AxiosProgressEventHandler} [onUploadProgress] 上传进度回调
 */
export function post(url, params, responseType, onUploadProgress) {
  const normalizedUrl = normalizeRequestUrl(url);
  // 如果是 FormData，让 axios 自动设置 multipart/form-data
  // 否则设置 application/json
  const headers = params instanceof FormData ? {} : { 'Content-Type': 'application/json' };

  return service
    .post(normalizedUrl, params, {
      responseType,
      onUploadProgress,
      headers,
    })
    .then((response) => {
      if (responseType === 'blob') {
        return response;
      }

      return response.data;
    })
    .catch((error) => Promise.reject(error));
}

/**
 * REST 风格 GET 请求
 * @param {string} url 请求地址
 * @param {string|number} [params] 路径参数
 */
export function rest(url, params) {
  const normalizedUrl = normalizeRequestUrl(url);
  const requestUrl = params ? `${normalizedUrl}/${params}` : normalizedUrl;

  return service
    .get(requestUrl)
    .then((response) => response.data)
    .catch((error) => Promise.reject(error));
}

/**
 * delete 方法，对应 DELETE 请求
 * @param {string} url 请求地址
 * @param {object} [params] 请求参数
 */
export function del(url, params) {
  const normalizedUrl = normalizeRequestUrl(url);
  return service
    .delete(normalizedUrl, {
      params,
    })
    .then((response) => response.data)
    .catch((error) => Promise.reject(error));
}

export default service;
