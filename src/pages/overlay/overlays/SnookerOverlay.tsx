import { motion } from 'framer-motion';
import type { LiveScore } from '../../../types';

interface Props { score: LiveScore; }

export default function SnookerOverlay({ score }: Props) {
  const extra = (score.extraData || {}) as { breakA?: number; breakB?: number };

  return (
    <div className="absolute bottom-0 left-0 right-0" style={{ padding: '0 40px 30px' }}>
      <div className="absolute top-0 right-10 flex items-center gap-2 px-4 py-2 rounded-b-xl" style={{ background: 'rgba(0,0,0,0.7)', border: '1px solid rgba(255,255,255,0.1)', borderTop: 'none' }}>
        <div className="w-5 h-5 rounded-md flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #00d4ff, #00ffea)' }}>
          <span className="text-black font-bold text-[8px]">TM</span>
        </div>
        <span className="text-white font-bebas text-sm tracking-widest">SPORTS NETWORK</span>
        <span className="text-red-400 text-[10px] font-rajdhani font-bold flex items-center gap-1">
          <span className="w-1.5 h-1.5 bg-red-400 rounded-full animate-[blinkDot_1.5s_ease-in-out_infinite]" /> LIVE
        </span>
      </div>

      <div className="relative overflow-hidden rounded-2xl">
        <div className="absolute inset-0" style={{ background: 'linear-gradient(135deg, rgba(0,0,0,0.9), rgba(0,20,10,0.94))', backdropFilter: 'blur(20px)', border: '1px solid rgba(34,197,94,0.3)', boxShadow: '0 0 40px rgba(34,197,94,0.1)' }} />
        <div className="absolute top-0 left-0 right-0 h-0.5" style={{ background: 'linear-gradient(90deg, transparent, #22c55e, rgba(255,215,0,0.8), transparent)' }} />

        <div className="relative px-6 py-4">
          <div className="absolute top-1.5 left-1/2 -translate-x-1/2">
            <span className="font-bebas text-[11px] tracking-[3px] px-3 py-0.5 rounded-b-lg bg-emerald-950/80 text-emerald-300">SNOOKER • FRAME {score.currentSet}</span>
          </div>

          <div className="flex items-center gap-6">
            <div className="flex-1">
              <p className="font-bebas text-2xl text-white tracking-wider">{score.teamAName}</p>
              <p className="text-yellow-400/70 text-xs font-rajdhani mt-0.5">Break: <span className="font-orbitron text-yellow-400">{extra.breakA || 0}</span></p>
              <p className="text-white/30 text-xs font-rajdhani mt-0.5">Frames: <span className="text-emerald-400 font-orbitron">{score.teamASets}</span></p>
            </div>

            <div className="flex items-center gap-5">
              <motion.span key={score.teamAScore} initial={{ scale: 1.3 }} animate={{ scale: 1 }} className="font-orbitron text-6xl font-black text-emerald-300" style={{ textShadow: '0 0 20px rgba(34,197,94,0.5)' }}>
                {score.teamAScore}
              </motion.span>
              <div className="text-center">
                <span className="text-yellow-400/40 font-orbitron text-2xl font-bold">-</span>
              </div>
              <motion.span key={score.teamBScore} initial={{ scale: 1.3 }} animate={{ scale: 1 }} className="font-orbitron text-6xl font-black text-emerald-300" style={{ textShadow: '0 0 20px rgba(34,197,94,0.5)' }}>
                {score.teamBScore}
              </motion.span>
            </div>

            <div className="flex-1 text-right">
              <p className="font-bebas text-2xl text-white tracking-wider">{score.teamBName}</p>
              <p className="text-yellow-400/70 text-xs font-rajdhani mt-0.5">Break: <span className="font-orbitron text-yellow-400">{extra.breakB || 0}</span></p>
              <p className="text-white/30 text-xs font-rajdhani mt-0.5">Frames: <span className="text-emerald-400 font-orbitron">{score.teamBSets}</span></p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
