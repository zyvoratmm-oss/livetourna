import { useState, useEffect } from 'react';

interface CachedImageProps {
  src: string;
  alt: string;
  className?: string;
  style?: React.CSSProperties;
  fallback?: React.ReactNode;
  wrapperClassName?: string;
  wrapperStyle?: React.CSSProperties;
}

// Remember which URLs have already been loaded in this session so they
// appear immediately (no shimmer) on subsequent renders.
const loaded = new Set<string>();

export default function CachedImage({ src, alt, className, style, fallback, wrapperClassName, wrapperStyle }: CachedImageProps) {
  const [status, setStatus] = useState<'loading' | 'loaded' | 'error'>(
    loaded.has(src) ? 'loaded' : 'loading'
  );

  useEffect(() => {
    if (!src) { setStatus('error'); return; }
    if (loaded.has(src)) { setStatus('loaded'); return; }
    setStatus('loading');
  }, [src]);

  if (!src) return fallback ? <>{fallback}</> : null;

  return (
    <div className={wrapperClassName} style={{ position: 'relative', overflow: 'hidden', ...wrapperStyle }}>
      {status === 'error' && fallback ? (
        <>{fallback}</>
      ) : (
        <img
          src={src}
          alt={alt}
          decoding="async"
          className={className}
          style={{
            ...style,
            transition: 'opacity 0.2s ease',
            opacity: status === 'loaded' ? 1 : 0,
          }}
          onLoad={() => { loaded.add(src); setStatus('loaded'); }}
          onError={() => setStatus('error')}
        />
      )}
    </div>
  );
}
