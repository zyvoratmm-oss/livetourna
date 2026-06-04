import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, useAnimation } from 'framer-motion';
import type { OverlayContext } from '../OverlayPage';

interface Props { ctx: OverlayContext; }

// Shuttlecock SVG icon
function Shuttle({ glowing }: { glowing?: boolean }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" style={{ filter: glowing ? 'drop-shadow(0 0 6px #06b6d4)' : 'none' }}>
      <ellipse cx="12" cy="16" rx="5" ry="3" fill={glowing ? '#06b6d4' : 'rgba(255,255,255,0.5)'} />
      <line x1="12" y1="13" x2="8" y2="4" stroke={glowing ? '#06b6d4' : 'rgba(255,255,255,0.4)'} strokeWidth="1.5" strokeLinecap="round" />
      <line x1="12" y1="13" x2="12" y2="3" stroke={glowing ? '#00ffea' : 'rgba(255,255,255,0.4)'} strokeWidth="1.5" strokeLinecap="round" />
      <line x1="12" y1="13" x2="16" y2="4" stroke={glowing ? '#06b6d4' : 'rgba(255,255,255,0.4)'} strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="12" cy="16" r="2" fill={glowing ? '#00ffea' : 'rgba(255,255,255,0.7)'} />
    </svg>
  );
}

// Rotating sponsor / social rail item
function SideRail({ items, side }: { items: string[]; side: 'left' | 'right' }) {
  const [idx, setIdx] = useState(0);
  useEffect(() => {
    if (items.length <= 1) return;
    const t = setInterval(() => setIdx(i => (i + 1) % items.length), 4000);
    return () => clearInterval(t);
  }, [items.length]);

  if (!items.length) return null;

  return (
    <div
      className="absolute top-1/2 -translate-y-1/2 flex flex-col items-center gap-2"
      style={{ [side]: 20, width: 56 }}
    >
      <div className="w-full rounded-xl overflow-hidden" style={{
        background: 'rgba(0,0,0,0.65)',
        border: '1px solid rgba(0,212,255,0.2)',
        backdropFilter: 'blur(12px)',
        boxShadow: '0 0 20px rgba(0,212,255,0.08)',
      }}>
        <AnimatePresence mode="wait">
          <motion.div
            key={idx}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.5 }}
            className="p-3 text-center"
          >
            <p className="text-[#00d4ff] text-[9px] font-rajdhani font-bold tracking-widest break-words">{items[idx]}</p>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

// Player avatar circle
function PlayerAvatar({ photo, name, color, size = 36 }: { photo?: string; name: string; color: string; size?: number }) {
  return (
    <div
      className="rounded-full overflow-hidden flex-shrink-0 flex items-center justify-center font-bebas text-white"
      style={{
        width: size,
        height: size,
        border: `2px solid ${color}`,
        boxShadow: `0 0 10px ${color}60`,
        background: photo ? undefined : `${color}30`,
        fontSize: size * 0.38,
      }}
    >
      {photo
        ? <img src={photo} alt={name} className="w-full h-full object-cover" />
        : name.charAt(0).toUpperCase()
      }
    </div>
  );
}

// HUD scanline canvas overlay
function Scanlines() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    canvas.width = canvas.offsetWidth;
    canvas.height = canvas.offsetHeight;
    for (let y = 0; y < canvas.height; y += 4) {
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.fillRect(0, y, canvas.width, 1);
    }
  }, []);
  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full pointer-events-none"
      style={{ opacity: 0.35, mixBlendMode: 'multiply' }}
    />
  );
}

