import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Radio, Play, Square, ExternalLink, ChevronRight, Clock, MapPin, Trophy, Coins, ClipboardList, AlertCircle } from 'lucide-react';
import GlassCard from '../../components/ui/GlassCard';
import Button from '../../components/ui/Button';
import LiveBadge from '../../components/ui/LiveBadge';
import {
  subscribeToCollection, subscribeToDocument,
  addDocument, updateDocument, getDocuments, getDocument, setDocument,
  fixturesCol, liveScoresCol, matchResultsCol, tournamentsCol, playersCol, lineupsCol,
  sportOverlaysCol,
} from '../../lib/firestore';
import type { Fixture, LiveScore, SportType, Tournament, Player, Lineup, SportOverlay } from '../../types';
import { SPORT_CONFIGS, DEFAULT_SPORT_SETTINGS, NO_PF_PA_SPORTS, sportOverlayDocId } from '../../types';
import { buildMatchResultStats } from '../../lib/leaderboard';
import { useAuth } from '../../contexts/AuthContext';
import VolleyballController from '../../components/scoring/VolleyballController';
import BadmintonController from '../../components/scoring/BadmintonController';
import TennisController from '../../components/scoring/TennisController';
import SquashController from '../../components/scoring/SquashController';
import SnookerController from '../../components/scoring/SnookerController';
import SwimmingController from '../../components/scoring/SwimmingController';

// Sports that require a toss before play
const TOSS_SPORTS: SportType[] = ['volleyball', 'throwball', 'badminton', 'table_tennis', 'tennis', 'squash', 'pickleball'];

// Choice label per sport
function getChoiceLabels(sport: SportType): [string, string] {
  if (sport === 'tennis') return ['Serve', 'Receive'];
  if (sport === 'squash') return ['Serve', 'Choose End'];
  return ['Serve', 'Side (Receive)'];
}

function renderController(liveScore: LiveScore, fixture: Fixture) {
  const props = { liveScore, fixtureId: fixture.id };
  const sport = fixture.sport;
  if (sport === 'volleyball' || sport === 'throwball') return <VolleyballController {...props} />;
  if (sport === 'badminton' || sport === 'pickleball' || sport === 'table_tennis') return <BadmintonController {...props} />;
  if (sport === 'tennis') return <TennisController {...props} />;
  if (sport === 'squash') return <SquashController {...props} />;
  if (sport === 'snooker') return <SnookerController {...props} />;
  if (sport === 'swimming') return <SwimmingController {...props} />;
  return null;
}

// ─── Player Roster Strip ─────────────────────────────────────────────────────

function PlayerRoster({ playerIds, allPlayers, accentColor }: {
  playerIds: string[];
  allPlayers: Player[];
  accentColor: string;
}) {
  const roster = playerIds.map(id => allPlayers.find(p => p.id === id)).filter(Boolean) as Player[];
  if (!roster.length) return null;
  return (
    <div className="flex flex-wrap gap-2 justify-center mt-2">
      {roster.map(p => (
        <div key={p.id} className="flex items-center gap-1.5 px-2 py-1 rounded-lg"
          style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)' }}>
          {p.photo ? (
            <img src={p.photo} alt="" className="w-5 h-5 rounded-full object-cover shrink-0" />
          ) : (
            <span className="w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-orbitron font-bold shrink-0"
              style={{ background: `${accentColor}20`, color: accentColor }}>
              {p.jerseyNumber}
            </span>
          )}
          <span className="text-[11px] font-rajdhani font-semibold" style={{ color: 'var(--text-secondary)' }}>{p.name}</span>
        </div>
      ))}
    </div>
  );
}

// ─── Toss Setup Screen ────────────────────────────────────────────────────────

interface TossSetupProps {
  fixture: Fixture;
  liveScore: LiveScore;
  cfg: ReturnType<typeof Object.values<(typeof SPORT_CONFIGS)[SportType]>>[number];
}

