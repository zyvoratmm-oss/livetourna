import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Mail, Lock, Zap, Eye, EyeOff, Home } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import Button from '../../components/ui/Button';
import InputField from '../../components/ui/InputField';
import ThemeToggle from '../../components/ui/ThemeToggle';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login, currentUser, role } = useAuth();
  const navigate = useNavigate();

  // Reactive navigation — fires once currentUser is populated after login
  useEffect(() => {
    if (!currentUser) return;
    const r = role ?? (currentUser.email?.includes('superadmin') ? 'super_admin' : currentUser.email?.includes('admin') ? 'tournament_admin' : 'scorer');
    if (r === 'super_admin') navigate('/admin/dashboard', { replace: true });
    else if (r === 'tournament_admin') navigate('/admin/tournaments', { replace: true });
    else navigate('/admin/live-scoring', { replace: true });
  }, [currentUser, role, navigate]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      // navigation is handled reactively in the useEffect above
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code ?? '';
      if (code === 'auth/too-many-requests') {
        setError('Too many attempts. Please wait a moment and try again.');
      } else if (code === 'auth/network-request-failed') {
        setError('Network error. Check your connection and try again.');
      } else {
        setError(`Sign-in failed (${code || 'invalid credentials'})`);
      }
      setLoading(false);
    }
  }

  const testCreds = [
    { role: 'Super Admin', email: 'superadmin@tmm.com', pass: 'superadmin123' },
    { role: 'Tournament Admin', email: 'admin@tmm.com', pass: 'admin123' },
    { role: 'Scorer', email: 'scorer@tmm.com', pass: 'scorer123' },
  ];

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden transition-colors duration-300" style={{ background: 'var(--bg-primary)' }}>
      {/* Top bar */}
      <div className="absolute top-4 left-4 right-4 flex items-center justify-between z-20">
        <Link
          to="/"
          className="flex items-center gap-2 px-3 py-2 rounded-xl font-rajdhani text-sm font-semibold transition-all"
          style={{ color: 'var(--text-muted)', background: 'var(--bg-card)', border: '1px solid var(--border-color)' }}
        >
          <Home size={15} />
          <span>Home</span>
        </Link>
        <ThemeToggle />
      </div>

      <div className="absolute inset-0">
        <div className="absolute inset-0" style={{ background: 'radial-gradient(ellipse at 30% 50%, var(--radial-accent-1) 0%, transparent 60%), radial-gradient(ellipse at 70% 50%, var(--radial-accent-2) 0%, transparent 50%)' }} />
        {[...Array(20)].map((_, i) => (
          <div key={i} className="absolute rounded-full" style={{
            width: Math.random() * 3 + 1,
            height: Math.random() * 3 + 1,
            left: `${Math.random() * 100}%`,
            top: `${Math.random() * 100}%`,
            background: i % 2 === 0 ? '#00d4ff' : '#00ffea',
            opacity: Math.random() * 0.4 + 0.1,
            animation: `float ${Math.random() * 4 + 3}s ease-in-out ${Math.random() * 2}s infinite`,
          }} />
        ))}
      </div>

      <div className="relative z-10 w-full max-w-md">
        <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
          <div className="text-center mb-10">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.2, type: 'spring' }}
              className="w-16 h-16 rounded-2xl mx-auto mb-4 flex items-center justify-center"
              style={{ background: 'linear-gradient(135deg, #00d4ff, #00ffea)', boxShadow: '0 0 40px rgba(0,212,255,0.4)' }}
            >
              <Zap size={28} className="text-black" />
            </motion.div>
            <h1 className="font-bebas text-4xl tracking-widest" style={{ color: 'var(--text-primary)' }}>TM SPORTS NETWORK</h1>
            <p className="font-rajdhani text-sm mt-1 tracking-widest" style={{ color: 'var(--text-muted)' }}>TOURNAMENT MANAGEMENT SYSTEM</p>
          </div>

          <div className="glass-card p-8" style={{ border: '1px solid var(--border-neon)' }}>
            <h2 className="font-bebas text-2xl tracking-wider mb-6" style={{ color: 'var(--text-primary)' }}>SIGN IN</h2>

            {error && (
              <motion.div
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                className="mb-4 p-3 rounded-xl bg-red-950/50 border border-red-500/30 text-red-400 text-sm font-rajdhani"
              >
                {error}
              </motion.div>
            )}

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <InputField
                label="Email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                required
                icon={<Mail size={14} />}
              />
              <div>
                <label className="text-xs font-rajdhani font-semibold tracking-widest uppercase mb-1.5 block" style={{ color: 'var(--text-secondary)' }}>
                  Password <span className="text-red-400">*</span>
                </label>
                <div className="relative">
                  <Lock size={14} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
                  <input
                    type={showPass ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    required
                    className="w-full rounded-xl pl-10 pr-10 py-3 font-rajdhani text-sm focus:outline-none transition-all"
                    style={{ background: 'var(--bg-input)', border: '1px solid var(--border-input)', color: 'var(--text-primary)' }}
                    onFocus={e => (e.target.style.borderColor = 'var(--border-input-focus)')}
                    onBlur={e => (e.target.style.borderColor = 'var(--border-input)')}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass(!showPass)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 transition-colors"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {showPass ? <EyeOff size={14} /> : <Eye size={14} />}
                  </button>
                </div>
              </div>

              <div className="flex justify-end">
                <Link to="/forgot-password" className="text-[#00d4ff] text-sm font-rajdhani hover:text-[#00ffea] transition-colors">
                  Forgot password?
                </Link>
              </div>

              <Button type="submit" variant="solid" size="lg" loading={loading} className="w-full justify-center mt-2">
                SIGN IN
              </Button>
            </form>
          </div>

          {/* Quick-fill test credentials */}
          <div className="mt-6">
            <p className="text-xs font-rajdhani tracking-widest mb-3 text-center" style={{ color: 'var(--text-muted)' }}>QUICK LOGIN</p>
            <div className="grid grid-cols-3 gap-2">
              {testCreds.map((c) => (
                <button
                  key={c.role}
                  onClick={() => { setEmail(c.email); setPassword(c.pass); }}
                  className="glass-card-dark p-2.5 text-center rounded-xl transition-all"
                >
                  <p className="text-[9px] font-rajdhani font-bold tracking-wider" style={{ color: 'var(--accent-cyan)' }}>{c.role}</p>
                  <p className="text-[8px] font-rajdhani mt-0.5 truncate" style={{ color: 'var(--text-muted)' }}>{c.email}</p>
                </button>
              ))}
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
