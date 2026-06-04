import { useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Trophy, Star, TrendingUp, TrendingDown, Users, Zap, Target } from 'lucide-react';
import CachedImage from './CachedImage';
import type { Player, Team, MatchResult, Lineup, SportType } from '../../types';
import { SPORT_CONFIGS, SPORT_CATEGORIES } from '../../types';

interface PlayerStatsModalProps {
  player: Player;
  team: Team;
  allPlayers: Player[];
  allTeams: Team[];
  matchResults: MatchResult[];
  lineups: Lineup[];
  onClose: () => void;
}

interface MatchEntry {
  result: MatchResult;
  side: 'A' | 'B';
  won: boolean;
  partnerIds: string[];
  opponentIds: string[];
  pointsContributed: number;
}

export default function PlayerStatsModal({
  player, team, allPlayers, allTeams, matchResults, lineups, onClose,
}: PlayerStatsModalProps) {

  const matchEntries = useMemo<MatchEntry[]>(() => {
    const entries: MatchEntry[] = [];

    matchResults.forEach(r => {
      const inA = r.teamAPlayerIds?.includes(player.id);
      const inB = r.teamBPlayerIds?.includes(player.id);
      if (!inA && !inB) return;

      const side: 'A' | 'B' = inA ? 'A' : 'B';
      const won = r.winner === side;

      const myTeamPlayerIds = side === 'A' ? r.teamAPlayerIds : r.teamBPlayerIds;
      const partnerIds = (myTeamPlayerIds ?? []).filter(id => id !== player.id);
      const opponentIds = side === 'A' ? (r.teamBPlayerIds ?? []) : (r.teamAPlayerIds ?? []);

      const totalPoints = side === 'A' ? r.teamATotalPoints : r.teamBTotalPoints;
      const teamSize = (myTeamPlayerIds ?? []).length || 1;
      const pointsContributed = Math.round(totalPoints / teamSize);

      entries.push({ result: r, side, won, partnerIds, opponentIds, pointsContributed });
    });

    return entries.sort((a, b) => new Date(b.result.playedAt).getTime() - new Date(a.result.playedAt).getTime());
  }, [player.id, matchResults]);

  const wins = matchEntries.filter(e => e.won).length;
  const losses = matchEntries.filter(e => !e.won).length;
  const played = matchEntries.length;
  const winPct = played > 0 ? Math.round((wins / played) * 100) : 0;
  const totalPointsContributed = matchEntries.reduce((s, e) => s + e.pointsContributed, 0);

  // Per-sport breakdown
  const sportBreakdown = useMemo(() => {
    const map = new Map<string, { sport: SportType; category?: string; played: number; wins: number; points: number }>();
    matchEntries.forEach(e => {
      const key = `${e.result.sportId}|${e.result.category ?? ''}`;
      const existing = map.get(key);
      if (existing) {
        existing.played++;
        if (e.won) existing.wins++;
        existing.points += e.pointsContributed;
      } else {
        map.set(key, { sport: e.result.sportId, category: e.result.category, played: 1, wins: e.won ? 1 : 0, points: e.pointsContributed });
      }
    });
    return [...map.values()];
  }, [matchEntries]);

  function getPlayerName(id: string) {
    return allPlayers.find(p => p.id === id)?.name ?? 'Unknown';
  }
  function getPlayerPhoto(id: string) {
    return allPlayers.find(p => p.id === id)?.photo;
  }
  function getTeamName(id: string) {
    return allTeams.find(t => t.id === id)?.name ?? 'Unknown';
  }
  function getTeamColor(id: string) {
    return allTeams.find(t => t.id === id)?.jerseyColor ?? '#00d4ff';
  }

  const ringDash = 2 * Math.PI * 28;
  const ringOffset = ringDash - (ringDash * winPct) / 100;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-end md:items-center justify-center p-0 md:p-4"
        style={{ background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(8px)' }}
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, y: 60, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 40, scale: 0.97 }}
          transition={{ type: 'spring', damping: 28, stiffness: 280 }}
          className="w-full md:max-w-2xl max-h-[92vh] md:max-h-[88vh] flex flex-col overflow-hidden"
          style={{
            background: 'var(--bg-card)',
            border: '1px solid var(--border-color)',
            borderRadius: '24px 24px 0 0',
            boxShadow: '0 -8px 60px rgba(0,0,0,0.5)',
          }}
          onClick={e => e.stopPropagation()}
        >
          {/* ── Header hero ── */}
          <div className="relative overflow-hidden shrink-0" style={{
            background: `linear-gradient(135deg, ${team.jerseyColor}30, ${team.jerseyColor}10)`,
            borderBottom: '1px solid var(--border-color)',
          }}>
            {/* subtle glow blob */}
            <div className="absolute -top-10 -right-10 w-40 h-40 rounded-full opacity-20 pointer-events-none"
              style={{ background: team.jerseyColor, filter: 'blur(40px)' }} />

            <div className="relative z-10 flex items-start gap-4 p-5">
              {/* Avatar */}
              <div className="shrink-0">
                {player.photo ? (
                  <CachedImage src={player.photo} alt={player.name}
                    className="w-20 h-20 object-cover"
                    wrapperClassName="w-20 h-20 rounded-2xl overflow-hidden border-2"
                    wrapperStyle={{ borderColor: team.jerseyColor + '60' }} />
                ) : (
                  <div className="w-20 h-20 rounded-2xl flex items-center justify-center font-bebas text-4xl"
                    style={{ background: `${team.jerseyColor}25`, color: team.jerseyColor, border: `2px solid ${team.jerseyColor}40` }}>
                    {player.name.charAt(0)}
                  </div>
                )}
                {player.jerseyNumber && (
                  <div className="mt-1 text-center">
                    <span className="text-xs font-orbitron font-bold px-2 py-0.5 rounded-lg"
                      style={{ background: `${team.jerseyColor}30`, color: team.jerseyColor }}>
                      #{player.jerseyNumber}
                    </span>
                  </div>
                )}
              </div>

              {/* Name + info */}
              <div className="flex-1 min-w-0 pt-1">
                <h2 className="font-bebas text-3xl tracking-wider leading-none" style={{ color: 'var(--text-primary)' }}>
                  {player.name}
                </h2>
                <p className="font-rajdhani font-semibold text-sm mt-0.5" style={{ color: team.jerseyColor }}>
                  {team.name}
                </p>
                {player.role && (
                  <p className="font-rajdhani text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>{player.role}</p>
                )}
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {sportBreakdown.map(s => {
                    const cfg = SPORT_CONFIGS[s.sport];
                    const catLabel = s.category ? SPORT_CATEGORIES[s.sport]?.find(c => c.value === s.category)?.label : null;
                    return (
                      <span key={`${s.sport}${s.category}`} className="text-[9px] font-rajdhani font-bold px-1.5 py-0.5 rounded"
                        style={{ background: `${cfg.primaryColor}30`, color: cfg.accentColor, border: `1px solid ${cfg.glowColor}40` }}>
                        {cfg.label}{catLabel ? ` · ${catLabel}` : ''}
                      </span>
                    );
                  })}
                </div>
              </div>

              {/* Win % ring */}
              <div className="shrink-0 flex flex-col items-center gap-1">
                <svg width="72" height="72" viewBox="0 0 72 72">
                  <circle cx="36" cy="36" r="28" fill="none" stroke="var(--border-color)" strokeWidth="5" />
                  <motion.circle
                    cx="36" cy="36" r="28" fill="none"
                    stroke={winPct >= 60 ? '#22c55e' : winPct >= 40 ? '#f59e0b' : '#ef4444'}
                    strokeWidth="5"
                    strokeLinecap="round"
                    strokeDasharray={ringDash}
                    initial={{ strokeDashoffset: ringDash }}
                    animate={{ strokeDashoffset: ringOffset }}
                    transition={{ duration: 1.2, ease: 'easeOut', delay: 0.2 }}
                    transform="rotate(-90 36 36)"
                  />
                  <text x="36" y="38" textAnchor="middle" dominantBaseline="middle"
                    style={{ fontSize: 14, fontFamily: 'Orbitron', fontWeight: 700, fill: 'var(--text-primary)' }}>
                    {winPct}%
                  </text>
                </svg>
                <span className="text-[9px] font-rajdhani font-bold tracking-widest uppercase" style={{ color: 'var(--text-muted)' }}>Win Rate</span>
              </div>

              {/* Close */}
              <button onClick={onClose}
                className="absolute top-4 right-4 w-8 h-8 rounded-full flex items-center justify-center transition-all"
                style={{ background: 'var(--bg-hover)', color: 'var(--text-muted)' }}
                onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.color = 'var(--text-primary)'; }}
                onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.color = 'var(--text-muted)'; }}>
                <X size={14} />
              </button>
            </div>
          </div>

          {/* ── Scrollable body ── */}
          <div className="flex-1 overflow-y-auto">
            {/* Quick stats row */}
            <div className="grid grid-cols-4 divide-x" style={{ borderBottom: '1px solid var(--border-color)', divideColor: 'var(--border-color)' }}>
              {[
                { icon: <Target size={14} />, label: 'Played', value: played, color: 'var(--accent-cyan)' },
                { icon: <TrendingUp size={14} />, label: 'Wins', value: wins, color: '#22c55e' },
                { icon: <TrendingDown size={14} />, label: 'Losses', value: losses, color: '#ef4444' },
                { icon: <Zap size={14} />, label: 'Pts', value: totalPointsContributed, color: '#f59e0b' },
              ].map((stat, i) => (
                <motion.div key={stat.label}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 + i * 0.05 }}
                  className="flex flex-col items-center py-4 gap-0.5"
                  style={{ borderRight: '1px solid var(--border-color)' }}>
                  <span style={{ color: stat.color }}>{stat.icon}</span>
                  <span className="font-orbitron text-xl font-black" style={{ color: stat.color }}>{stat.value}</span>
                  <span className="text-[9px] font-rajdhani font-bold tracking-widest uppercase" style={{ color: 'var(--text-muted)' }}>{stat.label}</span>
                </motion.div>
              ))}
            </div>

            <div className="p-4 space-y-5">
              {/* Sport breakdown */}
              {sportBreakdown.length > 0 && (
                <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
                  <h3 className="font-bebas text-base tracking-wider mb-3 flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
                    <Trophy size={14} className="text-yellow-500" /> SPORT BREAKDOWN
                  </h3>
                  <div className="space-y-2">
                    {sportBreakdown.map((s, i) => {
                      const cfg = SPORT_CONFIGS[s.sport];
                      const catLabel = s.category ? SPORT_CATEGORIES[s.sport]?.find(c => c.value === s.category)?.label : null;
                      const wr = s.played > 0 ? Math.round((s.wins / s.played) * 100) : 0;
                      return (
                        <motion.div key={`${s.sport}${s.category}`}
                          initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.25 + i * 0.06 }}
                          className="flex items-center gap-3 p-3 rounded-xl"
                          style={{ background: `${cfg.primaryColor}12`, border: `1px solid ${cfg.glowColor}25` }}>
                          <span className="text-lg">{cfg.icon}</span>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="font-rajdhani font-bold text-sm" style={{ color: cfg.accentColor }}>{cfg.label}</span>
                              {catLabel && <span className="text-[10px] font-rajdhani" style={{ color: 'var(--text-muted)' }}>· {catLabel}</span>}
                            </div>
                            {/* Win bar */}
                            <div className="flex items-center gap-2 mt-1.5">
                              <div className="flex-1 h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--bg-hover)' }}>
                                <motion.div className="h-full rounded-full"
                                  style={{ background: cfg.glowColor }}
                                  initial={{ width: 0 }}
                                  animate={{ width: `${wr}%` }}
                                  transition={{ duration: 0.8, ease: 'easeOut', delay: 0.3 + i * 0.06 }} />
                              </div>
                              <span className="text-[10px] font-orbitron font-bold shrink-0" style={{ color: cfg.accentColor }}>{wr}%</span>
                            </div>
                          </div>
                          <div className="text-right shrink-0 space-y-0.5">
                            <p className="text-xs font-orbitron font-bold" style={{ color: 'var(--text-primary)' }}>{s.wins}W {s.played - s.wins}L</p>
                            <p className="text-[10px] font-rajdhani" style={{ color: 'var(--text-muted)' }}>{s.points} pts</p>
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                </motion.div>
              )}

              {/* Match history */}
              {matchEntries.length > 0 ? (
                <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
                  <h3 className="font-bebas text-base tracking-wider mb-3 flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
                    <Star size={14} className="text-yellow-500" /> MATCH HISTORY
                  </h3>
                  <div className="space-y-2">
                    {matchEntries.map((e, i) => {
                      const r = e.result;
                      const cfg = SPORT_CONFIGS[r.sportId];
                      const catLabel = r.category ? SPORT_CATEGORIES[r.sportId]?.find(c => c.value === r.category)?.label : null;
                      const myTeamName = e.side === 'A' ? r.teamAName : r.teamBName;
                      const oppTeamName = e.side === 'A' ? r.teamBName : r.teamAName;
                      const myTeamColor = getTeamColor(e.side === 'A' ? r.teamAId : r.teamBId);
                      const mySets = e.side === 'A' ? r.teamASets : r.teamBSets;
                      const oppSets = e.side === 'A' ? r.teamBSets : r.teamASets;
                      const myPts = e.side === 'A' ? r.teamATotalPoints : r.teamBTotalPoints;

                      return (
                        <motion.div key={r.id}
                          initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 + i * 0.04 }}
                          className="rounded-xl overflow-hidden"
                          style={{ border: `1px solid ${e.won ? 'rgba(34,197,94,0.2)' : 'rgba(239,68,68,0.15)'}` }}>
                          {/* Result ribbon */}
                          <div className="flex items-center justify-between px-3 py-1.5"
                            style={{ background: e.won ? 'rgba(34,197,94,0.08)' : 'rgba(239,68,68,0.06)' }}>
                            <div className="flex items-center gap-2">
                              <span className={`text-[10px] font-rajdhani font-black tracking-widest px-2 py-0.5 rounded ${e.won ? 'text-green-400 bg-green-900/30' : 'text-red-400 bg-red-900/30'}`}>
                                {e.won ? 'WIN' : 'LOSS'}
                              </span>
                              <span className="text-[10px] font-rajdhani font-bold px-1.5 py-0.5 rounded"
                                style={{ background: `${cfg.primaryColor}25`, color: cfg.accentColor }}>
                                {cfg.icon} {cfg.label}{catLabel ? ` · ${catLabel}` : ''}
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-[10px] font-orbitron font-bold" style={{ color: '#f59e0b' }}>+{e.pointsContributed} pts</span>
                              <span className="text-[10px] font-rajdhani" style={{ color: 'var(--text-muted)' }}>
                                {new Date(r.playedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                              </span>
                            </div>
                          </div>

                          <div className="px-3 py-2.5">
                            {/* Score summary */}
                            <div className="flex items-center justify-between mb-2">
                              <div className="flex items-center gap-1.5">
                                <span className="font-rajdhani font-bold text-sm" style={{ color: myTeamColor }}>{myTeamName}</span>
                              </div>
                              <div className="flex items-center gap-2">
                                <span className={`font-orbitron text-base font-black ${e.won ? 'text-green-400' : 'text-red-400'}`}>{mySets}</span>
                                <span className="font-orbitron text-xs" style={{ color: 'var(--text-muted)' }}>–</span>
                                <span className="font-orbitron text-base font-black" style={{ color: 'var(--text-muted)' }}>{oppSets}</span>
                              </div>
                              <div className="flex items-center gap-1.5">
                                <span className="font-rajdhani font-bold text-sm text-right" style={{ color: 'var(--text-secondary)' }}>{oppTeamName}</span>
                              </div>
                            </div>

                            {/* Set scores */}
                            {r.setScores && r.setScores.length > 0 && (
                              <div className="flex gap-1.5 mb-2">
                                {r.setScores.map((ss, si) => {
                                  const aScore = e.side === 'A' ? ss.a : ss.b;
                                  const bScore = e.side === 'A' ? ss.b : ss.a;
                                  const wonSet = aScore > bScore;
                                  return (
                                    <span key={si} className="text-[10px] font-orbitron px-1.5 py-0.5 rounded"
                                      style={{
                                        background: wonSet ? 'rgba(34,197,94,0.12)' : 'rgba(239,68,68,0.1)',
                                        color: wonSet ? '#4ade80' : '#f87171',
                                        border: `1px solid ${wonSet ? 'rgba(34,197,94,0.25)' : 'rgba(239,68,68,0.2)'}`,
                                      }}>
                                      {aScore}-{bScore}
                                    </span>
                                  );
                                })}
                              </div>
                            )}

                            {/* Partner + Opponent row */}
                            <div className="flex flex-wrap gap-x-4 gap-y-1.5">
                              {e.partnerIds.length > 0 && (
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <Users size={10} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
                                  <span className="text-[10px] font-rajdhani" style={{ color: 'var(--text-muted)' }}>Partner:</span>
                                  <div className="flex items-center gap-1">
                                    {e.partnerIds.map(pid => (
                                      <div key={pid} className="flex items-center gap-1">
                                        {getPlayerPhoto(pid) ? (
                                          <CachedImage src={getPlayerPhoto(pid)!} alt="" className="w-4 h-4 object-cover" wrapperClassName="w-4 h-4 rounded-full overflow-hidden" />
                                        ) : (
                                          <div className="w-4 h-4 rounded-full flex items-center justify-center text-[8px] font-bold"
                                            style={{ background: 'var(--bg-hover)', color: 'var(--text-muted)' }}>
                                            {getPlayerName(pid).charAt(0)}
                                          </div>
                                        )}
                                        <span className="text-[10px] font-rajdhani font-semibold" style={{ color: 'var(--accent-cyan)' }}>
                                          {getPlayerName(pid)}
                                        </span>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}
                              {e.opponentIds.length > 0 && (
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <span className="text-[10px] font-rajdhani" style={{ color: 'var(--text-muted)' }}>vs</span>
                                  <div className="flex items-center gap-1">
                                    {e.opponentIds.slice(0, 2).map(pid => (
                                      <div key={pid} className="flex items-center gap-1">
                                        {getPlayerPhoto(pid) ? (
                                          <CachedImage src={getPlayerPhoto(pid)!} alt="" className="w-4 h-4 object-cover" wrapperClassName="w-4 h-4 rounded-full overflow-hidden" />
                                        ) : (
                                          <div className="w-4 h-4 rounded-full flex items-center justify-center text-[8px] font-bold"
                                            style={{ background: 'var(--bg-hover)', color: 'var(--text-muted)' }}>
                                            {getPlayerName(pid).charAt(0)}
                                          </div>
                                        )}
                                        <span className="text-[10px] font-rajdhani font-semibold" style={{ color: 'var(--text-secondary)' }}>
                                          {getPlayerName(pid)}
                                        </span>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}
                              <div className="flex items-center gap-1 ml-auto">
                                <span className="text-[10px] font-rajdhani" style={{ color: 'var(--text-muted)' }}>Match pts:</span>
                                <span className="text-[10px] font-orbitron font-bold" style={{ color: 'var(--accent-cyan)' }}>{myPts}</span>
                              </div>
                            </div>
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                </motion.div>
              ) : (
                <div className="text-center py-10">
                  <Trophy size={36} className="mx-auto mb-3" style={{ color: 'var(--text-muted)', opacity: 0.3 }} />
                  <p className="font-rajdhani text-sm" style={{ color: 'var(--text-muted)' }}>No match history yet</p>
                </div>
              )}
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
