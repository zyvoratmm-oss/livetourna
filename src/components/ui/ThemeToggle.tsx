import { motion } from 'framer-motion';
import { Sun, Moon } from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';

interface ThemeToggleProps {
  className?: string;
}

export default function ThemeToggle({ className = '' }: ThemeToggleProps) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <motion.button
      onClick={toggleTheme}
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
      className={`relative flex items-center gap-1.5 px-3 py-1.5 rounded-full font-rajdhani text-xs font-semibold transition-all duration-300 ${className}`}
      style={{
        background: isDark ? 'rgba(0,212,255,0.1)' : 'rgba(37,99,235,0.08)',
        border: isDark ? '1px solid rgba(0,212,255,0.3)' : '1px solid rgba(37,99,235,0.2)',
        color: isDark ? '#00d4ff' : '#2563EB',
      }}
      title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
    >
      <motion.span
        key={theme}
        initial={{ rotate: -30, opacity: 0 }}
        animate={{ rotate: 0, opacity: 1 }}
        transition={{ duration: 0.2 }}
      >
        {isDark ? <Moon size={14} /> : <Sun size={14} />}
      </motion.span>
      <span className="hidden sm:inline">
        {isDark ? 'Dark' : 'Light'}
      </span>
    </motion.button>
  );
}
