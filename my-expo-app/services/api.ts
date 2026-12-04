import axios from 'axios';

// Backend running on the development machine (phone must be on the same Wi-Fi)
// Find the IP with `ipconfig` (IPv4 Address). Laravel is served by
// `php artisan serve` on port 8000; Apache on port 80 is not used here.
const LOCAL_IP = '10.185.172.139';
const LOCAL_PORT = 8000;
const LOCAL_ROOT = `http://${LOCAL_IP}:${LOCAL_PORT}`;
const PROD_ROOT = 'https://app.chithodehappykids.com';

// Build-time overrides (set in codemagic.yaml / EAS):
//   EXPO_PUBLIC_USE_LOCAL_BACKEND="true"  -> use the machine above
//   EXPO_PUBLIC_API_URL="http://.../api"   -> exact URL, wins over everything
const USE_LOCAL = process.env.EXPO_PUBLIC_USE_LOCAL_BACKEND === 'true';
const API_URL = process.env.EXPO_PUBLIC_API_URL || (USE_LOCAL ? `${LOCAL_ROOT}/api` : `${PROD_ROOT}/api`);

// Used for storage / media URLs (API_URL without the trailing /api)
const API_ROOT = API_URL.replace(/\/api\/?$/, '');


const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

export const setAuthToken = (token: string | null) => {
  if (token) {
    api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  } else {
    delete api.defaults.headers.common['Authorization'];
  }
};

/**
 * Resolves a media path to a full URL.
 * Handles:
 * - Full URLs (http/https)
 * - Base64 strings
 * - Relative paths (announcements/img.jpg)
 * - Paths with storage/ prefix
 */
export const getMediaUrl = (path: string | undefined): string | undefined => {
  if (!path) return undefined;
  if (path.startsWith('http') || path.startsWith('data:')) return path;
  
  // Normalize: remove leading slashes and handle backslashes
  const clean = path.trim().replace(/\\/g, '/').replace(/^\/+/, '');
  
  // Return the path relative to the domain root's storage
  const baseStorageUrl = `${API_ROOT}/storage`;
    
  return `${baseStorageUrl}/${clean.replace(/^storage\//i, '')}`;
};

/**
 * Prepares a FormData object for file uploads.
 */
export const getFormData = (uri: string, name: string = 'file', type: string = 'image/jpeg') => {
  const formData = new FormData();
  const filename = uri.split('/').pop() || 'upload.jpg';
  const match = /\.(\w+)$/.exec(filename);
  const ext = match ? match[1] : 'jpg';
  
  // @ts-ignore
  formData.append(name, {
    uri,
    name: filename,
    type: type.includes('/') ? type : `image/${ext}`,
  });
  
  return formData;
};

export default api;
