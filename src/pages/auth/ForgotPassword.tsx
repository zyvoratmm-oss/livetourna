import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Mail, Zap, ArrowLeft, CheckCircle, Home } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import Button from '../../components/ui/Button';
import InputField from '../../components/ui/InputField';
import ThemeToggle from '../../components/ui/ThemeToggle';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { resetPassword } = useAuth();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await resetPassword(email);
      setSent(true);
    } catch {
      setError('Failed to send reset email. Check your email address.');
    } finally {
      setLoading(false);
    }
  }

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
      <div className="absolute inset-0" style={{ background: 'radial-gradient(ellipse at 50% 50%, var(--radial-accent-1) 0%, transparent 70%)' }} />
      <div className="relative z-10 w-full max-w-md">
        <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }}>
          <div className="text-center mb-8">
            <div className="w-14 h-14 rounded-2xl mx-auto mb-4 flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #00d4ff, #00ffea)', boxShadow: '0 0 30px rgba(0,212,255,0.4)' }}>
              <Zap size={24} className="text-black" />
            </div>
            <h1 className="font-bebas text-3xl tracking-widest" style={{ color: 'var(--text-primary)' }}>RESET PASSWORD</h1>
            <p className="font-rajdhani text-sm mt-1" style={{ color: 'var(--text-muted)' }}>TM SPORTS NETWORK</p>
          </div>
          <div className="glass-card p-8" style={{ border: '1px solid var(--border-neon)' }}>
            {sent ? (
              <div className="text-center">
                <CheckCircle size={48} className="text-green-400 mx-auto mb-4" />
                <p className="font-rajdhani text-lg font-semibold" style={{ color: 'var(--text-primary)' }}>Email Sent!</p>
                <p className="font-rajdhani text-sm mt-2" style={{ color: 'var(--text-secondary)' }}>Check your inbox for the password reset link.</p>
                <Link to="/login" className="inline-flex items-center gap-2 mt-6 font-rajdhani font-semibold transition-colors" style={{ color: 'var(--accent-cyan)' }}>
                  <ArrowLeft size={16} /> Back to Sign In
                </Link>
              </div>
            ) : (
              <>
                <p className="font-rajdhani text-sm mb-6" style={{ color: 'var(--text-secondary)' }}>Enter your email and we'll send you a reset link.</p>
                {error && <div className="mb-4 p-3 rounded-xl bg-red-950/50 border border-red-500/30 text-red-400 text-sm font-rajdhani">{error}</div>}
                <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                  <InputField label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="your@email.com" required icon={<Mail size={14} />} />
                  <Button type="submit" variant="solid" size="lg" loading={loading} className="w-full justify-center">SEND RESET LINK</Button>
                </form>
                <Link to="/login" className="flex items-center gap-2 mt-6 font-rajdhani text-sm transition-colors justify-center" style={{ color: 'var(--text-muted)' }}>
                  <ArrowLeft size={14} /> Back to Sign In
                </Link>
              </>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
