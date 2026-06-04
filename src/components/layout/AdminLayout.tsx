import { useState } from 'react';
import { Outlet, Navigate, NavLink, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import Sidebar from './Sidebar';
import TopBar from './TopBar';
import { useAuth } from '../../contexts/AuthContext';
import {
  LayoutDashboard, Calendar, Radio, FileText, BarChart2,
} from 'lucide-react';

const MOBILE_NAV = [
  { label: 'Dashboard', icon: LayoutDashboard, path: '/admin/dashboard',      roles: ['super_admin', 'tournament_admin'] },
  { label: 'Fixtures',  icon: Calendar,        path: '/admin/fixtures',        roles: ['super_admin', 'tournament_admin'] },
  { label: 'Live',      icon: Radio,           path: '/admin/live-scoring',    roles: ['super_admin', 'tournament_admin', 'scorer'] },
  { label: 'Results',   icon: FileText,        path: '/admin/match-results',   roles: ['super_admin', 'tournament_admin'] },
  { label: 'Standings', icon: BarChart2,       path: '/admin/leaderboards',    roles: ['super_admin', 'tournament_admin'] },
];

export default function AdminLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const { role } = useAuth();

  if (role === 'scorer') {
    const path = window.location.pathname;
    if (!path.startsWith('/admin/live-scoring')) {
      return <Navigate to="/admin/live-scoring" replace />;
    }
  }

  const mobileNavItems = MOBILE_NAV.filter(item => !role || item.roles.includes(role));

  return (
    <div className="min-h-screen flex transition-colors duration-300" style={{ background: 'var(--bg-primary)' }}>
      {/* Background decorative layer */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute inset-0" style={{ background: 'radial-gradient(ellipse at 20% 50%, var(--radial-accent-1) 0%, transparent 60%), radial-gradient(ellipse at 80% 20%, var(--radial-accent-2) 0%, transparent 50%)' }} />
        <div className="absolute inset-0" style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23000000' fill-opacity='0.012'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")` }} />
      </div>

      {/* Sidebar — desktop only */}
      <div className="hidden md:block">
        <Sidebar collapsed={collapsed} onToggle={() => setCollapsed(!collapsed)} />
      </div>

      {/* Desktop: animated margin; mobile: no sidebar */}
      <motion.main
        className="flex-1 flex flex-col min-h-screen relative z-10"
        animate={{ marginLeft: typeof window !== 'undefined' && window.innerWidth >= 768 ? (collapsed ? 68 : 240) : 0 }}
        transition={{ duration: 0.25, ease: 'easeInOut' }}
      >
        <TopBar />
        <div className="flex-1 p-4 md:p-6 overflow-auto pb-20 md:pb-6 admin-area">
          <Outlet />
        </div>
      </motion.main>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 flex" style={{
        background: 'var(--bg-sidebar)',
        borderTop: '1px solid var(--border-color)',
        backdropFilter: 'blur(20px)',
        paddingBottom: 'env(safe-area-inset-bottom)',
      }}>
        {mobileNavItems.map(item => (
          <NavLink
            key={item.path}
            to={item.path}
            className="flex-1 flex flex-col items-center justify-center py-2.5 gap-0.5 transition-all relative"
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <motion.span
                    layoutId="admin-bottom-indicator"
                    className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 rounded-full"
                    style={{ background: 'var(--accent-cyan)' }}
                  />
                )}
                <item.icon size={20} style={{ color: isActive ? 'var(--accent-cyan)' : 'var(--text-muted)' }} />
                <span className="text-[9px] font-rajdhani font-bold tracking-wider"
                  style={{ color: isActive ? 'var(--accent-cyan)' : 'var(--text-muted)' }}>
                  {item.label}
                </span>
              </>
            )}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
