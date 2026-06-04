import { motion } from 'framer-motion';
import type { LiveScore } from '../../../types';

interface Props { score: LiveScore; }

const POINT_LABELS = ['0', '15', '30', '40', 'ADV'];

export default function TennisOverlay({ score }: Props) {
  const extra = (score.extraData || {}) as { pointA?: number; pointB?: number; isTiebreak?: boolean };
  const pointA = extra.pointA ?? 0;
  const pointB = extra.pointB ?? 0;
  const isTiebreak = extra.isTiebreak ?? false;

  const dispPoint = (p: number) => isTiebreak ? String(p) : (POINT_LABELS[Math.min(p, 4)] || '0');

  return (
    <div className="absolute bottom-0 left-0 right-0" style={{ padding: '0 40px 30px' }}>
      {/* TM Logo */}
      <div className="absolute top-0 right-10 flex items-center gap-2 px-4 py-2 rounded-b-xl" style={{ background: 'rgba(0,0,0,0.7)', border: '1px solid rgba(255,255,255,0.1)', borderTop: 'none' }}>
        <div className="w-5 h-5 rounded-md flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #00d4ff, #00ffea)' }}>
          <span className="text-black font-bold text-[8px]">TM</span>
        </div>
        <span className="text-white font-bebas text-sm tracking-widest">SPORTS NETWORK</span>
        <span className="text-red-400 text-[10px] font-rajdhani font-bold flex items-center gap-1">
          <span className="w-1.5 h-1.5 bg-red-400 rounded-full animate-[blinkDot_1.5s_ease-in-out_infinite]" /> LIVE
        </span>
      </div>

      <div className="relative overflow-hidden" style={{ borderRadius: 16 }}>
        <div className="absolute inset-0" style={{ background: 'linear-gradient(135deg, rgba(0,0,0,0.9), rgba(10,20,5,0.95))', backdropFilter: 'blur(20px)', border: '1px solid rgba(132,204,22,0.3)', boxShadow: '0 0 40px rgba(132,204,22,0.1)' }} />
        <div className="absolute top-0 left-0 right-0 h-0.5" style={{ background: 'linear-gradient(90deg, transparent, #84cc16, transparent)' }} />

        <div className="relative grid grid-cols-[1fr_auto] gap-0">
          {/* Players */}
          {(['A', 'B'] as const).map((team) => (
            <div key={team} className="flex items-center gap-4 px-6 py-3 border-b border-white/05 last:border-0">
              <div className="flex-1">
                <p className="font-bebas text-2xl text-white tracking-wider leading-none">
                  {team === 'A' ? score.teamAName : score.teamBName}
                </p>
              </div>
              {/* Set scores */}
              <div className="flex gap-3">
                {score.setScores.map((s, i) => (
                  <div key={i} className="w-7 text-center">
                    <span className="font-orbitron text-sm font-bold" style={{ color: (team === 'A' ? s.a : s.b) > (team === 'A' ? s.b : s.a) ? '#84cc16' : 'rgba(255,255,255,0.3)' }}>
                      {team === 'A' ? s.a : s.b}
                    </span>
                  </div>
                ))}
              </div>
              {/* Current game */}
              <div className="w-16 text-center border-l border-white/10 pl-3">
                <motion.span
                  key={team === 'A' ? score.teamAScore : score.teamBScore}
                  initial={{ scale: 1.3 }}
                  animate={{ scale: 1 }}
                  className="font-orbitron text-xl font-bold text-white"
                >
                  {team === 'A' ? score.teamAScore : score.teamBScore}
                </motion.span>
              </div>
              {/* Current point */}
              <div className="w-16 text-center border-l border-white/10 pl-3">
                <span className="font-orbitron text-xl font-bold" style={{ color: '#84cc16' }}>
                  {dispPoint(team === 'A' ? pointA : pointB)}
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Column headers */}
        <div className="absolute top-1 right-0 flex gap-3 pr-4">
          <div className="w-16 text-center"><span className="text-white/25 text-[9px] font-rajdhani font-bold tracking-widest">GAME</span></div>
          <div className="w-16 text-center"><span className="text-white/25 text-[9px] font-rajdhani font-bold tracking-widest">{isTiebreak ? 'TB' : 'PTS'}</span></div>
        </div>

        {isTiebreak && (
          <div className="px-6 py-1 text-center">
            <span className="text-xs font-rajdhani font-bold tracking-[3px] text-yellow-400">TIEBREAK</span>
          </div>
        )}
      </div>
    </div>
  );
}
