import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { PageTitleProvider } from './context/PageTitleContext';
import { ToastProvider } from './context/ToastContext';
import ProtectedRoute from './components/ProtectedRoute';
import DashboardLayout from './layouts/DashboardLayout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Skills from './pages/Skills';
import Certifications from './pages/Certifications';
import Reviews from './pages/Reviews';
import Team from './pages/Team';
import Notes from './pages/Notes';
import AdminEmployees from './pages/AdminEmployees';
import AdminCycles from './pages/AdminCycles';
import Profile from './pages/Profile';
import NotFound from './pages/NotFound';
import { ROLES } from './utils/roles';

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <PageTitleProvider>
            <BrowserRouter>
              <Routes>
                <Route path="/login" element={<Login />} />

                {/* Everyone authenticated */}
                <Route element={<ProtectedRoute />}>
                  <Route element={<DashboardLayout />}>
                    <Route path="/dashboard" element={<Dashboard />} />
                    <Route path="/skills" element={<Skills />} />
                    <Route path="/certifications" element={<Certifications />} />
                    <Route path="/reviews" element={<Reviews />} />
                    <Route path="/profile" element={<Profile />} />

                    {/* Manager + Admin only */}
                    <Route element={<ProtectedRoute allowedRoles={[ROLES.MANAGER, ROLES.ADMIN]} />}>
                      <Route path="/team" element={<Team />} />
                    </Route>

                    {/* Admin only */}
                    <Route element={<ProtectedRoute allowedRoles={[ROLES.ADMIN]} />}>
                      <Route path="/notes" element={<Notes />} />
                      <Route path="/admin/employees" element={<AdminEmployees />} />
                      <Route path="/admin/cycles" element={<AdminCycles />} />
                    </Route>
                  </Route>
                </Route>

                <Route path="/" element={<Navigate to="/dashboard" replace />} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </BrowserRouter>
          </PageTitleProvider>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