function TossSetupScreen({ fixture, liveScore, cfg }: TossSetupProps) {
  const [step, setStep] = useState<'winner' | 'choice'>('winner');
  const [tossWinner, setTossWinner] = useState<'A' | 'B' | null>(null);
  const [saving, setSaving] = useState(false);
  const [choiceLabels] = useState(() => getChoiceLabels(fixture.sport));

  async function selectWinner(team: 'A' | 'B') {
    setTossWinner(team);
    setStep('choice');
  }

  async function selectChoice(choice: 'serve' | 'side') {
    if (!tossWinner) return;
    setSaving(true);
    // If winner chose serve → they serve first. If side → other team serves.
    const firstServingTeam: 'A' | 'B' = choice === 'serve' ? tossWinner : (tossWinner === 'A' ? 'B' : 'A');
    const extra = liveScore.extraData || {};
    await updateDocument(liveScoresCol, liveScore.id, {
      servingTeam: firstServingTeam,
      extraData: {
        ...extra,
        tossWonBy: tossWinner,
        tossChoice: choice,
        firstServingTeam,
      },
      updatedAt: new Date().toISOString(),
    });
    setSaving(false);
  }

  const winnerName = tossWinner === 'A' ? liveScore.teamAName : tossWinner === 'B' ? liveScore.teamBName : '';

  return (
    <GlassCard className="p-8" style={{ border: `1px solid ${cfg.glowColor}40` }}>
      <div className="flex items-center justify-center gap-2 mb-6">
        <Coins size={20} style={{ color: cfg.accentColor }} />
        <h2 className="font-bebas text-2xl tracking-widest" style={{ color: 'var(--text-primary)' }}>TOSS</h2>
      </div>

      {step === 'winner' && (
        <div className="space-y-4">
          <p className="font-rajdhani text-center text-sm mb-6" style={{ color: 'var(--text-muted)' }}>Who won the toss?</p>
          <div className="grid grid-cols-2 gap-4">
            {(['A', 'B'] as const).map((team) => {
              const name = team === 'A' ? liveScore.teamAName : liveScore.teamBName;
              const logo = team === 'A' ? fixture.teamALogo : fixture.teamBLogo;
              return (
                <motion.button
                  key={team}
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => selectWinner(team)}
                  className="p-6 rounded-2xl font-bebas text-xl tracking-wider text-center transition-all"
                  style={{
                    background: `${cfg.primaryColor}20`,
                    border: `2px solid ${cfg.glowColor}40`,
                    color: 'var(--text-primary)',
                  }}
                >
                  {logo && <img src={logo} alt="" className="w-12 h-12 rounded-xl mx-auto mb-3 object-cover" />}
                  {name}
                </motion.button>
              );
            })}
          </div>
        </div>
      )}

      {step === 'choice' && (
        <div className="space-y-4">
          <div className="text-center mb-6">
            <p className="font-rajdhani text-sm" style={{ color: 'var(--text-muted)' }}>
              <span className="font-bold" style={{ color: cfg.accentColor }}>{winnerName}</span> won the toss. What do they choose?
            </p>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => selectChoice('serve')}
              disabled={saving}
              className="p-6 rounded-2xl font-bebas text-xl tracking-wider text-center transition-all disabled:opacity-50"
              style={{
                background: `${cfg.primaryColor}25`,
                border: `2px solid ${cfg.glowColor}50`,
                color: cfg.accentColor,
              }}
            >
              <div className="text-3xl mb-2">🏸</div>
              {choiceLabels[0]}
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => selectChoice('side')}
              disabled={saving}
              className="p-6 rounded-2xl font-bebas text-xl tracking-wider text-center transition-all disabled:opacity-50"
              style={{
                background: 'rgba(255,255,255,0.05)',
                border: '2px solid rgba(255,255,255,0.15)',
                color: 'var(--text-secondary)',
              }}
            >
              <div className="text-3xl mb-2">↔️</div>
              {choiceLabels[1]}
            </motion.button>
          </div>
          <div className="flex justify-center mt-2">
            <button
              onClick={() => setStep('winner')}
              className="font-rajdhani text-xs transition-colors"
              style={{ color: 'var(--text-muted)' }}
            >
              ← Back
            </button>
          </div>
        </div>
      )}
    </GlassCard>
  );
}

// ─── Controller Screen ────────────────────────────────────────────────────────

interface ControllerScreenProps {
  fixture: Fixture;
  liveScore: LiveScore;
  onBack: () => void;
  onEnd: () => void;
  isScorer: boolean;
  lineup: Lineup | null;
  allPlayers: Player[];
}

