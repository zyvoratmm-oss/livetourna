import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ClipboardList, Check, ChevronDown, AlertCircle, Users, CheckCircle2 } from 'lucide-react';
import GlassCard from '../../components/ui/GlassCard';
import Button from '../../components/ui/Button';
import {
  subscribeToCollection, addDocument, updateDocument,
  fixturesCol, teamsCol, playersCol, lineupsCol, tournamentsCol,
} from '../../lib/firestore';
import type { Fixture, Team, Player, Lineup, Tournament, SportType } from '../../types';
import { SPORT_CONFIGS, SPORT_CATEGORIES, DEFAULT_SPORT_SETTINGS } from '../../types';
import { useAuth } from '../../contexts/AuthContext';

// ─── Player Picker ────────────────────────────────────────────────────────────

interface PlayerPickerProps {
  pickerId: string;
  label: string;
  players: Player[];
  selected: string[];
  disabledIds: Set<string>;
  disabledReason: (id: string) => string;
  onChange: (ids: string[]) => void;
  maxPlayers: number;
  openPickerId: string | null;
  onToggle: (id: string) => void;
}

function PlayerPicker({
  pickerId, label, players, selected, disabledIds, disabledReason, onChange,
  maxPlayers, openPickerId, onToggle,
}: PlayerPickerProps) {
  const open = openPickerId === pickerId;
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [dropdownPos, setDropdownPos] = useState<{ top: number; left: number; width: number } | null>(null);

  function toggle(id: string) {
    if (disabledIds.has(id)) return;
    if (selected.includes(id)) {
      onChange(selected.filter(s => s !== id));
    } else {
      if (selected.length >= maxPlayers) return;
      onChange([...selected, id]);
    }
  }

  useEffect(() => {
    if (open && buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect();
      setDropdownPos({
        top: rect.bottom + window.scrollY + 4,
        left: rect.left + window.scrollX,
        width: rect.width,
      });
    }
  }, [open]);

  const selectedPlayers = players.filter(p => selected.includes(p.id));
  const isFull = selected.length >= maxPlayers;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <label className="text-[10px] font-rajdhani font-bold tracking-widest uppercase" style={{ color: 'var(--text-muted)' }}>
          {label}
        </label>
        <span className={`text-[10px] font-rajdhani font-bold ${isFull ? 'text-green-400' : 'text-white/30'}`}>
          {selected.length}/{maxPlayers}
        </span>
      </div>

      {/* Selected chips */}
      {selectedPlayers.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {selectedPlayers.map(p => (
            <span
              key={p.id}
              onClick={() => toggle(p.id)}
              className="flex items-center gap-1 text-[11px] font-rajdhani font-semibold px-2 py-0.5 rounded-lg cursor-pointer transition-all hover:opacity-80"
              style={{ background: 'rgba(0,212,255,0.15)', color: '#00d4ff', border: '1px solid rgba(0,212,255,0.3)' }}
            >
              #{p.jerseyNumber} {p.name}
              <span className="opacity-60">×</span>
            </span>
          ))}
        </div>
      )}

      {/* Trigger button */}
      <div className="relative">
        <button
          ref={buttonRef}
          type="button"
          data-picker-trigger
          onClick={() => onToggle(pickerId)}
          className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs font-rajdhani transition-all"
          style={{
            background: 'rgba(255,255,255,0.04)',
            border: `1px solid ${isFull ? 'rgba(34,197,94,0.3)' : 'rgba(255,255,255,0.1)'}`,
            color: 'var(--text-secondary)',
          }}
        >
          <span>{isFull ? 'Selection complete' : players.length === 0 ? 'No players in team' : 'Pick player...'}</span>
          <ChevronDown size={12} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
        </button>
      </div>

      {/* Portal dropdown — renders outside card stacking context */}
      {open && !isFull && dropdownPos && createPortal(
        <AnimatePresence>
          <motion.div
            key={pickerId}
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.12 }}
            style={{
              position: 'absolute',
              top: dropdownPos.top,
              left: dropdownPos.left,
              width: dropdownPos.width,
              zIndex: 9999,
              borderRadius: '0.75rem',
              overflow: 'hidden',
              background: 'var(--bg-card)',
              border: '1px solid rgba(255,255,255,0.12)',
              boxShadow: '0 8px 32px rgba(0,0,0,0.6)',
            }}
            data-picker-dropdown
          >
            <div className="max-h-44 overflow-y-auto">
              {players.length === 0 ? (
                <div className="p-3 text-center text-xs font-rajdhani" style={{ color: 'var(--text-muted)' }}>No players in this team</div>
              ) : (
                players.map(p => {
                  const isSelected = selected.includes(p.id);
                  const isDisabled = disabledIds.has(p.id);
                  const reason = isDisabled ? disabledReason(p.id) : '';
                  return (
                    <div
                      key={p.id}
                      onClick={() => { if (!isDisabled) toggle(p.id); }}
                      className="flex items-center justify-between px-3 py-2 transition-all"
                      style={{
                        cursor: isDisabled ? 'not-allowed' : 'pointer',
                        background: isSelected ? 'rgba(0,212,255,0.08)' : 'transparent',
                        opacity: isDisabled ? 0.4 : 1,
                        borderBottom: '1px solid rgba(255,255,255,0.04)',
                      }}
                      onMouseEnter={e => { if (!isDisabled) (e.currentTarget as HTMLDivElement).style.background = 'rgba(255,255,255,0.04)'; }}
                      onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.background = isSelected ? 'rgba(0,212,255,0.08)' : 'transparent'; }}
                    >
                      <div className="flex items-center gap-2">
                        {p.photo ? (
                          <img src={p.photo} alt="" className="w-6 h-6 rounded-full object-cover shrink-0" />
                        ) : (
                          <span className="w-6 h-6 rounded flex items-center justify-center text-[10px] font-orbitron font-bold shrink-0"
                            style={{ background: 'rgba(255,255,255,0.06)', color: 'var(--text-muted)' }}>
                            {p.jerseyNumber}
                          </span>
                        )}
                        <div>
                          <p className="text-xs font-rajdhani font-semibold" style={{ color: 'var(--text-primary)' }}>{p.name}</p>
                          {reason && <p className="text-[10px] font-rajdhani" style={{ color: 'rgba(239,68,68,0.7)' }}>{reason}</p>}
                        </div>
                      </div>
                      {isSelected && <Check size={12} style={{ color: '#00d4ff' }} />}
                    </div>
                  );
                })
              )}
            </div>
          </motion.div>
        </AnimatePresence>,
        document.body
      )}
    </div>
  );
}

