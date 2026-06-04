import { useState } from 'react';
import { RotateCcw, Minus, CheckCircle } from 'lucide-react';
import GlassCard from '../ui/GlassCard';
import Button from '../ui/Button';
import { updateDocument, liveScoresCol } from '../../lib/firestore';
import type { LiveScore } from '../../types';
import { motion } from 'framer-motion';

interface Props { liveScore: LiveScore; fixtureId: string; }

const BALLS = [
  { label: 'Red', value: 1, color: '#dc2626' },
  { label: 'Yellow', value: 2, color: '#eab308' },
  { label: 'Green', value: 3, color: '#16a34a' },
  { label: 'Brown', value: 4, color: '#92400e' },
  { label: 'Blue', value: 5, color: '#2563eb' },
  { label: 'Pink', value: 6, color: '#ec4899' },
  { label: 'Black', value: 7, color: '#f8fafc' },
];

function ManualSnookerController({ liveScore }: { liveScore: LiveScore }) {
  const extra = (liveScore.extraData || {}) as Record<string, unknown>;
  const [scoreA, setScoreA] = useState('');
  const [scoreB, setScoreB] = useState('');
  const [saving, setSaving] = useState(false);

  const savedA = liveScore.teamAScore;
  const savedB = liveScore.teamBScore;
  const hasScores = savedA > 0 || savedB > 0;

  async function saveScores() {
    const a = parseInt(scoreA, 10);
    const b = parseInt(scoreB, 10);
    if (isNaN(a) || isNaN(b) || a < 0 || b < 0) {
      alert('Enter valid non-negative scores for both players.');
      return;
    }
    setSaving(true);
    try {
      const winner: 'A' | 'B' = a >= b ? 'A' : 'B';
      await updateDocument(liveScoresCol, liveScore.id, {
        teamAScore: a,
        teamBScore: b,
        teamASets: winner === 'A' ? 1 : 0,
        teamBSets: winner === 'B' ? 1 : 0,
        setScores: [{ a, b }],
        extraData: { ...extra, manualWinner: winner },
        updatedAt: new Date().toISOString(),
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <GlassCard className="p-6">
        <p className="text-xs font-rajdhani font-bold tracking-widest uppercase mb-4 text-center" style={{ color: 'var(--text-muted)' }}>
          MANUAL SCORE ENTRY · Highest Score Wins
        </p>

        {hasScores && (
          <div className="mb-4 p-3 rounded-xl text-center" style={{ background: 'rgba(34,197,94,0.1)', border: '1px solid rgba(34,197,94,0.3)' }}>
            <p className="font-rajdhani font-bold text-sm text-green-400">Scores Recorded</p>
            <div className="flex justify-center gap-8 mt-2">
              <div className="text-center">
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{liveScore.teamAName}</p>
                <p className="font-orbitron text-2xl" style={{ color: '#22c55e' }}>{savedA}</p>
              </div>
              <div className="text-center">
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{liveScore.teamBName}</p>
                <p className="font-orbitron text-2xl" style={{ color: '#22c55e' }}>{savedB}</p>
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-rajdhani font-semibold tracking-widest uppercase mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
              {liveScore.teamAName}
            </label>
            <input
              type="number"
              min="0"
              value={scoreA}
              onChange={e => setScoreA(e.target.value)}
              placeholder="0"
              className="w-full px-3 py-2 rounded-xl text-sm font-orbitron text-center"
              style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(34,197,94,0.4)', color: '#22c55e' }}
            />
          </div>
          <div>
            <label className="text-xs font-rajdhani font-semibold tracking-widest uppercase mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
              {liveScore.teamBName}
            </label>
            <input
              type="number"
              min="0"
              value={scoreB}
              onChange={e => setScoreB(e.target.value)}
              placeholder="0"
              className="w-full px-3 py-2 rounded-xl text-sm font-orbitron text-center"
              style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(34,197,94,0.4)', color: '#22c55e' }}
            />
          </div>
        </div>

        <div className="flex justify-center mt-4">
          <Button
            variant="success"
            size="md"
            icon={<CheckCircle size={16} />}
            loading={saving}
            onClick={saveScores}
            disabled={!scoreA.trim() || !scoreB.trim()}
          >
            Save Scores & Determine Winner
          </Button>
        </div>
      </GlassCard>
    </div>
  );
}

function DefaultSnookerController({ liveScore }: Props) {
  const [history, setHistory] = useState<LiveScore[]>([]);
  const [activeTeam, setActiveTeam] = useState<'A' | 'B'>('A');
  const extra = (liveScore.extraData || {}) as { breakA?: number; breakB?: number; tossWonBy?: string; tossChoice?: string; firstServingTeam?: string };

  async function potBall(value: number) {
    setHistory(h => [...h, { ...liveScore }]);
    const newScore = activeTeam === 'A' ? liveScore.teamAScore + value : liveScore.teamBScore + value;
    const newBreakA = activeTeam === 'A' ? (extra.breakA || 0) + value : extra.breakA || 0;
    const newBreakB = activeTeam === 'B' ? (extra.breakB || 0) + value : extra.breakB || 0;
    await updateDocument(liveScoresCol, liveScore.id, {
      teamAScore: activeTeam === 'A' ? newScore : liveScore.teamAScore,
      teamBScore: activeTeam === 'B' ? newScore : liveScore.teamBScore,
      extraData: { ...extra, breakA: newBreakA, breakB: newBreakB },
      updatedAt: new Date().toISOString(),
    });
  }

  async function removeLastBall(value: number) {
    const currentScore = activeTeam === 'A' ? liveScore.teamAScore : liveScore.teamBScore;
    const currentBreak = activeTeam === 'A' ? (extra.breakA || 0) : (extra.breakB || 0);
    if (currentScore <= 0 && currentBreak <= 0) return;
    const newScore = Math.max(0, currentScore - value);
    const newBreak = Math.max(0, currentBreak - value);
    const newBreakA = activeTeam === 'A' ? newBreak : extra.breakA || 0;
    const newBreakB = activeTeam === 'B' ? newBreak : extra.breakB || 0;
    await updateDocument(liveScoresCol, liveScore.id, {
      teamAScore: activeTeam === 'A' ? newScore : liveScore.teamAScore,
      teamBScore: activeTeam === 'B' ? newScore : liveScore.teamBScore,
      extraData: { ...extra, breakA: newBreakA, breakB: newBreakB },
      updatedAt: new Date().toISOString(),
    });
  }

  async function endBreak(team: 'A' | 'B') {
    const nextTeam = team === 'A' ? 'B' : 'A';
    setActiveTeam(nextTeam);
    await updateDocument(liveScoresCol, liveScore.id, {
      extraData: { ...extra, breakA: 0, breakB: 0 },
      updatedAt: new Date().toISOString(),
    });
  }

  async function endFrame(winner: 'A' | 'B') {
    setHistory(h => [...h, { ...liveScore }]);
    const newASets = winner === 'A' ? liveScore.teamASets + 1 : liveScore.teamASets;
    const newBSets = winner === 'B' ? liveScore.teamBSets + 1 : liveScore.teamBSets;
    const matchWon = newASets >= 4 || newBSets >= 4;
    await updateDocument(liveScoresCol, liveScore.id, {
      teamAScore: 0, teamBScore: 0,
      teamASets: newASets, teamBSets: newBSets,
      status: matchWon ? 'completed' : 'live',
      currentSet: liveScore.currentSet + 1,
      extraData: { ...extra, breakA: 0, breakB: 0 },
      updatedAt: new Date().toISOString(),
    });
  }

  async function undo() {
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setHistory(h => h.slice(0, -1));
    await updateDocument(liveScoresCol, liveScore.id, { ...prev });
  }

  return (
    <div className="space-y-4">
      <GlassCard className="p-4">
        <div className="flex justify-between items-center mb-3">
          <div className="text-center flex-1">
            <p className="font-rajdhani font-semibold text-sm" style={{ color: 'var(--text-secondary)' }}>{liveScore.teamAName}</p>
            <p className="text-xs font-rajdhani" style={{ color: 'var(--text-muted)' }}>Break: {extra.breakA || 0}</p>
          </div>
          <p className="text-xs font-rajdhani font-bold tracking-wider" style={{ color: 'var(--text-muted)' }}>FRAME {liveScore.currentSet}</p>
          <div className="text-center flex-1">
            <p className="font-rajdhani font-semibold text-sm" style={{ color: 'var(--text-secondary)' }}>{liveScore.teamBName}</p>
            <p className="text-xs font-rajdhani" style={{ color: 'var(--text-muted)' }}>Break: {extra.breakB || 0}</p>
          </div>
        </div>
      </GlassCard>

      {/* Active player */}
      <GlassCard className="p-4">
        <p className="text-xs font-rajdhani font-bold tracking-widest uppercase mb-3" style={{ color: 'var(--text-muted)' }}>Active Player</p>
        <div className="flex gap-3">
          {(['A', 'B'] as const).map((team) => (
            <button
              key={team}
              onClick={() => setActiveTeam(team)}
              className="flex-1 py-2.5 rounded-xl font-rajdhani font-bold text-sm transition-all"
              style={{
                background: activeTeam === team ? 'linear-gradient(135deg, #22c55e, #16a34a)' : 'rgba(255,255,255,0.04)',
                color: activeTeam === team ? '#000' : 'rgba(255,255,255,0.4)',
                border: `1px solid ${activeTeam === team ? '#22c55e' : 'rgba(255,255,255,0.1)'}`,
              }}
            >
              {team === 'A' ? liveScore.teamAName : liveScore.teamBName}
            </button>
          ))}
        </div>
      </GlassCard>

      {/* Ball buttons */}
      <GlassCard className="p-4">
        <p className="text-xs font-rajdhani font-bold tracking-widest uppercase mb-3" style={{ color: 'var(--text-muted)' }}>Pot Ball</p>
        <div className="grid grid-cols-4 gap-2">
          {BALLS.map((ball) => (
            <motion.button
              key={ball.label}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => potBall(ball.value)}
              className="py-3 rounded-xl font-rajdhani font-bold text-sm"
              style={{
                background: `${ball.color}25`,
                border: `2px solid ${ball.color}60`,
                color: ball.color,
                boxShadow: `0 0 10px ${ball.color}20`,
              }}
            >
              <div className="text-lg font-orbitron">{ball.value}</div>
              <div className="text-xs opacity-70">{ball.label}</div>
            </motion.button>
          ))}
        </div>

        {/* Remove last ball */}
        <div className="mt-3">
          <p className="text-xs font-rajdhani font-bold tracking-widest uppercase mb-2" style={{ color: 'var(--text-muted)' }}>Remove Ball</p>
          <div className="grid grid-cols-4 gap-2">
            {BALLS.map((ball) => (
              <motion.button
                key={`rm-${ball.label}`}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => removeLastBall(ball.value)}
                className="py-2 rounded-xl font-rajdhani text-xs flex items-center justify-center gap-1"
                style={{
                  background: 'rgba(239,68,68,0.08)',
                  border: '1px solid rgba(239,68,68,0.2)',
                  color: '#f87171',
                }}
              >
                <Minus size={10} />{ball.value}
              </motion.button>
            ))}
          </div>
        </div>
      </GlassCard>

      <div className="flex gap-3">
        <Button variant="ghost" size="sm" onClick={() => endBreak(activeTeam)} className="flex-1">End Break</Button>
        <Button variant="success" size="sm" onClick={() => endFrame('A')} className="flex-1">Frame to {liveScore.teamAName}</Button>
        <Button variant="success" size="sm" onClick={() => endFrame('B')} className="flex-1">Frame to {liveScore.teamBName}</Button>
        <Button variant="ghost" size="sm" icon={<RotateCcw size={14} />} onClick={undo} disabled={history.length === 0}>Undo</Button>
      </div>
    </div>
  );
}

export default function SnookerController({ liveScore, fixtureId }: Props) {
  const extra = (liveScore.extraData || {}) as { scoringMode?: string };
  if (extra.scoringMode === 'manual') return <ManualSnookerController liveScore={liveScore} />;
  return <DefaultSnookerController liveScore={liveScore} fixtureId={fixtureId} />;
}
