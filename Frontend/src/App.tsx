import { Routes, Route } from "react-router-dom";
import { useEffect, lazy, Suspense } from "react";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { useAuthStore } from "./services/auth.store";

// Importações diretas para rotas públicas (carregamento rápido)
import { Home } from "./view/Home/index";
import { Login } from "./view/Home/Login/login";
import { Register } from "./view/Home/Register/register";
import ForgotPassword from "./view/Home/ForgotPassword/ForgotPassword";
import { ResetPasswordView } from "./view/Auth/ResetPasswordView";
import { WorkspaceJoin } from "./view/Auth/WorkspaceJoin";

// Lazy loading para rotas protegidas (otimização de bundle)
const Dashboard = lazy(() =>
  import("./view/Dashboard/Dashboard").then((module) => ({
    default: module.Dashboard,
  }))
);

const WorkspaceManagement = lazy(() =>
  import("./view/WorkspaceManagement/WorkspaceManagement").then((module) => ({
    default: module.WorkspaceManagement,
  }))
);

// Loading fallback component
const LoadingFallback = () => (
  <div className="flex items-center justify-center min-h-screen">
    <div className="flex flex-col items-center gap-4">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      <p className="text-gray-600 dark:text-gray-400">Loading...</p>
    </div>
  </div>
);

export const App = () => {
  const { isAuthLoading, checkAuth } = useAuthStore();

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  if (isAuthLoading) {
    return <LoadingFallback />;
  }

  return (
    <Routes>
      {/* Rotas públicas - sem lazy loading */}
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPasswordView />} />
      <Route path="/workspaces/join" element={<WorkspaceJoin />} />

      {/* Rotas protegidas - com lazy loading */}
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <Suspense fallback={<LoadingFallback />}>
              <Dashboard />
            </Suspense>
          </ProtectedRoute>
        }
      />
      <Route
        path="/workspaces"
        element={
          <ProtectedRoute>
            <Suspense fallback={<LoadingFallback />}>
              <WorkspaceManagement />
            </Suspense>
          </ProtectedRoute>
        }
      />
    </Routes>
  );
};
