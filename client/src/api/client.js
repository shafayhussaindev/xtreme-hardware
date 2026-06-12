import axios from 'axios';

// Base URL of the backend. Defined in client/.env (VITE_API_URL).
export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

// A single configured Axios instance used across the app.
const api = axios.create({
  baseURL: `${API_URL}/api`,
});

// In-memory bearer token. Auth state lives in React (AuthContext); this
// lets non-React modules (interceptors) read the current token.
let authToken = null;
export function setAuthToken(token) {
  authToken = token;
}

api.interceptors.request.use((cfg) => {
  if (authToken) {
    cfg.headers.Authorization = `Bearer ${authToken}`;
  }
  return cfg;
});

// Turn an image_url stored as "/uploads/x.png" into an absolute URL.
export function resolveImage(imageUrl) {
  if (!imageUrl) return null;
  if (/^https?:\/\//i.test(imageUrl)) return imageUrl;
  return `${API_URL}${imageUrl}`;
}

export default api;
