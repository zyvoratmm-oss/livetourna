export default function LiveBadge({ size = 'sm' }: { size?: 'sm' | 'md' | 'lg' }) {
  const sizes = {
    sm: 'text-[10px] px-2 py-0.5',
    md: 'text-xs px-3 py-1',
    lg: 'text-sm px-4 py-1.5',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-orbitron font-bold tracking-widest rounded ${sizes[size]}`}
      style={{
        color: 'var(--accent-red)',
        background: 'rgba(239,68,68,0.1)',
        border: '1px solid rgba(239,68,68,0.35)',
      }}
    >
      <span className="live-dot" style={{ width: size === 'sm' ? 5 : 7, height: size === 'sm' ? 5 : 7 }} />
      LIVE
    </span>
  );
}
