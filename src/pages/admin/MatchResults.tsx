import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FileText, CreditCard as Edit, Trophy, ChevronDown, ChevronUp } from 'lucide-react';
import GlassCard from '../../components/ui/GlassCard';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import InputField from '../../components/ui/InputField';
import {
  subscribeToCollection, updateDocument, getDocuments,
  matchResultsCol, teamsCol, tournamentsCol, playersCol,
} from '../../lib/firestore';
import type { MatchResult, Team, Tournament, Player, SportType } from '../../types';
import { SPORT_CONFIGS, DEFAULT_SPORT_SETTINGS, NO_PF_PA_SPORTS } from '../../types';
import { buildMatchResultStats } from '../../lib/leaderboard';

interface SetScore { a: number; b: number }

interface EditForm {
  teamASets: number;
  teamBSets: number;
  setScores: SetScore[];
}

export default function MatchResults() {
  const [matchResults, setMatchResults] = useState<MatchResult[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [selectedTournament, setSelectedTournament] = useState<string>('all');
  const [activeSport, setActiveSport] = useState<SportType | 'all'>('all');
  const [editItem, setEditItem] = useState<MatchResult | null>(null);
  const [form, setForm] = useState<EditForm>({ teamASets: 0, teamBSets: 0, setScores: [] });
  const [saving, setSaving] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    const u1 = subscribeToCollection<MatchResult>(matchResultsCol, [], setMatchResults);
    const u2 = subscribeToCollection<Team>(teamsCol, [], setTeams);
    const u3 = subscribeToCollection<Tournament>(tournamentsCol, [], setTournaments);
    return () => { u1(); u2(); u3(); };
  }, []);

  const filteredResults = matchResults
    .filter(r => selectedTournament === 'all' || r.tournamentId === selectedTournament)
    .filter(r => activeSport === 'all' || r.sportId === activeSport)
    .sort((a, b) => new Date(b.playedAt).getTime() - new Date(a.playedAt).getTime());

  const allSports = [...new Set(matchResults.map(r => r.sportId))] as SportType[];

  function openEdit(result: MatchResult) {
    setEditItem(result);
    setForm({
      teamASets: result.teamASets,
      teamBSets: result.teamBSets,
      setScores: result.setScores.map(s => ({ ...s })),
    });
  }

  function addSet() {
    setForm(f => ({ ...f, setScores: [...f.setScores, { a: 0, b: 0 }] }));
  }

  function removeSet(i: number) {
    setForm(f => ({ ...f, setScores: f.setScores.filter((_, idx) => idx !== i) }));
  }

  function updateSetScore(i: number, side: 'a' | 'b', val: number) {
    setForm(f => {
      const updated = [...f.setScores];
      updated[i] = { ...updated[i], [side]: val };
      return { ...f, setScores: updated };
    });
  }

  async function handleSave() {
    if (!editItem) return;
    setSaving(true);
    try {
      const tournament = tournaments.find(t => t.id === editItem.tournamentId) ?? null;
      const sport = editItem.sportId;
      const sportSettings = tournament?.sportSettings?.[sport] ?? DEFAULT_SPORT_SETTINGS[sport];
      const showPfPa = !NO_PF_PA_SPORTS.includes(sport);

      const derived = buildMatchResultStats(
        { setScores: form.setScores, teamASets: form.teamASets, teamBSets: form.teamBSets },
        sportSettings,
        showPfPa
      );

      // Determine old winner vs new winner to reverse player stat changes
      const oldWinner = editItem.winner;
      const newWinner = derived.winner;

      await updateDocument(matchResultsCol, editItem.id, {
        teamASets: form.teamASets,
        teamBSets: form.teamBSets,
        setScores: form.setScores,
        ...derived,
      });

      // Update player stats if winner changed
      if (oldWinner !== newWinner) {
        const allPlayers = await getDocuments<Player>(playersCol);

        const playerUpdates = [
          // Reverse old stats and apply new stats for team A players
          ...editItem.teamAPlayerIds.map(pid => {
            const p = allPlayers.find(x => x.id === pid);
            if (!p) return null;
            const stats = { ...p.stats };
            // Reverse old win/loss
            if (oldWinner === 'A') stats.wins = Math.max(0, (stats.wins ?? 0) - 1);
            else stats.losses = Math.max(0, (stats.losses ?? 0) - 1);
            // Apply new win/loss
            if (newWinner === 'A') stats.wins = (stats.wins ?? 0) + 1;
            else stats.losses = (stats.losses ?? 0) + 1;
            return updateDocument(playersCol, pid, { stats });
          }),
          // Reverse old stats and apply new stats for team B players
          ...editItem.teamBPlayerIds.map(pid => {
            const p = allPlayers.find(x => x.id === pid);
            if (!p) return null;
            const stats = { ...p.stats };
            // Reverse old win/loss
            if (oldWinner === 'B') stats.wins = Math.max(0, (stats.wins ?? 0) - 1);
            else stats.losses = Math.max(0, (stats.losses ?? 0) - 1);
            // Apply new win/loss
            if (newWinner === 'B') stats.wins = (stats.wins ?? 0) + 1;
            else stats.losses = (stats.losses ?? 0) + 1;
            return updateDocument(playersCol, pid, { stats });
          }),
        ].filter(Boolean);
        await Promise.all(playerUpdates);
      }

      setEditItem(null);
    } finally {
      setSaving(false);
    }
  }

  function getTeamLogo(teamId: string) {
    return teams.find(t => t.id === teamId)?.logo;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="font-bebas text-4xl tracking-widest" style={{ color: 'var(--text-primary)' }}>MATCH RESULTS</h1>
          <p className="font-rajdhani text-sm" style={{ color: 'var(--text-muted)' }}>View and edit completed match results</p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          {tournaments.length > 1 && (
            <select
              value={selectedTournament}
              onChange={e => setSelectedTournament(e.target.value)}
              className="px-3 py-2 rounded-xl text-sm font-rajdhani"
              style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.15)', color: 'var(--text-primary)' }}
            >
              <option value="all">All Tournaments</option>
              {tournaments.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          )}
        </div>
      </div>

      {/* Sport filter tabs */}
      {allSports.length > 0 && (
        <div className="flex gap-1.5 flex-wrap">
          <button
            onClick={() => setActiveSport('all')}
            className={`px-4 py-2 rounded-xl text-sm font-rajdhani font-semibold tracking-wider uppercase transition-all ${activeSport === 'all' ? 'bg-[rgba(0,212,255,0.15)] text-[#00d4ff] border border-[rgba(0,212,255,0.3)]' : 'text-white/40 hover:text-white'}`}
          >
            All Sports
          </button>
          {allSports.map(s => {
            const cfg = SPORT_CONFIGS[s];
            const isActive = activeSport === s;
            return (
              <button key={s} onClick={() => setActiveSport(s)}
                className="px-4 py-2 rounded-xl text-sm font-rajdhani font-semibold tracking-wider uppercase transition-all"
                style={{
                  background: isActive ? `${cfg.primaryColor}30` : 'transparent',
                  color: isActive ? cfg.accentColor : 'rgba(255,255,255,0.4)',
                  border: `1px solid ${isActive ? cfg.glowColor + '60' : 'transparent'}`,
                }}
              >
                {cfg.icon} {cfg.label}
              </button>
            );
          })}
        </div>
      )}

      {filteredResults.length === 0 ? (
        <GlassCard className="p-16 text-center">
          <FileText size={40} className="mx-auto mb-4" style={{ color: 'var(--text-muted)', opacity: 0.4 }} />
          <p className="font-rajdhani text-lg" style={{ color: 'var(--text-muted)' }}>No match results yet</p>
          <p className="font-rajdhani text-sm mt-1" style={{ color: 'var(--text-muted)', opacity: 0.6 }}>Results appear here when matches are completed via Live Scoring</p>
        </GlassCard>
      ) : (
        <div className="space-y-3">
          <AnimatePresence>
            {filteredResults.map((result, i) => {
              const cfg = SPORT_CONFIGS[result.sportId];
              const logoA = result.teamALogo || getTeamLogo(result.teamAId);
              const logoB = result.teamBLogo || getTeamLogo(result.teamBId);
              const isExpanded = expandedId === result.id;

              return (
                <motion.div key={result.id} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ delay: i * 0.02 }}>
                  <GlassCard className="overflow-hidden" style={{ border: `1px solid ${cfg.primaryColor}20` }}>
                    {/* Main row */}
                    <div className="p-4 flex items-center gap-4 flex-wrap">
                      <span className="text-[10px] font-rajdhani font-bold px-2 py-1 rounded shrink-0"
                        style={{ background: `${cfg.primaryColor}25`, color: cfg.accentColor }}>{cfg.label}</span>

                      {/* Team A */}
                      <div className="flex items-center gap-2 flex-1 min-w-0">
                        {logoA
                          ? <img src={logoA} alt="" className="w-8 h-8 rounded-lg object-cover shrink-0" />
                          : <div className="w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold shrink-0" style={{ background: `${cfg.primaryColor}20`, color: cfg.accentColor }}>{result.teamAName.charAt(0)}</div>
                        }
                        <span className={`font-bebas tracking-wider text-sm truncate ${result.winner === 'A' ? 'text-green-400' : 'text-white/70'}`}>{result.teamAName}</span>
                      </div>

                      {/* Score */}
                      <div className="text-center shrink-0 px-3">
                        {result.setScores.length > 0 ? (
                          <div className="font-orbitron text-sm font-bold text-white leading-snug">
                            {result.setScores.map((s, idx) => (
                              <span key={idx}>
                                {idx > 0 && <span className="text-white/25 text-xs mx-1">,</span>}
                                <span style={{ color: s.a > s.b ? '#4ade80' : s.a < s.b ? '#f87171' : 'white' }}>{s.a}</span>
                                <span className="text-white/30">–</span>
                                <span style={{ color: s.b > s.a ? '#4ade80' : s.b < s.a ? '#f87171' : 'white' }}>{s.b}</span>
                              </span>
                            ))}
                          </div>
                        ) : (
                          <div className="font-orbitron text-lg font-bold text-white">
                            {result.teamASets} <span className="text-white/30 text-sm">—</span> {result.teamBSets}
                          </div>
                        )}
                        <div className="text-[10px] font-rajdhani text-white/30">{result.setScores.length > 0 ? 'score' : 'sets'}</div>
                      </div>

                      {/* Team B */}
                      <div className="flex items-center gap-2 flex-1 min-w-0 justify-end">
                        <span className={`font-bebas tracking-wider text-sm truncate ${result.winner === 'B' ? 'text-green-400' : 'text-white/70'}`}>{result.teamBName}</span>
                        {logoB
                          ? <img src={logoB} alt="" className="w-8 h-8 rounded-lg object-cover shrink-0" />
                          : <div className="w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold shrink-0" style={{ background: `${cfg.primaryColor}20`, color: cfg.accentColor }}>{result.teamBName.charAt(0)}</div>
                        }
                      </div>

                      {/* Winner badge */}
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="flex items-center gap-1 text-xs font-rajdhani font-bold text-yellow-400">
                          <Trophy size={11} /> {result.winner === 'A' ? result.teamAName : result.teamBName}
                        </span>
                      </div>

                      {/* Date */}
                      <div className="text-right shrink-0">
                        <p className="text-white/30 text-xs font-rajdhani">
                          {new Date(result.playedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: '2-digit' })}
                        </p>
                        <p className="text-white/20 text-[10px] font-rajdhani">
                          {new Date(result.playedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </div>

                      {/* Actions */}
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          onClick={() => setExpandedId(isExpanded ? null : result.id)}
                          className="p-1.5 rounded-lg hover:bg-white/08 text-white/30 hover:text-white transition-all"
                          title="View details"
                        >
                          {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                        </button>
                        <button
                          onClick={() => openEdit(result)}
                          className="p-1.5 rounded-lg hover:bg-white/08 text-white/30 hover:text-[#00d4ff] transition-all"
                          title="Edit result"
                        >
                          <Edit size={14} />
                        </button>
                      </div>
                    </div>

                    {/* Expanded details */}
                    <AnimatePresence>
                      {isExpanded && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.2 }}
                          style={{ borderTop: '1px solid rgba(255,255,255,0.05)' }}
                        >
                          <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                            {/* Set scores */}
                            {result.setScores.length > 0 && (
                              <div>
                                <p className="text-white/40 text-xs font-rajdhani font-bold tracking-widest uppercase mb-2">Set Breakdown</p>
                                <div className="flex gap-2 flex-wrap">
                                  {result.setScores.map((s, idx) => (
                                    <span key={idx} className="text-xs font-orbitron px-2 py-1 rounded" style={{ background: 'rgba(255,255,255,0.06)', color: 'rgba(255,255,255,0.5)' }}>
                                      {idx + 1}: {s.a}–{s.b}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            )}

                            {/* Points breakdown */}
                            <div>
                              <p className="text-white/40 text-xs font-rajdhani font-bold tracking-widest uppercase mb-2">Points Breakdown</p>
                              <table className="w-full text-xs font-rajdhani">
                                <thead>
                                  <tr className="text-white/30">
                                    <th className="text-left pb-1">Team</th>
                                    <th className="text-center pb-1">PF</th>
                                    <th className="text-center pb-1">PA</th>
                                    <th className="text-center pb-1">Diff</th>
                                    <th className="text-center pb-1">Bonus</th>
                                    <th className="text-center pb-1">Match Pts</th>
                                    <th className="text-center pb-1">Total</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  <tr className="text-white/60">
                                    <td className="py-0.5 pr-2">{result.teamAName}</td>
                                    <td className="text-center">{result.teamAPointsFor}</td>
                                    <td className="text-center">{result.teamAPointsAgainst}</td>
                                    <td className="text-center" style={{ color: result.teamAPointsDiff >= 0 ? '#4ade80' : '#f87171' }}>{result.teamAPointsDiff >= 0 ? `+${result.teamAPointsDiff}` : result.teamAPointsDiff}</td>
                                    <td className="text-center text-yellow-400">{result.teamABonus}</td>
                                    <td className="text-center">{result.teamAMatchPoints}</td>
                                    <td className="text-center font-bold text-[#00d4ff]">{result.teamATotalPoints}</td>
                                  </tr>
                                  <tr className="text-white/60">
                                    <td className="py-0.5 pr-2">{result.teamBName}</td>
                                    <td className="text-center">{result.teamBPointsFor}</td>
                                    <td className="text-center">{result.teamBPointsAgainst}</td>
                                    <td className="text-center" style={{ color: result.teamBPointsDiff >= 0 ? '#4ade80' : '#f87171' }}>{result.teamBPointsDiff >= 0 ? `+${result.teamBPointsDiff}` : result.teamBPointsDiff}</td>
                                    <td className="text-center text-yellow-400">{result.teamBBonus}</td>
                                    <td className="text-center">{result.teamBMatchPoints}</td>
                                    <td className="text-center font-bold text-[#00d4ff]">{result.teamBTotalPoints}</td>
                                  </tr>
                                </tbody>
                              </table>
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </GlassCard>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}

      {/* Edit Modal */}
      <Modal isOpen={!!editItem} onClose={() => setEditItem(null)} title="Edit Match Result" size="md">
        {editItem && (
          <div className="space-y-5">
            {/* Match header */}
            <div className="flex items-center justify-center gap-4 py-2">
              <span className="font-bebas text-lg tracking-wider text-white">{editItem.teamAName}</span>
              <span className="font-orbitron text-white/30 text-sm">VS</span>
              <span className="font-bebas text-lg tracking-wider text-white">{editItem.teamBName}</span>
            </div>

            {/* Sets won */}
            <div className="grid grid-cols-2 gap-4">
              <InputField
                label={`${editItem.teamAName} — Sets Won`}
                type="number"
                value={String(form.teamASets)}
                onChange={e => setForm(f => ({ ...f, teamASets: parseInt(e.target.value) || 0 }))}
              />
              <InputField
                label={`${editItem.teamBName} — Sets Won`}
                type="number"
                value={String(form.teamBSets)}
                onChange={e => setForm(f => ({ ...f, teamBSets: parseInt(e.target.value) || 0 }))}
              />
            </div>

            {/* Set-by-set scores */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-white/60 text-xs font-rajdhani font-semibold tracking-widest uppercase">Set Scores</label>
                <button onClick={addSet} className="text-xs font-rajdhani font-bold text-[#00d4ff] hover:text-white transition-colors">+ Add Set</button>
              </div>
              <div className="space-y-2">
                {form.setScores.map((s, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <span className="text-white/30 text-xs font-orbitron w-8 shrink-0">S{i + 1}</span>
                    <input
                      type="number"
                      value={s.a}
                      onChange={e => updateSetScore(i, 'a', parseInt(e.target.value) || 0)}
                      className="flex-1 px-3 py-2 rounded-xl text-sm font-orbitron text-center"
                      style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', color: 'var(--text-primary)' }}
                      min={0}
                    />
                    <span className="text-white/20 font-orbitron text-sm">–</span>
                    <input
                      type="number"
                      value={s.b}
                      onChange={e => updateSetScore(i, 'b', parseInt(e.target.value) || 0)}
                      className="flex-1 px-3 py-2 rounded-xl text-sm font-orbitron text-center"
                      style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', color: 'var(--text-primary)' }}
                      min={0}
                    />
                    <button onClick={() => removeSet(i)} className="text-white/20 hover:text-red-400 transition-colors text-sm font-rajdhani">×</button>
                  </div>
                ))}
                {form.setScores.length === 0 && (
                  <p className="text-white/25 text-xs font-rajdhani text-center py-2">No sets — click "Add Set" to add scores</p>
                )}
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <Button variant="ghost" onClick={() => setEditItem(null)}>Cancel</Button>
              <Button variant="solid" loading={saving} onClick={handleSave}>Save Result</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
