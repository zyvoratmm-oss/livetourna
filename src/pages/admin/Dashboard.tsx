import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Trophy, Users, User, Calendar, Radio, Monitor, TrendingUp, Play } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import StatCard from '../../components/ui/StatCard';
import GlassCard from '../../components/ui/GlassCard';
import LiveBadge from '../../components/ui/LiveBadge';
import Button from '../../components/ui/Button';
import { subscribeToCollection, tournamentsCol, teamsCol, playersCol, fixturesCol, liveScoresCol } from '../../lib/firestore';
import type { Tournament, Team, Player, Fixture, LiveScore } from '../../types';
import { SPORT_CONFIGS } from '../../types';

export default function Dashboard() {
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [players, setPlayers] = useState<Player[]>([]);
  const [fixtures, setFixtures] = useState<Fixture[]>([]);
  const [liveMatches, setLiveMatches] = useState<LiveScore[]>([]);
  const navigate = useNavigate();

  useEffect(() => {
    const unsubs = [
      subscribeToCollection<Tournament>(tournamentsCol, [], setTournaments),
      subscribeToCollection<Team>(teamsCol, [], setTeams),
      subscribeToCollection<Player>(playersCol, [], setPlayers),
      subscribeToCollection<Fixture>(fixturesCol, [], setFixtures),
      subscribeToCollection<LiveScore>(liveScoresCol, [], setLiveMatches),
    ];
    return () => unsubs.forEach((u) => u());
  }, []);

  const live = liveMatches.filter((m) => m.status === 'live');
  const upcoming = fixtures.filter((f) => f.status === 'upcoming');
  const completed = fixtures.filter((f) => f.status === 'completed');

  const stats = [
    { label: 'Tournaments', value: tournaments.length, icon: <Trophy size={20} />, color: 'gold' as const },
    { label: 'Live Matches', value: live.length, icon: <Radio size={20} />, color: 'red' as const },
    { label: 'Upcoming', value: upcoming.length, icon: <Calendar size={20} />, color: 'blue' as const },
    { label: 'Total Teams', value: teams.length, icon: <Users size={20} />, color: 'cyan' as const },
    { label: 'Total Players', value: players.length, icon: <User size={20} />, color: 'green' as const },
    { label: 'Active Overlays', value: live.length, icon: <Monitor size={20} />, color: 'cyan' as const },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="font-bebas text-4xl tracking-widest" style={{ color: 'var(--text-primary)' }}>COMMAND CENTER</h1>
        <p className="font-rajdhani text-sm mt-1" style={{ color: 'var(--text-muted)' }}>Real-time tournament management and live broadcast control</p>
      </motion.div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        {stats.map((s, i) => (
          <StatCard key={s.label} {...s} index={i} />
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Live Matches */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bebas text-xl tracking-wider flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
              <span className="live-dot" />
              LIVE NOW
            </h2>
            <Button variant="ghost" size="sm" onClick={() => navigate('/admin/live-scoring')}>View All</Button>
          </div>

          {live.length === 0 ? (
            <GlassCard className="p-8 text-center">
              <Radio size={32} className="mx-auto mb-3" style={{ color: 'var(--text-muted)' }} />
              <p className="font-rajdhani" style={{ color: 'var(--text-muted)' }}>No live matches right now</p>
              <Button variant="neon" size="sm" className="mt-4" onClick={() => navigate('/admin/live-scoring')}>
                Start a Match
              </Button>
            </GlassCard>
          ) : (
            <div className="space-y-3">
              {live.slice(0, 4).map((match) => {
                const sport = SPORT_CONFIGS[match.sport];
                return (
                  <motion.div
                    key={match.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="glass-card p-4"
                    style={{ border: `1px solid ${sport.glowColor}30`, boxShadow: `0 0 20px ${sport.glowColor}10` }}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <LiveBadge size="sm" />
                        <span className="text-xs font-rajdhani font-semibold tracking-wider uppercase" style={{ color: 'var(--text-muted)' }}>{sport.label}</span>
                      </div>
                      <Button variant="neon" size="sm" onClick={() => navigate(`/admin/live-scoring/${match.fixtureId}`)}>
                        <Play size={12} /> Control
                      </Button>
                    </div>
                    <div className="flex items-center justify-between mt-3">
                      <div className="text-center flex-1">
                        <p className="font-rajdhani font-bold text-base" style={{ color: 'var(--text-primary)' }}>{match.teamAName}</p>
                      </div>
                      <div className="text-center px-4">
                        <div className="flex items-center gap-3">
                          <span className="font-orbitron text-3xl font-bold" style={{ color: sport.glowColor }}>{match.teamAScore}</span>
                          <span className="font-rajdhani text-lg" style={{ color: 'var(--text-muted)' }}>-</span>
                          <span className="font-orbitron text-3xl font-bold" style={{ color: sport.glowColor }}>{match.teamBScore}</span>
                        </div>
                        <p className="text-xs font-rajdhani mt-1" style={{ color: 'var(--text-muted)' }}>SET {match.currentSet || 1}</p>
                      </div>
                      <div className="text-center flex-1">
                        <p className="font-rajdhani font-bold text-base" style={{ color: 'var(--text-primary)' }}>{match.teamBName}</p>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Panel */}
        <div className="space-y-4">
          {/* Upcoming fixtures */}
          <div>
            <h2 className="font-bebas text-xl tracking-wider mb-3" style={{ color: 'var(--text-primary)' }}>UPCOMING FIXTURES</h2>
            <div className="space-y-2">
              {upcoming.slice(0, 5).map((f) => {
                const sport = SPORT_CONFIGS[f.sport];
                return (
                  <GlassCard key={f.id} className="p-3" hover>
                    <div className="flex items-center gap-2 mb-1.5">
                      <span className="text-xs font-rajdhani font-bold tracking-wider" style={{ color: sport.accentColor }}>{sport.label}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <p className="font-rajdhani font-semibold text-sm truncate" style={{ color: 'var(--text-primary)' }}>{f.teamAName}</p>
                      <span className="text-xs font-rajdhani px-2" style={{ color: 'var(--text-muted)' }}>vs</span>
                      <p className="font-rajdhani font-semibold text-sm truncate text-right" style={{ color: 'var(--text-primary)' }}>{f.teamBName}</p>
                    </div>
                    <p className="text-xs font-rajdhani mt-1" style={{ color: 'var(--text-muted)' }}>{new Date(f.scheduledAt).toLocaleString()}</p>
                  </GlassCard>
                );
              })}
              {upcoming.length === 0 && (
                <GlassCard className="p-4 text-center">
                  <p className="font-rajdhani text-sm" style={{ color: 'var(--text-muted)' }}>No upcoming fixtures</p>
                </GlassCard>
              )}
            </div>
          </div>

          {/* Quick Actions */}
          <div>
            <h2 className="font-bebas text-xl tracking-wider mb-3" style={{ color: 'var(--text-primary)' }}>QUICK ACTIONS</h2>
            <div className="grid grid-cols-2 gap-2">
              {[
                { label: 'New Tournament', icon: Trophy, path: '/admin/tournaments' },
                { label: 'Add Team', icon: Users, path: '/admin/teams' },
                { label: 'Schedule', icon: Calendar, path: '/admin/fixtures' },
                { label: 'Go Live', icon: Radio, path: '/admin/live-scoring' },
              ].map((action) => (
                <GlassCard
                  key={action.label}
                  className="p-3 text-center cursor-pointer hover:border-[rgba(0,212,255,0.3)] transition-all"
                  hover
                  onClick={() => navigate(action.path)}
                >
                  <action.icon size={20} className="mx-auto mb-1.5" style={{ color: 'var(--accent-cyan)' }} />
                  <p className="text-xs font-rajdhani font-semibold" style={{ color: 'var(--text-secondary)' }}>{action.label}</p>
                </GlassCard>
              ))}
            </div>
          </div>

          {/* Stats */}
          <GlassCard className="p-4" neonColor="gold">
            <h3 className="font-bebas text-lg tracking-wider mb-3 flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
              <TrendingUp size={16} style={{ color: 'var(--accent-gold)' }} /> PLATFORM STATS
            </h3>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-sm font-rajdhani" style={{ color: 'var(--text-muted)' }}>Completed Matches</span>
                <span className="font-orbitron text-sm" style={{ color: 'var(--accent-gold)' }}>{completed.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm font-rajdhani" style={{ color: 'var(--text-muted)' }}>Active Tournaments</span>
                <span className="font-orbitron text-sm" style={{ color: 'var(--accent-gold)' }}>{tournaments.filter(t => t.status === 'active').length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm font-rajdhani" style={{ color: 'var(--text-muted)' }}>Total Fixtures</span>
                <span className="font-orbitron text-sm" style={{ color: 'var(--accent-gold)' }}>{fixtures.length}</span>
              </div>
            </div>
          </GlassCard>
        </div>
      </div>
    </div>
  );
}