// ─── Sport Row ────────────────────────────────────────────────────────────────

interface SportRowProps {
  fixture: Fixture;
  teamA: Team;
  teamB: Team;
  playersA: Player[];
  playersB: Player[];
  selectedA: string[];
  selectedB: string[];
  disabledA: Set<string>;
  disabledB: Set<string>;
  disabledReasonA: (id: string) => string;
  disabledReasonB: (id: string) => string;
  onChangeA: (ids: string[]) => void;
  onChangeB: (ids: string[]) => void;
  existingLineup: Lineup | null;
  maxPlayers: number;
  openPickerId: string | null;
  onTogglePicker: (id: string) => void;
}

function SportRow({
  fixture, teamA, teamB, playersA, playersB, selectedA, selectedB,
  disabledA, disabledB, disabledReasonA, disabledReasonB, onChangeA, onChangeB,
  existingLineup, maxPlayers, openPickerId, onTogglePicker,
}: SportRowProps) {
  const cfg = SPORT_CONFIGS[fixture.sport];
  const catLabel = fixture.category
    ? SPORT_CATEGORIES[fixture.sport]?.find(c => c.value === fixture.category)?.label
    : null;
  const isComplete = selectedA.length === maxPlayers && selectedB.length === maxPlayers;

  const pickerIdA = `${fixture.id}-a`;
  const pickerIdB = `${fixture.id}-b`;

  return (
    <GlassCard className="p-4" style={{ border: `1px solid ${isComplete ? 'rgba(34,197,94,0.2)' : cfg.primaryColor + '20'}` }}>
      {/* Sport header */}
      <div className="flex items-center gap-2 mb-3">
        <span className="text-[10px] font-rajdhani font-bold px-2 py-1 rounded shrink-0"
          style={{ background: `${cfg.primaryColor}25`, color: cfg.accentColor }}>
          {cfg.icon} {cfg.label}
        </span>
        {catLabel && (
          <span className="text-[10px] font-rajdhani font-semibold px-2 py-0.5 rounded"
            style={{ background: 'rgba(255,255,255,0.06)', color: 'rgba(255,255,255,0.5)' }}>
            {catLabel}
          </span>
        )}
        <span className="text-[10px] font-rajdhani text-white/30 ml-1">{maxPlayers === 1 ? 'Singles' : 'Doubles'}</span>
        <div className="ml-auto flex items-center gap-1.5">
          {existingLineup && (
            <span className="text-[10px] font-rajdhani text-white/30">saved</span>
          )}
          {isComplete
            ? <CheckCircle2 size={14} className="text-green-400" />
            : <div className="w-3.5 h-3.5 rounded-full border border-white/20" />
          }
        </div>
      </div>

      {/* Two-column pickers */}
      <div className="grid grid-cols-2 gap-3">
        <PlayerPicker
          pickerId={pickerIdA}
          label={teamA.name}
          players={playersA}
          selected={selectedA}
          disabledIds={disabledA}
          disabledReason={disabledReasonA}
          onChange={onChangeA}
          maxPlayers={maxPlayers}
          openPickerId={openPickerId}
          onToggle={onTogglePicker}
        />
        <PlayerPicker
          pickerId={pickerIdB}
          label={teamB.name}
          players={playersB}
          selected={selectedB}
          disabledIds={disabledB}
          disabledReason={disabledReasonB}
          onChange={onChangeB}
          maxPlayers={maxPlayers}
          openPickerId={openPickerId}
          onToggle={onTogglePicker}
        />
      </div>
    </GlassCard>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function Lineups() {
  const { currentUser } = useAuth();

  const [fixtures, setFixtures] = useState<Fixture[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [players, setPlayers] = useState<Player[]>([]);
  const [lineups, setLineups] = useState<Lineup[]>([]);
  const [tournaments, setTournaments] = useState<Tournament[]>([]);

  const [selectedTournamentId, setSelectedTournamentId] = useState('');
  const [selectedTeamAId, setSelectedTeamAId] = useState('');
  const [selectedTeamBId, setSelectedTeamBId] = useState('');

  // Single open picker state — only one dropdown open at a time
  const [openPickerId, setOpenPickerId] = useState<string | null>(null);

  // Map: fixtureId -> { a: string[], b: string[] }
  const [selections, setSelections] = useState<Record<string, { a: string[]; b: string[] }>>({});
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  // Close dropdown on outside click
  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      const target = e.target as HTMLElement;
      if (!target.closest('[data-picker-dropdown]') && !target.closest('button[data-picker-trigger]')) {
        setOpenPickerId(null);
      }
    }
    if (openPickerId) {
      document.addEventListener('mousedown', handleOutside);
      return () => document.removeEventListener('mousedown', handleOutside);
    }
  }, [openPickerId]);

  const handleTogglePicker = useCallback((id: string) => {
    setOpenPickerId(prev => prev === id ? null : id);
  }, []);

  useEffect(() => {
    const u1 = subscribeToCollection<Fixture>(fixturesCol, [], setFixtures);
    const u2 = subscribeToCollection<Team>(teamsCol, [], setTeams);
    const u3 = subscribeToCollection<Player>(playersCol, [], setPlayers);
    const u4 = subscribeToCollection<Lineup>(lineupsCol, [], setLineups);
    const u5 = subscribeToCollection<Tournament>(tournamentsCol, [], setTournaments);
    return () => { u1(); u2(); u3(); u4(); u5(); };
  }, []);

  const selectedTournament = useMemo(
    () => tournaments.find(t => t.id === selectedTournamentId) ?? null,
    [tournaments, selectedTournamentId]
  );

  // Teams for selected tournament
  const tournamentTeams = useMemo(
    () => selectedTournamentId ? teams.filter(t => t.tournamentId === selectedTournamentId) : [],
    [teams, selectedTournamentId]
  );

  // Fixtures between the two selected teams (both upcoming and live)
  const matchFixtures = useMemo(() => {
    if (!selectedTeamAId || !selectedTeamBId) return [];
    return fixtures.filter(f =>
      (f.status === 'upcoming' || f.status === 'live') &&
      ((f.teamAId === selectedTeamAId && f.teamBId === selectedTeamBId) ||
       (f.teamAId === selectedTeamBId && f.teamBId === selectedTeamAId))
    ).sort((a, b) => {
      const aKey = `${a.sport}-${a.category || ''}`;
      const bKey = `${b.sport}-${b.category || ''}`;
      return aKey.localeCompare(bKey);
    });
  }, [fixtures, selectedTeamAId, selectedTeamBId]);

  const teamA = teams.find(t => t.id === selectedTeamAId) ?? null;
  const teamB = teams.find(t => t.id === selectedTeamBId) ?? null;

  const playersA = useMemo(() => players.filter(p => p.teamId === selectedTeamAId), [players, selectedTeamAId]);
  const playersB = useMemo(() => players.filter(p => p.teamId === selectedTeamBId), [players, selectedTeamBId]);

  // Stable key to detect fixture list changes
  const fixtureKey = matchFixtures.map(f => f.id).join(',');

  // Pre-fill from existing lineups when team pair changes
  useEffect(() => {
    if (!matchFixtures.length) { setSelections({}); setSaved(false); return; }
    const initial: Record<string, { a: string[]; b: string[] }> = {};
    matchFixtures.forEach(f => {
      const existing = lineups.find(l => l.fixtureId === f.id);
      if (existing) {
        const aIds = existing.teamAId === selectedTeamAId ? existing.teamAPlayerIds : existing.teamBPlayerIds;
        const bIds = existing.teamBId === selectedTeamBId ? existing.teamBPlayerIds : existing.teamAPlayerIds;
        initial[f.id] = { a: aIds, b: bIds };
      } else {
        initial[f.id] = { a: [], b: [] };
      }
    });
    setSelections(initial);
    setSaved(false);
  }, [fixtureKey, lineups.length]); // eslint-disable-line react-hooks/exhaustive-deps

  // Build disabled sets per fixture per team side
  function buildDisabledSets(fixtureId: string, side: 'a' | 'b'): { disabled: Set<string>; reason: (id: string) => string } {
    const usedElsewhere = new Set<string>();
    const reasonMap: Record<string, string> = {};
    const currentSelected = selections[fixtureId]?.[side] ?? [];

    matchFixtures.forEach(f => {
      if (f.id === fixtureId) return;
      const sel = selections[f.id]?.[side] ?? [];
      if (sel.length === 0) return;
      const sportCfg = SPORT_CONFIGS[f.sport];
      const catLabel = f.category ? SPORT_CATEGORIES[f.sport]?.find(c => c.value === f.category)?.label : null;
      const label = catLabel ? `${sportCfg.label} (${catLabel})` : sportCfg.label;
      sel.forEach(id => {
        if (!currentSelected.includes(id)) {
          usedElsewhere.add(id);
          reasonMap[id] = `Assigned to ${label}`;
        }
      });
    });

    return { disabled: usedElsewhere, reason: (id: string) => reasonMap[id] || '' };
  }

  function getMaxPlayers(fixture: Fixture): number {
    const fromTournament = selectedTournament?.sportSettings?.[fixture.sport]?.playersPerSide;
    if (fromTournament != null) return fromTournament;
    return DEFAULT_SPORT_SETTINGS[fixture.sport].playersPerSide;
  }

  function updateSelection(fixtureId: string, side: 'a' | 'b', ids: string[]) {
    setSelections(prev => ({
      ...prev,
      [fixtureId]: { ...(prev[fixtureId] ?? { a: [], b: [] }), [side]: ids },
    }));
    setSaved(false);
  }

  const completedCount = matchFixtures.filter(f => {
    const max = getMaxPlayers(f);
    const sel = selections[f.id];
    return sel && sel.a.length === max && sel.b.length === max;
  }).length;

  const allComplete = completedCount === matchFixtures.length && matchFixtures.length > 0;

  async function handleSubmit() {
    if (!teamA || !teamB || !currentUser) return;
    setSaving(true);
    try {
      for (const fixture of matchFixtures) {
        const sel = selections[fixture.id];
        if (!sel || (sel.a.length === 0 && sel.b.length === 0)) continue;

        const isTeamASlot = fixture.teamAId === selectedTeamAId;
        const fixtureTeamAPlayerIds = isTeamASlot ? sel.a : sel.b;
        const fixtureTeamBPlayerIds = isTeamASlot ? sel.b : sel.a;

        const existing = lineups.find(l => l.fixtureId === fixture.id);
        const payload = {
          fixtureId: fixture.id,
          tournamentId: fixture.tournamentId,
          sport: fixture.sport as SportType,
          category: fixture.category,
          teamAId: fixture.teamAId,
          teamBId: fixture.teamBId,
          teamAPlayerIds: fixtureTeamAPlayerIds,
          teamBPlayerIds: fixtureTeamBPlayerIds,
          submittedBy: currentUser.uid,
          submittedAt: new Date().toISOString(),
        };

        if (existing) {
          await updateDocument(lineupsCol, existing.id, payload);
        } else {
          await addDocument(lineupsCol, payload);
        }
        await updateDocument(fixturesCol, fixture.id, { lineupSubmitted: true });
      }
      setSaved(true);
    } finally {
      setSaving(false);
    }
  }

  function handleTournamentChange(tid: string) {
    setSelectedTournamentId(tid);
    setSelectedTeamAId('');
    setSelectedTeamBId('');
    setSelections({});
    setSaved(false);
  }

  function handleTeamAChange(tid: string) {
    setSelectedTeamAId(tid);
    if (tid === selectedTeamBId) setSelectedTeamBId('');
    setSelections({});
    setSaved(false);
  }

  function handleTeamBChange(tid: string) {
    setSelectedTeamBId(tid);
    if (tid === selectedTeamAId) setSelectedTeamAId('');
    setSelections({});
    setSaved(false);
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="font-bebas text-4xl tracking-widest" style={{ color: 'var(--text-primary)' }}>LINEUPS</h1>
          <p className="font-rajdhani text-sm" style={{ color: 'var(--text-muted)' }}>Assign players for each sport across a team matchup</p>
        </div>
      </div>

      {/* Tournament + Team selection */}
      <GlassCard className="p-4 space-y-4">
        <p className="text-xs font-rajdhani font-bold tracking-widest uppercase" style={{ color: 'var(--text-muted)' }}>
          Select Tournament and Teams
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-[10px] font-rajdhani font-bold tracking-widest uppercase mb-1.5" style={{ color: 'var(--text-muted)' }}>Tournament</label>
            <select
              value={selectedTournamentId}
              onChange={e => handleTournamentChange(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl text-sm font-rajdhani"
              style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.12)', color: 'var(--text-primary)' }}
            >
              <option value="">Choose tournament...</option>
              {tournaments.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-[10px] font-rajdhani font-bold tracking-widest uppercase mb-1.5" style={{ color: 'var(--text-muted)' }}>Team A</label>
            <select
              value={selectedTeamAId}
              onChange={e => handleTeamAChange(e.target.value)}
              disabled={!selectedTournamentId}
              className="w-full px-3 py-2.5 rounded-xl text-sm font-rajdhani disabled:opacity-40"
              style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.12)', color: 'var(--text-primary)' }}
            >
              <option value="">Choose Team A...</option>
              {tournamentTeams.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-[10px] font-rajdhani font-bold tracking-widest uppercase mb-1.5" style={{ color: 'var(--text-muted)' }}>Team B</label>
            <select
              value={selectedTeamBId}
              onChange={e => handleTeamBChange(e.target.value)}
              disabled={!selectedTournamentId}
              className="w-full px-3 py-2.5 rounded-xl text-sm font-rajdhani disabled:opacity-40"
              style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.12)', color: 'var(--text-primary)' }}
            >
              <option value="">Choose Team B...</option>
              {tournamentTeams.filter(t => t.id !== selectedTeamAId).map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </div>
        </div>
      </GlassCard>

      {/* No teams selected */}
      {(!selectedTeamAId || !selectedTeamBId) && (
        <GlassCard className="p-16 text-center">
          <ClipboardList size={48} className="mx-auto mb-4" style={{ color: 'var(--text-muted)', opacity: 0.3 }} />
          <p className="font-rajdhani text-lg" style={{ color: 'var(--text-muted)' }}>Select a tournament and two teams to assign lineups</p>
        </GlassCard>
      )}

      {/* Teams selected but no fixtures */}
      {selectedTeamAId && selectedTeamBId && matchFixtures.length === 0 && (
        <GlassCard className="p-16 text-center">
          <AlertCircle size={40} className="mx-auto mb-4" style={{ color: 'var(--text-muted)', opacity: 0.4 }} />
          <p className="font-rajdhani text-lg" style={{ color: 'var(--text-muted)' }}>
            No upcoming fixtures found between {teamA?.name} and {teamB?.name}
          </p>
          <p className="font-rajdhani text-sm mt-1" style={{ color: 'var(--text-muted)', opacity: 0.6 }}>
            Schedule fixtures first before assigning lineups
          </p>
        </GlassCard>
      )}

      {/* Team matchup header + sport rows */}
      {teamA && teamB && matchFixtures.length > 0 && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
          {/* Matchup banner */}
          <GlassCard className="p-4">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  {teamA.logo
                    ? <img src={teamA.logo} alt="" className="w-10 h-10 rounded-xl object-cover" />
                    : <div className="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm" style={{ background: `${teamA.jerseyColor}25`, color: teamA.jerseyColor }}>{teamA.name.charAt(0)}</div>
                  }
                  <span className="font-bebas text-2xl tracking-wider" style={{ color: 'var(--text-primary)' }}>{teamA.name}</span>
                </div>
                <span className="font-orbitron text-sm" style={{ color: 'var(--text-muted)' }}>VS</span>
                <div className="flex items-center gap-2">
                  <span className="font-bebas text-2xl tracking-wider" style={{ color: 'var(--text-primary)' }}>{teamB.name}</span>
                  {teamB.logo
                    ? <img src={teamB.logo} alt="" className="w-10 h-10 rounded-xl object-cover" />
                    : <div className="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm" style={{ background: `${teamB.jerseyColor}25`, color: teamB.jerseyColor }}>{teamB.name.charAt(0)}</div>
                  }
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="text-right">
                  <p className="font-orbitron text-lg font-bold" style={{ color: allComplete ? '#22c55e' : 'var(--text-muted)' }}>
                    {completedCount} / {matchFixtures.length}
                  </p>
                  <p className="text-[10px] font-rajdhani" style={{ color: 'var(--text-muted)' }}>sports assigned</p>
                </div>
                <div className="flex flex-col gap-1">
                  {playersA.length > 0 && (
                    <span className="text-[10px] font-rajdhani px-2 py-0.5 rounded" style={{ background: 'rgba(255,255,255,0.06)', color: 'rgba(255,255,255,0.5)' }}>
                      <Users size={10} className="inline mr-1" />{teamA.name}: {playersA.length}
                    </span>
                  )}
                  {playersB.length > 0 && (
                    <span className="text-[10px] font-rajdhani px-2 py-0.5 rounded" style={{ background: 'rgba(255,255,255,0.06)', color: 'rgba(255,255,255,0.5)' }}>
                      <Users size={10} className="inline mr-1" />{teamB.name}: {playersB.length}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </GlassCard>

          {/* Sport rows */}
          <div className="space-y-3">
            <AnimatePresence>
              {matchFixtures.map((fixture, i) => {
                const existingLineup = lineups.find(l => l.fixtureId === fixture.id) ?? null;
                const maxPlayers = getMaxPlayers(fixture);
                const sel = selections[fixture.id] ?? { a: [], b: [] };
                const { disabled: disabledA, reason: reasonA } = buildDisabledSets(fixture.id, 'a');
                const { disabled: disabledB, reason: reasonB } = buildDisabledSets(fixture.id, 'b');

                return (
                  <motion.div key={fixture.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
                    <SportRow
                      fixture={fixture}
                      teamA={teamA}
                      teamB={teamB}
                      playersA={playersA}
                      playersB={playersB}
                      selectedA={sel.a}
                      selectedB={sel.b}
                      disabledA={disabledA}
                      disabledB={disabledB}
                      disabledReasonA={reasonA}
                      disabledReasonB={reasonB}
                      onChangeA={ids => updateSelection(fixture.id, 'a', ids)}
                      onChangeB={ids => updateSelection(fixture.id, 'b', ids)}
                      existingLineup={existingLineup}
                      maxPlayers={maxPlayers}
                      openPickerId={openPickerId}
                      onTogglePicker={handleTogglePicker}
                    />
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>

          {/* Submit bar */}
          <div className="flex items-center justify-between gap-4 flex-wrap py-2">
            {!allComplete && (
              <div className="flex items-center gap-1.5 text-xs font-rajdhani" style={{ color: 'rgba(255,200,0,0.7)' }}>
                <AlertCircle size={13} />
                {matchFixtures.length - completedCount} sport{matchFixtures.length - completedCount !== 1 ? 's' : ''} still need player assignment
              </div>
            )}
            {allComplete && !saved && (
              <p className="text-xs font-rajdhani" style={{ color: 'var(--text-muted)' }}>
                All {matchFixtures.length} sports assigned — ready to save
              </p>
            )}
            <div className="flex items-center gap-3 ml-auto">
              {saved && (
                <span className="flex items-center gap-1.5 text-sm font-rajdhani font-bold" style={{ color: '#22c55e' }}>
                  <Check size={14} /> Lineups saved!
                </span>
              )}
              <Button
                variant="solid"
                loading={saving}
                onClick={handleSubmit}
                disabled={completedCount === 0}
              >
                {lineups.some(l => matchFixtures.map(f => f.id).includes(l.fixtureId)) ? 'Update Lineups' : 'Save Lineups'}
              </Button>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
}
