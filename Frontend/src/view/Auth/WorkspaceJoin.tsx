import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { workspaceService } from "../../services/Workspace/workspace.service";
import { useAuthStore } from "../../services/auth.store";
import { logger } from "../../utils/logger";

export const WorkspaceJoin = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuthStore();
  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
  const [message, setMessage] = useState("");

  useEffect(() => {
    const joinWorkspace = async () => {
      const code = searchParams.get("code");

      if (!code) {
        setStatus("error");
        setMessage("Código de convite inválido ou ausente.");
        return;
      }

      // If not authenticated, redirect to login with return URL
      if (!isAuthenticated || !user) {
        const returnUrl = `/workspaces/join?code=${code}`;
        navigate(`/login?redirect=${encodeURIComponent(returnUrl)}`, { replace: true });
        return;
      }

      try {
        setStatus("loading");
        setMessage("Entrando no workspace...");

        await workspaceService.joinWorkspaceByInviteCode({ inviteCode: code });

        setStatus("success");
        setMessage("Você entrou no workspace com sucesso!");

        // Redirect to dashboard after 2 seconds
        setTimeout(() => {
          navigate("/dashboard", { replace: true });
        }, 2000);
      } catch (error: any) {
        logger.error("Error joining workspace:", error);
        setStatus("error");

        if (error.response?.status === 404) {
          setMessage("Código de convite inválido ou expirado.");
        } else if (error.response?.status === 409) {
          setMessage("Você já é membro deste workspace.");
          // Still redirect to dashboard
          setTimeout(() => {
            navigate("/dashboard", { replace: true });
          }, 2000);
        } else {
          setMessage(error.response?.data?.message || "Erro ao entrar no workspace. Tente novamente.");
        }
      }
    };

    joinWorkspace();
  }, [searchParams, navigate, isAuthenticated, user]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 via-white to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 p-4">
      <div className="max-w-md w-full bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8">
        <div className="text-center">
          {/* Icon */}
          <div className="mx-auto w-20 h-20 mb-6">
            {status === "loading" && (
              <div className="animate-spin rounded-full h-20 w-20 border-b-4 border-blue-600"></div>
            )}
            {status === "success" && (
              <div className="bg-green-100 dark:bg-green-900/30 rounded-full w-20 h-20 flex items-center justify-center">
                <svg
                  className="w-12 h-12 text-green-600 dark:text-green-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M5 13l4 4L19 7"
                  />
                </svg>
              </div>
            )}
            {status === "error" && (
              <div className="bg-red-100 dark:bg-red-900/30 rounded-full w-20 h-20 flex items-center justify-center">
                <svg
                  className="w-12 h-12 text-red-600 dark:text-red-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </div>
            )}
          </div>

          {/* Title */}
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
            {status === "loading" && "Processando Convite"}
            {status === "success" && "Sucesso!"}
            {status === "error" && "Erro"}
          </h1>

          {/* Message */}
          <p className="text-gray-600 dark:text-gray-400 mb-8">
            {message}
          </p>

          {/* Actions */}
          {status === "error" && (
            <div className="space-y-3">
              <button
                onClick={() => navigate("/dashboard")}
                className="w-full py-3 px-4 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors"
              >
                Ir para o Dashboard
              </button>
              <button
                onClick={() => navigate("/login")}
                className="w-full py-3 px-4 bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 font-medium rounded-lg transition-colors"
              >
                Fazer Login
              </button>
            </div>
          )}

          {status === "success" && (
            <div className="text-sm text-gray-500 dark:text-gray-400">
              Redirecionando para o dashboard...
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
