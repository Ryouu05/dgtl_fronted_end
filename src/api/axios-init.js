/**
 * axios 封装
 * 适配当前 React + Vite 项目，支持子路径部署与统一错误处理
 */
import axios from 'axios';

const DEFAULT_API_PATH = 'digitalhuman2d-api';
const TOKEN_STORAGE_KEY = 'token';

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
  localStorage.removeItem(TOKEN_STORAGE_KEY);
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
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);

    if (token) {
      config.headers.Authorization = token;
    }

    console.log('[API Request]', config.method?.toUpperCase(), config.url, {
      data: config.data,
      params: config.params,
      baseURL: config.baseURL
    });

    return config;
  },
  (error) => {
    console.error('[API Request Error]', error);
    return Promise.reject(error);
  },
);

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
