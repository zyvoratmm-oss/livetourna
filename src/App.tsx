import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import { AuthProvider } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import ProtectedRoute from './components/layout/ProtectedRoute';
import AdminLayout from './components/layout/AdminLayout';

// Auth
import Login from './pages/auth/Login';
import ForgotPassword from './pages/auth/ForgotPassword';

// Admin
import Dashboard from './pages/admin/Dashboard';
import Tournaments from './pages/admin/Tournaments';
import Teams from './pages/admin/Teams';
import Players from './pages/admin/Players';
import Fixtures from './pages/admin/Fixtures';
import LiveScoring from './pages/admin/LiveScoring';
import Lineups from './pages/admin/Lineups';
import Overlays from './pages/admin/Overlays';
import Templates from './pages/admin/Templates';
import Sponsors from './pages/admin/Sponsors';
import Leaderboards from './pages/admin/Leaderboards';
import MatchResults from './pages/admin/MatchResults';
import Settings from './pages/admin/Settings';

// Public
import Home from './pages/public/Home';
import TournamentPage from './pages/public/TournamentPage';

// Overlay (OBS)
import OverlayPage from './pages/overlay/OverlayPage';
import SportOverlayPage from './pages/overlay/SportOverlayPage';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

export default function App() {
  return (
    <ThemeProvider>
    <AuthProvider>
      <BrowserRouter>
        <ScrollToTop />
        <Routes>
          {/* Public */}
          <Route path="/" element={<Home />} />
          <Route path="/tournament/:tournamentId" element={<TournamentPage />} />

          {/* Auth */}
          <Route path="/login" element={<Login />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />

          {/* OBS Overlay — no auth, transparent */}
          {/* Permanent sport-level overlay URL (recommended for OBS) */}
          <Route path="/overlay/:tournamentId/sport/:sport" element={<SportOverlayPage />} />
          {/* Per-match overlay URL (legacy, still works) */}
          <Route path="/overlay/:tournamentId/:matchId" element={<OverlayPage />} />

          {/* Admin — protected */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute>
                <AdminLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="/admin/dashboard" replace />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="tournaments" element={<Tournaments />} />
            <Route path="teams" element={<Teams />} />
            <Route path="players" element={<Players />} />
            <Route path="fixtures" element={<Fixtures />} />
            <Route path="lineups" element={<Lineups />} />
            <Route path="live-scoring" element={<LiveScoring />} />
            <Route path="live-scoring/:fixtureId" element={<LiveScoring />} />
            <Route path="match-results" element={<MatchResults />} />
            <Route path="overlays" element={<Overlays />} />
            <Route path="templates" element={<Templates />} />
            <Route path="sponsors" element={<Sponsors />} />
            <Route path="leaderboards" element={<Leaderboards />} />
            <Route path="settings" element={<Settings />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
    </ThemeProvider>
  );
}
