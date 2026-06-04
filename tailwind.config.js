/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        orbitron: ['Orbitron', 'sans-serif'],
        rajdhani: ['Rajdhani', 'sans-serif'],
        bebas: ['Bebas Neue', 'sans-serif'],
        exo: ['Exo 2', 'sans-serif'],
      },
      colors: {
        neon: {
          blue: '#00d4ff',
          cyan: '#00ffea',
          green: '#39ff14',
          yellow: '#ffff00',
          orange: '#ff6600',
          red: '#ff0040',
          gold: '#ffd700',
          teal: '#00e5cc',
        },
        sport: {
          volleyball: '#1e40af',
          throwball: '#c2410c',
          tennis: '#4d7c0f',
          tableTennis: '#991b1b',
          badminton: '#0e7490',
          squash: '#6b21a8',
          snooker: '#166534',
          swimming: '#0369a1',
          pickleball: '#3d6b00',
        },
      },
      colors: {
        frost: {
          bg: '#F4F7FB',
          card: '#FFFFFF',
          cyan: '#00D9FF',
          blue: '#2563EB',
          success: '#22C55E',
          live: '#EF4444',
          warning: '#FACC15',
          text: '#111827',
          muted: '#6B7280',
        },
      },
      backgroundImage: {
        'dark-gradient': 'linear-gradient(135deg, #0a0a0f 0%, #0d1117 50%, #0a0f1a 100%)',
        'glass': 'linear-gradient(135deg, rgba(255,255,255,0.05) 0%, rgba(255,255,255,0.02) 100%)',
        'frost-gradient': 'linear-gradient(135deg, #F4F7FB 0%, #EBF0F8 50%, #F0F4FA 100%)',
      },
      boxShadow: {
        'neon-blue': '0 0 20px rgba(0, 212, 255, 0.3)',
        'neon-cyan': '0 0 20px rgba(0, 255, 234, 0.3)',
        'neon-green': '0 0 20px rgba(57, 255, 20, 0.3)',
        'neon-gold': '0 0 20px rgba(255, 215, 0, 0.3)',
        'neon-red': '0 0 20px rgba(255, 0, 64, 0.3)',
        'glass': '0 8px 32px rgba(0, 0, 0, 0.4), inset 0 1px 0 rgba(255,255,255,0.05)',
        'frost': '0 4px 20px rgba(0,0,0,0.05)',
        'frost-md': '0 8px 30px rgba(0,0,0,0.08)',
        'frost-hover': '0 8px 25px rgba(0,0,0,0.1)',
      },
      animation: {
        'pulse-neon': 'pulseNeon 2s ease-in-out infinite',
        'glow-rotate': 'glowRotate 3s linear infinite',
        'score-pop': 'scorePop 0.4s ease-out',
        'slide-up': 'slideUp 0.5s ease-out',
        'ticker': 'ticker 30s linear infinite',
        'float': 'float 3s ease-in-out infinite',
        'shimmer': 'shimmer 2s linear infinite',
        'blink-dot': 'blinkDot 1.5s ease-in-out infinite',
      },
      keyframes: {
        pulseNeon: {
          '0%, 100%': { opacity: '1', boxShadow: '0 0 10px currentColor' },
          '50%': { opacity: '0.7', boxShadow: '0 0 30px currentColor, 0 0 60px currentColor' },
        },
        glowRotate: {
          '0%': { transform: 'rotate(0deg)' },
          '100%': { transform: 'rotate(360deg)' },
        },
        scorePop: {
          '0%': { transform: 'scale(1)' },
          '50%': { transform: 'scale(1.3)', color: '#00d4ff' },
          '100%': { transform: 'scale(1)' },
        },
        slideUp: {
          '0%': { transform: 'translateY(20px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        ticker: {
          '0%': { transform: 'translateX(100%)' },
          '100%': { transform: 'translateX(-100%)' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        blinkDot: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0' },
        },
      },
    },
  },
  plugins: [],
};
