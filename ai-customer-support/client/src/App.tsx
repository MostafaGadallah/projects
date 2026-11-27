import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { ProtectedRoute } from "./routes/ProtectedRoutes";
import { MainLayout } from "./layouts/MainLayout";
import { UserRole } from "./types";

// Auth Pages
import { Login } from "./pages/auth/Login";
import { Register } from "./pages/auth/Register";

// Customer Pages
import { CustomerDashboard } from "./pages/customer/CustomerDashboard";
import { CreateTicket } from "./pages/customer/CreateTicket";
import { TicketList } from "./pages/customer/TicketList";
import { TicketDetails } from "./pages/ticket/TicketDetails";

// Agent Pages
import { AgentDashboard } from "./pages/agent/AgentDashboard";
import { AgentTicketWorkspace } from "./pages/agent/AgentTicketWorkspace";

// AI & Knowledge Base Pages
import { AIChatPage } from "./pages/ai/AIChatPage";
import { PublicKnowledgeBase } from "./pages/knowledge/PublicKnowledgeBase";
import { ArticleView } from "./pages/knowledge/ArticleView";
import { AdminKnowledgeBase } from "./pages/knowledge/AdminKnowledgeBase";

// Admin Pages
import { AdminDashboard } from "./pages/admin/AdminDashboard";
import { UserManagement } from "./pages/admin/UserManagement";
import { CategoryManagement } from "./pages/admin/CategoryManagement";
import { AIUsagePage } from "./pages/admin/AIUsagePage";

const RootRedirect: React.FC = () => {
  const { user, isCustomer, isAgent, isAdmin } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (isCustomer) return <Navigate to="/customer" replace />;
  if (isAgent) return <Navigate to="/agent" replace />;
  if (isAdmin) return <Navigate to="/admin" replace />;
  return <Navigate to="/login" replace />;
};

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Auth Routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Protected Application Routes */}
          <Route element={<ProtectedRoute />}>
            <Route element={<MainLayout />}>
              <Route path="/" element={<RootRedirect />} />

              {/* Shared Routes */}
              <Route path="/tickets/:id" element={<TicketDetails />} />
              <Route path="/ai-chat" element={<AIChatPage />} />
              <Route path="/knowledge" element={<PublicKnowledgeBase />} />
              <Route path="/knowledge/article/:slug" element={<ArticleView />} />

              {/* Customer Specific Routes */}
              <Route element={<ProtectedRoute allowedRoles={[UserRole.CUSTOMER]} />}>
                <Route path="/customer" element={<CustomerDashboard />} />
                <Route path="/customer/tickets" element={<TicketList />} />
                <Route path="/customer/new-ticket" element={<CreateTicket />} />
              </Route>

              {/* Agent Specific Routes */}
              <Route element={<ProtectedRoute allowedRoles={[UserRole.AGENT, UserRole.ADMIN]} />}>
                <Route path="/agent" element={<AgentDashboard />} />
                <Route path="/agent/tickets" element={<TicketList />} />
                <Route path="/agent/tickets/:id" element={<AgentTicketWorkspace />} />
                <Route path="/agent/knowledge" element={<AdminKnowledgeBase />} />
              </Route>

              {/* Admin Specific Routes */}
              <Route element={<ProtectedRoute allowedRoles={[UserRole.ADMIN]} />}>
                <Route path="/admin" element={<AdminDashboard />} />
                <Route path="/admin/users" element={<UserManagement />} />
                <Route path="/admin/categories" element={<CategoryManagement />} />
                <Route path="/admin/ai-telemetry" element={<AIUsagePage />} />
              </Route>
            </Route>
          </Route>

          {/* Catch-all fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
