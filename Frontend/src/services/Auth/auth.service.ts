import { logger } from '../../utils/logger';
import api from "../api";
import type {
  ILoginRequest,
  IRegisterRequest,
  IAuthResponse,
} from "../../types/auth.types";
import { setToken, removeToken } from "../../utils/token.utils";
import { queryClient } from "../../lib/queryClient";

class AuthService {
  async login(
    data: ILoginRequest & { rememberMe?: boolean }
  ): Promise<IAuthResponse> {
    const response = await api.post<IAuthResponse>("/auth/login", {
      usernameOrEmail: data.usernameOrEmail,
      password: data.password,
    });
    setToken(response.data.token, data.rememberMe);
    return response.data;
  }

  async register(data: IRegisterRequest): Promise<IAuthResponse> {
    const response = await api.post<IAuthResponse>("/auth/register", data);
    return response.data;
  }

  async logout(): Promise<void> {
    try {
      await api.post("/auth/logout");
    } catch (error) {
      logger.error("Error during logout:", error);
    } finally {
      // Clear React Query cache to prevent stale queries
      queryClient.clear();
      // Cancel all ongoing queries
      queryClient.cancelQueries();

      removeToken();

      // Use setTimeout to ensure cleanup happens after current execution
      setTimeout(() => {
        window.location.href = "/login";
      }, 100);
    }
  }

  async forgotPassword(email: string): Promise<void> {
    await api.post("/auth/forgot-password", { email });
  }

  async resetPassword(token: string, newPassword: string): Promise<void> {
    await api.post("/auth/reset-password", { token, newPassword });
  }
}

export default new AuthService();
