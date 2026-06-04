import { useState } from 'react';
import { Shield, Bell, Palette, Database, Download, CheckCircle2, Trash2, AlertTriangle, UserCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import GlassCard from '../../components/ui/GlassCard';
import Button from '../../components/ui/Button';
import InputField from '../../components/ui/InputField';
import { useAuth } from '../../contexts/AuthContext';
import { seedPCOlympiad, cleanDuplicates, type SeedProgress } from '../../lib/seedData';
import { seedScorerAccounts, type SeedResult } from '../../lib/seedScorers';

export default function Settings() {
  const { userProfile, currentUser } = useAuth();
  const [displayName, setDisplayName] = useState(userProfile?.displayName || '');
  const [saved, setSaved] = useState(false);

  const [seeding, setSeeding] = useState(false);
  const [seedMsg, setSeedMsg] = useState('');
  const [seedProgress, setSeedProgress] = useState<SeedProgress | null>(null);

  const [cleaning, setCleaning] = useState(false);
  const [cleanMsg, setCleanMsg] = useState('');
  const [cleanStep, setCleanStep] = useState('');

  const [seedingScorers, setSeedingScorers] = useState(false);
  const [scorerResults, setScorerResults] = useState<SeedResult[] | null>(null);

  const navigate = useNavigate();

  async function handleSave() {
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  async function handleSeedPCOlympiad() {
    const uid = userProfile?.uid ?? currentUser?.uid;
    if (!uid) { setSeedMsg('Not logged in.'); return; }
    setSeeding(true);
    setSeedMsg('');
    setSeedProgress(null);
    try {
      const result = await seedPCOlympiad(uid, (p) => setSeedProgress({ ...p }));
      setSeedMsg(result.message);
      setTimeout(() => navigate(`/tournament/${result.tournamentId}`), 2000);
    } catch (err) {
      setSeedMsg('Seeding failed. Check console.');
      console.error(err);
    } finally {
      setSeeding(false);
    }
  }

  async function handleSeedScorers() {
    if (!confirm('This will create 7 sport-specific scorer accounts in Firebase Authentication. Safe to run multiple times — existing accounts are skipped. Continue?')) return;
    setSeedingScorers(true);
    setScorerResults(null);
    try {
      const results = await seedScorerAccounts();
      setScorerResults(results);
    } catch (err) {
      setScorerResults([{ email: 'unknown', sport: 'volleyball', status: 'error', message: String(err) }]);
    } finally {
      setSeedingScorers(false);
    }
  }

  async function handleCleanDuplicates() {
    if (!confirm('This will permanently delete duplicate PC Olympiad tournaments and their teams/players. The most recent tournament will be kept. Continue?')) return;
    setCleaning(true);
    setCleanMsg('');
    setCleanStep('');
    try {
      const result = await cleanDuplicates((msg) => setCleanStep(msg));
      setCleanMsg(result);
    } catch (err) {
      setCleanMsg('Cleanup failed. Check console.');
      console.error(err);
    } finally {
      setCleaning(false);
      setCleanStep('');
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-bebas text-4xl tracking-widest" style={{ color: 'var(--text-primary)' }}>SETTINGS</h1>
        <p className="font-rajdhani text-sm" style={{ color: 'var(--text-muted)' }}>Platform configuration and preferences</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Account */}
        <GlassCard className="p-6">
          <h2 className="font-bebas text-xl tracking-wider mb-4 flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
            <Shield size={18} className="text-[#00d4ff]" /> ACCOUNT
          </h2>
          <div className="space-y-4">
            <InputField label="Display Name" value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
            <div>
              <label className="text-white/60 text-xs font-rajdhani font-semibold tracking-widest uppercase mb-1.5 block">Email</label>
              <p className="text-white/50 font-rajdhani text-sm bg-white/03 border border-white/08 rounded-xl px-4 py-3">{userProfile?.email}</p>
            </div>
            <div>
              <label className="text-white/60 text-xs font-rajdhani font-semibold tracking-widest uppercase mb-1.5 block">Role</label>
              <p className="text-[#00d4ff] font-rajdhani text-sm bg-white/03 border border-white/08 rounded-xl px-4 py-3 uppercase tracking-wider">{userProfile?.role?.replace('_', ' ')}</p>
            </div>
            <Button variant="solid" onClick={handleSave}>{saved ? '✓ Saved' : 'Save Changes'}</Button>
          </div>
        </GlassCard>

        {/* Broadcast Settings */}
        <GlassCard className="p-6">
          <h2 className="font-bebas text-xl tracking-wider mb-4 flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
            <Palette size={18} className="text-yellow-400" /> BROADCAST SETTINGS
          </h2>
          <div className="space-y-4">
            <div>
              <label className="text-white/60 text-xs font-rajdhani font-semibold tracking-widest uppercase mb-1.5 block">Default Overlay Theme</label>
              <select className="w-full bg-white/04 border border-white/10 rounded-xl px-4 py-3 text-white font-rajdhani text-sm focus:outline-none focus:border-[rgba(0,212,255,0.4)]">
                <option>Broadcast Pro</option>
                <option>Esports Neon</option>
                <option>Championship Gold</option>
                <option>Minimal Clean</option>
              </select>
            </div>
            <div>
              <label className="text-white/60 text-xs font-rajdhani font-semibold tracking-widest uppercase mb-1.5 block">Overlay Resolution</label>
              <select className="w-full bg-white/04 border border-white/10 rounded-xl px-4 py-3 text-white font-rajdhani text-sm focus:outline-none focus:border-[rgba(0,212,255,0.4)]">
                <option>1920 x 1080 (Full HD)</option>
                <option>1280 x 720 (HD)</option>
                <option>3840 x 2160 (4K)</option>
              </select>
            </div>
            <Button variant="solid" onClick={handleSave}>{saved ? '✓ Saved' : 'Save'}</Button>
          </div>
        </GlassCard>

        {/* Seed PC Olympiad */}
        <GlassCard className="p-6" neonColor="gold">
          <h2 className="font-bebas text-xl tracking-wider mb-2 flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
            <Download size={18} className="text-yellow-400" /> SEED PC OLYMPIAD DATA
          </h2>
          <p className="font-rajdhani text-sm mb-4" style={{ color: 'var(--text-muted)' }}>Load PC Olympiad tournament with all 8 teams and 168 players. Safe to run — skips if already seeded.</p>

          {seeding && seedProgress && (
            <div className="mb-4 space-y-2">
              <div className="flex items-center justify-between text-xs font-rajdhani">
                <span className="text-white/60 truncate pr-2">{seedProgress.step}</span>
                <span className="text-[#00d4ff] font-bold shrink-0">{seedProgress.done}/{seedProgress.total}</span>
              </div>
              <div className="w-full bg-white/08 rounded-full h-2 overflow-hidden">
                <div
                  className="h-2 rounded-full transition-all duration-300"
                  style={{
                    width: `${seedProgress.total > 0 ? Math.round((seedProgress.done / seedProgress.total) * 100) : 0}%`,
                    background: 'linear-gradient(90deg, #f59e0b, #fbbf24)',
                    boxShadow: '0 0 8px rgba(251,191,36,0.5)',
                  }}
                />
              </div>
              <div className="grid grid-cols-8 gap-1 mt-1">
                {Array.from({ length: seedProgress.total }).map((_, i) => (
                  <div key={i} className="h-1 rounded-full transition-all duration-300"
                    style={{ background: i < seedProgress.done ? '#fbbf24' : 'rgba(255,255,255,0.08)' }} />
                ))}
              </div>
            </div>
          )}

          {seedMsg && !seeding && (
            <div className="mb-4 p-3 rounded-xl bg-green-950/50 border border-green-500/30 flex items-center gap-2">
              <CheckCircle2 size={16} className="text-green-400 shrink-0" />
              <span className="text-green-400 text-sm font-rajdhani">{seedMsg}</span>
            </div>
          )}

          <Button variant="gold" size="md" loading={seeding} onClick={handleSeedPCOlympiad} disabled={seeding}>
            {seeding ? 'Seeding...' : 'Seed PC Olympiad'}
          </Button>
        </GlassCard>

        {/* Clean Duplicates */}
        <GlassCard className="p-6" style={{ border: '1px solid rgba(239,68,68,0.2)' }}>
          <h2 className="font-bebas text-xl tracking-wider mb-2 flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
            <Trash2 size={18} className="text-red-400" /> CLEAN DUPLICATE DATA
          </h2>
          <p className="font-rajdhani text-sm mb-4" style={{ color: 'var(--text-muted)' }}>
            Remove duplicate PC Olympiad tournaments that may have been created by a previous bug. The most recently created tournament and all its data will be kept.
          </p>

          {cleaning && cleanStep && (
            <div className="mb-4 flex items-center gap-2 p-3 rounded-xl bg-white/04 border border-white/08">
              <div className="w-3 h-3 border border-red-400 border-t-transparent rounded-full animate-spin shrink-0" />
              <span className="text-white/50 font-rajdhani text-xs truncate">{cleanStep}</span>
            </div>
          )}

          {cleanMsg && !cleaning && (
            <div className={`mb-4 p-3 rounded-xl flex items-start gap-2 ${cleanMsg.includes('failed') ? 'bg-red-950/50 border border-red-500/30' : 'bg-green-950/50 border border-green-500/30'}`}>
              {cleanMsg.includes('failed')
                ? <AlertTriangle size={16} className="text-red-400 shrink-0 mt-0.5" />
                : <CheckCircle2 size={16} className="text-green-400 shrink-0 mt-0.5" />
              }
              <span className={`text-sm font-rajdhani leading-snug ${cleanMsg.includes('failed') ? 'text-red-400' : 'text-green-400'}`}>{cleanMsg}</span>
            </div>
          )}

          <Button
            variant="danger"
            size="md"
            loading={cleaning}
            onClick={handleCleanDuplicates}
            disabled={cleaning}
            icon={<Trash2 size={14} />}
          >
            {cleaning ? 'Cleaning...' : 'Clean Duplicates'}
          </Button>
        </GlassCard>

        {/* Seed Sport Scorer Accounts */}
        {(userProfile?.role === 'super_admin' || userProfile?.role === 'tournament_admin') && (
          <GlassCard className="p-6" style={{ border: '1px solid rgba(0,212,255,0.2)' }}>
            <h2 className="font-bebas text-xl tracking-wider mb-2 flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
              <UserCheck size={18} className="text-[#00d4ff]" /> CREATE SPORT SCORER ACCOUNTS
            </h2>
            <p className="font-rajdhani text-sm mb-4" style={{ color: 'var(--text-muted)' }}>
              Creates 7 sport-specific scorer accounts in Firebase. Each scorer can only see and score matches for their assigned sport. Safe to run multiple times — existing accounts are skipped.
            </p>

            {scorerResults && !seedingScorers && (
              <div className="mb-4 space-y-1.5">
                {scorerResults.map(r => (
                  <div key={r.email} className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-rajdhani ${
                    r.status === 'created' ? 'bg-green-950/40 border border-green-500/20 text-green-400' :
                    r.status === 'exists'  ? 'bg-white/04 border border-white/08 text-white/50' :
                    'bg-red-950/40 border border-red-500/20 text-red-400'
                  }`}>
                    {r.status === 'created' ? <CheckCircle2 size={12} /> : r.status === 'exists' ? <UserCheck size={12} /> : <AlertTriangle size={12} />}
                    <span className="flex-1">{r.email}</span>
                    <span className="font-bold uppercase tracking-wider">{r.status}</span>
                    {r.message && <span className="text-red-300 truncate max-w-[120px]">{r.message}</span>}
                  </div>
                ))}
              </div>
            )}

            <Button
              variant="neon"
              size="md"
              loading={seedingScorers}
              onClick={handleSeedScorers}
              disabled={seedingScorers}
              icon={<UserCheck size={14} />}
            >
              {seedingScorers ? 'Creating Accounts...' : 'Create Scorer Accounts'}
            </Button>
          </GlassCard>
        )}

        {/* Firebase Security Rules */}
        <GlassCard className="p-6 col-span-1 lg:col-span-2" style={{ border: '1px solid rgba(34,197,94,0.2)' }}>
          <h2 className="font-bebas text-xl tracking-wider mb-2 flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
            <Database size={18} className="text-green-400" /> FIRESTORE SECURITY RULES
          </h2>
          <p className="font-rajdhani text-sm mb-4" style={{ color: 'var(--text-muted)' }}>
            If you see "insufficient permissions" errors, paste these rules in your Firebase console.
            Go to <span className="text-[#00d4ff]">Firebase Console → Firestore Database → Rules</span> tab and replace the content with the following:
          </p>
          <div className="relative">
            <pre className="text-xs bg-black/60 border border-white/08 rounded-xl px-4 py-4 text-green-400 font-mono leading-relaxed overflow-x-auto whitespace-pre">{`rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    match /users/{docId} {
      allow read, write: if request.auth != null;
    }
    match /tournaments/{docId} {
      allow read: if true;
      allow write: if request.auth != null;
    }
    match /teams/{docId} {
      allow read: if true;
      allow write: if request.auth != null;
    }
    match /players/{docId} {
      allow read: if true;
      allow write: if request.auth != null;
    }
    match /fixtures/{docId} {
      allow read: if true;
      allow write: if request.auth != null;
    }
    match /live_scores/{docId} {
      allow read: if true;
      allow write: if request.auth != null;
    }
    match /match_results/{docId} {
      allow read: if true;
      allow write: if request.auth != null;
    }
    match /sponsors/{docId} {
      allow read: if true;
      allow write: if request.auth != null;
    }
    match /templates/{docId} {
      allow read: if true;
      allow write: if request.auth != null;
    }
  }
}`}</pre>
            <button
              onClick={() => {
                navigator.clipboard.writeText(`rules_version = '2';\nservice cloud.firestore {\n  match /databases/{database}/documents {\n    match /users/{docId} { allow read, write: if request.auth != null; }\n    match /tournaments/{docId} { allow read: if true; allow write: if request.auth != null; }\n    match /teams/{docId} { allow read: if true; allow write: if request.auth != null; }\n    match /players/{docId} { allow read: if true; allow write: if request.auth != null; }\n    match /fixtures/{docId} { allow read: if true; allow write: if request.auth != null; }\n    match /live_scores/{docId} { allow read: if true; allow write: if request.auth != null; }\n    match /match_results/{docId} { allow read: if true; allow write: if request.auth != null; }\n    match /sponsors/{docId} { allow read: if true; allow write: if request.auth != null; }\n    match /templates/{docId} { allow read: if true; allow write: if request.auth != null; }\n  }\n}`);
                setSaved(true);
                setTimeout(() => setSaved(false), 2000);
              }}
              className="absolute top-3 right-3 flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-rajdhani font-bold transition-all hover:bg-white/10 border border-white/10 text-white/50 hover:text-white"
            >
              <CheckCircle2 size={12} className={saved ? 'text-green-400' : ''} />
              {saved ? 'Copied!' : 'Copy Rules'}
            </button>
          </div>
          <div className="mt-4 flex items-start gap-3 p-3 rounded-xl bg-yellow-950/30 border border-yellow-500/20">
            <AlertTriangle size={14} className="text-yellow-400 shrink-0 mt-0.5" />
            <p className="text-yellow-400/80 font-rajdhani text-xs leading-relaxed">
              After pasting the rules, click <strong>Publish</strong> in the Firebase console. Changes take effect within seconds. Reads are public so OBS overlays work without login.
            </p>
          </div>
        </GlassCard>

        {/* Notifications */}
        <GlassCard className="p-6">
          <h2 className="font-bebas text-xl tracking-wider mb-4 flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
            <Bell size={18} className="text-orange-400" /> NOTIFICATIONS
          </h2>
          <div className="space-y-3">
            {['Match start alerts', 'Score updates', 'Match completion', 'Tournament notifications'].map(label => (
              <div key={label} className="flex items-center justify-between py-2">
                <span className="text-white/60 font-rajdhani text-sm">{label}</span>
                <button className="w-11 h-6 rounded-full relative transition-colors" style={{ background: 'rgba(0,212,255,0.3)' }}>
                  <span className="absolute right-1 top-1 w-4 h-4 rounded-full bg-[#00d4ff] transition-transform" />
                </button>
              </div>
            ))}
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
