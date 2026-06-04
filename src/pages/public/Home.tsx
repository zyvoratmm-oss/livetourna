import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Trophy, Play, X, Info, ClipboardList, Users, ChevronRight,
  BookOpen, Shield, Download, Youtube,
} from 'lucide-react';
import { useInstallPrompt } from '../../hooks/useInstallPrompt';
import LiveBadge from '../../components/ui/LiveBadge';
import GlassCard from '../../components/ui/GlassCard';
import Button from '../../components/ui/Button';
import ThemeToggle from '../../components/ui/ThemeToggle';
import CachedImage from '../../components/ui/CachedImage';
import {
  subscribeToCollection,
  tournamentsCol, liveScoresCol, fixturesCol, teamsCol, playersCol,
} from '../../lib/firestore';
import type { Tournament, LiveScore, Fixture, Team, Player } from '../../types';
import { SPORT_CONFIGS } from '../../types';
import { useTheme } from '../../contexts/ThemeContext';

const PC_LOGO_DARK = 'https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/tournaments%2Flogos%2F1779609062007_PC%20Olympiad%20Logo%20white.png?alt=media&token=c6b2f519-da2b-40af-a700-f0c026cdedc8';
const PC_LOGO_LIGHT = 'https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/tournaments%2Flogos%2F1780133445333_PC%20Olympiad%20Logo.png?alt=media&token=d0c5ee30-4b0a-4be1-9a26-dfbb00193f24';
const HEADER_LOGO = 'https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/tournaments%2Flogos%2FPresidencyClub_Logo.webp?alt=media&token=7ba73fef-17dc-4ab9-9631-fc67e1d2c45b';
const MAIN_SPONSOR_LOGO = 'https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/sponsors%2Flogos%2FTil_Logo.png?alt=media&token=93f0c1f4-296e-4f53-b8fa-7a5caaa6495a';
const CO_SPONSOR_LOGO = 'https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/sponsors%2Flogos%2FT%20Mangharam.png?alt=media&token=3ef82d3d-e3a3-4367-ba5e-af3a65a29018';

// Sports grid shown on home page — alphabetical order
const HOME_SPORTS: (keyof typeof SPORT_CONFIGS)[] = [
  'badminton', 'pickleball', 'snooker', 'squash', 'swimming', 'table_tennis', 'tennis',
];
const SPORTS_QUIZ_ENTRY = { name: 'sports_quiz', label: 'Sports Quiz', icon: '🧠' };

// Notice board images
const NOTICE_IMAGES = [
  { label: 'Thursday Schedule', url: 'https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/Notice%2FThursday-Schedule.jpeg?alt=media&token=ead0c686-0c8d-45e2-a0ae-f8bae7e4c4c1' },
  { label: 'Friday Schedule', url: 'https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/Notice%2FFriday%20Schedule.jpeg?alt=media&token=7df2bf09-7c4e-4dd1-a60f-2cec00a211f1' },
  { label: 'Saturday Schedule', url: 'https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/Notice%2FSaturday%20Schedule.jpeg?alt=media&token=019f711e-893b-4fcc-9152-f7af293742bb' },
  { label: 'Game Format & Rules', url: 'https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/Notice%2FRules.jpeg?alt=media&token=592fb12f-6565-4352-b249-c6f8056c3a47' },
];

type ModalType = 'about' | 'committee' | 'teams' | 'notice' | null;

const COMMITTEE_DATA = [
  {
    heading: 'Olympiad Committee',
    members: [
      { name: 'Mr. Vivish George', role: 'Chairman' },
      { name: 'Mr. Anil Nair', role: 'Secretary' },
      { name: 'Mr. Chirag Batavia', role: 'Coordinator' },
    ],
  },
  {
    heading: 'Managing Committee',
    members: [
      { name: 'Mr. Tarun Kumar Bagga', role: 'President' },
      { name: 'Mr. Gopal K', role: 'Immediate Past President' },
      { name: 'Mr. Vivish George', role: 'Vice-President' },
      { name: 'Mr. Amit Bhalla', role: 'Honorary Secretary' },
      { name: 'Mr. Sundara Raman P', role: 'Honorary Treasurer' },
    ],
  },
  {
    heading: 'Committee Members',
    members: [
      { name: 'Mr. Ajay Khanna', role: 'Tennis' },
      { name: 'Mr. Chelliah Sivakumar R', role: 'Badminton & Table Tennis' },
      { name: 'Mr. Mohan Prasad P', role: 'Snooker' },
      { name: 'Mr. Natarajan Rajkumar', role: 'Swimming' },
      { name: 'Mr. Nikhil N Krishnan', role: 'Pickleball & Squash' },
      { name: 'Mr. Prashant G', role: 'Sports Quiz' },
    ],
  },
];

