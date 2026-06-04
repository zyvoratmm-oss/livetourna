import { motion } from 'framer-motion';
import React from 'react';

interface StatCardProps {
  label: string;
  value: string | number;
  icon: React.ReactNode;
  color?: 'blue' | 'cyan' | 'gold' | 'red' | 'green';
  change?: string;
  index?: number;
}

const colorMap = {
  blue: { border: 'rgba(0,212,255,0.3)', glow: 'rgba(0,212,255,0.12)', textVar: 'var(--accent-cyan)', bg: 'rgba(0,212,255,0.08)' },
  cyan: { border: 'rgba(0,217,255,0.3)', glow: 'rgba(0,217,255,0.12)', textVar: '#00C4B4', bg: 'rgba(0,217,255,0.08)' },
  gold: { border: 'rgba(245,158,11,0.35)', glow: 'rgba(245,158,11,0.12)', textVar: 'var(--accent-gold)', bg: 'rgba(245,158,11,0.08)' },
  red: { border: 'rgba(239,68,68,0.35)', glow: 'rgba(239,68,68,0.12)', textVar: 'var(--accent-red)', bg: 'rgba(239,68,68,0.08)' },
  green: { border: 'rgba(34,197,94,0.35)', glow: 'rgba(34,197,94,0.12)', textVar: 'var(--accent-green)', bg: 'rgba(34,197,94,0.08)' },
};

export default function StatCard({ label, value, icon, color = 'blue', change, index = 0 }: StatCardProps) {
  const c = colorMap[color];
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.08 }}
      whileHover={{ y: -4, scale: 1.02 }}
      className="glass-card p-5 relative overflow-hidden"
      style={{ border: `1px solid ${c.border}`, boxShadow: `var(--shadow-card), 0 0 20px ${c.glow}` }}
    >
      <div className="absolute top-0 right-0 w-24 h-24 rounded-bl-full opacity-10" style={{ background: c.bg }} />
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-rajdhani font-semibold tracking-widest uppercase mb-1" style={{ color: 'var(--text-muted)' }}>
            {label}
          </p>
          <p className="text-3xl font-orbitron font-bold mt-1" style={{ color: c.textVar }}>{value}</p>
          {change && (
            <p className="text-xs mt-1 font-rajdhani" style={{ color: 'var(--text-muted)' }}>{change}</p>
          )}
        </div>
        <div className="p-2.5 rounded-xl" style={{ background: c.bg, color: c.textVar }}>
          {icon}
        </div>
      </div>
    </motion.div>
  );
}
