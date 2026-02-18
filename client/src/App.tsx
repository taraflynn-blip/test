import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import TrainingsPage from './pages/TrainingsPage';
import TopicsPage from './pages/TopicsPage';
import AdminUsersPage from './pages/AdminUsersPage';
import TrainingDetailPage from './pages/TrainingDetailPage';

function RequireAuth({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function RequireAdmin({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== 'admin') return <Navigate to="/" replace />;
  return <>{children}</>;
}

function RequirePresenterOrAdmin({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === 'viewer') return <Navigate to="/topics" replace />;
  return <>{children}</>;
}

function AppRoutes() {
  const { user } = useAuth();

  return (
    <Routes>
      <Route path="/login" element={!user ? <LoginPage /> : <Navigate to="/" replace />} />
      <Route path="/register" element={!user ? <RegisterPage /> : <Navigate to="/" replace />} />
      <Route element={<RequireAuth><Layout /></RequireAuth>}>
        <Route index element={
          user?.role === 'viewer'
            ? <Navigate to="/topics" replace />
            : <Navigate to="/trainings" replace />
        } />
        <Route path="/trainings" element={
          <RequirePresenterOrAdmin><TrainingsPage /></RequirePresenterOrAdmin>
        } />
        <Route path="/trainings/:id" element={
          <RequirePresenterOrAdmin><TrainingDetailPage /></RequirePresenterOrAdmin>
        } />
        <Route path="/topics" element={<TopicsPage />} />
        <Route path="/admin/users" element={
          <RequireAdmin><AdminUsersPage /></RequireAdmin>
        } />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}
