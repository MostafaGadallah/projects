import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';

import { AppLayout } from './layouts/AppLayout';
import { ProtectedRoute } from './routes/ProtectedRoute';
import { RoleRoute } from './routes/RoleRoute';

import { Login } from './pages/auth/Login';
import { Register } from './pages/auth/Register';

import { StudentDashboard } from './pages/student/StudentDashboard';
import { CourseCatalog } from './pages/student/CourseCatalog';
import { CourseDetails } from './pages/student/CourseDetails';
import { CoursePlayer } from './pages/student/CoursePlayer';
import { AssignmentView } from './pages/student/AssignmentView';
import { QuizView } from './pages/student/QuizView';

import { InstructorDashboard } from './pages/instructor/InstructorDashboard';
import { InstructorCourses } from './pages/instructor/InstructorCourses';
import { CourseForm } from './pages/instructor/CourseForm';

import { AdminDashboard } from './pages/admin/AdminDashboard';
import { CategoriesManager } from './pages/admin/CategoriesManager';
import { UsersManager } from './pages/admin/UsersManager';

const RootRedirect: React.FC = () => {
  const { user, isLoading } = useAuth();
  if (isLoading) return null;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === 'ADMIN') return <Navigate to="/admin" replace />;
  if (user.role === 'INSTRUCTOR') return <Navigate to="/instructor" replace />;
  return <Navigate to="/student" replace />;
};

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          {/* Auth Pages */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* App Shell Routes */}
          <Route element={<AppLayout />}>
            <Route path="/" element={<RootRedirect />} />
            <Route path="/courses" element={<CourseCatalog />} />
            <Route path="/courses/:id" element={<CourseDetails />} />

            {/* Authenticated Base Routes */}
            <Route element={<ProtectedRoute />}>
              {/* Student Routes */}
              <Route element={<RoleRoute allowedRoles={['STUDENT']} />}>
                <Route path="/student" element={<StudentDashboard />} />
                <Route path="/student/enrollments" element={<StudentDashboard />} />
                <Route path="/student/courses/:courseId" element={<CoursePlayer />} />
                <Route path="/student/assignments/:id" element={<AssignmentView />} />
                <Route path="/student/quizzes/:id" element={<QuizView />} />
              </Route>

              {/* Instructor Routes */}
              <Route element={<RoleRoute allowedRoles={['INSTRUCTOR', 'ADMIN']} />}>
                <Route path="/instructor" element={<InstructorDashboard />} />
                <Route path="/instructor/courses" element={<InstructorCourses />} />
                <Route path="/instructor/courses/new" element={<CourseForm />} />
                <Route path="/instructor/courses/:id/edit" element={<CourseForm />} />
              </Route>

              {/* Admin Routes */}
              <Route element={<RoleRoute allowedRoles={['ADMIN']} />}>
                <Route path="/admin" element={<AdminDashboard />} />
                <Route path="/admin/categories" element={<CategoriesManager />} />
                <Route path="/admin/users" element={<UsersManager />} />
              </Route>
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
};

export default App;
