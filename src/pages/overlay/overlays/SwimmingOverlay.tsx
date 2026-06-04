import { motion } from 'framer-motion';
import type { LiveScore } from '../../../types';

interface Props { score: LiveScore; }

export default function SwimmingOverlay({ score }: Props) {
  const extra = (score.extraData || {}) as { teamATime?: string; teamBTime?: string };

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
        <div className="absolute inset-0" style={{ background: 'linear-gradient(135deg, rgba(0,0,0,0.88), rgba(0,15,30,0.93))', backdropFilter: 'blur(20px)', border: '1px solid rgba(14,165,233,0.35)', boxShadow: '0 0 40px rgba(14,165,233,0.12)' }} />
        <div className="absolute top-0 left-0 right-0 h-0.5" style={{ background: 'linear-gradient(90deg, transparent, #0ea5e9, #7dd3fc, transparent)' }} />

        <div className="relative px-6 py-4">
          <div className="absolute top-1.5 left-1/2 -translate-x-1/2">
            <span className="font-bebas text-[11px] tracking-[3px] px-3 py-0.5 rounded-b-lg bg-sky-950/80 text-sky-300">SWIMMING</span>
          </div>

          <div className="flex items-center gap-6">
            <div className="flex-1">
              <p className="font-bebas text-2xl text-white tracking-wider">{score.teamAName}</p>
              {extra.teamATime && <p className="font-orbitron text-sm text-sky-300 mt-0.5">{extra.teamATime}</p>}
              <p className="text-white/30 text-xs font-rajdhani mt-0.5">Events Won: <span className="text-sky-400 font-orbitron">{score.teamAScore}</span></p>
            </div>

            <div className="text-center">
              <motion.div className="flex items-center gap-4">
                <span className="font-orbitron text-5xl font-black text-sky-300" style={{ textShadow: '0 0 20px rgba(14,165,233,0.5)' }}>{score.teamAScore}</span>
                <span className="text-white/20 font-orbitron text-2xl">:</span>
                <span className="font-orbitron text-5xl font-black text-sky-300" style={{ textShadow: '0 0 20px rgba(14,165,233,0.5)' }}>{score.teamBScore}</span>
              </motion.div>
            </div>

            <div className="flex-1 text-right">
              <p className="font-bebas text-2xl text-white tracking-wider">{score.teamBName}</p>
              {extra.teamBTime && <p className="font-orbitron text-sm text-sky-300 mt-0.5">{extra.teamBTime}</p>}
              <p className="text-white/30 text-xs font-rajdhani mt-0.5">Events Won: <span className="text-sky-400 font-orbitron">{score.teamBScore}</span></p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
