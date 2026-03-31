/**
 * axios 封装
 * 适配当前 React + Vite 项目，支持子路径部署与统一错误处理
 */
import axios from 'axios';

const DEFAULT_API_PATH = 'digitalhuman2d-api';
const TOKEN_STORAGE_KEY = 'token';
const AUTH_EXPIRE_AT_KEY = 'authExpireAt';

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
  baseURL: getApiBaseUrl(),
  headers: {},
});

service.interceptors.request.use(
  (config) => {
    const token = readAuthValue(TOKEN_STORAGE_KEY);

    if (token) {
      config.headers.Authorization = token;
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
    console.log('[API Response]', response.config.method?.toUpperCase(), response.config.url, {
      status: response.status,
      data: response.data,
      headers: response.headers
    });

    if (response.config.responseType === 'blob') {
      return response;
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
      responseData.code !== 200
    ) {
      if (requestUrl.includes('_search')) {
        return response;
      }

      const errorMessage = getErrorMessage(responseData);
      notifyError(errorMessage);
      return Promise.reject(responseData);
    }
    
    // 记录成功的操作日志
    logOperation(response.config, response, false);

    return response;
  },
  (error) => {
    const status = error.response?.status;
    const responseData = error.response?.data;
    const errorMessage = getErrorMessage(responseData || error.message);

    if (status === 401) {
      handleUnauthorized(errorMessage);
    } else if (status === 404) {
      notifyError('请求地址不存在，请检查接口路径');
    } else {
      notifyError(errorMessage);
    }
    
    // 记录失败的操作日志
    if (error.config) {
      logOperation(error.config, error.response, true);
    }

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
  return service
    .get(url, {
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
  // 如果是 FormData，让 axios 自动设置 multipart/form-data
  // 否则设置 application/json
  const headers = params instanceof FormData ? {} : { 'Content-Type': 'application/json' };

  return service
    .post(url, params, {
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
  const requestUrl = params ? `${url}/${params}` : url;

  return service
    .get(requestUrl)
    .then((response) => response.data)
    .catch((error) => Promise.reject(error));
}

export default service;
