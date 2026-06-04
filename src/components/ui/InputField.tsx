import React from 'react';

interface InputFieldProps {
  label?: string;
  type?: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => void;
  placeholder?: string;
  required?: boolean;
  className?: string;
  disabled?: boolean;
  icon?: React.ReactNode;
  error?: string;
  as?: 'input' | 'select' | 'textarea';
  children?: React.ReactNode;
  rows?: number;
}

const baseInput = `w-full rounded-xl px-4 py-3 font-rajdhani text-sm focus:outline-none transition-all duration-200`;

export default function InputField({
  label,
  type = 'text',
  value,
  onChange,
  placeholder,
  required,
  className = '',
  disabled,
  icon,
  error,
  as = 'input',
  children,
  rows = 3,
}: InputFieldProps) {
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      {label && (
        <label className="text-xs font-rajdhani font-semibold tracking-widest uppercase" style={{ color: 'var(--text-secondary)' }}>
          {label}
          {required && <span className="text-red-400 ml-1">*</span>}
        </label>
      )}
      <div className="relative">
        {icon && (
          <span className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: 'var(--text-muted)' }}>
            {icon}
          </span>
        )}
        {as === 'select' ? (
          <select
            value={value}
            onChange={onChange as React.ChangeEventHandler<HTMLSelectElement>}
            disabled={disabled}
            className={`${baseInput} ${icon ? 'pl-10' : ''} appearance-none`}
            style={{
              background: 'var(--bg-input-select)',
              border: '1px solid var(--border-input)',
              color: 'var(--text-primary)',
            }}
          >
            {children}
          </select>
        ) : as === 'textarea' ? (
          <textarea
            value={value}
            onChange={onChange as React.ChangeEventHandler<HTMLTextAreaElement>}
            placeholder={placeholder}
            required={required}
            disabled={disabled}
            rows={rows}
            className={`${baseInput} resize-none`}
            style={{
              background: 'var(--bg-input)',
              border: '1px solid var(--border-input)',
              color: 'var(--text-primary)',
            }}
          />
        ) : (
          <input
            type={type}
            value={value}
            onChange={onChange as React.ChangeEventHandler<HTMLInputElement>}
            placeholder={placeholder}
            required={required}
            disabled={disabled}
            className={`${baseInput} ${icon ? 'pl-10' : ''}`}
            style={{
              background: 'var(--bg-input)',
              border: '1px solid var(--border-input)',
              color: 'var(--text-primary)',
            }}
            onFocus={e => (e.target.style.borderColor = 'var(--border-input-focus)')}
            onBlur={e => (e.target.style.borderColor = 'var(--border-input)')}
          />
        )}
      </div>
      {error && <p className="text-red-400 text-xs font-rajdhani">{error}</p>}
    </div>
  );
}