function ControllerScreen({ fixture, liveScore, onBack, onEnd, isScorer, lineup, allPlayers }: ControllerScreenProps) {
  const cfg = SPORT_CONFIGS[fixture.sport];
  const extra = (liveScore.extraData || {}) as {
    tossWonBy?: 'A' | 'B';
    tossChoice?: 'serve' | 'side';
    firstServingTeam?: 'A' | 'B';
  };
  const needsToss = TOSS_SPORTS.includes(fixture.sport) && !extra.tossWonBy;
  const tossWinnerName = extra.tossWonBy === 'A' ? liveScore.teamAName : extra.tossWonBy === 'B' ? liveScore.teamBName : '';
  const [choiceLabels] = useState(() => getChoiceLabels(fixture.sport));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <button onClick={onBack} className="transition-colors font-rajdhani text-sm" style={{ color: 'var(--text-muted)' }}>
            ← Back
          </button>
          <LiveBadge size="md" />
          <h1 className="font-bebas text-2xl tracking-widest" style={{ color: 'var(--text-primary)' }}>{cfg.label} CONTROLLER</h1>
        </div>
        <div className="flex items-center gap-3">
          <Button
            variant="neon"
            size="sm"
            icon={<ExternalLink size={14} />}
            onClick={() => window.open(`/overlay/${fixture.tournamentId}/${fixture.matchId}`, '_blank', 'width=1920,height=1080')}
          >
            OBS Overlay
          </Button>
          <Button variant="danger" size="sm" icon={<Square size={14} />} onClick={onEnd}>
            End Match
          </Button>
        </div>
      </div>

      {/* Score summary card */}
      <GlassCard className="p-6" style={{ border: `1px solid ${cfg.glowColor}40`, boxShadow: `0 0 30px ${cfg.glowColor}15` }}>
        <div className="flex items-center justify-center gap-8 flex-wrap">
          <div className="text-center">
            {fixture.teamALogo && (
              <img src={fixture.teamALogo} alt="" className="w-14 h-14 rounded-xl mx-auto mb-2 object-cover"
                style={{ border: `2px solid ${cfg.glowColor}40` }} />
            )}
            <p className="font-bebas text-2xl tracking-wider" style={{ color: 'var(--text-primary)' }}>{liveScore.teamAName}</p>
            {liveScore.servingTeam === 'A' && (
              <span className="text-xs font-rajdhani font-bold tracking-wider mt-1 block" style={{ color: cfg.accentColor }}>● SERVING</span>
            )}
            {lineup && (
              <PlayerRoster
                playerIds={lineup.teamAId === fixture.teamAId ? lineup.teamAPlayerIds : lineup.teamBPlayerIds}
                allPlayers={allPlayers}
                accentColor={cfg.accentColor}
              />
            )}
          </div>
          <div className="text-center">
            <div className="flex items-center gap-4">
              <motion.span
                key={`a-${liveScore.teamAScore}`}
                animate={{ scale: [1, 1.3, 1] }}
                transition={{ duration: 0.3 }}
                className="font-orbitron text-6xl font-bold"
                style={{ color: cfg.glowColor, textShadow: `0 0 30px ${cfg.glowColor}60` }}
              >
                {liveScore.teamAScore}
              </motion.span>
              <span className="font-orbitron text-3xl" style={{ color: 'var(--text-muted)' }}>:</span>
              <motion.span
                key={`b-${liveScore.teamBScore}`}
                animate={{ scale: [1, 1.3, 1] }}
                transition={{ duration: 0.3 }}
                className="font-orbitron text-6xl font-bold"
                style={{ color: cfg.glowColor, textShadow: `0 0 30px ${cfg.glowColor}60` }}
              >
                {liveScore.teamBScore}
              </motion.span>
            </div>
            <p className="font-rajdhani text-sm mt-2 tracking-wider" style={{ color: 'var(--text-muted)' }}>
              SET {liveScore.currentSet} &nbsp;·&nbsp; {liveScore.teamASets} – {liveScore.teamBSets} SETS
            </p>
            {/* Toss info strip */}
            {extra.tossWonBy && (
              <p className="font-rajdhani text-xs mt-1 tracking-wide" style={{ color: 'var(--text-muted)', opacity: 0.7 }}>
                <Coins size={10} className="inline mr-1" />
                Toss: <span style={{ color: cfg.accentColor }}>{tossWinnerName}</span> won · chose {extra.tossChoice === 'serve' ? choiceLabels[0] : choiceLabels[1]}
              </p>
            )}
          </div>
          <div className="text-center">
            {fixture.teamBLogo && (
              <img src={fixture.teamBLogo} alt="" className="w-14 h-14 rounded-xl mx-auto mb-2 object-cover"
                style={{ border: `2px solid ${cfg.glowColor}40` }} />
            )}
            <p className="font-bebas text-2xl tracking-wider" style={{ color: 'var(--text-primary)' }}>{liveScore.teamBName}</p>
            {liveScore.servingTeam === 'B' && (
              <span className="text-xs font-rajdhani font-bold tracking-wider mt-1 block" style={{ color: cfg.accentColor }}>SERVING ●</span>
            )}
            {lineup && (
              <PlayerRoster
                playerIds={lineup.teamBId === fixture.teamBId ? lineup.teamBPlayerIds : lineup.teamAPlayerIds}
                allPlayers={allPlayers}
                accentColor={cfg.accentColor}
              />
            )}
          </div>
        </div>
      </GlassCard>

      {/* Toss setup if not done yet, otherwise show sport controller */}
      {needsToss ? (
        <TossSetupScreen fixture={fixture} liveScore={liveScore} cfg={cfg} />
      ) : (
        renderController(liveScore, fixture)
      )}
    </div>
  );
}

// ─── Match Card ───────────────────────────────────────────────────────────────

interface MatchCardProps {
  fixture: Fixture;
  onSelect: (f: Fixture) => void;
  onGoLive?: (f: Fixture) => void;
  startingId: string | null;
  isScorer: boolean;
  onSetLineup?: (f: Fixture) => void;
}

