import axios from "axios";

const API_ORIGIN = import.meta.env.VITE_API_URL || "http://localhost:8080";

export const TOKEN_KEY = "eventhub_token";
export const AUTH_LOGOUT_EVENT = "eventhub:auth-logout";

/** Turns a server-relative path like /uploads/logos/x.png into an absolute URL. */
export const assetUrl = (path) => {
  if (!path) return null;
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  return `${API_ORIGIN}${path}`;
};

/** Normalizes any Axios error into { message, fieldErrors }. */
export const parseApiError = (error) => {
  if (!error.response) {
    return {
      message: "Cannot reach the server. Please check that the backend is running.",
      fieldErrors: {},
    };
  }
  const data = error.response.data || {};
  return {
    message: data.message || "Something went wrong. Please try again.",
    fieldErrors: data.errors || {},
  };
};

const api = axios.create({
  baseURL: `${API_ORIGIN}/api`,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || "";
    // Expired/invalid token on a protected call: clear session and notify the app.
    if (status === 401 && !url.startsWith("/auth/")) {
      localStorage.removeItem(TOKEN_KEY);
      window.dispatchEvent(new Event(AUTH_LOGOUT_EVENT));
    }
    return Promise.reject(error);
  }
);

export default api;