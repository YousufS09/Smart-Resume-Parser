import axios from 'axios';
import { clearSession, getStoredToken } from './authStorage';

const trimTrailingSlash = (value) => value.replace(/\/+$/, '');

export const normalizeApiBaseUrl = (value) => {
  const trimmedBase = trimTrailingSlash(value);

  if (!trimmedBase) {
    return '';
  }

  try {
    const parsedUrl = new URL(trimmedBase);
    const pathname = parsedUrl.pathname.replace(/\/+$/, '');

    if (pathname === '' || pathname === '/' || pathname === '/api' || pathname === '/api/parse') {
      return `${parsedUrl.origin}/api/parse`;
    }

    return trimmedBase;
  } catch {
    if (trimmedBase === '/api' || trimmedBase === '/api/parse') {
      return '/api/parse';
    }

    return trimmedBase;
  }
};

const getApiBaseUrl = () => {
  const configuredBase = import.meta.env.VITE_RESUME_API_BASE_URL;
  const defaultBase = 'http://localhost:3000/api/parse';

  return normalizeApiBaseUrl(configuredBase || defaultBase);
};

const getApiTimeoutMs = () => {
  const configuredTimeout = Number(import.meta.env.VITE_RESUME_API_TIMEOUT_MS);
  return Number.isFinite(configuredTimeout) && configuredTimeout > 0 ? configuredTimeout : 120000;
};

const apiBaseUrl = getApiBaseUrl();

// The auth routes sit next to the resume routes: .../api/parse -> .../api/auth
export const toAuthBaseUrl = (parseBaseUrl) => parseBaseUrl.replace(/\/parse$/, '/auth');

const apiClient = axios.create({
  baseURL: apiBaseUrl,
  timeout: getApiTimeoutMs(),
});

const authClient = axios.create({
  baseURL: toAuthBaseUrl(apiBaseUrl),
  timeout: getApiTimeoutMs(),
});

// Called when the server rejects the token (expired or invalid); AuthProvider sets it to log out.
let unauthorizedHandler = null;
export const setUnauthorizedHandler = (handler) => {
  unauthorizedHandler = handler;
};

const attachToken = (config) => {
  const token = getStoredToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
};

const handleUnauthorized = (error) => {
  if (axios.isAxiosError(error) && error.response?.status === 401) {
    clearSession();
    unauthorizedHandler?.();
  }
  return Promise.reject(error);
};

apiClient.interceptors.request.use(attachToken);
apiClient.interceptors.response.use((response) => response, handleUnauthorized);
authClient.interceptors.request.use(attachToken);

const extractErrorMessage = (error) => {
  if (axios.isAxiosError(error)) {
    return (
      error.response?.data?.error?.message ||
      error.response?.data?.message ||
      error.message ||
      'Request failed'
    );
  }

  if (error instanceof Error) {
    return error.message;
  }

  return 'Unexpected error';
};

/**
 * Reads the file name from a Content-Disposition header. The UTF-8 form (filename*=UTF-8''...) is preferred,
 * because the plain filename="..." replaces non-ASCII characters such as "é" with "?".
 */
export const getFileNameFromDisposition = (header) => {
  if (!header) {
    return null;
  }

  const encoded = header.match(/filename\*\s*=\s*(?:UTF-8|utf-8)''([^;]+)/);
  if (encoded) {
    try {
      return decodeURIComponent(encoded[1].trim().replace(/^"|"$/g, ''));
    } catch {
      // Malformed encoding: fall back to the plain name
    }
  }

  const plain = header.match(/filename\s*=\s*"([^"]*)"|filename\s*=\s*([^;]+)/);
  const name = plain ? (plain[1] ?? plain[2]).trim() : '';
  return name || null;
};

const withFormData = (file) => {
  const formData = new FormData();
  formData.append('resume', file);
  return formData;
};

export const resumeApi = {
  // onProgress receives the upload progress from 0 to 100
  async uploadResume(file, onProgress) {
    const response = await apiClient.post('/upload', withFormData(file), {
      onUploadProgress: (event) => {
        if (onProgress && event.total) {
          onProgress(Math.round((event.loaded / event.total) * 100));
        }
      },
    });
    return response.data;
  },

  async parseResume(file) {
    const response = await apiClient.post('/resume', withFormData(file));
    return response.data;
  },

  async parseUploadedResume(resumeId) {
    const response = await apiClient.post(`/resumes/${resumeId}/parse`);
    return response.data;
  },

  async reparseResume(resumeId) {
    const response = await apiClient.post(`/resumes/${resumeId}/reparse`);
    return response.data;
  },

  // Without params the full list is returned; pass { limit, offset } to page through it.
  async getParsedResumes(params = {}) {
    const response = await apiClient.get('/resumes', { params });
    return response.data;
  },

  async getParsedResumeById(resumeId) {
    const response = await apiClient.get(`/resumes/${resumeId}`);
    return response.data;
  },

  // data has the same shape as a parsed resume's "data" field
  async updateResume(resumeId, data) {
    const response = await apiClient.put(`/resumes/${resumeId}`, data);
    return response.data;
  },

  async deleteResume(resumeId) {
    const response = await apiClient.delete(`/resumes/${resumeId}`);
    return response.data;
  },

  // The file needs the login token, so it is fetched as a blob instead of opened as a plain link.
  async downloadResumeFile(resumeId, fallbackName = 'resume') {
    let response;
    try {
      response = await apiClient.get(`/resumes/${resumeId}/file`, { responseType: 'blob' });
    } catch (error) {
      // Error bodies arrive as a Blob too; turn them back into JSON so the message can be shown
      if (error.response?.data instanceof Blob) {
        try {
          error.response.data = JSON.parse(await error.response.data.text());
        } catch {
          // Not JSON: keep the generic message
        }
      }
      throw error;
    }

    const fileName = getFileNameFromDisposition(response.headers['content-disposition']) || fallbackName;

    const url = URL.createObjectURL(response.data);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  },
};

export const authApi = {
  async register({ email, password, fullName }) {
    const response = await authClient.post('/register', { email, password, fullName });
    return response.data.data;
  },

  async login({ email, password }) {
    const response = await authClient.post('/login', { email, password });
    return response.data.data;
  },

  async me() {
    const response = await authClient.get('/me');
    return response.data.data.user;
  },

  async forgotPassword({ email }) {
    const response = await authClient.post('/forgot-password', { email });
    return response.data.message;
  },

  async resetPassword({ token, password }) {
    const response = await authClient.post('/reset-password', { token, password });
    return response.data.data;
  },
};

export { extractErrorMessage };