function MatchCard({ fixture: f, onSelect, onGoLive, startingId, isScorer, onSetLineup }: MatchCardProps) {
  const cfg = SPORT_CONFIGS[f.sport];
  const isLive = f.status === 'live';

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} whileHover={{ scale: 1.005 }}>
      <GlassCard
        className="p-4"
        hover
        style={{ border: `1px solid ${isLive ? cfg.glowColor + '45' : cfg.primaryColor + '20'}`, cursor: 'pointer' }}
        onClick={() => onSelect(f)}
      >
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 shrink-0">
            {isLive ? <LiveBadge size="sm" /> : null}
            <span className="text-xs font-rajdhani font-bold px-2 py-1 rounded"
              style={{ background: `${cfg.primaryColor}30`, color: cfg.accentColor }}>
              {cfg.label}
            </span>
          </div>

          <div className="flex items-center gap-3 flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-1 justify-end min-w-0">
              {f.teamALogo && <img src={f.teamALogo} alt="" className="w-7 h-7 rounded-lg object-cover shrink-0" />}
              <span className="font-bebas text-lg tracking-wider truncate" style={{ color: 'var(--text-primary)' }}>{f.teamAName}</span>
            </div>
            <span className="text-white/25 font-orbitron text-xs shrink-0">VS</span>
            <div className="flex items-center gap-2 flex-1 min-w-0">
              <span className="font-bebas text-lg tracking-wider truncate" style={{ color: 'var(--text-primary)' }}>{f.teamBName}</span>
              {f.teamBLogo && <img src={f.teamBLogo} alt="" className="w-7 h-7 rounded-lg object-cover shrink-0" />}
            </div>
          </div>

          <div className="hidden md:flex items-center gap-2 text-white/30 text-xs font-rajdhani shrink-0">
            {f.scheduledAt && (
              <>
                <Clock size={11} />
                <span>{new Date(f.scheduledAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
              </>
            )}
            {f.venue && <><MapPin size={11} className="ml-1" /><span className="max-w-[80px] truncate">{f.venue}</span></>}
          </div>

          <div className="shrink-0 flex items-center gap-2" onClick={e => e.stopPropagation()}>
            {isLive ? (
              <Button variant="neon" size="sm" icon={<Radio size={12} />} onClick={() => onSelect(f)}>Control</Button>
            ) : !isScorer && onGoLive ? (
              <>
                {!f.lineupSubmitted && onSetLineup && (
                  <Button variant="ghost" size="sm" icon={<ClipboardList size={12} />} onClick={() => onSetLineup(f)}>
                    Set Lineup
                  </Button>
                )}
                {f.status === 'rescheduled' && (
                  <span className="text-[10px] font-rajdhani font-bold px-2 py-0.5 rounded border border-amber-500/30 text-amber-400 bg-amber-950/30">
                    RESCHEDULED
                  </span>
                )}
                <Button
                  variant={f.lineupSubmitted ? 'success' : 'ghost'}
                  size="sm"
                  icon={<Play size={12} />}
                  loading={startingId === f.id}
                  disabled={!f.lineupSubmitted}
                  onClick={() => f.lineupSubmitted && onGoLive(f)}
                >
                  Go Live
                </Button>
              </>
            ) : (
              <ChevronRight size={16} className="text-white/30" />
            )}
          </div>
        </div>
      </GlassCard>
    </motion.div>
  );
}

// ─── Sport Section ────────────────────────────────────────────────────────────

function SportSection({ sport, fixtures, onSelect, onGoLive, startingId, isScorer, onSetLineup }: {
  sport: SportType;
  fixtures: Fixture[];
  onSelect: (f: Fixture) => void;
  onGoLive?: (f: Fixture) => void;
  startingId: string | null;
  isScorer: boolean;
  onSetLineup?: (f: Fixture) => void;
}) {
  const cfg = SPORT_CONFIGS[sport];
  const live = fixtures.filter(f => f.status === 'live');
  const upcoming = fixtures.filter(f => f.status === 'upcoming' || f.status === 'rescheduled');
  const all = [...live, ...upcoming];
  if (!all.length) return null;

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-3 mb-1">
        <div className="w-2 h-2 rounded-full shrink-0"
          style={{ background: cfg.glowColor, boxShadow: `0 0 6px ${cfg.glowColor}` }} />
        <h3 className="font-bebas text-base tracking-widest" style={{ color: cfg.accentColor }}>{cfg.label}</h3>
        {live.length > 0 && <LiveBadge size="sm" />}
        <div className="flex-1 h-px" style={{ background: `linear-gradient(90deg, ${cfg.glowColor}30, transparent)` }} />
        <span className="text-white/25 font-rajdhani text-xs">{all.length} match{all.length !== 1 ? 'es' : ''}</span>
      </div>
      <div className="space-y-2">
        {all.map(f => (
          <MatchCard key={f.id} fixture={f} onSelect={onSelect} onGoLive={onGoLive}
            startingId={startingId} isScorer={isScorer} onSetLineup={onSetLineup} />
        ))}
      </div>
    </div>
  );
}

// ─── Completed Fixture Result Card ────────────────────────────────────────────