export default function Home() {
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [liveMatches, setLiveMatches] = useState<LiveScore[]>([]);
  const [_fixtures, setFixtures] = useState<Fixture[]>([]);
  const [allTeams, setAllTeams] = useState<Team[]>([]);
  const [allPlayers, setAllPlayers] = useState<Player[]>([]);
  const [activeModal, setActiveModal] = useState<ModalType>(null);
  const [selectedTeam, setSelectedTeam] = useState<Team | null>(null);
  const [installDismissed, setInstallDismissed] = useState(false);
  const navigate = useNavigate();
  const { theme } = useTheme();
  const { canInstall, install } = useInstallPrompt();

  useEffect(() => {
    const u1 = subscribeToCollection<Tournament>(tournamentsCol, [], setTournaments);
    const u2 = subscribeToCollection<LiveScore>(liveScoresCol, [], setLiveMatches);
    const u3 = subscribeToCollection<Fixture>(fixturesCol, [], setFixtures);
    const u4 = subscribeToCollection<Team>(teamsCol, [], setAllTeams);
    const u5 = subscribeToCollection<Player>(playersCol, [], setAllPlayers);
    return () => { u1(); u2(); u3(); u4(); u5(); };
  }, []);

  const mainTournament = tournaments.find(t => t.status === 'active') ?? tournaments[0] ?? null;
  const teamsForModal = (mainTournament
    ? allTeams.filter(t => t.tournamentId === mainTournament.id)
    : allTeams).sort((a, b) => a.name.localeCompare(b.name));
  const playersForModal = mainTournament
    ? allPlayers.filter(p => p.tournamentId === mainTournament.id)
    : allPlayers;

  const live = liveMatches.filter(m => m.status === 'live');
  const heroLogo = theme === 'light' ? PC_LOGO_LIGHT : PC_LOGO_DARK;

  function closeModal() {
    setActiveModal(null);
    setSelectedTeam(null);
  }

  // Get YouTube live URL for a sport from active tournament settings
  function getLiveUrl(sport: string): string | undefined {
    if (!mainTournament) return undefined;
    const s = sport as keyof typeof mainTournament.sportSettings;
    return mainTournament.sportSettings?.[s]?.liveStreamUrl || mainTournament.liveStreamUrl || undefined;
  }

  return (
    <div className="min-h-screen transition-colors duration-300" style={{ background: 'var(--bg-primary)' }}>

      {/* ── Install Banner ── */}
      <AnimatePresence>
        {canInstall && !installDismissed && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="overflow-hidden"
            style={{ background: '#0284c7' }}
          >
            <div className="flex items-center justify-between px-5 py-2.5 max-w-6xl mx-auto">
              <div className="flex items-center gap-3">
                <img src="/icons/icon-512.png" alt="PC Olympiad" className="w-7 h-7 rounded-lg object-contain" />
                <p className="font-rajdhani font-semibold text-sm text-white">
                  Install PC Olympiad — get live scores on your home screen
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0 ml-4">
                <button
                  onClick={() => { install(); }}
                  className="flex items-center gap-1.5 bg-white text-[#0284c7] font-rajdhani font-bold text-xs px-3 py-1.5 rounded-lg hover:bg-blue-50 transition-colors"
                >
                  <Download size={13} />
                  Install
                </button>
                <button
                  onClick={() => setInstallDismissed(true)}
                  className="text-white/70 hover:text-white transition-colors"
                  aria-label="Dismiss"
                >
                  <X size={16} />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Static Page-Level Header ── */}
      <header className="sticky top-0 z-50 flex items-center justify-between px-6 md:px-8 py-4"
        style={{ borderBottom: '1px solid var(--border-color)', background: 'var(--bg-topbar)', backdropFilter: 'blur(20px)' }}>
        <div className="flex items-center gap-3"> 
          <CachedImage
            src={HEADER_LOGO}
            alt="The Presidency Club"
            className="w-10 h-10 rounded-xl object-contain"
            wrapperClassName="w-10 h-10 rounded-xl shrink-0"
          />
          <div>
            <p className="font-bebas text-xl tracking-widest leading-none" style={{ color: 'var(--text-primary)' }}>The Presidency Club</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {live.length > 0 && <LiveBadge size="sm" />}
          <ThemeToggle />
        </div>
      </header>

      {/* ── Hero ── */}
      <div className="relative overflow-hidden" style={{ background: 'var(--bg-secondary)' }}>
        <div className="absolute inset-0">
          <div className="absolute inset-0" style={{ background: 'radial-gradient(ellipse at 30% 50%, var(--radial-accent-1) 0%, transparent 60%), radial-gradient(ellipse at 70% 30%, var(--radial-accent-2) 0%, transparent 50%)' }} />
          {[...Array(30)].map((_, i) => (
            <div key={i} className="absolute rounded-full" style={{ width: Math.random() * 2 + 1, height: Math.random() * 2 + 1, left: `${Math.random() * 100}%`, top: `${Math.random() * 100}%`, background: i % 2 ? '#00d4ff' : '#00ffea', opacity: Math.random() * 0.3 + 0.05, animation: `float ${Math.random() * 5 + 3}s ease-in-out ${Math.random() * 3}s infinite` }} />
          ))}
        </div>

        {/* Hero content — logo only */}
        <div className="relative z-10 flex flex-col items-center justify-center text-center px-6 py-16 md:py-20">
          <motion.div initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }}>
            {/* Tournament Logo */}
            <div className="flex justify-center mb-8">
              <CachedImage
                key={heroLogo}
                src={heroLogo}
                alt="PC Olympiad 2026"
                className="w-52 md:w-72 object-contain"
                wrapperClassName="w-52 md:w-72"
                wrapperStyle={{
                  minHeight: '208px',
                  filter: 'drop-shadow(0 0 32px rgba(0,212,255,0.18))',
                }}
              />
            </div>

            <div className="flex gap-4 justify-center flex-wrap">
              <Button variant="solid" size="lg" icon={<Trophy size={18} />}
                onClick={() => document.getElementById('tournaments')?.scrollIntoView({ behavior: 'smooth' })}>
                View Tournaments
              </Button>
              {live.length > 0 && (
                <Button variant="neon" size="lg" icon={<Play size={18} />}
                  onClick={() => document.getElementById('live')?.scrollIntoView({ behavior: 'smooth' })}>
                  Watch Live
                </Button>
              )}
            </div>
          </motion.div>
        </div>
      </div>

      {/* ── Tournaments ── */}
      <section id="tournaments" className="px-6 md:px-8 py-12">
        <div className="max-w-6xl mx-auto">
          <div className="flex items-center justify-between mb-6">
            <h2 className="font-bebas text-3xl tracking-widest flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
              <Trophy size={24} style={{ color: 'var(--accent-gold)' }} /> TOURNAMENTS
            </h2>
          </div>
          {tournaments.length === 0 ? (
            <GlassCard className="p-12 text-center">
              <Trophy size={40} className="mx-auto mb-4" style={{ color: 'var(--text-muted)', opacity: 0.4 }} />
              <p className="font-rajdhani text-lg" style={{ color: 'var(--text-muted)' }}>No tournaments yet</p>
              <p className="font-rajdhani text-sm mt-1" style={{ color: 'var(--text-muted)', opacity: 0.6 }}>Check back soon</p>
            </GlassCard>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {tournaments.map((t, i) => (
                <motion.div key={t.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                  <GlassCard className="overflow-hidden cursor-pointer" hover onClick={() => navigate(`/tournament/${t.id}`)}>
                    <div className="h-36 relative" style={{ background: t.banner ? undefined : 'linear-gradient(135deg, #0d1117, #1a2332)' }}>
                      {t.banner && <img src={t.banner} alt="" className="w-full h-full object-cover" />}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
                      <span className={`absolute top-2 right-2 text-[9px] font-rajdhani font-bold px-2 py-0.5 rounded-full ${t.status === 'active' ? 'bg-green-500/20 text-green-400' : 'bg-white/10 text-white/40'}`}>
                        {t.status?.toUpperCase()}
                      </span>
                      {t.logo && (
                        <div className="absolute inset-0 flex items-center justify-center">
                          <CachedImage
                            src={t.logo}
                            alt={t.name}
                            className="w-24 h-24 object-contain"
                            wrapperClassName="w-24 h-24"
                            wrapperStyle={{ filter: 'drop-shadow(0 2px 12px rgba(0,0,0,0.7))' }}
                          />
                        </div>
                      )}
                    </div>
                    <div className="p-4">
                      <h3 className="font-bebas text-xl tracking-wider" style={{ color: 'var(--text-primary)' }}>{t.name}</h3>
                      <p className="font-rajdhani text-sm" style={{ color: 'var(--text-muted)' }}>{t.location}</p>
                      <div className="flex flex-wrap gap-1 mt-2">
                        {t.sports.slice(0, 4).map(s => {
                          const cfg = SPORT_CONFIGS[s];
                          if (!cfg) return null;
                          return <span key={s} className="text-[9px] font-rajdhani font-bold px-1.5 py-0.5 rounded" style={{ background: `${cfg.primaryColor}25`, color: cfg.labelColor }}>{cfg.label}</span>;
                        })}
                        {t.sports.length > 4 && <span className="text-[9px] font-rajdhani px-1.5 py-0.5" style={{ color: 'var(--text-muted)' }}>+{t.sports.length - 4} more</span>}
                      </div>
                    </div>
                  </GlassCard>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ── Watch YouTube Live ── */}
      {live.length > 0 && (
        <section id="live" className="px-6 md:px-8 py-12" style={{ background: 'var(--bg-secondary)' }}>
          <div className="max-w-6xl mx-auto">
            <h2 className="font-bebas text-3xl tracking-widest mb-6 flex items-center gap-3" style={{ color: 'var(--text-primary)' }}>
              <span className="live-dot" /> WATCH YOUTUBE LIVE
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {live.map((m, i) => {
                const cfg = SPORT_CONFIGS[m.sport];
                if (!cfg) return null;
                const youtubeUrl = getLiveUrl(m.sport);
                return (
                  <motion.div key={m.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                    <GlassCard
                      className="p-5"
                      hover
                      style={{ border: `1px solid ${cfg.glowColor}30` }}
                      onClick={() => youtubeUrl ? window.open(youtubeUrl, '_blank') : undefined}
                    >
                      <div className="flex items-center gap-2 mb-3">
                        <LiveBadge size="sm" />
                        <span className="text-xs font-rajdhani font-bold" style={{ color: cfg.labelColor }}>{cfg.label}</span>
                        {youtubeUrl && (
                          <span className="ml-auto flex items-center gap-1 text-[10px] font-rajdhani font-bold" style={{ color: '#ff0000' }}>
                            <Youtube size={12} /> YouTube
                          </span>
                        )}
                      </div>
                      <div className="flex items-center justify-between">
                        <p className="font-rajdhani font-bold" style={{ color: 'var(--text-primary)' }}>{m.teamAName}</p>
                        <div className="flex items-center gap-2">
                          <span className="font-orbitron text-2xl font-bold" style={{ color: cfg.glowColor }}>{m.teamAScore}</span>
                          <span className="font-orbitron" style={{ color: 'var(--text-muted)' }}>:</span>
                          <span className="font-orbitron text-2xl font-bold" style={{ color: cfg.glowColor }}>{m.teamBScore}</span>
                        </div>
                        <p className="font-rajdhani font-bold text-right" style={{ color: 'var(--text-primary)' }}>{m.teamBName}</p>
                      </div>
                      {youtubeUrl && (
                        <div className="mt-3 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-rajdhani font-bold"
                          style={{ background: 'rgba(255,0,0,0.08)', color: '#ff0000', border: '1px solid rgba(255,0,0,0.2)' }}>
                          <Youtube size={13} /> Watch on YouTube
                        </div>
                      )}
                    </GlassCard>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* ── Dashboard Cards ── */}
      <section className="px-6 md:px-8 py-12">
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-2 gap-4">
            {[
              { id: 'about' as ModalType, label: 'About Us', sub: 'The Presidency Club & PC Olympiad', icon: Info, color: '#00d4ff' },
              { id: 'notice' as ModalType, label: 'Notice Board', sub: 'Schedules, rules & announcements', icon: ClipboardList, color: '#f59e0b' },
              { id: 'committee' as ModalType, label: 'Committee', sub: 'Olympiad & managing committee', icon: Shield, color: '#22c55e' },
              { id: 'teams' as ModalType, label: 'Teams', sub: 'Meet the competing teams', icon: Users, color: '#ec4899' },
            ].map(({ id, label, sub, icon: Icon, color }, idx) => (
              <motion.div key={id} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.07 }}>
                <GlassCard
                  hover
                  className="p-5 md:p-7 cursor-pointer flex flex-col gap-3 aspect-square md:aspect-auto justify-between relative overflow-hidden"
                  style={{ border: `1px solid ${color}25` }}
                  onClick={() => setActiveModal(id)}
                >
                  <div className="absolute -right-4 -bottom-4 w-24 h-24 rounded-full opacity-[0.06]"
                    style={{ background: color }} />
                  <div className="w-10 h-10 md:w-12 md:h-12 rounded-2xl flex items-center justify-center shrink-0"
                    style={{ background: `${color}18`, border: `1px solid ${color}30` }}>
                    <Icon size={20} style={{ color }} />
                  </div>
                  <div>
                    <p className="font-bebas text-lg md:text-2xl tracking-wider leading-tight" style={{ color: 'var(--text-primary)' }}>{label}</p>
                    <p className="font-rajdhani text-xs md:text-sm mt-0.5 hidden md:block" style={{ color: 'var(--text-muted)' }}>{sub}</p>
                  </div>
                  <ChevronRight size={16} className="self-end" style={{ color }} />
                </GlassCard>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Sponsors ── */}
      <section className="px-6 md:px-8 py-10" style={{ background: 'var(--bg-secondary)' }}>
        <div className="max-w-4xl mx-auto">
          <h2 className="font-bebas text-2xl tracking-widest text-center mb-8" style={{ color: 'var(--text-muted)' }}>OUR SPONSORS</h2>
          <div className="flex flex-col md:flex-row items-center justify-center gap-6 md:gap-10">
            <GlassCard
              className="flex flex-col items-center gap-3 p-6 md:p-8 flex-1 max-w-xs"
              style={{ border: '1px solid rgba(251,191,36,0.35)', background: '#000000' }}
            >
              <span className="text-[10px] font-rajdhani font-bold tracking-[3px] uppercase px-2 py-0.5 rounded-full"
                style={{ background: 'rgba(251,191,36,0.18)', color: '#f59e0b', border: '1px solid rgba(251,191,36,0.4)' }}>
                Title Sponsor
              </span>
              <img src={MAIN_SPONSOR_LOGO} alt="Title Sponsor" className="max-h-20 w-auto object-contain" loading="eager" decoding="async" />
            </GlassCard>

            <div className="w-px h-16 hidden md:block" style={{ background: 'var(--border-color)' }} />

            <GlassCard
              className="flex flex-col items-center gap-3 p-6 flex-1 max-w-xs"
              style={{ border: '1px solid rgba(148,163,184,0.3)', background: '#ffffff' }}
            >
              <span className="text-[10px] font-rajdhani font-bold tracking-[3px] uppercase px-2 py-0.5 rounded-full"
                style={{ background: 'rgba(0,0,0,0.06)', color: '#475569', border: '1px solid rgba(0,0,0,0.12)' }}>
                Co-Sponsor
              </span>
              <img src={CO_SPONSOR_LOGO} alt="Co Sponsor" className="max-h-16 w-auto max-w-full object-contain" loading="eager" decoding="async" />
            </GlassCard>
          </div>
        </div>
      </section>

      {/* ── Sports Grid ── */}
      <section className="px-6 md:px-8 py-12">
        <div className="max-w-6xl mx-auto">
          <h2 className="font-bebas text-3xl tracking-widest mb-6" style={{ color: 'var(--text-primary)' }}>SPORTS</h2>
          <div className="grid grid-cols-4 md:grid-cols-8 gap-3">
            {HOME_SPORTS.map((key) => {
              const sport = SPORT_CONFIGS[key];
              return (
                <GlassCard key={sport.name} className="p-3 md:p-4 text-center cursor-pointer" hover
                  style={{ border: `1px solid ${sport.glowColor}20` }}
                  onClick={() => {
                    if (mainTournament) navigate(`/tournament/${mainTournament.id}?tab=leaderboard&sport=${key}`);
                  }}>
                  <div className="text-2xl mb-1.5">{sport.icon}</div>
                  <p className="font-rajdhani font-bold text-[10px] md:text-xs tracking-wider uppercase" style={{ color: 'var(--text-secondary)' }}>{sport.label}</p>
                </GlassCard>
              );
            })}
            <GlassCard className="p-3 md:p-4 text-center cursor-pointer" hover style={{ border: '1px solid rgba(251,191,36,0.2)' }}>
              <div className="text-2xl mb-1.5">{SPORTS_QUIZ_ENTRY.icon}</div>
              <p className="font-rajdhani font-bold text-[10px] md:text-xs tracking-wider uppercase" style={{ color: 'var(--text-secondary)' }}>{SPORTS_QUIZ_ENTRY.label}</p>
            </GlassCard>
          </div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="px-6 md:px-8 py-6 mt-4" style={{ borderTop: '1px solid var(--border-color)' }}>
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <CachedImage
              src={HEADER_LOGO}
              alt=""
              className="w-7 h-7 object-contain rounded-lg"
              wrapperClassName="w-7 h-7 rounded-lg shrink-0"
            />
            <p className="font-bebas tracking-widest" style={{ color: 'var(--text-primary)' }}>The Presidency Club</p>
          </div>
          <p className="font-rajdhani text-sm text-center" style={{ color: 'var(--text-muted)' }}>© 2026 PC Olympiad — The Presidency Club. All rights reserved.</p>
        </div>
      </footer>

      {/* ══════════════════════════════════════════════════
          MODALS
      ══════════════════════════════════════════════════ */}
      <AnimatePresence>
        {activeModal && (
          <motion.div
            key="modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-end md:items-center justify-center p-0 md:p-6"
            style={{ background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(6px)' }}
            onClick={closeModal}
          >
            <motion.div
              key="modal-panel"
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 40 }}
              transition={{ type: 'spring', damping: 28, stiffness: 300 }}
              className="w-full md:max-w-2xl max-h-[90vh] rounded-t-3xl md:rounded-3xl overflow-hidden flex flex-col"
              style={{ background: 'var(--bg-card)', border: '1px solid var(--border-color)' }}
              onClick={e => e.stopPropagation()}
            >
              <div className="flex items-center justify-between px-6 py-5" style={{ borderBottom: '1px solid var(--border-color)' }}>
                <h2 className="font-bebas text-2xl tracking-widest" style={{ color: 'var(--text-primary)' }}>
                  {activeModal === 'about' && 'ABOUT US'}
                  {activeModal === 'notice' && 'NOTICE BOARD'}
                  {activeModal === 'committee' && 'COMMITTEE'}
                  {activeModal === 'teams' && (selectedTeam ? selectedTeam.name.toUpperCase() : 'TEAMS')}
                </h2>
                <div className="flex items-center gap-2">
                  {activeModal === 'teams' && selectedTeam && (
                    <button
                      onClick={() => setSelectedTeam(null)}
                      className="text-xs font-rajdhani font-bold px-3 py-1 rounded-lg transition-all"
                      style={{ background: 'var(--bg-hover)', color: 'var(--text-secondary)' }}
                    >
                      ← All Teams
                    </button>
                  )}
                  <button onClick={closeModal} className="p-2 rounded-xl transition-all hover:bg-white/10"
                    style={{ color: 'var(--text-muted)' }}>
                    <X size={18} />
                  </button>
                </div>
              </div>

              <div className="overflow-y-auto flex-1 px-6 py-5">

                {activeModal === 'about' && (
                  <div className="space-y-6">
                    <div>
                      <h3 className="font-bebas text-xl tracking-wider mb-3" style={{ color: 'var(--accent-cyan)' }}>THE PRESIDENCY CLUB</h3>
                      <p className="font-rajdhani text-base" style={{ color: 'var(--text-secondary)', lineHeight: '1.7' }}>
                        The Presidency Club, one of the premier Clubs in Chennai was founded in the year of 1929 and then on, the history of the Club has been one of progress and growth. The club is situated in the heart of Chennai and the privileges of the Presidency club atmosphere we enjoy today stem from friendship and solidarity. To this day, we hold true to our heritage, and with 2500 Members, we are among the most exclusive Clubs in Chennai. Despite this aura of exclusivity, the membership is humbled with a strong sense of family and a proud desire to consistently engender a warm and welcoming atmosphere to all who pass through our gates. We represent 97 years of hospitality and camaraderie.
                      </p>
                    </div>
                    <div className="h-px" style={{ background: 'var(--border-color)' }} />
                    <div>
                      <h3 className="font-bebas text-xl tracking-wider mb-3" style={{ color: 'var(--accent-cyan)' }}>PC OLYMPIAD</h3>
                      <p className="font-rajdhani text-base" style={{ color: 'var(--text-secondary)', lineHeight: '1.7' }}>
                        The PC Olympiad is a first-of-its-kind intra-club tournament hosted by The Presidency Club in Chennai, bringing together members and their families to compete across multiple sports like Snooker, Squash, Badminton, Table Tennis, Tennis, and Pickleball. Featuring around 8 teams and over 200 participants, the event combines competitive spirit with community bonding, using an IPL-style auction system to form teams, and culminates in a grand gala celebration.
                      </p>
                    </div>
                  </div>
                )}

                {activeModal === 'notice' && (
                  <div className="space-y-6">
                    <div>
                      <h3 className="font-bebas text-lg tracking-wider mb-4" style={{ color: 'var(--accent-cyan)' }}>SCHEDULES</h3>
                      <div className="space-y-4">
                        {NOTICE_IMAGES.slice(0, 3).map(img => (
                          <div key={img.label} className="rounded-2xl overflow-hidden" style={{ border: '1px solid var(--border-color)' }}>
                            <div className="px-3 py-2 flex items-center gap-2" style={{ background: 'var(--bg-hover)', borderBottom: '1px solid var(--border-color)' }}>
                              <span className="text-xs font-rajdhani font-bold tracking-wider uppercase" style={{ color: 'var(--text-secondary)' }}>{img.label}</span>
                            </div>
                            <img
                              src={img.url}
                              alt={img.label}
                              className="w-full h-auto block"
                              loading="eager"
                              decoding="async"
                              style={{ maxHeight: '80vh', objectFit: 'contain', background: '#000' }}
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                    <div>
                      <h3 className="font-bebas text-lg tracking-wider mb-4" style={{ color: 'var(--accent-cyan)' }}>GAME FORMAT</h3>
                      <div className="rounded-2xl overflow-hidden" style={{ border: '1px solid var(--border-color)' }}>
                        <div className="px-3 py-2 flex items-center gap-2" style={{ background: 'var(--bg-hover)', borderBottom: '1px solid var(--border-color)' }}>
                          <span className="text-xs font-rajdhani font-bold tracking-wider uppercase" style={{ color: 'var(--text-secondary)' }}>{NOTICE_IMAGES[3].label}</span>
                        </div>
                        <img
                          src={NOTICE_IMAGES[3].url}
                          alt={NOTICE_IMAGES[3].label}
                          className="w-full h-auto block"
                          loading="eager"
                          decoding="async"
                          style={{ maxHeight: '80vh', objectFit: 'contain', background: '#000' }}
                        />
                      </div>
                    </div>
                  </div>
                )}

                {activeModal === 'committee' && (
                  <div className="space-y-6">
                    {COMMITTEE_DATA.map(section => (
                      <div key={section.heading}>
                        <h3 className="font-bebas text-lg tracking-wider mb-3 pb-2" style={{ color: 'var(--accent-cyan)', borderBottom: '1px solid var(--border-color)' }}>
                          {section.heading.toUpperCase()}
                        </h3>
                        <div className="space-y-2">
                          {section.members.map(m => (
                            <div key={m.name} className="flex items-center justify-between px-4 py-3 rounded-xl"
                              style={{ background: 'var(--bg-hover)' }}>
                              <p className="font-rajdhani font-bold text-sm" style={{ color: 'var(--text-primary)' }}>{m.name}</p>
                              <p className="font-rajdhani text-xs" style={{ color: 'var(--accent-cyan)' }}>{m.role}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {activeModal === 'teams' && !selectedTeam && (
                  <div>
                    {teamsForModal.length === 0 ? (
                      <div className="flex flex-col items-center py-16 gap-3">
                        <Users size={48} style={{ color: 'var(--text-muted)', opacity: 0.4 }} />
                        <p className="font-rajdhani" style={{ color: 'var(--text-muted)' }}>No teams yet</p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-3">
                        {teamsForModal.map(team => (
                          <button key={team.id} onClick={() => setSelectedTeam(team)}
                            className="flex flex-col items-center gap-3 p-4 rounded-2xl text-center transition-all hover:scale-[1.02]"
                            style={{ background: 'var(--bg-hover)', border: '1px solid var(--border-color)' }}>
                            {team.logo
                              ? (
                                <CachedImage
                                  src={team.logo}
                                  alt={team.name}
                                  className="w-14 h-14 rounded-xl object-contain"
                                  wrapperClassName="w-14 h-14 rounded-xl shrink-0"
                                />
                              )
                              : (
                                <div className="w-14 h-14 rounded-xl flex items-center justify-center font-bebas text-2xl"
                                  style={{ background: team.primaryColor ? `${team.primaryColor}30` : 'var(--bg-card)', color: team.primaryColor ?? 'var(--text-muted)', border: `1px solid ${team.primaryColor ?? 'var(--border-color)'}40` }}>
                                  {team.name.charAt(0)}
                                </div>
                              )
                            }
                            <p className="font-bebas tracking-wider text-sm leading-tight" style={{ color: 'var(--text-primary)' }}>{team.name}</p>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {activeModal === 'teams' && selectedTeam && (() => {
                  const teamPlayers = playersForModal.filter(p => p.teamId === selectedTeam.id);
                  const owners = teamPlayers.filter(p => p.role === 'owner').sort((a, b) => a.name.localeCompare(b.name));
                  const captain = teamPlayers.find(p => p.role === 'captain');
                  const roster = teamPlayers
                    .filter(p => p.role !== 'owner' && p.role !== 'captain')
                    .sort((a, b) => a.name.localeCompare(b.name));

                  function PlayerChip({ player, label }: { player: Player; label: string }) {
                    return (
                      <div className="flex flex-col items-center gap-2 p-3 rounded-xl text-center"
                        style={{ background: 'var(--bg-hover)', border: '1px solid var(--border-color)' }}>
                        {player.photo
                          ? (
                            <CachedImage
                              src={player.photo}
                              alt={player.name}
                              className="w-14 h-14 rounded-full object-cover"
                              wrapperClassName="w-14 h-14 rounded-full shrink-0"
                            />
                          )
                          : (
                            <div className="w-14 h-14 rounded-full flex items-center justify-center font-bebas text-xl"
                              style={{ background: 'var(--bg-card)', color: 'var(--accent-cyan)' }}>
                              {player.name.charAt(0)}
                            </div>
                          )
                        }
                        <div>
                          <p className="font-rajdhani font-bold text-sm" style={{ color: 'var(--text-primary)' }}>{player.name}</p>
                          <p className="font-rajdhani text-xs" style={{ color: 'var(--accent-cyan)' }}>{label}</p>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div className="space-y-5">
                      {/* Owners */}
                      {owners.length > 0 && (
                        <div>
                          <h4 className="font-bebas tracking-wider text-sm mb-3 pb-1.5" style={{ color: 'var(--text-muted)', borderBottom: '1px solid var(--border-color)' }}>
                            OWNER{owners.length > 1 ? 'S' : ''}
                          </h4>
                          <div className={`grid gap-3 ${owners.length === 1 ? 'grid-cols-1 max-w-[140px] mx-auto' : 'grid-cols-2'}`}>
                            {owners.map(o => <PlayerChip key={o.id} player={o} label="Owner" />)}
                          </div>
                        </div>
                      )}
                      {/* Captain */}
                      {captain && (
                        <div>
                          <h4 className="font-bebas tracking-wider text-sm mb-3 pb-1.5" style={{ color: 'var(--text-muted)', borderBottom: '1px solid var(--border-color)' }}>
                            CAPTAIN
                          </h4>
                          <div className="max-w-[140px] mx-auto">
                            <PlayerChip player={captain} label="Captain" />
                          </div>
                        </div>
                      )}
                      {/* Players */}
                      {roster.length > 0 && (
                        <div>
                          <h4 className="font-bebas tracking-wider text-sm mb-3 pb-1.5" style={{ color: 'var(--text-muted)', borderBottom: '1px solid var(--border-color)' }}>
                            PLAYERS
                          </h4>
                          <div className="space-y-1.5">
                            {roster.map(p => (
                              <div key={p.id} className="flex items-center gap-3 px-3 py-2.5 rounded-xl"
                                style={{ background: 'var(--bg-hover)' }}>
                                {p.photo
                                  ? (
                                    <CachedImage
                                      src={p.photo}
                                      alt={p.name}
                                      className="w-8 h-8 rounded-full object-cover"
                                      wrapperClassName="w-8 h-8 rounded-full shrink-0"
                                    />
                                  )
                                  : (
                                    <div className="w-8 h-8 rounded-full flex items-center justify-center font-bebas text-sm shrink-0"
                                      style={{ background: 'var(--bg-card)', color: 'var(--accent-cyan)' }}>
                                      {p.name.charAt(0)}
                                    </div>
                                  )
                                }
                                <p className="font-rajdhani font-semibold text-sm flex-1" style={{ color: 'var(--text-primary)' }}>{p.name}</p>
                                {p.sport && (
                                  <span className="text-[10px] font-rajdhani px-1.5 py-0.5 rounded"
                                    style={{ background: 'var(--bg-card)', color: 'var(--text-muted)' }}>
                                    {SPORT_CONFIGS[p.sport as keyof typeof SPORT_CONFIGS]?.label ?? p.sport}
                                  </span>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                      {teamPlayers.length === 0 && (
                        <p className="text-center font-rajdhani py-8" style={{ color: 'var(--text-muted)' }}>No players added yet.</p>
                      )}
                    </div>
                  );
                })()}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
