import axios from "axios";

/** Axios instance for the MedStock API. Reads the admin token each time, so a new login is picked up. */
export const api = axios.create({
  baseURL: import.meta.env.VITE_REACT_APP_BASE_URL,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("medstock_admin_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

/** The message the API sent back, or a fallback. */
export function errorMessage(
  error: unknown,
  fallback = "Something went wrong. Please try again.",
) {
  const message = axios.isAxiosError(error)
    ? error.response?.data?.message
    : undefined;
  if (Array.isArray(message)) return message.join(", ");
  return typeof message === "string" && message ? message : fallback;
}
