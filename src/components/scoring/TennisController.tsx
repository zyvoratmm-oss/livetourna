import { useState } from 'react';
import { RotateCcw, Minus } from 'lucide-react';
import GlassCard from '../ui/GlassCard';
import Button from '../ui/Button';
import { updateDocument, liveScoresCol } from '../../lib/firestore';
import type { LiveScore } from '../../types';
import { motion } from 'framer-motion';

interface Props { liveScore: LiveScore; fixtureId: string; }

// Total games to win the match (best-of-11: first to 6 games wins if not 5-5)
// At 5-5, a final 11th game (best-of-7 points with deuce) is played.
// Each regular game uses deuce (win by 2, no cap).

type TennisExtra = {
  pointA: number;
  pointB: number;
  isFinalGame: boolean; // true when 5-5 → playing final 11th game (best-of-7 pts with deuce)
  tossWonBy?: string;
  tossChoice?: string;
  firstServingTeam?: string;
};

// Display point: regular game uses 0/15/30/40/ADV
const POINT_DISPLAY = ['0', '15', '30', '40'];

function displayPoint(p: number, opponent: number, isFinalGame: boolean): string {
  if (isFinalGame) return String(p);
  if (p <= 3 && (p < 3 || opponent < 3)) return POINT_DISPLAY[p] || '0';
  if (p === opponent) return 'DEUCE';
  if (p > opponent) return 'ADV';
  return '40';
}

