import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { MapPin, Calendar, ArrowLeft, Play, Users, Radio, Trophy, BarChart2, Home, Star } from 'lucide-react';
import GlassCard from '../../components/ui/GlassCard';
import Button from '../../components/ui/Button';
import LiveBadge from '../../components/ui/LiveBadge';
import StatCard from '../../components/ui/StatCard';
import ThemeToggle from '../../components/ui/ThemeToggle';
import PlayerStatsModal from '../../components/ui/PlayerStatsModal';
import CachedImage from '../../components/ui/CachedImage';
import { subscribeToDocument, subscribeToCollection, tournamentsCol, fixturesCol, teamsCol, liveScoresCol, playersCol, matchResultsCol, lineupsCol } from '../../lib/firestore';
import { where } from '../../lib/firestore';
import type { Tournament, Fixture, Team, LiveScore, Player, MatchResult, Lineup, SportType } from '../../types';
import { SPORT_CONFIGS } from '../../types';
import { computeLeaderboardBySport, computeCumulativeLeaderboard, type TeamStat, type CumulativeStat } from '../../lib/leaderboard';

type TabType = 'overview' | 'live' | 'fixtures' | 'teams' | 'players' | 'leaderboard';
type LeaderboardSubTab = SportType | 'all';

function toLocalDateKey(iso: string): string {
  const d = new Date(iso);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatDateTab(key: string): string {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

function formatSetScores(setScores?: Array<{ a: number; b: number }>): string {
  if (!setScores || setScores.length === 0) return '';
  return setScores.map(s => `${s.a}-${s.b}`).join(', ');
}

const SPORT_TABS: SportType[] = ['badminton', 'volleyball', 'table_tennis', 'tennis', 'squash', 'snooker', 'swimming', 'throwball', 'pickleball'];

export default function TournamentPage() {
  const { tournamentId } = useParams<{ tournamentId: string }>();
  const navigate = useNavigate();
  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [fixtures, setFixtures] = useState<Fixture[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [players, setPlayers] = useState<Player[]>([]);
  const [liveMatches, setLiveMatches] = useState<LiveScore[]>([]);
  const [matchResults, setMatchResults] = useState<MatchResult[]>([]);
  const [lineups, setLineups] = useState<Lineup[]>([]);
  const [activeTab, setActiveTab] = useState<TabType>('overview');
  const [activeSport, setActiveSport] = useState<SportType | 'all'>('all');
  const [activeTeam, setActiveTeam] = useState<string>('all');
  const [leaderboardSubTab, setLeaderboardSubTab] = useState<LeaderboardSubTab>('all');
  const [selectedPlayer, setSelectedPlayer] = useState<Player | null>(null);
  const [drillTeamId, setDrillTeamId] = useState<string | null>(null);
  const [fixturesDateTab, setFixturesDateTab] = useState<string>('all');

  useEffect(() => { window.scrollTo(0, 0); }, [activeTab]);

  useEffect(() => {
    if (!tournamentId) return;
    const u1 = subscribeToDocument<Tournament>(tournamentsCol, tournamentId, setTournament);
    const u2 = subscribeToCollection<Fixture>(fixturesCol, [where('tournamentId', '==', tournamentId)], setFixtures);
    const u3 = subscribeToCollection<Team>(teamsCol, [where('tournamentId', '==', tournamentId)], setTeams);
    const u4 = subscribeToCollection<LiveScore>(liveScoresCol, [where('tournamentId', '==', tournamentId)], setLiveMatches);
    const u5 = subscribeToCollection<Player>(playersCol, [where('tournamentId', '==', tournamentId)], setPlayers);
    const u6 = subscribeToCollection<MatchResult>(matchResultsCol, [where('tournamentId', '==', tournamentId)], setMatchResults);
    const u7 = subscribeToCollection<Lineup>(lineupsCol, [where('tournamentId', '==', tournamentId)], setLineups);
    return () => { u1(); u2(); u3(); u4(); u5(); u6(); u7(); };
  }, [tournamentId]);

  if (!tournament) return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--bg-primary)' }}>
      <div className="w-10 h-10 border-2 border-[#00d4ff] border-t-transparent rounded-full animate-spin" />
    </div>
  );

  const live = liveMatches.filter(m => m.status === 'live');
  const upcoming = fixtures.filter(f => f.status === 'upcoming');
  const completed = fixtures.filter(f => f.status === 'completed');
  const filteredFixtures = activeSport === 'all' ? fixtures : fixtures.filter(f => f.sport === activeSport);
  const filteredTeams = activeSport === 'all' ? teams : teams.filter(t =>
    Array.isArray((t as unknown as { sports?: string[] }).sports)
      ? (t as unknown as { sports: string[] }).sports.includes(activeSport)
      : t.sport === activeSport
  );
  const filteredPlayers = activeSport === 'all' ? players : players.filter(p => p.sport === activeSport || p.sport === 'general');

  const leaderboardSports: SportType[] = SPORT_TABS.filter(s => tournament.sports.includes(s));
  const sportStatsMap = new Map<SportType, TeamStat[]>();
  leaderboardSports.forEach(sport => {
    sportStatsMap.set(sport, computeLeaderboardBySport(sport, teams, matchResults));
  });
  const cumulativeStats: CumulativeStat[] = computeCumulativeLeaderboard(sportStatsMap, teams);
  const currentSportStats: TeamStat[] = leaderboardSubTab !== 'all' ? (sportStatsMap.get(leaderboardSubTab) ?? []) : [];

  function getLiveUrl(sport: SportType): string | undefined {
    return tournament.sportSettings?.[sport]?.liveStreamUrl || tournament.liveStreamUrl || undefined;
  }

  function handleWatch(sport: SportType) {
    const url = getLiveUrl(sport);
    if (url) window.open(url, '_blank');
  }

  const tabs: { id: TabType; label: string; icon: typeof Home; count?: number }[] = [
    { id: 'overview', label: 'Overview', icon: Home },
    { id: 'live', label: 'Live', icon: Radio, count: live.length },
    { id: 'fixtures', label: 'Fixtures', icon: Calendar, count: fixtures.length },
    { id: 'teams', label: 'Teams', icon: Users, count: teams.length },
    { id: 'players', label: 'Players', icon: Users, count: players.length },
    { id: 'leaderboard', label: 'Standings', icon: BarChart2 },
  ];

  function renderPosIcon(i: number) {
    return (
      <span className={`font-orbitron text-sm font-bold ${
        i === 0 ? 'text-yellow-500' : i === 1 ? 'text-slate-400' : i === 2 ? 'text-amber-600' : ''
      }`} style={{ color: i >= 3 ? 'var(--text-muted)' : undefined }}>
        {i + 1}
      </span>
    );
  }

  const showSportFilter = activeTab === 'fixtures';
  const showTeamFilter = activeTab === 'players';
  const availableSports = SPORT_TABS.filter(s => tournament.sports.includes(s));

  return (
    <div className="min-h-screen flex flex-col" style={{ background: 'var(--bg-primary)' }}>

      {/* ── Static Header ── */}
      <header className="sticky top-0 z-40" style={{ background: 'var(--bg-topbar)', borderBottom: '1px solid var(--border-color)', backdropFilter: 'blur(20px)' }}>
        <div className="flex items-center justify-between px-4 py-3 max-w-7xl mx-auto">
          <button
            onClick={() => navigate('/')}
            className="flex items-center gap-1.5 font-rajdhani text-sm font-semibold transition-colors"
            style={{ color: 'var(--text-muted)' }}
            onMouseEnter={e => (e.currentTarget.style.color = 'var(--text-primary)')}
            onMouseLeave={e => (e.currentTarget.style.color = 'var(--text-muted)')}
          >
            <ArrowLeft size={15} /> Back
          </button>
          <div className="flex items-center gap-2 min-w-0 flex-1 mx-3">
            {tournament.logo && (
              <CachedImage src={tournament.logo} alt="" className="w-7 h-7 object-cover"
                wrapperClassName="w-7 h-7 rounded-lg overflow-hidden shrink-0" />
            )}
            <span className="font-bebas tracking-widest text-lg leading-none truncate" style={{ color: 'var(--text-primary)' }}>
              {tournament.name}
            </span>
            {live.length > 0 && <LiveBadge size="sm" />}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <ThemeToggle />
            <Button variant="neon" size="sm" onClick={() => navigate('/admin/dashboard')} className="hidden sm:flex">Admin</Button>
          </div>
        </div>
      </header>

      {/* ── Hero Banner (decorative, not sticky) ── */}
      <div className="relative" style={{ height: 200 }}>
        <div className="absolute inset-0" style={{ background: tournament.banner ? undefined : 'linear-gradient(135deg, #050a1a, #0d1a3a, #050810)' }}>
          {tournament.banner && <CachedImage src={tournament.banner} alt="" className="w-full h-full object-cover" wrapperClassName="w-full h-full" />}
        </div>
        <div className="absolute inset-0" style={{ background: 'linear-gradient(to bottom, rgba(0,0,0,0.2), rgba(0,0,0,0.75))' }} />
        <div className="absolute bottom-0 left-0 right-0 px-4 pb-4 max-w-7xl mx-auto">
          <div className="flex items-end gap-4">
            {!tournament.logo && (
              <div className="w-14 h-14 rounded-xl shrink-0 flex items-center justify-center" style={{ background: 'rgba(0,212,255,0.15)', border: '2px solid rgba(0,212,255,0.3)' }}>
                <Trophy size={22} className="text-[#00d4ff]" />
              </div>
            )}
            <div className="flex-1 min-w-0">
              <h1 className="font-bebas text-3xl sm:text-4xl text-white tracking-widest leading-none">{tournament.name}</h1>
              <div className="flex flex-wrap items-center gap-3 mt-1">
                <span className="text-white/60 font-rajdhani text-xs flex items-center gap-1"><MapPin size={11} />{tournament.location}</span>
                <span className="text-white/60 font-rajdhani text-xs flex items-center gap-1"><Calendar size={11} />{tournament.startDate} — {tournament.endDate}</span>
              </div>
              <div className="flex flex-wrap gap-1 mt-1.5">
                {tournament.sports.map(s => {
                  const cfg = SPORT_CONFIGS[s];
                  return (
                    <span key={s} className="text-[9px] font-rajdhani font-bold px-1.5 py-0.5 rounded" style={{ background: `${cfg.primaryColor}40`, color: cfg.labelColor, border: `1px solid ${cfg.glowColor}40` }}>
                      {cfg.label}
                    </span>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Sport filter strip (desktop, Fixtures/Teams) ── */}
      {showSportFilter && (
        <div className="hidden md:block sticky top-[57px] z-30 px-4 py-2 overflow-x-auto" style={{ background: 'var(--bg-topbar)', borderBottom: '1px solid var(--border-color)', backdropFilter: 'blur(20px)' }}>
          <div className="flex gap-2 max-w-7xl mx-auto">
            <button
              onClick={() => setActiveSport('all')}
              className="px-3 py-1.5 rounded-xl text-xs font-rajdhani font-semibold tracking-wider whitespace-nowrap transition-all"
              style={{
                background: activeSport === 'all' ? 'var(--bg-active)' : 'transparent',
                color: activeSport === 'all' ? 'var(--accent-cyan)' : 'var(--text-muted)',
                border: `1px solid ${activeSport === 'all' ? 'var(--border-neon)' : 'transparent'}`,
              }}
            >
              All Sports
            </button>
            {availableSports.map(s => {
              const cfg = SPORT_CONFIGS[s];
              const isActive = activeSport === s;
              return (
                <button
                  key={s}
                  onClick={() => setActiveSport(s)}
                  className="px-3 py-1.5 rounded-xl text-xs font-rajdhani font-semibold tracking-wider whitespace-nowrap transition-all"
                  style={{
                    background: isActive ? `${cfg.primaryColor}30` : 'transparent',
                    color: isActive ? cfg.labelColor : 'var(--text-muted)',
                    border: `1px solid ${isActive ? cfg.glowColor + '60' : 'transparent'}`,
                  }}
                >
                  {cfg.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Team filter strip (desktop, Players tab only) ── */}
      {showTeamFilter && (
        <div className="hidden md:block sticky top-[57px] z-30 px-4 py-2 overflow-x-auto" style={{ background: 'var(--bg-topbar)', borderBottom: '1px solid var(--border-color)', backdropFilter: 'blur(20px)' }}>
          <div className="flex gap-2 max-w-7xl mx-auto">
            <button
              onClick={() => setActiveTeam('all')}
              className="px-3 py-1.5 rounded-xl text-xs font-rajdhani font-semibold tracking-wider whitespace-nowrap transition-all"
              style={{
                background: activeTeam === 'all' ? 'var(--bg-active)' : 'transparent',
                color: activeTeam === 'all' ? 'var(--accent-cyan)' : 'var(--text-muted)',
                border: `1px solid ${activeTeam === 'all' ? 'var(--border-neon)' : 'transparent'}`,
              }}
            >
              All Teams
            </button>
            {teams.map(t => {
              const isActive = activeTeam === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => setActiveTeam(t.id)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-rajdhani font-semibold tracking-wider whitespace-nowrap transition-all"
                  style={{
                    background: isActive ? `${t.jerseyColor}25` : 'transparent',
                    color: isActive ? t.jerseyColor : 'var(--text-muted)',
                    border: `1px solid ${isActive ? t.jerseyColor + '60' : 'transparent'}`,
                  }}
                >
                  {t.logo && (
                    <CachedImage src={t.logo} alt="" className="w-4 h-4 rounded object-cover"
                      wrapperClassName="w-4 h-4 rounded overflow-hidden shrink-0" />
                  )}
                  {t.name}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Desktop tab nav (hidden on mobile) ── */}
      <div className="hidden md:block sticky top-[57px] z-30 px-4" style={{ background: 'var(--bg-topbar)', borderBottom: '1px solid var(--border-color)', backdropFilter: 'blur(20px)' }}>
        <div className="flex gap-1 max-w-7xl mx-auto">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => { setActiveTab(tab.id); if (tab.id !== 'teams') setDrillTeamId(null); }}
              className="flex items-center gap-1.5 px-4 py-3 text-sm font-rajdhani font-semibold tracking-wider whitespace-nowrap transition-all border-b-2"
              style={{
                borderBottomColor: activeTab === tab.id ? 'var(--accent-cyan)' : 'transparent',
                color: activeTab === tab.id ? 'var(--accent-cyan)' : 'var(--text-muted)',
              }}
            >
              <tab.icon size={14} />
              {tab.label}
              {tab.count !== undefined && tab.count > 0 && (
                <span className="text-[10px] font-orbitron px-1.5 py-0.5 rounded-md" style={{
                  background: activeTab === tab.id ? 'rgba(0,212,255,0.2)' : 'var(--bg-hover)',
                  color: activeTab === tab.id ? 'var(--accent-cyan)' : 'var(--text-muted)',
                }}>
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* ── Mobile sport filter (fixtures/teams) ── */}
      {showSportFilter && availableSports.length > 1 && (
        <div className="md:hidden px-3 pt-3 pb-1">
          <div className="flex gap-2 overflow-x-auto pb-1" style={{ scrollbarWidth: 'none' }}>
            <button
              onClick={() => setActiveSport('all')}
              className="px-3 py-1.5 rounded-full text-xs font-rajdhani font-semibold whitespace-nowrap shrink-0 transition-all"
              style={{
                background: activeSport === 'all' ? 'var(--bg-active)' : 'var(--bg-hover)',
                color: activeSport === 'all' ? 'var(--accent-cyan)' : 'var(--text-secondary)',
                border: `1px solid ${activeSport === 'all' ? 'var(--border-neon)' : 'var(--border-color)'}`,
              }}
            >
              All
            </button>
            {availableSports.map(s => {
              const cfg = SPORT_CONFIGS[s];
              const isActive = activeSport === s;
              return (
                <button
                  key={s}
                  onClick={() => setActiveSport(s)}
                  className="px-3 py-1.5 rounded-full text-xs font-rajdhani font-semibold whitespace-nowrap shrink-0 transition-all"
                  style={{
                    background: isActive ? `${cfg.primaryColor}30` : 'var(--bg-hover)',
                    color: isActive ? cfg.labelColor : 'var(--text-secondary)',
                    border: `1px solid ${isActive ? cfg.glowColor + '50' : 'var(--border-color)'}`,
                  }}
                >
                  {cfg.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Mobile team filter (players tab) ── */}
      {showTeamFilter && teams.length > 1 && (
        <div className="md:hidden px-3 pt-3 pb-1">
          <div className="flex gap-2 overflow-x-auto pb-1" style={{ scrollbarWidth: 'none' }}>
            <button
              onClick={() => setActiveTeam('all')}
              className="px-3 py-1.5 rounded-full text-xs font-rajdhani font-semibold whitespace-nowrap shrink-0 transition-all"
              style={{
                background: activeTeam === 'all' ? 'var(--bg-active)' : 'var(--bg-hover)',
                color: activeTeam === 'all' ? 'var(--accent-cyan)' : 'var(--text-secondary)',
                border: `1px solid ${activeTeam === 'all' ? 'var(--border-neon)' : 'var(--border-color)'}`,
              }}
            >
              All Teams
            </button>
            {teams.map(t => {
              const isActive = activeTeam === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => setActiveTeam(t.id)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-rajdhani font-semibold whitespace-nowrap shrink-0 transition-all"
                  style={{
                    background: isActive ? `${t.jerseyColor}25` : 'var(--bg-hover)',
                    color: isActive ? t.jerseyColor : 'var(--text-secondary)',
                    border: `1px solid ${isActive ? t.jerseyColor + '50' : 'var(--border-color)'}`,
                  }}
                >
                  {t.logo && (
                    <CachedImage src={t.logo} alt="" className="w-4 h-4 rounded object-cover"
                      wrapperClassName="w-4 h-4 rounded overflow-hidden shrink-0" />
                  )}
                  {t.name}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Leaderboard sub-tabs (mobile pill filter) ── */}
      {activeTab === 'leaderboard' && (
        <div className="px-3 pt-3 pb-1">
          <div className="flex gap-2 overflow-x-auto pb-1" style={{ scrollbarWidth: 'none' }}>
            <button
              onClick={() => setLeaderboardSubTab('all')}
              className="px-3 py-1.5 rounded-full text-xs font-rajdhani font-semibold whitespace-nowrap shrink-0 transition-all"
              style={{
                background: leaderboardSubTab === 'all' ? 'var(--bg-active)' : 'var(--bg-hover)',
                color: leaderboardSubTab === 'all' ? 'var(--accent-cyan)' : 'var(--text-secondary)',
                border: `1px solid ${leaderboardSubTab === 'all' ? 'var(--border-neon)' : 'var(--border-color)'}`,
              }}
            >
              All Sports
            </button>
            {leaderboardSports.map(s => {
              const cfg = SPORT_CONFIGS[s];
              const isActive = leaderboardSubTab === s;
              return (
                <button
                  key={s}
                  onClick={() => setLeaderboardSubTab(s)}
                  className="px-3 py-1.5 rounded-full text-xs font-rajdhani font-semibold whitespace-nowrap shrink-0 transition-all"
                  style={{
                    background: isActive ? `${cfg.primaryColor}30` : 'var(--bg-hover)',
                    color: isActive ? cfg.labelColor : 'var(--text-secondary)',
                    border: `1px solid ${isActive ? cfg.glowColor + '50' : 'var(--border-color)'}`,
                  }}
                >
                  {cfg.icon} {cfg.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Main content ── */}
      <div className="flex-1 px-3 md:px-6 max-w-7xl mx-auto w-full pb-24 md:pb-8 pt-3">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab + activeSport + activeTeam}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
          >

            {/* ===== OVERVIEW ===== */}
            {activeTab === 'overview' && (
              <div className="space-y-5">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <StatCard label="Live Matches" value={live.length} icon={<Radio size={18} />} color="red" index={0} />
                  <StatCard label="Upcoming" value={upcoming.length} icon={<Calendar size={18} />} color="blue" index={1} />
                  <StatCard label="Completed" value={completed.length} icon={<Trophy size={18} />} color="green" index={2} />
                  <StatCard label="Teams" value={teams.length} icon={<Users size={18} />} color="gold" index={3} />
                </div>

                {live.length > 0 && (
                  <div>
                    <h2 className="font-bebas text-xl tracking-wider mb-3 flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
                      <span className="live-dot" /> LIVE NOW
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                      {live.map((m, i) => {
                        const cfg = SPORT_CONFIGS[m.sport];
                        const liveUrl = getLiveUrl(m.sport);
                        return (
                          <motion.div key={m.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                            <GlassCard className="p-4" style={{ border: `1px solid ${cfg.glowColor}35` }}>
                              <div className="flex items-center gap-2 mb-3">
                                <LiveBadge size="sm" />
                                <span className="text-xs font-rajdhani font-bold" style={{ color: cfg.labelColor }}>{cfg.label}</span>
                              </div>
                              <div className="flex items-center justify-between gap-3">
                                <div className="flex-1 text-center">
                              {m.teamALogo && (
                                <CachedImage src={m.teamALogo} alt="" className="w-10 h-10 object-cover"
                                  wrapperClassName="w-10 h-10 rounded-xl overflow-hidden mx-auto mb-1" />
                              )}
                                  <p className="font-rajdhani font-bold text-sm" style={{ color: 'var(--text-primary)' }}>{m.teamAName}</p>
                                </div>
                                <div className="text-center">
                                  <div className="flex items-center gap-2">
                                    <span className="font-orbitron text-3xl font-black" style={{ color: cfg.glowColor, textShadow: `0 0 15px ${cfg.glowColor}60` }}>{m.teamAScore}</span>
                                    <span className="font-orbitron text-lg" style={{ color: 'var(--text-muted)' }}>:</span>
                                    <span className="font-orbitron text-3xl font-black" style={{ color: cfg.glowColor, textShadow: `0 0 15px ${cfg.glowColor}60` }}>{m.teamBScore}</span>
                                  </div>
                                  <p className="text-xs font-rajdhani" style={{ color: 'var(--text-muted)' }}>SET {m.currentSet}</p>
                                </div>
                                <div className="flex-1 text-center">
                              {m.teamBLogo && (
                                <CachedImage src={m.teamBLogo} alt="" className="w-10 h-10 object-cover"
                                  wrapperClassName="w-10 h-10 rounded-xl overflow-hidden mx-auto mb-1" />
                              )}
                                  <p className="font-rajdhani font-bold text-sm" style={{ color: 'var(--text-primary)' }}>{m.teamBName}</p>
                                </div>
                              </div>
                              {liveUrl && (
                                <Button variant="neon" size="sm" icon={<Play size={11} />} className="w-full justify-center mt-3" onClick={() => handleWatch(m.sport)}>Watch Live</Button>
                              )}
                            </GlassCard>
                          </motion.div>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                  <div>
                    <h2 className="font-bebas text-lg tracking-wider mb-3 flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
                      <Calendar size={15} style={{ color: 'var(--accent-cyan)' }} /> UPCOMING FIXTURES
                    </h2>
                    <div className="space-y-2">
                      {upcoming.slice(0, 6).map((f) => {
                        const cfg = SPORT_CONFIGS[f.sport];
                        return (
                          <GlassCard key={f.id} className="p-3">
                            <div className="flex items-center gap-2 mb-1.5">
                              <span className="text-[10px] font-rajdhani font-bold px-2 py-0.5 rounded" style={{ background: `${cfg.primaryColor}25`, color: cfg.labelColor }}>{cfg.label}</span>
                              <span className="text-xs font-rajdhani" style={{ color: 'var(--text-muted)' }}>
                                {new Date(f.scheduledAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                              </span>
                            </div>
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2 flex-1">
                                {f.teamALogo && <CachedImage src={f.teamALogo} alt="" className="w-6 h-6 object-cover" wrapperClassName="w-6 h-6 rounded overflow-hidden" />}
                                <span className="font-rajdhani font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>{f.teamAName}</span>
                              </div>
                              <span className="text-xs font-rajdhani font-bold px-3" style={{ color: 'var(--text-muted)' }}>VS</span>
                              <div className="flex items-center gap-2 flex-1 justify-end">
                                <span className="font-rajdhani font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>{f.teamBName}</span>
                                {f.teamBLogo && <CachedImage src={f.teamBLogo} alt="" className="w-6 h-6 object-cover" wrapperClassName="w-6 h-6 rounded overflow-hidden" />}
                              </div>
                            </div>
                          </GlassCard>
                        );
                      })}
                      {upcoming.length === 0 && <p className="font-rajdhani text-sm py-4 text-center" style={{ color: 'var(--text-muted)' }}>No upcoming fixtures</p>}
                    </div>
                  </div>

                  <div>
                    <h2 className="font-bebas text-lg tracking-wider mb-3 flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
                      <Trophy size={15} className="text-yellow-500" /> COMPLETED RESULTS
                    </h2>
                    <div className="space-y-2">
                      {completed.slice(0, 6).map((f) => {
                        const cfg = SPORT_CONFIGS[f.sport];
                        const ms = liveMatches.find(m => m.fixtureId === f.id);
                        return (
                          <GlassCard key={f.id} className="p-3">
                            <div className="flex items-center gap-2 mb-1.5">
                              <span className="text-[10px] font-rajdhani font-bold px-2 py-0.5 rounded" style={{ background: `${cfg.primaryColor}25`, color: cfg.labelColor }}>{cfg.label}</span>
                              <span className="text-green-500 text-[10px] font-rajdhani font-bold">COMPLETED</span>
                            </div>
                            <div className="flex items-center justify-between">
                              <span className="font-rajdhani font-semibold text-sm flex-1" style={{ color: 'var(--text-primary)' }}>{f.teamAName}</span>
                              <div className="flex items-center gap-2 px-3">
                                {ms && <span className="font-orbitron text-sm" style={{ color: 'var(--text-secondary)' }}>{ms.teamASets} - {ms.teamBSets}</span>}
                              </div>
                              <span className="font-rajdhani font-semibold text-sm flex-1 text-right" style={{ color: 'var(--text-primary)' }}>{f.teamBName}</span>
                            </div>
                          </GlassCard>
                        );
                      })}
                      {completed.length === 0 && <p className="font-rajdhani text-sm py-4 text-center" style={{ color: 'var(--text-muted)' }}>No completed matches yet</p>}
                    </div>
                  </div>
                </div>

                {teams.length > 0 && (
                  <div>
                    <h2 className="font-bebas text-lg tracking-wider mb-3 flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
                      <Users size={15} style={{ color: 'var(--accent-cyan)' }} /> TEAMS
                    </h2>
                    <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 xl:grid-cols-8 gap-3">
                      {[...teams].sort((a, b) => a.name.localeCompare(b.name)).map((team, i) => (
                        <motion.button
                          key={team.id}
                          initial={{ opacity: 0, y: 12 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: i * 0.05 }}
                          onClick={() => { setDrillTeamId(team.id); setActiveTab('teams'); }}
                          className="flex flex-col items-center gap-2 p-3 rounded-2xl text-center"
                          style={{ background: 'var(--glass-bg)', border: `1px solid ${team.jerseyColor}20`, backdropFilter: 'blur(12px)' }}
                          whileHover={{ scale: 1.06, y: -3, boxShadow: `0 8px 24px ${team.jerseyColor}20` }}
                          whileTap={{ scale: 0.96 }}
                        >
                          {team.logo ? (
                            <img src={team.logo} alt={team.name} className="w-12 h-12 object-contain rounded-xl" loading="eager" decoding="async" />
                          ) : (
                            <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ background: `${team.jerseyColor}20` }}>
                              <Users size={16} style={{ color: team.jerseyColor }} />
                            </div>
                          )}
                          <p className="font-rajdhani font-bold text-xs leading-tight" style={{ color: 'var(--text-primary)' }}>{team.name}</p>
                          <p className="text-[9px] font-rajdhani" style={{ color: 'var(--text-muted)' }}>{players.filter(p => p.teamId === team.id).length} players</p>
                        </motion.button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ===== LIVE ===== */}
            {activeTab === 'live' && (
              <div className="space-y-3">
                {live.length === 0 ? (
                  <GlassCard className="p-16 text-center">
                    <Radio size={40} className="mx-auto mb-4" style={{ color: 'var(--text-muted)', opacity: 0.3 }} />
                    <p className="font-rajdhani text-lg" style={{ color: 'var(--text-muted)' }}>No live matches right now</p>
                    <p className="font-rajdhani text-sm mt-2" style={{ color: 'var(--text-muted)', opacity: 0.6 }}>Check back when matches are in progress</p>
                  </GlassCard>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {live.map((m, i) => {
                      const cfg = SPORT_CONFIGS[m.sport];
                      const liveUrl = getLiveUrl(m.sport);
                      return (
                        <motion.div key={m.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                          <GlassCard className="p-5" style={{ border: `1px solid ${cfg.glowColor}35`, boxShadow: `0 0 30px ${cfg.glowColor}10` }}>
                            <div className="flex items-center justify-between mb-4">
                              <div className="flex items-center gap-2">
                                <LiveBadge size="md" />
                                <span className="font-rajdhani font-bold" style={{ color: cfg.labelColor }}>{cfg.label}</span>
                              </div>
                              {liveUrl && (
                                <Button variant="neon" size="sm" icon={<Play size={12} />} onClick={() => handleWatch(m.sport)}>Watch</Button>
                              )}
                            </div>
                            <div className="flex items-center justify-between gap-4">
                              <div className="text-center flex-1">
                                {m.teamALogo && (
                                  <CachedImage src={m.teamALogo} alt="" className="w-12 h-12 object-cover"
                                    wrapperClassName="w-12 h-12 rounded-xl overflow-hidden mx-auto mb-2 border-2"
                                    wrapperStyle={{ borderColor: cfg.glowColor + '40' }} />
                                )}
                                <p className="font-bebas text-lg tracking-wider" style={{ color: 'var(--text-primary)' }}>{m.teamAName}</p>
                                {m.servingTeam === 'A' && <span className="text-[10px] font-rajdhani font-bold tracking-wider" style={{ color: cfg.labelColor }}>● SERVING</span>}
                              </div>
                              <div className="text-center">
                                <div className="flex items-center gap-3">
                                  <span className="font-orbitron text-4xl font-black" style={{ color: cfg.glowColor, textShadow: `0 0 20px ${cfg.glowColor}60` }}>{m.teamAScore}</span>
                                  <div>
                                    <span className="font-orbitron text-xl block" style={{ color: 'var(--text-muted)' }}>:</span>
                                    <span className="text-[10px] font-rajdhani block" style={{ color: 'var(--text-muted)' }}>SET {m.currentSet}</span>
                                    <span className="font-orbitron text-xs mt-0.5 block" style={{ color: cfg.labelColor }}>{m.teamASets}-{m.teamBSets}</span>
                                  </div>
                                  <span className="font-orbitron text-4xl font-black" style={{ color: cfg.glowColor, textShadow: `0 0 20px ${cfg.glowColor}60` }}>{m.teamBScore}</span>
                                </div>
                              </div>
                              <div className="text-center flex-1">
                                {m.teamBLogo && (
                                  <CachedImage src={m.teamBLogo} alt="" className="w-12 h-12 object-cover"
                                    wrapperClassName="w-12 h-12 rounded-xl overflow-hidden mx-auto mb-2 border-2"
                                    wrapperStyle={{ borderColor: cfg.glowColor + '40' }} />
                                )}
                                <p className="font-bebas text-lg tracking-wider" style={{ color: 'var(--text-primary)' }}>{m.teamBName}</p>
                                {m.servingTeam === 'B' && <span className="text-[10px] font-rajdhani font-bold tracking-wider" style={{ color: cfg.labelColor }}>● SERVING</span>}
                              </div>
                            </div>
                          </GlassCard>
                        </motion.div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* ===== FIXTURES ===== */}
            {activeTab === 'fixtures' && (() => {
              const sorted = [...filteredFixtures].sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime());
              const dateTabs = [...new Set(sorted.filter(f => f.scheduledAt).map(f => toLocalDateKey(f.scheduledAt)))].sort();
              const visibleFixtures = fixturesDateTab === 'all' ? sorted : sorted.filter(f => f.scheduledAt && toLocalDateKey(f.scheduledAt) === fixturesDateTab);
              return (
                <div className="space-y-3">
                  {dateTabs.length > 1 && (
                    <div className="flex gap-2 overflow-x-auto pb-1" style={{ scrollbarWidth: 'none' }}>
                      <button
                        onClick={() => setFixturesDateTab('all')}
                        className="px-3 py-1.5 rounded-full text-xs font-rajdhani font-semibold whitespace-nowrap shrink-0 transition-all"
                        style={{
                          background: fixturesDateTab === 'all' ? 'var(--bg-active)' : 'var(--bg-hover)',
                          color: fixturesDateTab === 'all' ? 'var(--accent-cyan)' : 'var(--text-secondary)',
                          border: `1px solid ${fixturesDateTab === 'all' ? 'var(--border-neon)' : 'var(--border-color)'}`,
                        }}
                      >
                        All Dates
                      </button>
                      {dateTabs.map(key => (
                        <button
                          key={key}
                          onClick={() => setFixturesDateTab(key)}
                          className="px-3 py-1.5 rounded-full text-xs font-rajdhani font-semibold whitespace-nowrap shrink-0 transition-all"
                          style={{
                            background: fixturesDateTab === key ? 'var(--bg-active)' : 'var(--bg-hover)',
                            color: fixturesDateTab === key ? 'var(--accent-cyan)' : 'var(--text-secondary)',
                            border: `1px solid ${fixturesDateTab === key ? 'var(--border-neon)' : 'var(--border-color)'}`,
                          }}
                        >
                          {formatDateTab(key)}
                        </button>
                      ))}
                    </div>
                  )}
                  {visibleFixtures.map((f) => {
                    const cfg = SPORT_CONFIGS[f.sport];
                    const ms = liveMatches.find(m => m.fixtureId === f.id);
                    const scoreStr = f.status === 'completed' && ms ? formatSetScores(ms.setScores) : '';
                    return (
                      <GlassCard key={f.id} className="p-3" style={{ border: `1px solid ${cfg.primaryColor}20` }}>
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2 flex-1 min-w-0">
                            <span className="text-[10px] font-rajdhani font-bold px-2 py-1 rounded shrink-0" style={{ background: `${cfg.primaryColor}25`, color: cfg.labelColor }}>{cfg.label}</span>
                            <div className="flex items-center gap-2 flex-1 min-w-0">
                              {f.teamALogo && <CachedImage src={f.teamALogo} alt="" className="w-7 h-7 object-cover" wrapperClassName="w-7 h-7 rounded-lg overflow-hidden shrink-0" />}
                              <span className="font-rajdhani font-bold text-sm truncate" style={{ color: 'var(--text-primary)' }}>{f.teamAName}</span>
                            </div>
                            <div className="text-center shrink-0 px-1">
                              {f.status === 'completed' && scoreStr ? (
                                <span className="font-orbitron text-xs font-bold" style={{ color: cfg.accentColor || 'var(--accent-cyan)' }}>{scoreStr}</span>
                              ) : f.status === 'live' ? (
                                <LiveBadge size="sm" />
                              ) : (
                                <span className="text-xs font-rajdhani font-bold" style={{ color: 'var(--text-muted)' }}>VS</span>
                              )}
                            </div>
                            <div className="flex items-center gap-2 flex-1 min-w-0 justify-end">
                              <span className="font-rajdhani font-bold text-sm truncate" style={{ color: 'var(--text-primary)' }}>{f.teamBName}</span>
                              {f.teamBLogo && <CachedImage src={f.teamBLogo} alt="" className="w-7 h-7 object-cover" wrapperClassName="w-7 h-7 rounded-lg overflow-hidden shrink-0" />}
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            {f.status === 'completed' ? (
                              <p className="text-[10px] font-rajdhani font-bold text-green-500">COMPLETED</p>
                            ) : (
                              <>
                                <p className="text-xs font-rajdhani" style={{ color: 'var(--text-muted)' }}>{new Date(f.scheduledAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</p>
                                <p className="text-xs font-rajdhani" style={{ color: 'var(--text-muted)' }}>{new Date(f.scheduledAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</p>
                              </>
                            )}
                            {f.venue && <p className="text-[10px] font-rajdhani" style={{ color: 'var(--text-muted)' }}>{f.venue}</p>}
                          </div>
                        </div>
                      </GlassCard>
                    );
                  })}
                  {visibleFixtures.length === 0 && (
                    <GlassCard className="p-16 text-center">
                      <Calendar size={40} className="mx-auto mb-4" style={{ color: 'var(--text-muted)', opacity: 0.3 }} />
                      <p className="font-rajdhani" style={{ color: 'var(--text-muted)' }}>No fixtures found</p>
                    </GlassCard>
                  )}
                </div>
              );
            })()}

            {/* ===== TEAMS ===== */}
            {activeTab === 'teams' && (
              <div>
                <AnimatePresence mode="wait">
                  {/* ── Team drill-down ── */}
                  {drillTeamId ? (() => {
                    const team = teams.find(t => t.id === drillTeamId)!;
                    const rawTeam = team as unknown as { ownerPhotos?: string[]; captainPhoto?: string };
                    const ownerNames = team.owners?.filter(Boolean) ?? [];
                    const ownerPhotos = rawTeam.ownerPhotos ?? [];
                    const captainName = team.captainName;
                    const captainPhoto = rawTeam.captainPhoto;
                    const allTeamPlayers = players
                      .filter(p => p.teamId === drillTeamId && p.role !== 'owner' && p.role !== 'captain')
                      .sort((a, b) => a.name.localeCompare(b.name));

                    function PersonCard({ name, photo, label }: { name: string; photo?: string; label: string }) {
                      return (
                        <div className="flex flex-col items-center gap-2 p-3 rounded-2xl text-center"
                          style={{ background: 'var(--glass-bg)', border: `1px solid ${team.jerseyColor}20`, backdropFilter: 'blur(12px)' }}>
                          {photo ? (
                            <img src={photo} alt={name} className="w-16 h-16 rounded-full object-cover" loading="eager" decoding="async" />
                          ) : (
                            <div className="w-16 h-16 rounded-full flex items-center justify-center font-bebas text-2xl"
                              style={{ background: `${team.jerseyColor}20`, color: team.jerseyColor }}>
                              {name.charAt(0)}
                            </div>
                          )}
                          <div>
                            <p className="font-rajdhani font-bold text-sm leading-tight" style={{ color: 'var(--text-primary)' }}>{name}</p>
                            <p className="text-[10px] font-rajdhani font-bold mt-0.5" style={{ color: team.jerseyColor }}>{label}</p>
                          </div>
                        </div>
                      );
                    }

                    return (
                      <motion.div key="drill" initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 40 }} transition={{ type: 'spring', damping: 26, stiffness: 280 }}>
                        {/* Team header */}
                        <div className="flex items-center gap-3 mb-5">
                          <button
                            onClick={() => setDrillTeamId(null)}
                            className="flex items-center gap-1.5 text-sm font-rajdhani font-semibold transition-colors shrink-0"
                            style={{ color: 'var(--text-muted)' }}
                            onMouseEnter={e => (e.currentTarget.style.color = 'var(--text-primary)')}
                            onMouseLeave={e => (e.currentTarget.style.color = 'var(--text-muted)')}
                          >
                            ← All Teams
                          </button>
                          <div className="flex-1 h-px" style={{ background: 'var(--border-color)' }} />
                          {team.logo
                            ? <img src={team.logo} alt={team.name} className="w-10 h-10 object-contain rounded-xl shrink-0" />
                            : <div className="w-10 h-10 rounded-xl flex items-center justify-center font-bebas text-xl shrink-0" style={{ background: `${team.jerseyColor}20`, color: team.jerseyColor }}>{team.name.charAt(0)}</div>
                          }
                          <div>
                            <h2 className="font-bebas text-2xl tracking-widest leading-none" style={{ color: 'var(--text-primary)' }}>{team.name}</h2>
                            <p className="text-[10px] font-rajdhani font-bold tracking-widest" style={{ color: team.jerseyColor }}>{players.filter(p => p.teamId === drillTeamId).length} PLAYERS</p>
                          </div>
                        </div>

                        <div className="space-y-5">
                          {ownerNames.length > 0 && (
                            <div>
                              <h4 className="font-bebas text-sm tracking-wider mb-3 pb-1.5" style={{ color: 'var(--text-muted)', borderBottom: '1px solid var(--border-color)' }}>
                                OWNER{ownerNames.length > 1 ? 'S' : ''}
                              </h4>
                              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                                {ownerNames.map((name, idx) => (
                                  <PersonCard key={idx} name={name} photo={ownerPhotos[idx]} label="Owner" />
                                ))}
                              </div>
                            </div>
                          )}
                          {captainName && (
                            <div>
                              <h4 className="font-bebas text-sm tracking-wider mb-3 pb-1.5" style={{ color: 'var(--text-muted)', borderBottom: '1px solid var(--border-color)' }}>
                                CAPTAIN
                              </h4>
                              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                                <PersonCard name={captainName} photo={captainPhoto} label="Captain" />
                              </div>
                            </div>
                          )}
                          {allTeamPlayers.length > 0 && (
                            <div>
                              <h4 className="font-bebas text-sm tracking-wider mb-3 pb-1.5" style={{ color: 'var(--text-muted)', borderBottom: '1px solid var(--border-color)' }}>
                                PLAYERS
                              </h4>
                              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 xl:grid-cols-6 gap-3">
                                {allTeamPlayers.map((p, pi) => {
                                  const wins = matchResults.filter(r => {
                                    const inA = r.teamAPlayerIds?.includes(p.id);
                                    const inB = r.teamBPlayerIds?.includes(p.id);
                                    return (inA && r.winner === 'A') || (inB && r.winner === 'B');
                                  }).length;
                                  const total = matchResults.filter(r => r.teamAPlayerIds?.includes(p.id) || r.teamBPlayerIds?.includes(p.id)).length;
                                  return (
                                    <motion.button
                                      key={p.id}
                                      initial={{ opacity: 0, y: 16 }}
                                      animate={{ opacity: 1, y: 0 }}
                                      transition={{ delay: pi * 0.04 }}
                                      onClick={() => setSelectedPlayer(p)}
                                      className="text-left rounded-2xl overflow-hidden"
                                      style={{ background: 'var(--glass-bg)', border: `1px solid ${team.jerseyColor}25`, backdropFilter: 'blur(12px)' }}
                                      whileHover={{ scale: 1.04, y: -3 }}
                                      whileTap={{ scale: 0.97 }}
                                    >
                                      <div className="relative w-full" style={{ aspectRatio: '1/1', background: `${team.jerseyColor}12` }}>
                                        {p.photo ? (
                                          <img src={p.photo} alt={p.name} className="w-full h-full object-cover" loading="eager" decoding="async" />
                                        ) : (
                                          <div className="w-full h-full flex items-center justify-center font-bebas text-4xl" style={{ color: team.jerseyColor, opacity: 0.4 }}>
                                            {p.name.charAt(0)}
                                          </div>
                                        )}
                                        {p.jerseyNumber && (
                                          <span className="absolute top-1.5 right-1.5 w-6 h-6 rounded-lg text-[10px] font-orbitron font-black flex items-center justify-center text-white"
                                            style={{ background: team.jerseyColor }}>
                                            {p.jerseyNumber}
                                          </span>
                                        )}
                                        {total > 0 && (
                                          <div className="absolute bottom-0 left-0 right-0 flex justify-center pb-1">
                                            <span className="text-[8px] font-orbitron font-bold px-1.5 py-0.5 rounded text-green-400" style={{ background: 'rgba(0,0,0,0.65)' }}>
                                              {wins}W {total - wins}L
                                            </span>
                                          </div>
                                        )}
                                      </div>
                                      <div className="p-2">
                                        <p className="font-rajdhani font-bold text-xs leading-tight truncate" style={{ color: 'var(--text-primary)' }}>{p.name}</p>
                                        {p.role && <p className="text-[9px] font-rajdhani truncate mt-0.5 capitalize" style={{ color: 'var(--text-muted)' }}>{p.role}</p>}
                                      </div>
                                    </motion.button>
                                  );
                                })}
                              </div>
                            </div>
                          )}
                          {ownerNames.length === 0 && !captainName && allTeamPlayers.length === 0 && (
                            <GlassCard className="p-12 text-center">
                              <Users size={36} className="mx-auto mb-3" style={{ color: 'var(--text-muted)', opacity: 0.3 }} />
                              <p className="font-rajdhani" style={{ color: 'var(--text-muted)' }}>No players added yet</p>
                            </GlassCard>
                          )}
                        </div>
                      </motion.div>
                    );
                  })() : (
                  /* ── Team grid ── */
                  <motion.div key="grid" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
                    {teams.length === 0 ? (
                      <GlassCard className="p-16 text-center">
                        <Users size={40} className="mx-auto mb-4" style={{ color: 'var(--text-muted)', opacity: 0.3 }} />
                        <p className="font-rajdhani" style={{ color: 'var(--text-muted)' }}>No teams yet</p>
                      </GlassCard>
                    ) : (
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-4">
                        {[...teams].sort((a, b) => a.name.localeCompare(b.name)).map((team, i) => {
                          const count = players.filter(p => p.teamId === team.id).length;
                          return (
                            <motion.button
                              key={team.id}
                              initial={{ opacity: 0, y: 24 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ delay: i * 0.06, type: 'spring', damping: 22, stiffness: 260 }}
                              onClick={() => setDrillTeamId(team.id)}
                              className="flex flex-col items-center gap-3 p-5 rounded-2xl text-center transition-all"
                              style={{ background: 'var(--glass-bg)', border: `1px solid ${team.jerseyColor}25`, backdropFilter: 'blur(12px)' }}
                              whileHover={{ scale: 1.04, y: -4, boxShadow: `0 12px 40px ${team.jerseyColor}25` }}
                              whileTap={{ scale: 0.97 }}
                            >
                              {team.logo ? (
                                <img
                                  src={team.logo}
                                  alt={team.name}
                                  className="w-20 h-20 object-contain rounded-2xl"
                                  loading="eager"
                                  decoding="async"
                                  style={{ filter: 'drop-shadow(0 4px 12px rgba(0,0,0,0.3))' }}
                                />
                              ) : (
                                <div className="w-20 h-20 rounded-2xl flex items-center justify-center font-bebas text-4xl"
                                  style={{ background: `${team.jerseyColor}20`, color: team.jerseyColor, border: `2px solid ${team.jerseyColor}35` }}>
                                  {team.name.charAt(0)}
                                </div>
                              )}
                              <div>
                                <p className="font-bebas text-lg tracking-wider leading-tight" style={{ color: 'var(--text-primary)' }}>{team.name}</p>
                                <p className="text-[10px] font-rajdhani font-bold tracking-widest mt-0.5" style={{ color: team.jerseyColor }}>
                                  {count} PLAYER{count !== 1 ? 'S' : ''}
                                </p>
                              </div>
                            </motion.button>
                          );
                        })}
                      </div>
                    )}
                  </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}

            {/* ===== PLAYERS ===== */}
            {activeTab === 'players' && (
              <div className="space-y-5">
                {teams.length === 0 || players.length === 0 ? (
                  <GlassCard className="p-16 text-center">
                    <Users size={40} className="mx-auto mb-4" style={{ color: 'var(--text-muted)', opacity: 0.3 }} />
                    <p className="font-rajdhani" style={{ color: 'var(--text-muted)' }}>No players found</p>
                  </GlassCard>
                ) : (
                  teams
                    .filter(t => activeTeam === 'all' || t.id === activeTeam)
                    .map((team, ti) => {
                      const teamPlayers = players.filter(p => p.teamId === team.id);
                      if (teamPlayers.length === 0) return null;
                      return (
                        <motion.div key={team.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: ti * 0.05 }}>
                          {/* Team header */}
                          <div className="flex items-center gap-3 mb-3">
                            {team.logo ? (
                              <CachedImage src={team.logo} alt={team.name} className="w-9 h-9 object-cover"
                                wrapperClassName="w-9 h-9 rounded-xl overflow-hidden border shrink-0"
                                wrapperStyle={{ borderColor: team.jerseyColor + '40' }} />
                            ) : (
                              <div className="w-9 h-9 rounded-xl flex items-center justify-center font-bebas text-lg shrink-0" style={{ background: `${team.jerseyColor}20`, color: team.jerseyColor }}>{team.name.charAt(0)}</div>
                            )}
                            <div>
                              <h3 className="font-bebas text-lg tracking-wider leading-none" style={{ color: 'var(--text-primary)' }}>{team.name}</h3>
                              <p className="text-[10px] font-rajdhani font-bold tracking-widest uppercase" style={{ color: team.jerseyColor }}>
                                {teamPlayers.length} Player{teamPlayers.length !== 1 ? 's' : ''}
                              </p>
                            </div>
                            <div className="flex-1 h-px ml-2" style={{ background: `linear-gradient(to right, ${team.jerseyColor}40, transparent)` }} />
                          </div>

                          {/* Player cards grid */}
                          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 xl:grid-cols-6 gap-2.5">
                            {teamPlayers.map((p, pi) => {
                              const hasHistory = matchResults.some(r => r.teamAPlayerIds?.includes(p.id) || r.teamBPlayerIds?.includes(p.id));
                              const wins = matchResults.filter(r => {
                                const inA = r.teamAPlayerIds?.includes(p.id);
                                const inB = r.teamBPlayerIds?.includes(p.id);
                                return (inA && r.winner === 'A') || (inB && r.winner === 'B');
                              }).length;
                              const total = matchResults.filter(r => r.teamAPlayerIds?.includes(p.id) || r.teamBPlayerIds?.includes(p.id)).length;
                              return (
                                <motion.button
                                  key={p.id}
                                  initial={{ opacity: 0, scale: 0.92 }}
                                  animate={{ opacity: 1, scale: 1 }}
                                  transition={{ delay: ti * 0.05 + pi * 0.02 }}
                                  onClick={() => setSelectedPlayer(p)}
                                  className="text-left rounded-2xl overflow-hidden transition-all"
                                  style={{
                                    background: 'var(--glass-bg)',
                                    border: `1px solid ${team.jerseyColor}20`,
                                    backdropFilter: 'blur(12px)',
                                  }}
                                  whileHover={{ scale: 1.03, y: -2 }}
                                  whileTap={{ scale: 0.97 }}
                                >
                                  {/* Photo strip */}
                                  <div className="relative w-full" style={{ aspectRatio: '1/1', background: `${team.jerseyColor}15` }}>
                                    {p.photo ? (
                                      <CachedImage
                                        src={p.photo}
                                        alt={p.name}
                                        className="w-full h-full object-cover"
                                        wrapperClassName="w-full h-full"
                                        fallback={
                                          <div className="w-full h-full flex items-center justify-center font-bebas text-4xl" style={{ color: team.jerseyColor, opacity: 0.5 }}>
                                            {p.name.charAt(0)}
                                          </div>
                                        }
                                      />
                                    ) : (
                                      <div className="w-full h-full flex items-center justify-center font-bebas text-4xl" style={{ color: team.jerseyColor, opacity: 0.5 }}>
                                        {p.name.charAt(0)}
                                      </div>
                                    )}
                                    {p.jerseyNumber && (
                                      <span className="absolute top-1.5 right-1.5 w-6 h-6 rounded-lg text-[10px] font-orbitron font-black flex items-center justify-center text-white z-10"
                                        style={{ background: team.jerseyColor }}>
                                        {p.jerseyNumber}
                                      </span>
                                    )}
                                    {hasHistory && (
                                      <div className="absolute bottom-0 left-0 right-0 flex justify-center pb-1 z-10">
                                        <span className="text-[8px] font-orbitron font-bold px-1.5 py-0.5 rounded text-green-400" style={{ background: 'rgba(0,0,0,0.6)' }}>
                                          {wins}W {total - wins}L
                                        </span>
                                      </div>
                                    )}
                                  </div>
                                  {/* Info strip */}
                                  <div className="p-2">
                                    <p className="font-rajdhani font-bold text-xs leading-tight truncate" style={{ color: 'var(--text-primary)' }}>{p.name}</p>
                                    {p.role && <p className="text-[9px] font-rajdhani truncate mt-0.5" style={{ color: 'var(--text-muted)' }}>{p.role}</p>}
                                    {hasHistory && (
                                      <p className="text-[9px] font-rajdhani mt-1 font-semibold" style={{ color: 'var(--accent-cyan)' }}>
                                        View stats →
                                      </p>
                                    )}
                                  </div>
                                </motion.button>
                              );
                            })}
                          </div>
                        </motion.div>
                      );
                    })
                )}
              </div>
            )}

            {/* ===== LEADERBOARD ===== */}
            {activeTab === 'leaderboard' && (
              <div className="space-y-4">
                {/* All Sports cumulative */}
                {leaderboardSubTab === 'all' && (
                  <GlassCard className="overflow-hidden">
                    <div className="p-4 flex items-center gap-2" style={{ borderBottom: '1px solid var(--border-color)' }}>
                      <Trophy size={18} className="text-yellow-500" />
                      <h2 className="font-bebas text-xl tracking-wider" style={{ color: 'var(--text-primary)' }}>CUMULATIVE STANDINGS</h2>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead>
                          <tr style={{ borderBottom: '1px solid var(--border-color)' }}>
                            {['#', 'Team', 'P', 'W', 'L', 'PTS'].map(h => (
                              <th key={h} className="px-4 py-3 text-left text-xs font-rajdhani font-bold tracking-widest uppercase" style={{ color: 'var(--text-muted)' }}>{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {cumulativeStats.map((s, i) => (
                            <tr key={s.teamId} className="transition-colors" style={{ borderBottom: '1px solid var(--border-color)' }}
                              onMouseEnter={e => (e.currentTarget.style.background = 'var(--bg-hover)')}
                              onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
                              <td className="px-4 py-3">{renderPosIcon(i)}</td>
                              <td className="px-4 py-3">
                                <div className="flex items-center gap-2.5">
                                  {s.teamLogo
                                    ? <CachedImage src={s.teamLogo} alt="" className="w-7 h-7 object-cover" wrapperClassName="w-7 h-7 rounded-lg overflow-hidden" />
                                    : <div className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold" style={{ background: `${s.jerseyColor}20`, color: s.jerseyColor }}>{s.teamName.charAt(0)}</div>
                                  }
                                  <span className="font-rajdhani font-bold" style={{ color: 'var(--text-primary)' }}>{s.teamName}</span>
                                </div>
                              </td>
                              <td className="px-4 py-3 font-orbitron text-sm" style={{ color: 'var(--text-secondary)' }}>{s.played}</td>
                              <td className="px-4 py-3 font-orbitron text-sm text-green-500">{s.wins}</td>
                              <td className="px-4 py-3 font-orbitron text-sm text-red-500">{s.losses}</td>
                              <td className="px-4 py-3">
                                <span className="font-orbitron text-lg font-black" style={{ color: 'var(--accent-cyan)' }}>{s.totalPoints}</span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </GlassCard>
                )}

                {/* Per-sport standings */}
                {leaderboardSubTab !== 'all' && (
                  <GlassCard className="overflow-hidden">
                    <div className="p-4 flex items-center gap-2" style={{ borderBottom: '1px solid var(--border-color)' }}>
                      <Trophy size={18} className="text-yellow-500" />
                      <h2 className="font-bebas text-xl tracking-wider" style={{ color: 'var(--text-primary)' }}>
                        {SPORT_CONFIGS[leaderboardSubTab]?.label?.toUpperCase()} STANDINGS
                      </h2>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead>
                          <tr style={{ borderBottom: '1px solid var(--border-color)' }}>
                            {['#', 'Team', 'P', 'W', 'L', 'PF', 'PA', 'Diff', 'Bonus', 'PTS'].map(h => (
                              <th key={h} className="px-3 py-3 text-left text-xs font-rajdhani font-bold tracking-widest uppercase" style={{ color: 'var(--text-muted)' }}>{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {currentSportStats.map((s, i) => (
                            <tr key={s.team.id} className="transition-colors" style={{ borderBottom: '1px solid var(--border-color)' }}
                              onMouseEnter={e => (e.currentTarget.style.background = 'var(--bg-hover)')}
                              onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
                              <td className="px-3 py-3">{renderPosIcon(i)}</td>
                              <td className="px-3 py-3">
                                <div className="flex items-center gap-2.5">
                                  {s.team.logo
                                    ? <CachedImage src={s.team.logo} alt="" className="w-7 h-7 object-cover" wrapperClassName="w-7 h-7 rounded-lg overflow-hidden" />
                                    : <div className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold" style={{ background: `${s.team.jerseyColor}20`, color: s.team.jerseyColor }}>{s.team.name.charAt(0)}</div>
                                  }
                                  <span className="font-rajdhani font-bold" style={{ color: 'var(--text-primary)' }}>{s.team.name}</span>
                                </div>
                              </td>
                              <td className="px-3 py-3 font-orbitron text-sm" style={{ color: 'var(--text-secondary)' }}>{s.played}</td>
                              <td className="px-3 py-3 font-orbitron text-sm text-green-500">{s.wins}</td>
                              <td className="px-3 py-3 font-orbitron text-sm text-red-500">{s.losses}</td>
                              <td className="px-3 py-3 font-orbitron text-sm" style={{ color: 'var(--text-secondary)' }}>{s.showPfPa ? s.pointsFor : '—'}</td>
                              <td className="px-3 py-3 font-orbitron text-sm" style={{ color: 'var(--text-secondary)' }}>{s.showPfPa ? s.pointsAgainst : '—'}</td>
                              <td className="px-3 py-3 font-orbitron text-sm" style={{ color: s.showPfPa ? (s.pointsDiff >= 0 ? '#22c55e' : '#ef4444') : 'var(--text-muted)' }}>
                                {s.showPfPa ? (s.pointsDiff >= 0 ? `+${s.pointsDiff}` : String(s.pointsDiff)) : '—'}
                              </td>
                              <td className="px-3 py-3">
                                {s.bonus > 0
                                  ? <span className="flex items-center gap-1 font-orbitron text-sm text-yellow-500"><Star size={10} />{s.bonus}</span>
                                  : <span className="font-orbitron text-sm" style={{ color: 'var(--text-muted)' }}>0</span>
                                }
                              </td>
                              <td className="px-3 py-3">
                                <span className="font-orbitron text-lg font-black" style={{ color: 'var(--accent-cyan)' }}>{s.totalPoints}</span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </GlassCard>
                )}
              </div>
            )}

          </motion.div>
        </AnimatePresence>
      </div>

      {/* ── Mobile Bottom Nav ── */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 flex" style={{
        background: 'var(--bg-sidebar)',
        borderTop: '1px solid var(--border-color)',
        backdropFilter: 'blur(20px)',
        paddingBottom: 'env(safe-area-inset-bottom)',
      }}>
        {tabs.map(tab => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => { setActiveTab(tab.id); if (tab.id !== 'teams') setDrillTeamId(null); }}
              className="flex-1 flex flex-col items-center justify-center py-2.5 gap-0.5 transition-all relative"
              style={{ color: isActive ? 'var(--accent-cyan)' : 'var(--text-muted)' }}
            >
              {tab.id === 'live' && tab.count && tab.count > 0 && (
                <span className="absolute top-1.5 right-1/2 translate-x-3 w-2 h-2 rounded-full bg-red-500 animate-pulse" />
              )}
              <tab.icon size={20} />
              <span className="text-[9px] font-rajdhani font-bold tracking-wider">{tab.label}</span>
              {isActive && (
                <motion.span
                  layoutId="bottom-tab-indicator"
                  className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 rounded-full"
                  style={{ background: 'var(--accent-cyan)' }}
                />
              )}
            </button>
          );
        })}
      </nav>

      {/* Player stats modal */}
      <AnimatePresence>
        {selectedPlayer && (() => {
          const playerTeam = teams.find(t => t.id === selectedPlayer.teamId);
          if (!playerTeam) return null;
          return (
            <PlayerStatsModal
              player={selectedPlayer}
              team={playerTeam}
              allPlayers={players}
              allTeams={teams}
              matchResults={matchResults}
              lineups={lineups}
              onClose={() => setSelectedPlayer(null)}
            />
          );
        })()}
      </AnimatePresence>
    </div>
  );
}
