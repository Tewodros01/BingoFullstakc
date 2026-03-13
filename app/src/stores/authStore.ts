import { create } from "zustand";
import { persist } from "zustand/middleware";
import { apiService } from "../services/api.service";
import { socketService } from "../services/socket.service";
import { type AuthResponse, type BackendUser, type User } from "../types/game";

interface AuthState {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  error: string | null;
  register: (data: {
    username: string;
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    phone?: string;
  }) => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  loadProfile: () => Promise<void>;
  clearError: () => void;
}

const mapBackendUserToUser = (backendUser: BackendUser): User => ({
  id: backendUser.id,
  username: backendUser.username,
  email: backendUser.email,
  avatar: backendUser.avatar,
  gamesPlayed: backendUser.gamesPlayed,
  gamesWon: backendUser.gamesWon,
  joinedAt: backendUser.joinedAt,
  role: backendUser.role,
  firstName: backendUser.firstName,
  lastName: backendUser.lastName,
  phone: backendUser.phone,
});

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      isLoading: false,
      error: null,

      register: async (data) => {
        set({ isLoading: true, error: null });
        try {
          const response: AuthResponse = await apiService.register(data);

          localStorage.setItem("access_token", response.access_token);

          const profile: BackendUser = await apiService.getProfile();
          const user = mapBackendUserToUser(profile);

          set({
            user,
            token: response.access_token,
            isLoading: false,
          });

          socketService.connect(user.id);
        } catch (error: unknown) {
          const errorMessage =
            error instanceof Error && "response" in error
              ? (error as { response?: { data?: { message?: string } } })
                  .response?.data?.message || "Registration failed"
              : "Registration failed";
          set({ error: errorMessage, isLoading: false });
          throw new Error(errorMessage);
        }
      },

      login: async (email: string, password: string) => {
        set({ isLoading: true, error: null });
        try {
          const response: AuthResponse = await apiService.login(
            email,
            password,
          );

          localStorage.setItem("access_token", response.access_token);

          const profile: BackendUser = await apiService.getProfile();
          const user = mapBackendUserToUser(profile);

          set({
            user,
            token: response.access_token,
            isLoading: false,
          });

          socketService.connect(user.id);
        } catch (error: unknown) {
          const errorMessage =
            error instanceof Error && "response" in error
              ? (error as { response?: { data?: { message?: string } } })
                  .response?.data?.message || "Login failed"
              : "Login failed";
          set({ error: errorMessage, isLoading: false });
          throw new Error(errorMessage);
        }
      },

      logout: () => {
        socketService.disconnect();
        localStorage.removeItem("access_token");
        set({ user: null, token: null });
      },

      loadProfile: async () => {
        const token = localStorage.getItem("access_token");
        if (!token) return;

        set({ isLoading: true });
        try {
          const profile: BackendUser = await apiService.getProfile();
          const user = mapBackendUserToUser(profile);

          set({ user, token, isLoading: false });
          socketService.connect(user.id);
        } catch {
          localStorage.removeItem("access_token");
          set({ user: null, token: null, isLoading: false });
        }
      },

      clearError: () => {
        set({ error: null });
      },
    }),
    {
      name: "bingo-auth",
      partialize: (state) => ({ token: state.token }),
    },
  ),
);
