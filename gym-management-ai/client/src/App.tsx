import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import { AuthProvider, useAuth } from './auth/AuthContext';
import { RequireAuth, RequireCapability } from './auth/guards';
import { ToastProvider } from './components/Toast';
import { AppShell } from './components/AppShell';
import { homePathFor } from './lib/permissions';
import { SignInPage } from './pages/SignIn';
import { RegisterPage } from './pages/Register';
import { DashboardPage } from './pages/Dashboard';
import { MembersPage } from './pages/Members';
import { MemberDetailPage } from './pages/MemberDetail';
import { MembershipsPage } from './pages/Memberships';
import { PaymentsPage } from './pages/Payments';
import { CheckInsPage } from './pages/CheckIns';
import { WorkoutPlansPage } from './pages/WorkoutPlans';
import { WorkoutPlanDetailPage } from './pages/WorkoutPlanDetail';
import { ProgressPage } from './pages/Progress';
import { CoachesPage } from './pages/Coaches';
import { TeamPage } from './pages/Team';
import { AccountPage } from './pages/Account';
import { NotFoundPage } from './pages/NotFound';

function HomeRedirect() {
  const { user } = useAuth();
  return <Navigate to={homePathFor(user?.role)} replace />;
}

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <Routes>
            <Route path="/sign-in" element={<SignInPage />} />
            <Route path="/register" element={<RegisterPage />} />

            <Route
              element={
                <RequireAuth>
                  <AppShell />
                </RequireAuth>
              }
            >
              <Route index element={<HomeRedirect />} />
              <Route
                path="dashboard"
                element={
                  <RequireCapability capability="dashboard">
                    <DashboardPage />
                  </RequireCapability>
                }
              />
              <Route
                path="members"
                element={
                  <RequireCapability capability="members">
                    <MembersPage />
                  </RequireCapability>
                }
              />
              <Route
                path="members/:memberId"
                element={
                  <RequireCapability capability="members">
                    <MemberDetailPage />
                  </RequireCapability>
                }
              />
              <Route
                path="members/:memberId/progress"
                element={
                  <RequireCapability capability="progress">
                    <ProgressPage />
                  </RequireCapability>
                }
              />
              <Route
                path="memberships"
                element={
                  <RequireCapability capability="subscriptions">
                    <MembershipsPage />
                  </RequireCapability>
                }
              />
              <Route
                path="payments"
                element={
                  <RequireCapability capability="payments">
                    <PaymentsPage />
                  </RequireCapability>
                }
              />
              <Route
                path="check-ins"
                element={
                  <RequireCapability capability="checkIns">
                    <CheckInsPage />
                  </RequireCapability>
                }
              />
              <Route
                path="workout-plans"
                element={
                  <RequireCapability capability="plans">
                    <WorkoutPlansPage />
                  </RequireCapability>
                }
              />
              <Route
                path="workout-plans/:planId"
                element={
                  <RequireCapability capability="plans">
                    <WorkoutPlanDetailPage />
                  </RequireCapability>
                }
              />
              <Route
                path="coaches"
                element={
                  <RequireCapability capability="coaches">
                    <CoachesPage />
                  </RequireCapability>
                }
              />
              <Route
                path="team"
                element={
                  <RequireCapability capability="team">
                    <TeamPage />
                  </RequireCapability>
                }
              />
              <Route
                path="account"
                element={
                  <RequireCapability capability="account">
                    <AccountPage />
                  </RequireCapability>
                }
              />
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
