import { useState } from 'react';
import { RotateCcw, Minus } from 'lucide-react';
import GlassCard from '../ui/GlassCard';
import Button from '../ui/Button';
import { updateDocument, liveScoresCol } from '../../lib/firestore';
import type { LiveScore } from '../../types';
import { motion } from 'framer-motion';

interface Props { liveScore: LiveScore; fixtureId: string; }

export default function SquashController({ liveScore }: Props) {
  const [history, setHistory] = useState<LiveScore[]>([]);

  async function scorePoint(team: 'A' | 'B') {
    setHistory(h => [...h, { ...liveScore }]);
    const aScore = team === 'A' ? liveScore.teamAScore + 1 : liveScore.teamAScore;
    const bScore = team === 'B' ? liveScore.teamBScore + 1 : liveScore.teamBScore;
    const update: Partial<LiveScore> = { teamAScore: aScore, teamBScore: bScore, servingTeam: team, updatedAt: new Date().toISOString() };

    if ((aScore >= 11 || bScore >= 11) && Math.abs(aScore - bScore) >= 2) {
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

  return (
    <div className="space-y-4">
      {liveScore.setScores.length > 0 && (
        <GlassCard className="p-4">
          <div className="flex gap-4 justify-center">
            {liveScore.setScores.map((s, i) => (
              <div key={i} className="text-center">
                <p className="text-xs font-rajdhani" style={{ color: 'var(--text-muted)' }}>Game {i + 1}</p>
                <p className="font-orbitron text-sm" style={{ color: 'var(--text-primary)' }}>{s.a} - {s.b}</p>
              </div>
            ))}
          </div>
        </GlassCard>
      )}

      <div className="grid grid-cols-2 gap-4">
        {(['A', 'B'] as const).map((team) => {
          const score = team === 'A' ? liveScore.teamAScore : liveScore.teamBScore;
          return (
            <GlassCard key={team} className="p-5 space-y-3">
              <p className="font-bebas text-xl tracking-wider text-center" style={{ color: 'var(--text-primary)' }}>{team === 'A' ? liveScore.teamAName : liveScore.teamBName}</p>
              {liveScore.servingTeam === team && <div className="text-center"><span className="text-[#a78bfa] text-xs font-rajdhani font-bold tracking-wider">● SERVING</span></div>}
              <motion.button
                whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.96 }}
                onClick={() => scorePoint(team)}
                className="w-full py-6 font-bebas text-2xl tracking-wider rounded-2xl text-white"
                style={{ background: 'linear-gradient(135deg, #7c3aed, #6d28d9)', boxShadow: '0 0 25px rgba(124,58,237,0.4)' }}
              >
                + POINT
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => removePoint(team)}
                disabled={score === 0}
                className="w-full py-2 font-rajdhani font-bold text-sm rounded-xl transition-all flex items-center justify-center gap-2 disabled:opacity-30 disabled:cursor-not-allowed"
                style={{ background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.25)', color: '#f87171' }}
              >
                <Minus size={14} /> Remove Point
              </motion.button>
            </GlassCard>
          );
        })}
      </div>
      <div className="flex justify-center">
        <Button variant="ghost" size="sm" icon={<RotateCcw size={14} />} onClick={undo} disabled={history.length === 0}>Undo</Button>
      </div>
    </div>
  );
}
