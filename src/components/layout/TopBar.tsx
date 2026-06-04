import { Bell, Search, Wifi, Sun, Moon, Home } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import LiveBadge from '../ui/LiveBadge';

export default function TopBar() {
  const { userProfile } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  return (
    <header
      className="sticky top-0 z-30 flex items-center justify-between px-6 py-3 transition-all duration-300"
      style={{
        background: 'var(--bg-topbar)',
        borderBottom: '1px solid var(--border-color)',
        backdropFilter: 'blur(20px)',
      }}
    >
      <div className="flex items-center gap-3">
        <div className="relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
          <input
            type="text"
            placeholder="Search tournaments, teams..."
            className="rounded-xl pl-9 pr-4 py-2 text-sm font-rajdhani focus:outline-none w-64 transition-all duration-200"
            style={{
              background: 'var(--bg-input)',
              border: '1px solid var(--border-input)',
              color: 'var(--text-primary)',
            }}
            onFocus={e => (e.target.style.borderColor = 'var(--border-input-focus)')}
            onBlur={e => (e.target.style.borderColor = 'var(--border-input)')}
          />
        </div>
        <div className="flex items-center gap-2 text-xs font-rajdhani font-semibold" style={{ color: 'var(--accent-green)' }}>
          <Wifi size={13} />
          <span>REALTIME CONNECTED</span>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <LiveBadge size="sm" />

        {/* Theme toggle */}
        <button
          onClick={toggleTheme}
          className="relative flex items-center gap-1.5 px-3 py-1.5 rounded-xl transition-all duration-200"
          style={{
            background: 'var(--bg-input)',
            border: '1px solid var(--border-input)',
          }}
          title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          aria-label="Toggle theme"
        >
          <AnimatePresence mode="wait" initial={false}>
            {theme === 'dark' ? (
              <motion.div
                key="sun"
                initial={{ opacity: 0, rotate: -90, scale: 0.5 }}
                animate={{ opacity: 1, rotate: 0, scale: 1 }}
                exit={{ opacity: 0, rotate: 90, scale: 0.5 }}
                transition={{ duration: 0.2, ease: 'easeOut' }}
                className="flex items-center gap-1.5"
              >
                <Sun size={14} style={{ color: '#F59E0B' }} />
                <span className="text-xs font-rajdhani font-semibold hidden sm:block" style={{ color: 'var(--text-secondary)' }}>Light</span>
              </motion.div>
            ) : (
              <motion.div
                key="moon"
                initial={{ opacity: 0, rotate: 90, scale: 0.5 }}
                animate={{ opacity: 1, rotate: 0, scale: 1 }}
                exit={{ opacity: 0, rotate: -90, scale: 0.5 }}
                transition={{ duration: 0.2, ease: 'easeOut' }}
                className="flex items-center gap-1.5"
              >
                <Moon size={14} style={{ color: 'var(--accent-cyan)' }} />
                <span className="text-xs font-rajdhani font-semibold hidden sm:block" style={{ color: 'var(--text-secondary)' }}>Dark</span>
              </motion.div>
            )}
          </AnimatePresence>
        </button>

        <button
          onClick={() => navigate('/')}
          className="p-2 rounded-xl transition-all duration-200"
          style={{ color: 'var(--text-muted)' }}
          title="Go to Home"
          onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = 'var(--bg-hover)'; (e.currentTarget as HTMLButtonElement).style.color = 'var(--text-primary)'; }}
          onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = 'transparent'; (e.currentTarget as HTMLButtonElement).style.color = 'var(--text-muted)'; }}
        >
          <Home size={16} />
        </button>

        <button
          className="relative p-2 rounded-xl transition-all duration-200"
          style={{ color: 'var(--text-muted)' }}
          onMouseEnter={e => (e.currentTarget.style.background = 'var(--bg-hover)')}
          onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
        >
          <Bell size={16} />
          <span className="absolute top-1 right-1 w-2 h-2 rounded-full" style={{ background: 'var(--accent-red)' }} />
        </button>

        <div className="flex items-center gap-2.5 pl-3" style={{ borderLeft: '1px solid var(--border-color)' }}>
          <div
            className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0"
            style={{ background: 'linear-gradient(135deg, var(--accent-cyan), #00ffea)', color: '#000' }}
          >
            {userProfile?.displayName?.charAt(0) || 'U'}
          </div>
          <div className="hidden sm:block">
            <p className="text-sm font-rajdhani font-semibold leading-none" style={{ color: 'var(--text-primary)' }}>
              {userProfile?.displayName}
            </p>
            <p className="text-[10px] font-rajdhani tracking-wider uppercase" style={{ color: 'var(--accent-cyan)' }}>
              {userProfile?.role?.replace('_', ' ')}
            </p>
          </div>
        </div>
      </div>
    </header>
  );
}
