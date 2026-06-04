import { motion } from 'framer-motion';
import { useState, useEffect } from 'react';
import type { LiveScore } from '../../../types';
import { SPORT_CONFIGS } from '../../../types';

interface Props { score: LiveScore; }

function ScoreDigit({ value, color }: { value: number; color: string }) {
  const [prev, setPrev] = useState(value);

  useEffect(() => {
    if (value !== prev) {
      setTimeout(() => { setPrev(value); }, 400);
    }
  }, [value, prev]);

  return (
    <div className="relative overflow-hidden">
      <motion.span
        key={value}
        initial={{ y: -40, opacity: 0, scale: 1.3 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        transition={{ duration: 0.35, type: 'spring', damping: 15 }}
        className="font-orbitron text-7xl font-black leading-none block"
        style={{ color, textShadow: `0 0 20px ${color}80, 0 0 40px ${color}40` }}
      >
        {value}
      </motion.span>
    </div>
  );
}

export default function VolleyballOverlay({ score }: Props) {
  const cfg = SPORT_CONFIGS[score.sport];

  return (
    <div className="absolute bottom-0 left-0 right-0" style={{ padding: '0 40px 30px' }}>
      {/* TM Network top-right */}
      <div className="absolute top-0 right-10 flex items-center gap-2 px-4 py-2 rounded-b-xl" style={{ background: 'rgba(0,0,0,0.7)', border: '1px solid rgba(255,255,255,0.1)', borderTop: 'none' }}>
        <div className="w-5 h-5 rounded-md flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #00d4ff, #00ffea)' }}>
          <span className="text-black font-bold text-[8px]">TM</span>
        </div>
        <span className="text-white font-bebas text-sm tracking-widest">SPORTS NETWORK</span>
        <span className="text-red-400 text-[10px] font-rajdhani font-bold flex items-center gap-1">
          <span className="w-1.5 h-1.5 bg-red-400 rounded-full animate-[blinkDot_1.5s_ease-in-out_infinite]" />
          LIVE
        </span>
      </div>

      {/* Main scorebar */}
      <div className="relative" style={{ clipPath: 'polygon(0 0, calc(100% - 16px) 0, 100% 16px, 100% 100%, 16px 100%, 0 calc(100% - 16px))' }}>
        {/* Background */}
        <div className="absolute inset-0" style={{ background: `linear-gradient(135deg, rgba(0,0,0,0.88), rgba(10,20,40,0.92))`, backdropFilter: 'blur(20px)', border: `1px solid ${cfg.glowColor}40`, boxShadow: `0 0 40px ${cfg.glowColor}20, inset 0 0 40px rgba(0,0,0,0.3)` }} />

        {/* Top accent line */}
        <div className="absolute top-0 left-0 right-0 h-0.5" style={{ background: `linear-gradient(90deg, transparent, ${cfg.glowColor}, transparent)` }} />

        <div className="relative flex items-center justify-between px-6 py-4">
          {/* Sport badge */}
          <div className="absolute top-2 left-1/2 -translate-x-1/2">
            <span className="font-bebas text-xs tracking-[3px] px-3 py-0.5 rounded-b-lg" style={{ background: `${cfg.primaryColor}60`, color: cfg.accentColor, border: `1px solid ${cfg.glowColor}30`, borderTop: 'none' }}>
              {cfg.label.toUpperCase()}
            </span>
          </div>

          {/* Team A */}
          <div className="flex items-center gap-4 flex-1">
            {score.teamALogo && (
              <img src={score.teamALogo} alt="" className="w-12 h-12 rounded-xl object-cover" style={{ border: `2px solid ${cfg.glowColor}40` }} />
            )}
            <div>
              <p className="font-bebas text-2xl text-white tracking-wider leading-none">{score.teamAName}</p>
              {score.servingTeam === 'A' && (
                <span className="text-[10px] font-rajdhani font-bold tracking-wider" style={{ color: cfg.accentColor }}>● SERVING</span>
              )}
            </div>
          </div>

          {/* Scores center */}
          <div className="flex items-center gap-5 px-8">
            <ScoreDigit value={score.teamAScore} color={cfg.glowColor} />
            <div className="text-center">
              <div className="text-white/20 font-orbitron text-2xl font-bold leading-none">:</div>
              <div className="mt-1 text-center">
                <span className="font-orbitron text-xs text-white/50 tracking-widest">SET {score.currentSet}</span>
              </div>
              <div className="flex gap-2 mt-1 justify-center">
                <span className="font-orbitron text-xs" style={{ color: cfg.accentColor }}>{score.teamASets}</span>
                <span className="text-white/20 text-xs font-orbitron">-</span>
                <span className="font-orbitron text-xs" style={{ color: cfg.accentColor }}>{score.teamBSets}</span>
              </div>
            </div>
            <ScoreDigit value={score.teamBScore} color={cfg.glowColor} />
          </div>

          {/* Team B */}
          <div className="flex items-center gap-4 flex-1 justify-end">
            <div className="text-right">
              <p className="font-bebas text-2xl text-white tracking-wider leading-none">{score.teamBName}</p>
              {score.servingTeam === 'B' && (
                <span className="text-[10px] font-rajdhani font-bold tracking-wider" style={{ color: cfg.accentColor }}>● SERVING</span>
              )}
            </div>
            {score.teamBLogo && (
              <img src={score.teamBLogo} alt="" className="w-12 h-12 rounded-xl object-cover" style={{ border: `2px solid ${cfg.glowColor}40` }} />
            )}
          </div>
        </div>

        {/* Timeout indicators */}
        <div className="absolute bottom-2 left-6 flex gap-1.5">
          {[...Array(2)].map((_, i) => (
            <div key={i} className="w-2 h-2 rounded-full" style={{ background: i < score.timeout.A ? cfg.glowColor : 'rgba(255,255,255,0.15)', boxShadow: i < score.timeout.A ? `0 0 6px ${cfg.glowColor}` : 'none' }} />
          ))}
        </div>
        <div className="absolute bottom-2 right-6 flex gap-1.5">
          {[...Array(2)].map((_, i) => (
            <div key={i} className="w-2 h-2 rounded-full" style={{ background: i < score.timeout.B ? cfg.glowColor : 'rgba(255,255,255,0.15)', boxShadow: i < score.timeout.B ? `0 0 6px ${cfg.glowColor}` : 'none' }} />
          ))}
        </div>
      </div>
    </div>
  );
}