function CompletedCard({ fixture: f, scores }: { fixture: Fixture; scores: LiveScore[] }) {
  const cfg = SPORT_CONFIGS[f.sport];
  const score = scores.find(s => s.fixtureId === f.id);
  const extra = (score?.extraData || {}) as { tossWonBy?: 'A' | 'B'; tossChoice?: 'serve' | 'side'; firstServingTeam?: 'A' | 'B' };
  const tossWinnerName = extra.tossWonBy === 'A' ? f.teamAName : extra.tossWonBy === 'B' ? f.teamBName : null;
  const [choiceLabels] = useState(() => getChoiceLabels(f.sport));

  const winner = score
    ? (score.teamASets > score.teamBSets ? f.teamAName : score.teamBSets > score.teamASets ? f.teamBName : null)
    : null;

  return (
    <GlassCard className="p-4" style={{ border: `1px solid ${cfg.primaryColor}15`, opacity: 0.85 }}>
      <div className="flex items-center gap-3 flex-wrap">
        <span className="text-[10px] font-rajdhani font-bold px-2 py-0.5 rounded shrink-0"
          style={{ background: `${cfg.primaryColor}20`, color: cfg.accentColor }}>{cfg.label}</span>

        <div className="flex items-center gap-2 flex-1 min-w-0">
          <span className="font-bebas tracking-wider text-sm" style={{ color: 'var(--text-primary)' }}>{f.teamAName}</span>
          {score && (
            <span className="font-orbitron text-sm font-bold" style={{ color: score.teamASets > score.teamBSets ? '#4ade80' : 'var(--text-muted)' }}>
              {score.teamASets}
            </span>
          )}
          <span className="text-white/20 font-orbitron text-xs">-</span>
          {score && (
            <span className="font-orbitron text-sm font-bold" style={{ color: score.teamBSets > score.teamASets ? '#4ade80' : 'var(--text-muted)' }}>
              {score.teamBSets}
            </span>
          )}
          <span className="font-bebas tracking-wider text-sm" style={{ color: 'var(--text-primary)' }}>{f.teamBName}</span>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {winner && (
            <span className="flex items-center gap-1 text-xs font-rajdhani font-bold" style={{ color: '#facc15' }}>
              <Trophy size={11} /> {winner}
            </span>
          )}
          {tossWinnerName && (
            <span className="text-[10px] font-rajdhani" style={{ color: 'var(--text-muted)' }}>
              Toss: {tossWinnerName} · {extra.tossChoice === 'serve' ? choiceLabels[0] : choiceLabels[1]}
            </span>
          )}
          <span className="text-green-500/60 text-xs font-rajdhani">COMPLETED</span>
        </div>
      </div>

      {/* Set breakdown */}
      {score && score.setScores.length > 0 && (
        <div className="flex gap-3 mt-2 pt-2 flex-wrap" style={{ borderTop: '1px solid rgba(255,255,255,0.05)' }}>
          {score.setScores.map((s, i) => (
            <span key={i} className="text-[10px] font-orbitron" style={{ color: 'var(--text-muted)' }}>
              {i + 1}: {s.a}-{s.b}
            </span>
          ))}
        </div>
      )}
    </GlassCard>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function LiveScoring() {
  const { fixtureId } = useParams();
  const navigate = useNavigate();
  const { role, assignedSport } = useAuth();
  const isScorer = role === 'scorer';
  // sport-specific scorer: can only see and score their assigned sport
  const isSportScorer = isScorer && !!assignedSport;

  const [fixtures, setFixtures] = useState<Fixture[]>([]);
  const [lineups, setLineups] = useState<Lineup[]>([]);
  const [players, setPlayers] = useState<Player[]>([]);
  const [completedScores, setCompletedScores] = useState<LiveScore[]>([]);
  const [selectedFixture, setSelectedFixture] = useState<Fixture | null>(null);
  const [liveScore, setLiveScore] = useState<LiveScore | null>(null);
  const [startingId, setStartingId] = useState<string | null>(null);
  const [sportFilter, setSportFilter] = useState<SportType | 'all'>('all');

  useEffect(() => {
    return subscribeToCollection<Fixture>(fixturesCol, [], setFixtures);
  }, []);

  useEffect(() => {
    return subscribeToCollection<Lineup>(lineupsCol, [], setLineups);
  }, []);

  useEffect(() => {
    return subscribeToCollection<Player>(playersCol, [], setPlayers);
  }, []);

  // Subscribe to all live scores to show on completed fixtures
  useEffect(() => {
    return subscribeToCollection<LiveScore>(liveScoresCol, [], setCompletedScores);
  }, []);

  useEffect(() => {
    if (!fixtureId || !fixtures.length) return;
    const f = fixtures.find(x => x.id === fixtureId);
    if (!f) return;
    // Block sport scorer from accessing fixtures outside their sport
    if (isSportScorer && assignedSport && f.sport !== assignedSport) {
      navigate('/admin/live-scoring', { replace: true });
      return;
    }
    setSelectedFixture(f);
  }, [fixtureId, fixtures, isSportScorer, assignedSport]);

  useEffect(() => {
    if (!selectedFixture) { setLiveScore(null); return; }
    const fresh = fixtures.find(f => f.id === selectedFixture.id);
    const mid = fresh?.matchId ?? selectedFixture.matchId;
    if (!mid) { setLiveScore(null); return; }
    return subscribeToDocument<LiveScore>(liveScoresCol, mid, setLiveScore);
  }, [selectedFixture?.id, selectedFixture?.matchId, fixtures]);

  async function startMatch(fixture: Fixture) {
    if (!fixture.lineupSubmitted) {
      alert('Please submit the player lineup before starting this match.');
      navigate(`/admin/lineups?fixtureId=${fixture.id}`);
      return;
    }
    setStartingId(fixture.id);
    try {
      // Look up tournament sport settings for scoringMode
      const tournaments = await getDocuments<Tournament>(tournamentsCol);
      const tournament = tournaments.find(t => t.id === fixture.tournamentId);
      const sportCfg = tournament?.sportSettings?.[fixture.sport];
      const scoringMode = sportCfg?.scoringMode ?? 'default';

      const scoreData: Omit<LiveScore, 'id'> = {
        fixtureId: fixture.id,
        tournamentId: fixture.tournamentId,
        sport: fixture.sport,
        category: fixture.category ?? '',
        teamAName: fixture.teamAName,
        teamBName: fixture.teamBName,
        teamALogo: fixture.teamALogo,
        teamBLogo: fixture.teamBLogo,
        teamAScore: 0,
        teamBScore: 0,
        teamASets: 0,
        teamBSets: 0,
        setScores: [],
        currentSet: 1,
        status: 'live',
        servingTeam: 'A',
        timeout: { A: 2, B: 2 },
        extraData: { scoringMode },
        updatedAt: new Date().toISOString(),
      };
      const matchId = await addDocument(liveScoresCol, scoreData);
      await updateDocument(fixturesCol, fixture.id, { status: 'live', matchId });

      // Auto-set this match as the active overlay for its sport if no active match exists yet
      const docId = sportOverlayDocId(fixture.tournamentId, fixture.sport);
      const existing = await getDocument<SportOverlay>(sportOverlaysCol, docId);
      if (!existing || !existing.activeMatchId) {
        await setDocument(sportOverlaysCol, docId, {
          tournamentId: fixture.tournamentId,
          sport: fixture.sport,
          activeMatchId: matchId,
        });
      }

      setSelectedFixture({ ...fixture, status: 'live', matchId });
    } finally {
      setStartingId(null);
    }
  }

  async function endMatch() {
    if (!selectedFixture?.matchId || !liveScore) return;
    if (!confirm('End this match? This will finalize the result.')) return;

    const fixture = selectedFixture;
    const score = liveScore;
    const sport = fixture.sport;

    // Fetch tournament for sport settings
    const tournaments = await getDocuments<Tournament>(tournamentsCol);
    const tournament = tournaments.find(t => t.id === fixture.tournamentId) ?? null;
    const sportSettings = tournament?.sportSettings?.[sport] ?? DEFAULT_SPORT_SETTINGS[sport];
    const showPfPa = !NO_PF_PA_SPORTS.includes(sport);

    // Use lineup player IDs if available, otherwise fall back to all team players
    const allPlayers = await getDocuments<Player>(playersCol);
    const allLineups = await getDocuments<Lineup>(lineupsCol);
    const fixtureLineup = allLineups.find(l => l.fixtureId === fixture.id);

    const teamAPlayerIds = fixtureLineup
      ? fixtureLineup.teamAPlayerIds
      : allPlayers.filter(p => p.teamId === fixture.teamAId).map(p => p.id);
    const teamBPlayerIds = fixtureLineup
      ? fixtureLineup.teamBPlayerIds
      : allPlayers.filter(p => p.teamId === fixture.teamBId).map(p => p.id);

    // Calculate all derived stats from set scores
    const derived = buildMatchResultStats(
      { setScores: score.setScores, teamASets: score.teamASets, teamBSets: score.teamBSets },
      sportSettings,
      showPfPa
    );

    // Write to match_results collection
    await addDocument(matchResultsCol, {
      tournamentId: fixture.tournamentId,
      sportId: sport,
      category: fixture.category ?? '',
      fixtureId: fixture.id,
      matchId: fixture.matchId!,
      playedAt: new Date().toISOString(),
      teamAId: fixture.teamAId,
      teamBId: fixture.teamBId,
      teamAName: fixture.teamAName,
      teamBName: fixture.teamBName,
      teamALogo: fixture.teamALogo ?? '',
      teamBLogo: fixture.teamBLogo ?? '',
      teamASets: score.teamASets,
      teamBSets: score.teamBSets,
      setScores: score.setScores,
      teamAPlayerIds,
      teamBPlayerIds,
      ...derived,
    });

    // Update player stats
    const playerUpdates = [
      ...teamAPlayerIds.map(pid => {
        const p = allPlayers.find(x => x.id === pid);
        if (!p) return null;
        const stats = p.stats || {};
        return updateDocument(playersCol, pid, {
          stats: {
            ...stats,
            matchesPlayed: (stats.matchesPlayed ?? 0) + 1,
            wins: (stats.wins ?? 0) + (derived.winner === 'A' ? 1 : 0),
            losses: (stats.losses ?? 0) + (derived.winner === 'B' ? 1 : 0),
          },
        });
      }),
      ...teamBPlayerIds.map(pid => {
        const p = allPlayers.find(x => x.id === pid);
        if (!p) return null;
        const stats = p.stats || {};
        return updateDocument(playersCol, pid, {
          stats: {
            ...stats,
            matchesPlayed: (stats.matchesPlayed ?? 0) + 1,
            wins: (stats.wins ?? 0) + (derived.winner === 'B' ? 1 : 0),
            losses: (stats.losses ?? 0) + (derived.winner === 'A' ? 1 : 0),
          },
        });
      }),
    ].filter(Boolean);
    await Promise.all(playerUpdates);

    // Finalize live_scores and fixture status
    await updateDocument(liveScoresCol, fixture.matchId!, { status: 'completed' });
    await updateDocument(fixturesCol, fixture.id, { status: 'completed' });

    // Update sport overlay pointer: if this match was the active one, advance to next live match or clear
    const docId = sportOverlayDocId(fixture.tournamentId, fixture.sport);
    const sportOverlay = await getDocument<SportOverlay>(sportOverlaysCol, docId);
    if (sportOverlay?.activeMatchId === fixture.matchId) {
      // Find the next live match for this sport (excluding the one just ended)
      const allScores = await getDocuments<LiveScore>(liveScoresCol);
      const nextLive = allScores.find(
        s => s.sport === fixture.sport && s.tournamentId === fixture.tournamentId
          && s.status === 'live' && s.id !== fixture.matchId
      );
      await setDocument(sportOverlaysCol, docId, {
        tournamentId: fixture.tournamentId,
        sport: fixture.sport,
        activeMatchId: nextLive?.id ?? null,
      });
    }

    setSelectedFixture(null);
    setLiveScore(null);
    navigate('/admin/live-scoring');
  }

  function handleBack() {
    setSelectedFixture(null);
    setLiveScore(null);
    navigate('/admin/live-scoring');
  }

  // ── Controller ──
  if (selectedFixture && liveScore) {
    const lineup = lineups.find(l => l.fixtureId === selectedFixture.id) ?? null;
    return <ControllerScreen fixture={selectedFixture} liveScore={liveScore}
      onBack={handleBack} onEnd={endMatch} isScorer={isScorer} lineup={lineup} allPlayers={players} />;
  }

  // ── Pre-match ──
  if (selectedFixture && !liveScore) {
    const cfg = SPORT_CONFIGS[selectedFixture.sport];
    const lineupReady = selectedFixture.lineupSubmitted;
    const matchLineup = lineups.find(l => l.fixtureId === selectedFixture.id) ?? null;
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <button onClick={handleBack} className="transition-colors font-rajdhani text-sm" style={{ color: 'var(--text-muted)' }}>← Back</button>
          <h1 className="font-bebas text-2xl tracking-widest" style={{ color: 'var(--text-primary)' }}>START MATCH</h1>
        </div>
        <GlassCard className="p-10 text-center" style={{ border: `1px solid ${cfg.primaryColor}40` }}>
          <div className="flex items-center justify-center gap-12 mb-8 flex-wrap">
            <div className="text-center">
              {selectedFixture.teamALogo && (
                <img src={selectedFixture.teamALogo} alt="" className="w-20 h-20 rounded-2xl mx-auto mb-3 object-cover"
                  style={{ border: `2px solid ${cfg.glowColor}40` }} />
              )}
              <p className="font-bebas text-2xl tracking-wider" style={{ color: 'var(--text-primary)' }}>{selectedFixture.teamAName}</p>
              {matchLineup && (
                <PlayerRoster
                  playerIds={matchLineup.teamAId === selectedFixture.teamAId ? matchLineup.teamAPlayerIds : matchLineup.teamBPlayerIds}
                  allPlayers={players}
                  accentColor={cfg.accentColor}
                />
              )}
            </div>
            <div className="text-center">
              <p className="font-bebas text-4xl text-white/20 tracking-widest mb-2">VS</p>
              <span className="text-xs font-rajdhani font-bold px-3 py-1.5 rounded-lg"
                style={{ background: `${cfg.primaryColor}30`, color: cfg.accentColor, border: `1px solid ${cfg.primaryColor}50` }}>
                {cfg.label}
              </span>
              {selectedFixture.venue && (
                <p className="font-rajdhani text-xs mt-2 flex items-center gap-1 justify-center" style={{ color: 'var(--text-muted)' }}>
                  <MapPin size={10} /> {selectedFixture.venue}
                </p>
              )}
            </div>
            <div className="text-center">
              {selectedFixture.teamBLogo && (
                <img src={selectedFixture.teamBLogo} alt="" className="w-20 h-20 rounded-2xl mx-auto mb-3 object-cover"
                  style={{ border: `2px solid ${cfg.glowColor}40` }} />
              )}
              <p className="font-bebas text-2xl tracking-wider" style={{ color: 'var(--text-primary)' }}>{selectedFixture.teamBName}</p>
              {matchLineup && (
                <PlayerRoster
                  playerIds={matchLineup.teamBId === selectedFixture.teamBId ? matchLineup.teamBPlayerIds : matchLineup.teamAPlayerIds}
                  allPlayers={players}
                  accentColor={cfg.accentColor}
                />
              )}
            </div>
          </div>

          {!isScorer ? (
            lineupReady ? (
              <Button variant="solid" size="lg" icon={<Play size={18} />}
                loading={startingId === selectedFixture.id} onClick={() => startMatch(selectedFixture)}>
                START MATCH
              </Button>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl mx-auto max-w-sm"
                  style={{ background: 'rgba(239,160,0,0.08)', border: '1px solid rgba(239,160,0,0.3)' }}>
                  <AlertCircle size={16} style={{ color: '#f59e0b', flexShrink: 0 }} />
                  <p className="text-sm font-rajdhani" style={{ color: '#f59e0b' }}>
                    Player lineup must be submitted before starting the match
                  </p>
                </div>
                <Button variant="ghost" size="lg" icon={<ClipboardList size={18} />}
                  onClick={() => navigate(`/admin/lineups?fixtureId=${selectedFixture.id}`)}>
                  Submit Lineup
                </Button>
              </div>
            )
          ) : (
            <p className="font-rajdhani text-sm" style={{ color: 'var(--text-muted)' }}>Waiting for admin to start this match...</p>
          )}
        </GlassCard>
      </div>
    );
  }

  // ── Main list ──
  // Sport scorers only see fixtures for their assigned sport
  const allLiveFixtures = fixtures.filter(f => f.status === 'live');
  const allUpcomingFixtures = fixtures.filter(f => f.status === 'upcoming' || f.status === 'rescheduled');
  const allCompletedFixtures = fixtures.filter(f => f.status === 'completed');

  const visibleLiveFixtures = isSportScorer && assignedSport
    ? allLiveFixtures.filter(f => f.sport === assignedSport)
    : allLiveFixtures;
  const visibleUpcomingFixtures = isSportScorer && assignedSport
    ? allUpcomingFixtures.filter(f => f.sport === assignedSport)
    : allUpcomingFixtures;
  const visibleCompletedFixtures = isSportScorer && assignedSport
    ? allCompletedFixtures.filter(f => f.sport === assignedSport)
    : allCompletedFixtures;

  const liveFixtures = visibleLiveFixtures;
  const completedFixtures = visibleCompletedFixtures;
  const activeFixtures = [...visibleLiveFixtures, ...visibleUpcomingFixtures];
  const activeSports = Array.from(new Set(activeFixtures.map(f => f.sport))) as SportType[];
  const filteredFixtures = sportFilter === 'all' ? activeFixtures : activeFixtures.filter(f => f.sport === sportFilter);

  const scorerSportLabel = isSportScorer && assignedSport ? SPORT_CONFIGS[assignedSport].label : null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-bebas text-4xl tracking-widest" style={{ color: 'var(--text-primary)' }}>
          {scorerSportLabel ? `${scorerSportLabel.toUpperCase()} SCORER` : isScorer ? 'SCORING CONTROLLER' : 'LIVE SCORING'}
        </h1>
        <p className="font-rajdhani text-sm" style={{ color: 'var(--text-muted)' }}>
          {scorerSportLabel
            ? `${scorerSportLabel} scoring controller — updates go live instantly to OBS overlays`
            : isScorer
              ? 'Select a live match to begin scoring — updates go live instantly to OBS overlays'
              : 'Real-time match control center'}
        </p>
      </div>

      {/* Live banner for scorers */}
      {isScorer && liveFixtures.length > 0 && (
        <GlassCard className="p-4 flex items-center gap-3" style={{ border: '1px solid rgba(239,68,68,0.3)' }}>
          <div className="w-2.5 h-2.5 rounded-full bg-red-400 animate-pulse shrink-0" />
          <p className="text-white/70 font-rajdhani text-sm">
            <span className="text-red-400 font-bold">{liveFixtures.length} match{liveFixtures.length !== 1 ? 'es' : ''} currently live</span>
            {' '}— click a match to open its scoring controller
          </p>
        </GlassCard>
      )}

      {/* Sport filter pills — hidden for sport-specific scorers (they only see one sport) */}
      {!isSportScorer && activeSports.length > 1 && (
        <div className="flex flex-wrap gap-2">
          <button onClick={() => setSportFilter('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-rajdhani font-bold tracking-wider uppercase transition-all border ${
              sportFilter === 'all' ? 'bg-[rgba(0,212,255,0.15)] text-[#00d4ff] border-[rgba(0,212,255,0.3)]' : 'text-white/40 border-white/08 hover:text-white'
            }`}>
            All Sports
          </button>
          {activeSports.map(s => {
            const cfg = SPORT_CONFIGS[s];
            const active = sportFilter === s;
            return (
              <button key={s} onClick={() => setSportFilter(s)}
                className="px-3 py-1.5 rounded-xl text-xs font-rajdhani font-bold tracking-wider uppercase transition-all"
                style={{
                  background: active ? `${cfg.primaryColor}40` : 'transparent',
                  color: active ? cfg.accentColor : 'rgba(255,255,255,0.4)',
                  border: `1px solid ${active ? cfg.glowColor + '60' : 'rgba(255,255,255,0.08)'}`,
                }}>
                {cfg.label}
              </button>
            );
          })}
        </div>
      )}

      {/* Match list */}
      {activeFixtures.length === 0 ? (
        <GlassCard className="p-16 text-center">
          <Radio size={40} className="mx-auto mb-4" style={{ color: 'var(--text-muted)', opacity: 0.4 }} />
          <p className="font-rajdhani text-lg" style={{ color: 'var(--text-muted)' }}>
            {scorerSportLabel ? `No ${scorerSportLabel} fixtures scheduled` : 'No fixtures scheduled'}
          </p>
          {!isScorer && (
            <Button variant="neon" size="sm" className="mt-4" onClick={() => navigate('/admin/fixtures')}>
              Schedule a Fixture
            </Button>
          )}
        </GlassCard>
      ) : sportFilter === 'all' ? (
        <div className="space-y-6">
          <AnimatePresence>
            {activeSports.map(sport => (
              <SportSection key={sport} sport={sport}
                fixtures={activeFixtures.filter(f => f.sport === sport)}
                onSelect={setSelectedFixture}
                onGoLive={!isScorer ? startMatch : undefined}
                onSetLineup={!isScorer ? (f) => navigate(`/admin/lineups?fixtureId=${f.id}`) : undefined}
                startingId={startingId}
                isScorer={isScorer}
              />
            ))}
          </AnimatePresence>
        </div>
      ) : (
        <div className="space-y-2">
          <AnimatePresence>
            {filteredFixtures.map(f => (
              <MatchCard key={f.id} fixture={f} onSelect={setSelectedFixture}
                onGoLive={!isScorer ? startMatch : undefined}
                onSetLineup={!isScorer ? (fx) => navigate(`/admin/lineups?fixtureId=${fx.id}`) : undefined}
                startingId={startingId} isScorer={isScorer} />
            ))}
          </AnimatePresence>
        </div>
      )}

      {/* Completed matches — filtered by assigned sport for sport scorers */}
      {completedFixtures.length > 0 && (
        <div>
          <h2 className="font-bebas text-lg tracking-wider mb-3" style={{ color: 'var(--text-muted)' }}>COMPLETED</h2>
          <div className="space-y-2">
            {completedFixtures.slice(0, 10).map(f => (
              <CompletedCard key={f.id} fixture={f} scores={completedScores} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
