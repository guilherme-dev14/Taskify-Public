/* eslint-disable @typescript-eslint/no-explicit-any */
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type {
  IUser,
  IRegisterRequest,
  ILoginRequest,
} from "../types/auth.types";
import authService from "../services/Auth/auth.service";
import userService from "./User/user.service";
import { getToken, removeToken } from "../utils/token.utils";

interface AuthState {
  user: IUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isAuthLoading: boolean;
  error: string | null;

  login: (data: ILoginRequest & { rememberMe?: boolean }) => Promise<void>;
  signup: (data: IRegisterRequest) => Promise<void>;
  logout: () => void;
  checkAuth: () => Promise<void>;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      isAuthenticated: false,
      isLoading: false,
      isAuthLoading: true,
      error: null,

      login: async (data) => {
        set({ isLoading: true, error: null });
        try {
          await authService.login(data);
          const user = await userService.getCurrentUser();
          set({ user, isAuthenticated: true, isLoading: false });
        } catch (error: any) {
          set({
            error: error.message || "Failed to login",
            isLoading: false,
          });
          throw error;
        }
      },

      signup: async (data) => {
        set({ isLoading: true, error: null });
        try {
          const response = await authService.register(data);
          set({
            user: response.user,
            isLoading: false,
          });
        } catch (error: any) {
          set({
            error: error.response?.data?.message || "Registration failed",
            isLoading: false,
          });
          throw error;
        }
      },

      logout: () => {
        removeToken();
        set({ user: null, isAuthenticated: false });
      },
      clearError: () => {
        set({ error: null });
      },
      checkAuth: async () => {
        const token = getToken();
        if (!token) {
          set({ isAuthenticated: false, user: null, isAuthLoading: false }); // <-- Termina o loading
          return;
        }
        try {
          const user = await userService.getCurrentUser();
          set({ user, isAuthenticated: true, isAuthLoading: false }); // <-- Termina o loading
        } catch {
          removeToken();
          set({ isAuthenticated: false, user: null, isAuthLoading: false }); // <-- Termina o loading
        }
      },
      completeTutorial: () => {
        const currentUser = get().user;
        if (currentUser) {
          set({ user: { ...currentUser, hasCompletedTutorial: true } });
        }
      },
    }),
    {
      name: "auth-store",
      partialize: (state) => ({
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);