export default function TennisController({ liveScore }: Props) {
  const [history, setHistory] = useState<LiveScore[]>([]);
  const extra = (liveScore.extraData || {}) as TennisExtra;
  const pointA = extra.pointA ?? 0;
  const pointB = extra.pointB ?? 0;
  const isFinalGame = extra.isFinalGame ?? false;

  // Games won so far (teamAScore / teamBScore represent games won in current match)
  const gamesA = liveScore.teamAScore;
  const gamesB = liveScore.teamBScore;

  async function scorePoint(team: 'A' | 'B') {
    setHistory(h => [...h, { ...liveScore }]);

    let newPointA = pointA;
    let newPointB = pointB;

    if (team === 'A') newPointA++;
    else newPointB++;

    // Determine if a game is won
    let gameWon = false;
    let gameWinner: 'A' | 'B' | null = null;

    if (isFinalGame) {
      // Final game: best-of-7 points, win by 2 (deuce at 3-3)
      const needed = 4; // need 4 to win (like 7-point game where you need 4)
      if (newPointA >= needed && newPointB >= needed) {
        // Deuce situation: win by 2
        if (Math.abs(newPointA - newPointB) >= 2) {
          gameWon = true;
          gameWinner = newPointA > newPointB ? 'A' : 'B';
        }
      } else if (newPointA >= needed && newPointB < needed) {
        gameWon = true;
        gameWinner = 'A';
      } else if (newPointB >= needed && newPointA < needed) {
        gameWon = true;
        gameWinner = 'B';
      }
    } else {
      // Regular game: deuce at 3-3 (40-40), win by 2
      if (newPointA >= 3 && newPointB >= 3) {
        if (Math.abs(newPointA - newPointB) >= 2) {
          gameWon = true;
          gameWinner = newPointA > newPointB ? 'A' : 'B';
        }
      } else if (newPointA >= 4) {
        gameWon = true;
        gameWinner = 'A';
      } else if (newPointB >= 4) {
        gameWon = true;
        gameWinner = 'B';
      }
    }

    if (gameWon && gameWinner) {
      // Game won: update game scores
      const newGamesA = gameWinner === 'A' ? gamesA + 1 : gamesA;
      const newGamesB = gameWinner === 'B' ? gamesB + 1 : gamesB;
      const newServing: 'A' | 'B' = liveScore.servingTeam === 'A' ? 'B' : 'A';

      // Check match win: first to 6 games wins (if not 5-5), or after final game
      let matchWon = false;
      let needFinalGame = false;

      if (isFinalGame) {
        // Final game just decided the match
        matchWon = true;
      } else if (newGamesA === 5 && newGamesB === 5) {
        // 5-5: trigger final 11th game
        needFinalGame = true;
      } else {
        // Regular win: first to 6
        matchWon = (newGamesA >= 6 || newGamesB >= 6) && Math.abs(newGamesA - newGamesB) >= 1;
      }

      const newSetScores = matchWon || needFinalGame
        ? [...liveScore.setScores, { a: gamesA, b: gamesB }]
        : liveScore.setScores;

      await updateDocument(liveScoresCol, liveScore.id, {
        teamAScore: needFinalGame || matchWon ? 0 : newGamesA,
        teamBScore: needFinalGame || matchWon ? 0 : newGamesB,
        teamASets: matchWon ? (gameWinner === 'A' ? liveScore.teamASets + 1 : liveScore.teamASets) : liveScore.teamASets,
        teamBSets: matchWon ? (gameWinner === 'B' ? liveScore.teamBSets + 1 : liveScore.teamBSets) : liveScore.teamBSets,
        setScores: newSetScores,
        currentSet: matchWon ? liveScore.currentSet + 1 : liveScore.currentSet,
        servingTeam: newServing,
        status: 'live',
        extraData: {
          ...extra,
          pointA: 0,
          pointB: 0,
          isFinalGame: needFinalGame ? true : false,
          // Store game scores in extra for display when final game active
          gamesBeforeFinal: needFinalGame ? { a: newGamesA, b: newGamesB } : extra.gamesBeforeFinal,
        },
        updatedAt: new Date().toISOString(),
      });
    } else {
      // Just update points
      await updateDocument(liveScoresCol, liveScore.id, {
        extraData: { ...extra, pointA: newPointA, pointB: newPointB },
        updatedAt: new Date().toISOString(),
      });
    }
  }

  async function removePoint(team: 'A' | 'B') {
    const newPointA = team === 'A' ? Math.max(0, pointA - 1) : pointA;
    const newPointB = team === 'B' ? Math.max(0, pointB - 1) : pointB;
    if (newPointA === pointA && newPointB === pointB) return;
    await updateDocument(liveScoresCol, liveScore.id, {
      extraData: { ...extra, pointA: newPointA, pointB: newPointB },
      updatedAt: new Date().toISOString(),
    });
  }

  async function undo() {
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setHistory(h => h.slice(0, -1));
    await updateDocument(liveScoresCol, liveScore.id, { ...prev });
  }

  const dispA = displayPoint(pointA, pointB, isFinalGame);
  const dispB = displayPoint(pointB, pointA, isFinalGame);

  const gameLabel = isFinalGame
    ? 'FINAL GAME (Best of 7 pts · Deuce)'
    : `GAME ${gamesA + gamesB + 1} · Deuce Rules`;

  return (
    <div className="space-y-4">
      {/* Games scoreboard */}
      <GlassCard className="p-4">
        <p className="text-xs font-rajdhani text-center mb-3 font-bold tracking-widest" style={{ color: 'var(--text-muted)' }}>GAMES</p>
        <div className="flex justify-center items-center gap-8">
          <div className="text-center">
            <p className="font-rajdhani font-semibold text-sm mb-1" style={{ color: 'var(--text-muted)' }}>{liveScore.teamAName}</p>
            <p className="font-orbitron text-5xl font-bold" style={{ color: '#84cc16' }}>{gamesA}</p>
          </div>
          <span className="font-orbitron text-3xl" style={{ color: 'var(--text-muted)' }}>:</span>
          <div className="text-center">
            <p className="font-rajdhani font-semibold text-sm mb-1" style={{ color: 'var(--text-muted)' }}>{liveScore.teamBName}</p>
            <p className="font-orbitron text-5xl font-bold" style={{ color: '#84cc16' }}>{gamesB}</p>
          </div>
        </div>
        {isFinalGame && (
          <p className="text-center mt-2 text-xs font-rajdhani font-bold tracking-wider" style={{ color: '#fbbf24' }}>
            5 - 5 FINAL GAME
          </p>
        )}
      </GlassCard>

      {/* Current game points */}
      <GlassCard className="p-4">
        <p className="text-xs font-rajdhani text-center mb-3 font-bold tracking-widest" style={{ color: 'var(--text-muted)' }}>{gameLabel}</p>
        <div className="flex justify-center items-center gap-8">
          <div className="text-center">
            <p className="font-orbitron text-4xl" style={{ color: dispA === 'ADV' ? '#fbbf24' : '#84cc16' }}>{dispA}</p>
          </div>
          <span className="font-orbitron text-2xl" style={{ color: 'var(--text-muted)' }}>:</span>
          <div className="text-center">
            <p className="font-orbitron text-4xl" style={{ color: dispB === 'ADV' ? '#fbbf24' : '#84cc16' }}>{dispB}</p>
          </div>
        </div>
        {(dispA === 'DEUCE' || dispB === 'DEUCE') && (
          <p className="text-center mt-2 text-xs font-rajdhani font-bold tracking-wider" style={{ color: '#fbbf24' }}>DEUCE</p>
        )}
      </GlassCard>

      {/* Scoring buttons */}
      <div className="grid grid-cols-2 gap-4">
        {(['A', 'B'] as const).map((team) => {
          const pt = team === 'A' ? pointA : pointB;
          return (
            <GlassCard key={team} className="p-5 space-y-3">
              <p className="font-bebas text-xl tracking-wider text-center" style={{ color: 'var(--text-primary)' }}>{team === 'A' ? liveScore.teamAName : liveScore.teamBName}</p>
              {liveScore.servingTeam === team && (
                <div className="text-center">
                  <span className="text-xs font-rajdhani font-bold tracking-wider" style={{ color: '#84cc16' }}>● SERVING</span>
                </div>
              )}
              <motion.button
                whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.96 }}
                onClick={() => scorePoint(team)}
                className="w-full py-5 font-bebas text-2xl tracking-wider rounded-2xl text-black"
                style={{ background: 'linear-gradient(135deg, #84cc16, #65a30d)', boxShadow: '0 0 25px rgba(132,204,22,0.3)' }}
              >
                WIN POINT
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => removePoint(team)}
                disabled={pt === 0}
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
