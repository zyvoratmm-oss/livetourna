import { useState } from 'react';
import { motion } from 'framer-motion';
import { RotateCcw, Clock, Minus } from 'lucide-react';
import GlassCard from '../ui/GlassCard';
import Button from '../ui/Button';
import { updateDocument, liveScoresCol } from '../../lib/firestore';
import type { LiveScore } from '../../types';

interface Props { liveScore: LiveScore; fixtureId: string; }

export default function VolleyballController({ liveScore }: Props) {
  const [history, setHistory] = useState<LiveScore[]>([]);

  function saveHistory() {
    setHistory(h => [...h, { ...liveScore }]);
  }

  async function scorePoint(team: 'A' | 'B') {
    saveHistory();
    const update: Partial<LiveScore> = {
      teamAScore: team === 'A' ? liveScore.teamAScore + 1 : liveScore.teamAScore,
      teamBScore: team === 'B' ? liveScore.teamBScore + 1 : liveScore.teamBScore,
      servingTeam: team,
      updatedAt: new Date().toISOString(),
    };
    const aScore = update.teamAScore!;
    const bScore = update.teamBScore!;
    const isFinalSet = liveScore.currentSet === 5;
    const winScore = isFinalSet ? 15 : 25;

    if ((aScore >= winScore || bScore >= winScore) && Math.abs(aScore - bScore) >= 2) {
      const winner = aScore > bScore ? 'A' : 'B';
      const newASets = winner === 'A' ? liveScore.teamASets + 1 : liveScore.teamASets;
      const newBSets = winner === 'B' ? liveScore.teamBSets + 1 : liveScore.teamBSets;
      const newSetScores = [...liveScore.setScores, { a: aScore, b: bScore }];
      if (newASets >= 3 || newBSets >= 3) {
        update.status = 'completed';
        update.teamASets = newASets;
        update.teamBSets = newBSets;
        update.setScores = newSetScores;
      } else {
        update.teamAScore = 0;
        update.teamBScore = 0;
        update.currentSet = liveScore.currentSet + 1;
        update.teamASets = newASets;
        update.teamBSets = newBSets;
        update.setScores = newSetScores;
      }
    }
    await updateDocument(liveScoresCol, liveScore.id, update);
  }

  async function removePoint(team: 'A' | 'B') {
    const aScore = team === 'A' ? Math.max(0, liveScore.teamAScore - 1) : liveScore.teamAScore;
    const bScore = team === 'B' ? Math.max(0, liveScore.teamBScore - 1) : liveScore.teamBScore;
    if (aScore === liveScore.teamAScore && bScore === liveScore.teamBScore) return;
    await updateDocument(liveScoresCol, liveScore.id, {
      teamAScore: aScore,
      teamBScore: bScore,
      updatedAt: new Date().toISOString(),
    });
  }

  async function undo() {
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setHistory(h => h.slice(0, -1));
    await updateDocument(liveScoresCol, liveScore.id, { ...prev });
  }

  async function timeout(team: 'A' | 'B') {
    if (liveScore.timeout[team] <= 0) return;
    await updateDocument(liveScoresCol, liveScore.id, {
      timeout: { ...liveScore.timeout, [team]: liveScore.timeout[team] - 1 },
      updatedAt: new Date().toISOString(),
    });
  }

  const scoreBtn = `w-full py-6 font-bebas text-2xl tracking-wider rounded-2xl transition-all duration-200 cursor-pointer`;

  return (
    <div className="space-y-4">
      {/* Set scores history */}
      {liveScore.setScores.length > 0 && (
        <GlassCard className="p-4">
          <div className="flex gap-4 justify-center">
            {liveScore.setScores.map((s, i) => (
              <div key={i} className="text-center">
              <p className="font-orbitron text-sm text-white/30 font-rajdhani" style={{ color: 'var(--text-muted)' }}>Set {i + 1}</p>
                <p className="font-orbitron text-sm" style={{ color: 'var(--text-primary)' }}>{s.a} - {s.b}</p>
              </div>
            ))}
          </div>
        </GlassCard>
      )}

      <div className="grid grid-cols-2 gap-4">
        {/* Team A */}
        <GlassCard className="p-5 space-y-3" neonColor="blue">
          <p className="font-bebas text-xl tracking-wider text-center" style={{ color: 'var(--text-primary)' }}>{liveScore.teamAName}</p>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.96 }}
            onClick={() => scorePoint('A')}
            className={`${scoreBtn} text-black`}
            style={{ background: 'linear-gradient(135deg, #00d4ff, #00a8d4)', boxShadow: '0 0 30px rgba(0,212,255,0.3)' }}
          >
            + POINT
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => removePoint('A')}
            disabled={liveScore.teamAScore === 0}
            className="w-full py-2 font-rajdhani font-bold text-sm rounded-xl transition-all flex items-center justify-center gap-2 disabled:opacity-30 disabled:cursor-not-allowed"
            style={{ background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.25)', color: '#f87171' }}
          >
            <Minus size={14} /> Remove Point
          </motion.button>
          <div className="flex items-center justify-between">
            <span className="text-xs font-rajdhani" style={{ color: 'var(--text-muted)' }}>Timeouts: {liveScore.timeout.A}</span>
            <Button variant="ghost" size="sm" icon={<Clock size={12} />} onClick={() => timeout('A')} disabled={liveScore.timeout.A === 0}>
              Timeout
            </Button>
          </div>
          {liveScore.servingTeam === 'A' && (
            <div className="text-center">
              <span className="text-[#00d4ff] text-xs font-rajdhani font-bold tracking-wider">● SERVING</span>
            </div>
          )}
        </GlassCard>

        {/* Team B */}
        <GlassCard className="p-5 space-y-3" neonColor="cyan">
          <p className="font-bebas text-xl tracking-wider text-center" style={{ color: 'var(--text-primary)' }}>{liveScore.teamBName}</p>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.96 }}
            onClick={() => scorePoint('B')}
            className={`${scoreBtn} text-black`}
            style={{ background: 'linear-gradient(135deg, #00ffea, #00c8b8)', boxShadow: '0 0 30px rgba(0,255,234,0.3)' }}
          >
            + POINT
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => removePoint('B')}
            disabled={liveScore.teamBScore === 0}
            className="w-full py-2 font-rajdhani font-bold text-sm rounded-xl transition-all flex items-center justify-center gap-2 disabled:opacity-30 disabled:cursor-not-allowed"
            style={{ background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.25)', color: '#f87171' }}
          >
            <Minus size={14} /> Remove Point
          </motion.button>
          <div className="flex items-center justify-between">
            <span className="text-xs font-rajdhani" style={{ color: 'var(--text-muted)' }}>Timeouts: {liveScore.timeout.B}</span>
            <Button variant="ghost" size="sm" icon={<Clock size={12} />} onClick={() => timeout('B')} disabled={liveScore.timeout.B === 0}>
              Timeout
            </Button>
          </div>
          {liveScore.servingTeam === 'B' && (
            <div className="text-center">
              <span className="text-[#00ffea] text-xs font-rajdhani font-bold tracking-wider">● SERVING</span>
            </div>
          )}
        </GlassCard>
      </div>

      {/* Controls */}
      <div className="flex justify-center gap-3">
        <Button variant="ghost" size="sm" icon={<RotateCcw size={14} />} onClick={undo} disabled={history.length === 0}>
          Undo Last Point
        </Button>
      </div>
    </div>
  );
}
