import axios, { type AxiosInstance } from "axios";
import { API_CONFIG } from "../config/api";

class ApiService {
  private client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      baseURL: API_CONFIG.baseURL,
      timeout: API_CONFIG.timeout,
      headers: {
        "Content-Type": "application/json",
      },
    });

    this.client.interceptors.request.use((config) => {
      const token = localStorage.getItem("access_token");
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    });

    this.client.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401) {
          localStorage.removeItem("access_token");
          window.location.href = "/";
        }
        return Promise.reject(error);
      },
    );
  }

  async register(data: {
    username: string;
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    phone?: string;
  }) {
    const response = await this.client.post("/auth/register", data);
    return response.data;
  }

  async login(email: string, password: string) {
    const response = await this.client.post("/auth/login", { email, password });
    return response.data;
  }

  async getProfile() {
    const response = await this.client.get("/auth/profile");
    return response.data;
  }

  async getActiveRooms() {
    const response = await this.client.get("/game/rooms");
    return response.data;
  }

  async getRoom(roomId: string) {
    const response = await this.client.get(`/game/rooms/${roomId}`);
    return response.data;
  }

  async getMyGameHistory(limit: number = 50) {
    const response = await this.client.get("/game/history/me", {
      params: { limit },
    });
    return response.data;
  }

  async getMyStats() {
    const response = await this.client.get("/game/stats/me");
    return response.data;
  }
}

export const apiService = new ApiService();
