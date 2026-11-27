import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { ProtectedRoute } from "./components/layout/ProtectedRoute";
import { AppLayout } from "./components/layout/AppLayout";

import { Login } from "./pages/Auth/Login";
import { Register } from "./pages/Auth/Register";
import { Dashboard } from "./pages/Dashboard/Dashboard";
import { KanbanBoard } from "./pages/Kanban/KanbanBoard";
import { ApplicationList } from "./pages/Applications/ApplicationList";
import { ApplicationDetail } from "./pages/Applications/ApplicationDetail";
import { CompanyList } from "./pages/Companies/CompanyList";
import { InterviewList } from "./pages/Interviews/InterviewList";
import { TaskList } from "./pages/Tasks/TaskList";
import { ReminderList } from "./pages/Reminders/ReminderList";
import { ContactList } from "./pages/Contacts/ContactList";
import { ActivityTimeline } from "./pages/Activity/ActivityTimeline";
import { AnalyticsDashboard } from "./pages/Analytics/AnalyticsDashboard";

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Authentication Routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Protected Application Routes */}
          <Route element={<ProtectedRoute />}>
            <Route element={<AppLayout />}>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/kanban" element={<KanbanBoard />} />
              <Route path="/applications" element={<ApplicationList />} />
              <Route path="/applications/:id" element={<ApplicationDetail />} />
              <Route path="/companies" element={<CompanyList />} />
              <Route path="/interviews" element={<InterviewList />} />
              <Route path="/tasks" element={<TaskList />} />
              <Route path="/reminders" element={<ReminderList />} />
              <Route path="/contacts" element={<ContactList />} />
              <Route path="/activity" element={<ActivityTimeline />} />
              <Route path="/analytics" element={<AnalyticsDashboard />} />
            </Route>
          </Route>

          {/* Fallback Redirect */}
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