export default function BadmintonOverlay({ ctx }: Props) {
  const { liveScore: score, tournament, teamA, teamB, playersA, playersB, sponsors } = ctx;

  const colorA = teamA?.jerseyColor ?? '#06b6d4';
  const colorB = teamB?.jerseyColor ?? '#0ea5e9';
  const glowCyan = '#06b6d4';

  // Score flash animations
  const ctrlA = useAnimation();
  const ctrlB = useAnimation();
  const prevA = useRef(score.teamAScore);
  const prevB = useRef(score.teamBScore);

  useEffect(() => {
    if (score.teamAScore !== prevA.current) {
      prevA.current = score.teamAScore;
      ctrlA.start({ scale: [1, 1.5, 1], textShadow: [`0 0 20px ${colorA}60`, `0 0 60px ${colorA}`, `0 0 20px ${colorA}60`] });
    }
  }, [score.teamAScore]);

  useEffect(() => {
    if (score.teamBScore !== prevB.current) {
      prevB.current = score.teamBScore;
      ctrlB.start({ scale: [1, 1.5, 1], textShadow: [`0 0 20px ${colorB}60`, `0 0 60px ${colorB}`, `0 0 20px ${colorB}60`] });
    }
  }, [score.teamBScore]);

  // Shuttle trail animation state
  const [shuttlePos, setShuttlePos] = useState<'left' | 'right' | 'center'>(
    score.servingTeam === 'A' ? 'left' : score.servingTeam === 'B' ? 'right' : 'center'
  );
  useEffect(() => {
    setShuttlePos(score.servingTeam === 'A' ? 'left' : score.servingTeam === 'B' ? 'right' : 'center');
  }, [score.servingTeam]);

  const sponsorNames = sponsors.map(s => s.name);
  const sideItems = [
    ...(sponsorNames.length ? sponsorNames : []),
    '#PCOlympiad',
    '@TMSportsLive',
    'tmsl.live',
  ];

  const isCompleted = score.status === 'completed';

  // Set history pills
  const sets = score.setScores ?? [];

  return (
    <div className="absolute inset-0 w-full h-full overflow-hidden pointer-events-none" style={{ background: 'transparent' }}>

      {/* ───── TOP LEFT: Tournament branding ───── */}
      <motion.div
        initial={{ opacity: 0, x: -40 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.8, ease: 'easeOut' }}
        className="absolute top-6 left-8 flex items-center gap-3"
      >
        {/* Glowing circular logo frame */}
        <div className="relative flex-shrink-0">
          <div
            className="w-[72px] h-[72px] rounded-full overflow-hidden flex items-center justify-center"
            style={{
              background: 'rgba(0,0,0,0.7)',
              border: `2px solid ${glowCyan}`,
              boxShadow: `0 0 0 4px ${glowCyan}20, 0 0 25px ${glowCyan}50`,
              backdropFilter: 'blur(10px)',
            }}
          >
            {tournament?.logo
              ? <img src={tournament.logo} alt="" className="w-full h-full object-cover" />
              : <span className="font-bebas text-xl text-[#00d4ff]">PC</span>
            }
          </div>
          {/* Pulse ring */}
          <motion.div
            className="absolute inset-0 rounded-full"
            animate={{ scale: [1, 1.3, 1], opacity: [0.6, 0, 0.6] }}
            transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
            style={{ border: `2px solid ${glowCyan}`, pointerEvents: 'none' }}
          />
        </div>
        {/* Name + sponsor badge */}
        <div
          className="px-4 py-2.5 rounded-xl"
          style={{
            background: 'rgba(0,0,0,0.72)',
            border: `1px solid ${glowCyan}30`,
            backdropFilter: 'blur(16px)',
            boxShadow: `0 0 20px ${glowCyan}10`,
          }}
        >
          <p className="font-bebas text-[22px] text-white tracking-[3px] leading-none">
            {tournament?.name ?? 'PC OLYMPIAD'}
          </p>
          <p className="font-rajdhani text-[10px] text-[#00d4ff] tracking-[2px] mt-0.5 font-bold uppercase">
            Badminton · Live Broadcast
          </p>
        </div>
      </motion.div>

      {/* ───── TOP RIGHT: TM SPORTS LIVE branding ───── */}
      <motion.div
        initial={{ opacity: 0, x: 40 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.8, ease: 'easeOut' }}
        className="absolute top-6 right-8 flex items-center gap-3"
      >
        <div
          className="flex items-center gap-3 px-5 py-3 rounded-xl"
          style={{
            background: 'rgba(0,0,0,0.75)',
            border: '1px solid rgba(0,212,255,0.25)',
            backdropFilter: 'blur(16px)',
            boxShadow: '0 0 30px rgba(0,212,255,0.12)',
          }}
        >
          {/* Animated signal bars */}
          <div className="flex items-end gap-[3px] h-5">
            {[0.4, 0.65, 0.85, 1].map((h, i) => (
              <motion.div
                key={i}
                className="w-[3px] rounded-sm"
                style={{ height: `${h * 20}px`, background: `${glowCyan}` }}
                animate={{ opacity: [0.4, 1, 0.4] }}
                transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.2 }}
              />
            ))}
          </div>
          <div>
            <p className="font-bebas text-[18px] text-white tracking-[3px] leading-none">TM SPORTS LIVE</p>
            <p className="font-rajdhani text-[9px] font-bold tracking-[2px] text-[#00d4ff] mt-0.5">OFFICIAL BROADCAST</p>
          </div>
          {/* LIVE badge */}
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg" style={{ background: 'rgba(239,68,68,0.2)', border: '1px solid rgba(239,68,68,0.4)' }}>
            <motion.div
              className="w-2 h-2 rounded-full bg-red-400"
              animate={{ opacity: [1, 0.2, 1] }}
              transition={{ duration: 1.2, repeat: Infinity }}
            />
            <span className="font-bebas text-sm text-red-400 tracking-widest">LIVE</span>
          </div>
        </div>
      </motion.div>

      {/* ───── SIDE RAILS ───── */}
      <SideRail items={sideItems} side="left" />
      <SideRail items={sideItems.slice().reverse()} side="right" />

      {/* ───── BOTTOM SCOREBOARD (bottom-third) ───── */}
      <div
        className="absolute left-0 right-0"
        style={{ bottom: 28, padding: '0 80px' }}
      >
        {/* Set history strip above scorebar */}
        {sets.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex justify-center gap-3 mb-2"
          >
            {sets.map((s, i) => (
              <div key={i} className="flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-orbitron font-bold"
                style={{
                  background: 'rgba(0,0,0,0.65)',
                  border: `1px solid ${glowCyan}25`,
                  color: s.a > s.b ? colorA : colorB,
                }}>
                <span>G{i + 1}</span>
                <span className="text-white/50 mx-1">·</span>
                <span style={{ color: s.a > s.b ? colorA : 'rgba(255,255,255,0.5)' }}>{s.a}</span>
                <span className="text-white/30 mx-0.5">–</span>
                <span style={{ color: s.b > s.a ? colorB : 'rgba(255,255,255,0.5)' }}>{s.b}</span>
              </div>
            ))}
          </motion.div>
        )}

        {/* Main scorebar container */}
        <div className="relative overflow-hidden" style={{ borderRadius: 16 }}>

          {/* Glassmorphism background */}
          <div
            className="absolute inset-0"
            style={{
              background: 'linear-gradient(135deg, rgba(0,4,16,0.92) 0%, rgba(0,12,28,0.95) 50%, rgba(0,4,16,0.92) 100%)',
              backdropFilter: 'blur(24px)',
            }}
          />

          {/* Neon border */}
          <div
            className="absolute inset-0 rounded-2xl"
            style={{
              border: `1px solid ${glowCyan}45`,
              boxShadow: `0 0 0 1px ${glowCyan}15, 0 0 50px ${glowCyan}18, inset 0 0 40px rgba(0,212,255,0.04)`,
              pointerEvents: 'none',
            }}
          />

          {/* Top edge glow line */}
          <div className="absolute top-0 left-[10%] right-[10%] h-[1px]"
            style={{ background: `linear-gradient(90deg, transparent, ${glowCyan}, transparent)` }} />

          {/* Bottom edge glow line */}
          <div className="absolute bottom-0 left-[20%] right-[20%] h-[1px]"
            style={{ background: `linear-gradient(90deg, transparent, ${glowCyan}60, transparent)` }} />

          {/* Esports angular corner cuts */}
          <div className="absolute top-0 left-0 w-8 h-8 pointer-events-none"
            style={{ background: `linear-gradient(135deg, ${glowCyan}30 0%, transparent 60%)` }} />
          <div className="absolute top-0 right-0 w-8 h-8 pointer-events-none"
            style={{ background: `linear-gradient(225deg, ${glowCyan}30 0%, transparent 60%)` }} />
          <div className="absolute bottom-0 left-0 w-8 h-8 pointer-events-none"
            style={{ background: `linear-gradient(45deg, ${glowCyan}20 0%, transparent 60%)` }} />
          <div className="absolute bottom-0 right-0 w-8 h-8 pointer-events-none"
            style={{ background: `linear-gradient(315deg, ${glowCyan}20 0%, transparent 60%)` }} />

          {/* Scanlines effect */}
          <Scanlines />

          {/* Content */}
          <div className="relative flex items-stretch" style={{ minHeight: 110 }}>

            {/* ── TEAM A (left) ── */}
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className="flex-1 flex items-center gap-4 px-6 py-4"
              style={{ borderRight: `1px solid ${glowCyan}20` }}
            >
              {/* Team color bar */}
              <div className="absolute left-0 top-4 bottom-4 w-[3px] rounded-r-full"
                style={{ background: colorA, boxShadow: `0 0 12px ${colorA}` }} />

              {/* Logo */}
              {(score.teamALogo || teamA?.logo) && (
                <motion.div
                  className="relative flex-shrink-0"
                  whileHover={{ scale: 1.05 }}
                >
                  <img
                    src={score.teamALogo ?? teamA?.logo}
                    alt={score.teamAName}
                    className="object-cover rounded-xl"
                    style={{
                      width: 58,
                      height: 58,
                      border: `2px solid ${colorA}60`,
                      boxShadow: `0 0 18px ${colorA}40`,
                    }}
                  />
                </motion.div>
              )}

              {/* Players + team name */}
              <div className="flex-1 min-w-0">
                <p className="font-bebas text-[22px] text-white tracking-[2px] leading-none truncate"
                  style={{ textShadow: `0 0 20px ${colorA}40` }}>
                  {score.teamAName}
                </p>
                {/* Doubles player photos + names */}
                {playersA.length > 0 && (
                  <div className="flex items-center gap-2 mt-1.5">
                    <div className="flex -space-x-2">
                      {playersA.slice(0, 2).map((p, i) => (
                        <PlayerAvatar key={i} photo={p.photo} name={p.name} color={colorA} size={28} />
                      ))}
                    </div>
                    <div className="min-w-0">
                      {playersA.slice(0, 2).map((p, i) => (
                        <p key={i} className="text-white/60 font-rajdhani text-[11px] leading-tight truncate font-semibold">{p.name}</p>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Serving indicator */}
              <AnimatePresence>
                {score.servingTeam === 'A' && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.6 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.6 }}
                    className="flex flex-col items-center gap-1 flex-shrink-0"
                  >
                    <motion.div
                      animate={{ y: [-3, 3, -3] }}
                      transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }}
                    >
                      <Shuttle glowing />
                    </motion.div>
                    <span className="font-rajdhani text-[9px] font-bold tracking-wider" style={{ color: glowCyan }}>SERVE</span>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>

            {/* ── CENTER SCOREBOARD ── */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="flex flex-col items-center justify-center px-8 py-3 flex-shrink-0"
              style={{ minWidth: 240 }}
            >
              {/* Game label */}
              <div className="mb-1">
                <span
                  className="font-bebas text-[11px] tracking-[4px] px-4 py-0.5 rounded-full"
                  style={{ background: `${glowCyan}18`, color: glowCyan, border: `1px solid ${glowCyan}35` }}
                >
                  {isCompleted ? 'MATCH COMPLETE' : `GAME ${score.currentSet ?? 1}`}
                </span>
              </div>

              {/* Main score display */}
              <div className="flex items-center gap-3">
                {/* Score A */}
                <motion.div
                  animate={ctrlA}
                  className="font-orbitron font-black leading-none"
                  style={{
                    fontSize: 62,
                    color: colorA,
                    textShadow: `0 0 24px ${colorA}80`,
                    minWidth: 72,
                    textAlign: 'center',
                  }}
                >
                  {score.teamAScore}
                </motion.div>

                {/* Separator */}
                <div className="flex flex-col items-center gap-1">
                  <div className="font-orbitron text-[28px] font-black text-white/15">:</div>
                  {/* Sets won */}
                  <div className="flex items-center gap-1.5">
                    <span className="font-orbitron text-[13px] font-bold" style={{ color: colorA }}>{score.teamASets ?? 0}</span>
                    <span className="text-white/20 font-orbitron text-xs">–</span>
                    <span className="font-orbitron text-[13px] font-bold" style={{ color: colorB }}>{score.teamBSets ?? 0}</span>
                  </div>
                  <span className="font-rajdhani text-[9px] text-white/30 tracking-widest font-bold">SETS</span>
                </div>

                {/* Score B */}
                <motion.div
                  animate={ctrlB}
                  className="font-orbitron font-black leading-none"
                  style={{
                    fontSize: 62,
                    color: colorB,
                    textShadow: `0 0 24px ${colorB}80`,
                    minWidth: 72,
                    textAlign: 'center',
                  }}
                >
                  {score.teamBScore}
                </motion.div>
              </div>

              {/* Status badge */}
              <div className="mt-1">
                {isCompleted ? (
                  <span className="font-bebas text-[11px] tracking-widest text-yellow-400 px-3 py-0.5 rounded-full"
                    style={{ background: 'rgba(234,179,8,0.12)', border: '1px solid rgba(234,179,8,0.3)' }}>
                    MATCH OVER
                  </span>
                ) : (
                  <div className="flex items-center gap-1.5">
                    <motion.div
                      className="w-1.5 h-1.5 rounded-full bg-red-400"
                      animate={{ opacity: [1, 0.2, 1] }}
                      transition={{ duration: 1.0, repeat: Infinity }}
                    />
                    <span className="font-rajdhani text-[10px] font-bold tracking-[2px] text-red-400">LIVE</span>
                  </div>
                )}
              </div>
            </motion.div>

            {/* ── TEAM B (right) ── */}
            <motion.div
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className="flex-1 flex items-center gap-4 px-6 py-4 justify-end"
              style={{ borderLeft: `1px solid ${glowCyan}20` }}
            >
              {/* Team color bar */}
              <div className="absolute right-0 top-4 bottom-4 w-[3px] rounded-l-full"
                style={{ background: colorB, boxShadow: `0 0 12px ${colorB}` }} />

              {/* Serving indicator */}
              <AnimatePresence>
                {score.servingTeam === 'B' && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.6 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.6 }}
                    className="flex flex-col items-center gap-1 flex-shrink-0"
                  >
                    <motion.div
                      animate={{ y: [-3, 3, -3] }}
                      transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }}
                    >
                      <Shuttle glowing />
                    </motion.div>
                    <span className="font-rajdhani text-[9px] font-bold tracking-wider" style={{ color: glowCyan }}>SERVE</span>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Players + team name */}
              <div className="flex-1 min-w-0 text-right">
                <p className="font-bebas text-[22px] text-white tracking-[2px] leading-none truncate"
                  style={{ textShadow: `0 0 20px ${colorB}40` }}>
                  {score.teamBName}
                </p>
                {playersB.length > 0 && (
                  <div className="flex items-center gap-2 mt-1.5 justify-end">
                    <div className="min-w-0 text-right">
                      {playersB.slice(0, 2).map((p, i) => (
                        <p key={i} className="text-white/60 font-rajdhani text-[11px] leading-tight truncate font-semibold">{p.name}</p>
                      ))}
                    </div>
                    <div className="flex -space-x-2 flex-shrink-0">
                      {playersB.slice(0, 2).map((p, i) => (
                        <PlayerAvatar key={i} photo={p.photo} name={p.name} color={colorB} size={28} />
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Logo */}
              {(score.teamBLogo || teamB?.logo) && (
                <motion.div className="relative flex-shrink-0">
                  <img
                    src={score.teamBLogo ?? teamB?.logo}
                    alt={score.teamBName}
                    className="object-cover rounded-xl"
                    style={{
                      width: 58,
                      height: 58,
                      border: `2px solid ${colorB}60`,
                      boxShadow: `0 0 18px ${colorB}40`,
                    }}
                  />
                </motion.div>
              )}
            </motion.div>

          </div>{/* end content flex */}
        </div>{/* end scorebar */}

        {/* Bottom watermark */}
        <div className="flex items-center justify-center gap-2 mt-2">
          <div className="w-3 h-3 rounded-sm flex items-center justify-center"
            style={{ background: 'linear-gradient(135deg, #00d4ff, #00ffea)' }}>
            <span className="text-black font-black text-[6px]">TM</span>
          </div>
          <span className="font-rajdhani text-[10px] text-white/25 tracking-widest">
            TM SPORTS NETWORK · POWERED BY TMSN BROADCAST ENGINE
          </span>
        </div>

      </div>{/* end bottom section */}

      {/* ───── Subtle shuttle motion trail (decorative) ───── */}
      <AnimatePresence>
        <motion.div
          key={shuttlePos}
          className="absolute pointer-events-none"
          style={{ bottom: 180, left: shuttlePos === 'left' ? '15%' : shuttlePos === 'right' ? '75%' : '50%' }}
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: [0, 0.25, 0], scale: [0.5, 1, 0.5], y: [-20, -60, -20] }}
          transition={{ duration: 1.8, ease: 'easeOut' }}
        >
          <Shuttle />
        </motion.div>
      </AnimatePresence>

    </div>
  );
}
