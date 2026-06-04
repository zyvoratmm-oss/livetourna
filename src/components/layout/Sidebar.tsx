import { motion, AnimatePresence } from 'framer-motion';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Trophy, Users, User, Calendar, Radio,
  Monitor, Layers, Star, BarChart2, Settings, LogOut,
  ChevronLeft, ChevronRight, FileText, ClipboardList,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { SPORT_CONFIGS } from '../../types';

const SIDEBAR_LOGO = 'https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/tournaments%2Flogos%2FPresidencyClub_Logo.webp?alt=media&token=7ba73fef-17dc-4ab9-9631-fc67e1d2c45b';

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
}

const ALL_NAV = [
  { label: 'Dashboard',    icon: LayoutDashboard, path: '/admin/dashboard',     roles: ['super_admin', 'tournament_admin'] },
  { label: 'Tournaments',  icon: Trophy,          path: '/admin/tournaments',    roles: ['super_admin', 'tournament_admin'] },
  { label: 'Teams',        icon: Users,           path: '/admin/teams',          roles: ['super_admin', 'tournament_admin'] },
  { label: 'Players',      icon: User,            path: '/admin/players',        roles: ['super_admin', 'tournament_admin'] },
  { label: 'Fixtures',     icon: Calendar,        path: '/admin/fixtures',       roles: ['super_admin', 'tournament_admin'] },
  { label: 'Lineups',      icon: ClipboardList,   path: '/admin/lineups',        roles: ['super_admin', 'tournament_admin'] },
  { label: 'Live Scoring', icon: Radio,           path: '/admin/live-scoring',   roles: ['super_admin', 'tournament_admin', 'scorer'] },
  { label: 'Match Results',icon: FileText,         path: '/admin/match-results',  roles: ['super_admin', 'tournament_admin'] },
  { label: 'Overlays',     icon: Monitor,         path: '/admin/overlays',       roles: ['super_admin', 'tournament_admin'] },
  { label: 'Templates',    icon: Layers,          path: '/admin/templates',      roles: ['super_admin', 'tournament_admin'] },
  { label: 'Sponsors',     icon: Star,            path: '/admin/sponsors',       roles: ['super_admin', 'tournament_admin'] },
  { label: 'Leaderboards', icon: BarChart2,       path: '/admin/leaderboards',   roles: ['super_admin', 'tournament_admin'] },
  { label: 'Settings',     icon: Settings,        path: '/admin/settings',       roles: ['super_admin', 'tournament_admin'] },
];

export default function Sidebar({ collapsed, onToggle }: SidebarProps) {
  const { logout, userProfile, role, assignedSport } = useAuth();
  const navigate = useNavigate();

  const navItems = ALL_NAV.filter(item => !role || item.roles.includes(role));
  const sportLabel = assignedSport ? SPORT_CONFIGS[assignedSport].label : null;

  async function handleLogout() {
    await logout();
    navigate('/login');
  }

  return (
    <motion.aside
      animate={{ width: collapsed ? 68 : 240 }}
      transition={{ duration: 0.25, ease: 'easeInOut' }}
      className="fixed top-0 left-0 h-full z-40 flex flex-col overflow-hidden transition-colors duration-300"
      style={{
        background: 'var(--bg-sidebar)',
        borderRight: '1px solid var(--border-sidebar)',
        backdropFilter: 'blur(20px)',
      }}
    >
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 py-5" style={{ borderBottom: '1px solid var(--border-color)' }}>
        <img
          src={SIDEBAR_LOGO}
          alt="The Presidency Club"
          className="w-9 h-9 rounded-xl object-contain shrink-0"
          style={{ background: 'transparent' }}
        />
        <AnimatePresence>
          {!collapsed && (
            <motion.div
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.15 }}
            >
              <p className="font-bebas text-base tracking-wider leading-tight" style={{ color: 'var(--logo-text)' }}>The Presidency Club</p>
              <p className="text-[9px] font-rajdhani font-bold tracking-[3px] uppercase" style={{ color: 'var(--logo-sub)' }}>PC Olympiad 2026</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Role badge for scorer */}
      {role === 'scorer' && !collapsed && (
        <div
          className="mx-3 mt-3 px-3 py-2 rounded-xl text-center"
          style={{ background: 'var(--bg-active)', border: '1px solid var(--border-neon)' }}
        >
          <p className="font-rajdhani text-[10px] font-bold tracking-[2px] uppercase" style={{ color: 'var(--accent-cyan)' }}>
            {sportLabel ? `${sportLabel} Scorer` : 'Scorer Mode'}
          </p>
          {sportLabel && (
            <p className="font-rajdhani text-[9px] tracking-wider mt-0.5" style={{ color: 'var(--text-muted)' }}>
              Restricted to {sportLabel} only
            </p>
          )}
        </div>
      )}

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto py-4 px-2 flex flex-col gap-1">
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              `sidebar-item ${isActive ? 'active' : ''} ${collapsed ? 'justify-center px-2' : ''}`
            }
            title={collapsed ? item.label : undefined}
          >
            <item.icon size={18} className="shrink-0" />
            <AnimatePresence>
              {!collapsed && (
                <motion.span
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.15 }}
                >
                  {item.label}
                </motion.span>
              )}
            </AnimatePresence>
          </NavLink>
        ))}
      </nav>

      {/* User + Logout */}
      <div className="p-3" style={{ borderTop: '1px solid var(--border-color)' }}>
        <AnimatePresence>
          {!collapsed && userProfile && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="px-2 py-2 mb-2"
            >
              <p className="text-sm font-rajdhani font-semibold truncate" style={{ color: 'var(--text-secondary)' }}>
                {userProfile.displayName}
              </p>
              <p className="text-[10px] font-rajdhani tracking-widest uppercase" style={{ color: 'var(--accent-cyan)' }}>
                {sportLabel ? `${sportLabel} Scorer` : userProfile.role?.replace('_', ' ')}
              </p>
            </motion.div>
          )}
        </AnimatePresence>
        <button
          onClick={handleLogout}
          className={`sidebar-item w-full ${collapsed ? 'justify-center px-2' : ''}`}
          onMouseEnter={e => {
            (e.currentTarget as HTMLButtonElement).style.color = '#ef4444';
            (e.currentTarget as HTMLButtonElement).style.background = 'rgba(239,68,68,0.08)';
          }}
          onMouseLeave={e => {
            (e.currentTarget as HTMLButtonElement).style.color = 'var(--sidebar-item-text)';
            (e.currentTarget as HTMLButtonElement).style.background = 'transparent';
          }}
          title={collapsed ? 'Logout' : undefined}
        >
          <LogOut size={16} className="shrink-0" />
          <AnimatePresence>
            {!collapsed && (
              <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                Logout
              </motion.span>
            )}
          </AnimatePresence>
        </button>
      </div>

      {/* Toggle button */}
      <button
        onClick={onToggle}
        className="absolute top-5 -right-3 w-6 h-6 rounded-full flex items-center justify-center z-50 transition-colors duration-300"
        style={{
          background: 'var(--bg-card)',
          border: '1px solid var(--border-sidebar)',
          color: 'var(--accent-cyan)',
          boxShadow: '0 2px 8px var(--shadow-sidebar-toggle)',
        }}
      >
        {collapsed ? <ChevronRight size={12} /> : <ChevronLeft size={12} />}
      </button>
    </motion.aside>
  );
}
