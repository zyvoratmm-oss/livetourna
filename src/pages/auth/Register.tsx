import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Mail, Lock, User, Zap } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import Button from '../../components/ui/Button';
import InputField from '../../components/ui/InputField';
import type { UserRole } from '../../types';

export default function Register() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('scorer');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (password.length < 6) { setError('Password must be at least 6 characters.'); return; }
    setLoading(true);
    try {
      await register(email, password, name, role);
      navigate('/admin/dashboard');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('email-already-in-use')) setError('Email already in use.');
      else setError('Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden transition-colors duration-300" style={{ background: 'var(--bg-primary)' }}>
      <div className="absolute inset-0" style={{ background: 'radial-gradient(ellipse at 30% 50%, var(--radial-accent-1) 0%, transparent 60%)' }} />
      <div className="relative z-10 w-full max-w-md">
        <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
          <div className="text-center mb-8">
            <div className="w-14 h-14 rounded-2xl mx-auto mb-4 flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #00d4ff, #00ffea)', boxShadow: '0 0 30px rgba(0,212,255,0.4)' }}>
              <Zap size={24} className="text-black" />
            </div>
            <h1 className="font-bebas text-3xl tracking-widest" style={{ color: 'var(--text-primary)' }}>CREATE ACCOUNT</h1>
            <p className="font-rajdhani text-sm mt-1" style={{ color: 'var(--text-muted)' }}>TM SPORTS NETWORK</p>
          </div>

          <div className="glass-card p-8" style={{ border: '1px solid var(--border-neon)' }}>
            {error && (
              <div className="mb-4 p-3 rounded-xl bg-red-950/50 border border-red-500/30 text-red-400 text-sm font-rajdhani">{error}</div>
            )}
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <InputField label="Full Name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your full name" required icon={<User size={14} />} />
              <InputField label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="your@email.com" required icon={<Mail size={14} />} />
              <InputField label="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Min 6 characters" required icon={<Lock size={14} />} />
              <InputField label="Role" value={role} onChange={(e) => setRole(e.target.value as UserRole)} as="select">
                <option value="scorer">Scorer / Operator</option>
                <option value="tournament_admin">Tournament Admin</option>
                <option value="super_admin">Super Admin</option>
              </InputField>
              <Button type="submit" variant="solid" size="lg" loading={loading} className="w-full justify-center mt-2">
                CREATE ACCOUNT
              </Button>
            </form>
            <p className="text-center text-sm font-rajdhani mt-6" style={{ color: 'var(--text-muted)' }}>
              Already have an account?{' '}
              <Link to="/login" className="transition-colors font-semibold" style={{ color: 'var(--accent-cyan)' }}>Sign In</Link>
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
