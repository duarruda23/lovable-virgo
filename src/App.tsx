import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes, Navigate } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { AppLayout } from "@/components/AppLayout";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import CargaHoraria from "./pages/CargaHoraria";
import Pendencias from "./pages/Pendencias";
import Clientes from "./pages/Clientes";

import Usuarios from "./pages/Usuarios";
import Acessos from "./pages/Acessos";
import Demandas from "./pages/Demandas";
import Tata from "./pages/Tata";
import Onboarding from "./pages/Onboarding";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

function ProtectedRoute({ children, adminOnly = false }: { children: React.ReactNode; adminOnly?: boolean }) {
  const { session, loading, isAdmin } = useAuth();
  if (loading) return <div className="flex min-h-screen items-center justify-center text-muted-foreground">Carregando...</div>;
  if (!session) return <Navigate to="/login" replace />;
  if (adminOnly && !isAdmin) return <Navigate to="/" replace />;
  return <AppLayout>{children}</AppLayout>;
}

const AppRoutes = () => {
  const { session, loading } = useAuth();

  if (loading) return <div className="flex min-h-screen items-center justify-center text-muted-foreground">Carregando...</div>;

  return (
    <Routes>
      <Route path="/login" element={session ? <Navigate to="/" replace /> : <Login />} />
      <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
      <Route path="/carga-horaria" element={<ProtectedRoute><CargaHoraria /></ProtectedRoute>} />
      <Route path="/pendencias" element={<ProtectedRoute><Pendencias /></ProtectedRoute>} />
      <Route path="/clientes" element={<ProtectedRoute adminOnly><Clientes /></ProtectedRoute>} />
      <Route path="/clientes/:clientId" element={<ProtectedRoute><Clientes /></ProtectedRoute>} />
      <Route path="/demandas" element={<ProtectedRoute><Demandas /></ProtectedRoute>} />
      <Route path="/demandas/:clientId" element={<ProtectedRoute><Demandas /></ProtectedRoute>} />
      <Route path="/tata" element={<ProtectedRoute><Tata /></ProtectedRoute>} />
      <Route path="/onboarding" element={<ProtectedRoute><Onboarding /></ProtectedRoute>} />
      <Route path="/onboarding/:clientId" element={<ProtectedRoute><Onboarding /></ProtectedRoute>} />

      <Route path="/acessos" element={<ProtectedRoute adminOnly><Acessos /></ProtectedRoute>} />
      <Route path="/usuarios" element={<ProtectedRoute adminOnly><Usuarios /></ProtectedRoute>} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
