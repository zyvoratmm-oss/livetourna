import { motion } from 'framer-motion';
import React from 'react';

interface ButtonProps {
  children?: React.ReactNode;
  onClick?: () => void;
  variant?: 'neon' | 'solid' | 'ghost' | 'danger' | 'success' | 'gold';
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  type?: 'button' | 'submit' | 'reset';
  className?: string;
  icon?: React.ReactNode;
  loading?: boolean;
}

const variantClass = {
  neon: 'border',
  solid: 'bg-gradient-to-r from-[#00d4ff] to-[#00ffea] text-black font-bold hover:shadow-[0_0_25px_rgba(0,212,255,0.4)]',
  ghost: 'bg-transparent border',
  danger: 'bg-gradient-to-r from-[rgba(239,68,68,0.15)] to-[rgba(239,68,68,0.08)] border border-[rgba(239,68,68,0.45)] text-[#EF4444] hover:shadow-[0_0_20px_rgba(239,68,68,0.3)]',
  success: 'bg-gradient-to-r from-[rgba(34,197,94,0.15)] to-[rgba(34,197,94,0.08)] border border-[rgba(34,197,94,0.45)] text-[#22C55E] hover:shadow-[0_0_20px_rgba(34,197,94,0.3)]',
  gold: 'bg-gradient-to-r from-[rgba(245,158,11,0.15)] to-[rgba(245,158,11,0.08)] border border-[rgba(245,158,11,0.45)] text-[#F59E0B] hover:shadow-[0_0_20px_rgba(245,158,11,0.3)]',
};

const sizes = {
  sm: 'px-3 py-1.5 text-xs rounded-lg',
  md: 'px-5 py-2.5 text-sm rounded-xl',
  lg: 'px-8 py-3.5 text-base rounded-xl',
};

const variantStyle = (v: ButtonProps['variant']): React.CSSProperties => {
  if (v === 'neon') return { background: 'var(--btn-neon-bg)', borderColor: 'var(--btn-neon-border)', color: 'var(--btn-neon-text)' };
  if (v === 'ghost') return { borderColor: 'var(--btn-ghost-border)', color: 'var(--btn-ghost-text)' };
  return {};
};

export default function Button({
  children,
  onClick,
  variant = 'neon',
  size = 'md',
  disabled,
  type = 'button',
  className = '',
  icon,
  loading,
}: ButtonProps) {
  return (
    <motion.button
      type={type}
      onClick={onClick}
      disabled={disabled || loading}
      whileHover={{ scale: disabled ? 1 : 1.03 }}
      whileTap={{ scale: disabled ? 1 : 0.97 }}
      className={`inline-flex items-center gap-2 font-rajdhani font-semibold tracking-wide transition-all duration-200 ${variantClass[variant!]} ${sizes[size]} ${disabled ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'} ${className}`}
      style={variantStyle(variant)}
    >
      {loading ? (
        <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
      ) : icon}
      {children}
    </motion.button>
  );
}
