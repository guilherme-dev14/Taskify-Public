import { logger } from "../utils/logger";
import axios from "axios";
import { getToken, removeToken } from "../utils/token.utils";
import { queryClient } from "../lib/queryClient";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use(
  (config) => {
    const token = getToken();
    if (token && token.trim() !== "") {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequestUrl = error.config?.url;
    const status = error.response?.status;
    const errorMessage = error.response?.data?.message || error.message;

    // Handle network errors
    if (!error.response) {
      logger.error("Network Error:", error.message);
      showErrorNotification(
        "Erro de Conexão",
        "Não foi possível conectar ao servidor. Verifique sua conexão."
      );
      return Promise.reject(error);
    }

    // Handle specific HTTP status codes
    switch (status) {
      case 400:
        // Bad Request - validation errors
        logger.error("Bad Request:", errorMessage);
        showErrorNotification(
          "Dados Inválidos",
          errorMessage || "Por favor, verifique os dados enviados."
        );
        break;

      case 401:
        // Unauthorized
        if (originalRequestUrl !== "/auth/login") {
          logger.error("Unauthorized:", errorMessage);
          showErrorNotification(
            "Sessão Expirada",
            "Sua sessão expirou. Faça login novamente."
          );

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
        break;

      case 403:
        // Forbidden
        logger.error("Forbidden:", errorMessage);
        showErrorNotification(
          "Acesso Negado",
          "Você não tem permissão para realizar essa ação."
        );
        break;

      case 404:
        // Not Found
        logger.error("Not Found:", errorMessage);
        showErrorNotification(
          "Recurso Não Encontrado",
          errorMessage || "O recurso solicitado não foi encontrado."
        );
        break;

      case 409:
        // Conflict
        logger.error("Conflict:", errorMessage);
        showErrorNotification(
          "Conflito",
          errorMessage || "Existe um conflito com os dados atuais."
        );
        break;

      case 422:
        // Unprocessable Entity
        logger.error("Unprocessable Entity:", errorMessage);
        showErrorNotification(
          "Dados Inválidos",
          errorMessage || "Os dados fornecidos não podem ser processados."
        );
        break;

      case 429:
        // Too Many Requests
        logger.error("Too Many Requests:", errorMessage);
        showErrorNotification(
          "Muitas Requisições",
          "Você fez muitas requisições. Aguarde um momento e tente novamente."
        );
        break;

      case 500:
        // Internal Server Error
        logger.error("Internal Server Error:", errorMessage);
        showErrorNotification(
          "Erro no Servidor",
          "Ocorreu um erro no servidor. Tente novamente em alguns instantes."
        );
        break;

      case 502:
      case 503:
      case 504:
        // Bad Gateway, Service Unavailable, Gateway Timeout
        logger.error("Service Unavailable:", errorMessage);
        showErrorNotification(
          "Serviço Indisponível",
          "O servidor está temporariamente indisponível. Tente novamente mais tarde."
        );
        break;

      default:
        // Unknown error
        logger.error("Unknown Error:", errorMessage);
        showErrorNotification(
          "Erro Inesperado",
          errorMessage || "Ocorreu um erro inesperado. Tente novamente."
        );
    }

    return Promise.reject(error);
  }
);

// Helper function to show error notifications
function showErrorNotification(title: string, message: string) {
  // Check if we're in a browser environment
  if (typeof window !== "undefined") {
    // Try to use a toast notification system if available
    const event = new CustomEvent("app:error", {
      detail: { title, message },
    });
    window.dispatchEvent(event);
  }
}

export default api;
