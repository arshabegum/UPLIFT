import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './components/ProtectedRoute';
import { PublicOnlyRoute } from './components/PublicOnlyRoute';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { BadgesPage } from './features/badges/BadgesPage';
import { CompanionPage } from './features/companion/CompanionPage';
import { DashboardPage } from './features/dashboard/DashboardPage';
import { DiaryPage } from './features/diary/DiaryPage';
import { NotesPage } from './features/notes/NotesPage';
import { AppLayout } from './layouts/AppLayout';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { LoginPage } from './pages/LoginPage';
import { ProfileSettingsPage } from './pages/ProfileSettingsPage';
import { RegisterPage } from './pages/RegisterPage';

export function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <Routes>
            {/* Public Auth Routes */}
            <Route element={<PublicOnlyRoute />}>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            </Route>

            {/* Protected Employee Workspace Routes */}
            <Route element={<ProtectedRoute />}>
              <Route element={<AppLayout />}>
                <Route path="/dashboard" element={<DashboardPage />} />
                <Route path="/badges" element={<BadgesPage />} />
                <Route path="/diary" element={<DiaryPage />} />
                <Route path="/notes" element={<NotesPage />} />
                <Route path="/companion" element={<CompanionPage />} />
                <Route path="/settings" element={<ProfileSettingsPage />} />
              </Route>
            </Route>

            {/* Default / Fallback Redirect */}
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}

export default App;
