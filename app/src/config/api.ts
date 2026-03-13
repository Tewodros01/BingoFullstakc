export const API_CONFIG = {
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:3000/api/v1",
  wsURL: import.meta.env.VITE_WS_URL || "http://localhost:3000",
  timeout: 10000,
};
