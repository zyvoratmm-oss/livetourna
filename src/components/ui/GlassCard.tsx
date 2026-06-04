import React from 'react';
import { motion } from 'framer-motion';

interface GlassCardProps {
  children: React.ReactNode;
  className?: string;
  neonColor?: 'blue' | 'cyan' | 'gold' | 'red' | 'green' | 'none';
  hover?: boolean;
  onClick?: () => void;
  animate?: boolean;
  style?: React.CSSProperties;
}

const neonStyles = {
  blue: 'border-[rgba(0,212,255,0.3)] shadow-[0_0_20px_rgba(0,212,255,0.15)]',
  cyan: 'border-[rgba(0,255,234,0.3)] shadow-[0_0_20px_rgba(0,255,234,0.15)]',
  gold: 'border-[rgba(255,215,0,0.3)] shadow-[0_0_20px_rgba(255,215,0,0.15)]',
  red: 'border-[rgba(255,0,64,0.3)] shadow-[0_0_20px_rgba(255,0,64,0.15)]',
  green: 'border-[rgba(57,255,20,0.3)] shadow-[0_0_20px_rgba(57,255,20,0.15)]',
  none: 'border-[rgba(255,255,255,0.07)]',
};

export default function GlassCard({
  children,
  className = '',
  neonColor = 'none',
  hover = false,
  onClick,
  animate = true,
  style,
}: GlassCardProps) {
  const base = `glass-card border ${neonStyles[neonColor]} ${className}`;

  if (!animate) {
    return (
      <div className={base} onClick={onClick} style={{ cursor: onClick ? 'pointer' : undefined, ...style }}>
        {children}
      </div>
    );
  }

  return (
    <motion.div
      className={base}
      onClick={onClick}
      style={{ cursor: onClick ? 'pointer' : undefined, ...style }}
      whileHover={hover ? { scale: 1.02, y: -2 } : undefined}
      transition={{ duration: 0.2 }}
    >
      {children}
    </motion.div>
  );
}
