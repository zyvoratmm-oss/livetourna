import { useState, useEffect, useRef } from 'react';
import { Play, Pause, RotateCcw, Flag, CheckCircle } from 'lucide-react';
import GlassCard from '../ui/GlassCard';
import Button from '../ui/Button';
import { updateDocument, liveScoresCol } from '../../lib/firestore';
import type { LiveScore } from '../../types';
import { motion } from 'framer-motion';

interface Props { liveScore: LiveScore; fixtureId: string; }

function formatTime(ms: number) {
  const m = Math.floor(ms / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  const cs = Math.floor((ms % 1000) / 10);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
}

function parseManualTime(val: string): number | null {
  // Accept MM:SS or M:SS or MM:SS.cc
  const match = val.trim().match(/^(\d+):(\d{1,2})(?:\.(\d{1,2}))?$/);
  if (!match) return null;
  const mins = parseInt(match[1], 10);
  const secs = parseInt(match[2], 10);
  const cs = match[3] ? parseInt(match[3].padEnd(2, '0'), 10) : 0;
  if (secs >= 60 || cs >= 100) return null;
  return mins * 60000 + secs * 1000 + cs * 10;
}

export default function SwimmingController({ liveScore }: Props) {
  const extra = (liveScore.extraData || {}) as { scoringMode?: string; teamATime?: string; teamBTime?: string };
  const isManual = extra.scoringMode === 'manual';

  // ── Manual mode state ──
  const [manualA, setManualA] = useState('');
  const [manualB, setManualB] = useState('');
  const [saving, setSaving] = useState(false);

  // ── Stopwatch mode state ──
  const [running, setRunning] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [laps, setLaps] = useState<number[]>([]);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (running) {
      intervalRef.current = setInterval(() => setElapsed(e => e + 10), 10);
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current);
    }
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [running]);

  async function saveManualTimes() {
    const msA = parseManualTime(manualA);
    const msB = parseManualTime(manualB);
    if (msA === null || msB === null) {
      alert('Enter times in MM:SS or MM:SS.cc format (e.g. 01:23 or 01:23.45)');
      return;
    }
    setSaving(true);
    try {
      // Lowest time wins
      const winner: 'A' | 'B' = msA <= msB ? 'A' : 'B';
      await updateDocument(liveScoresCol, liveScore.id, {
        teamAScore: winner === 'A' ? 1 : 0,
        teamBScore: winner === 'B' ? 1 : 0,
        teamASets: winner === 'A' ? 1 : 0,
        teamBSets: winner === 'B' ? 1 : 0,
        setScores: [{ a: winner === 'A' ? 1 : 0, b: winner === 'B' ? 1 : 0 }],
        extraData: { ...extra, teamATime: manualA, teamBTime: manualB, manualWinner: winner },
        updatedAt: new Date().toISOString(),
      });
    } finally {
      setSaving(false);
    }
  }

  async function finishRace(team: 'A' | 'B') {
    setRunning(false);
    const timeStr = formatTime(elapsed);
    const update = team === 'A'
      ? { teamAScore: liveScore.teamAScore + 1, teamASets: liveScore.teamASets + 1, extraData: { ...extra, teamATime: timeStr }, updatedAt: new Date().toISOString() }
      : { teamBScore: liveScore.teamBScore + 1, teamBSets: liveScore.teamBSets + 1, extraData: { ...extra, teamBTime: timeStr }, updatedAt: new Date().toISOString() };
    await updateDocument(liveScoresCol, liveScore.id, update);
  }

  if (isManual) {
    const savedA = extra.teamATime;
    const savedB = extra.teamBTime;
    return (
      <div className="space-y-4">
        <GlassCard className="p-6" neonColor="cyan">
          <p className="text-xs font-rajdhani font-bold tracking-widest uppercase mb-4 text-center" style={{ color: 'var(--text-muted)' }}>
            MANUAL TIME ENTRY · Lowest Time Wins
          </p>

          {savedA && savedB && (
            <div className="mb-4 p-3 rounded-xl text-center" style={{ background: 'rgba(34,197,94,0.1)', border: '1px solid rgba(34,197,94,0.3)' }}>
              <p className="font-rajdhani font-bold text-sm text-green-400">Times Recorded</p>
              <div className="flex justify-center gap-8 mt-2">
                <div className="text-center">
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{liveScore.teamAName}</p>
                  <p className="font-orbitron text-lg" style={{ color: '#0ea5e9' }}>{savedA}</p>
                </div>
                <div className="text-center">
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{liveScore.teamBName}</p>
                  <p className="font-orbitron text-lg" style={{ color: '#0ea5e9' }}>{savedB}</p>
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
                type="text"
                value={manualA}
                onChange={e => setManualA(e.target.value)}
                placeholder="00:00.00"
                className="w-full px-3 py-2 rounded-xl text-sm font-orbitron text-center"
                style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(14,165,233,0.4)', color: '#0ea5e9' }}
              />
            </div>
            <div>
              <label className="text-xs font-rajdhani font-semibold tracking-widest uppercase mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
                {liveScore.teamBName}
              </label>
              <input
                type="text"
                value={manualB}
                onChange={e => setManualB(e.target.value)}
                placeholder="00:00.00"
                className="w-full px-3 py-2 rounded-xl text-sm font-orbitron text-center"
                style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(14,165,233,0.4)', color: '#0ea5e9' }}
              />
            </div>
          </div>
          <p className="text-xs font-rajdhani text-center mt-2" style={{ color: 'var(--text-muted)' }}>Format: MM:SS or MM:SS.cc (e.g. 01:23.45)</p>

          <div className="flex justify-center mt-4">
            <Button
              variant="success"
              size="md"
              icon={<CheckCircle size={16} />}
              loading={saving}
              onClick={saveManualTimes}
              disabled={!manualA.trim() || !manualB.trim()}
            >
              Save Times & Determine Winner
            </Button>
          </div>
        </GlassCard>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Timer */}
      <GlassCard className="p-8 text-center" neonColor="cyan">
        <motion.div
          animate={running ? { textShadow: ['0 0 10px #0ea5e9', '0 0 30px #0ea5e9', '0 0 10px #0ea5e9'] } : {}}
          transition={{ duration: 1, repeat: Infinity }}
          className="font-orbitron text-6xl font-bold mb-4"
          style={{ color: '#0ea5e9' }}
        >
          {formatTime(elapsed)}
        </motion.div>
        <div className="flex justify-center gap-3">
          <Button
            variant={running ? 'danger' : 'success'}
            size="md"
            icon={running ? <Pause size={16} /> : <Play size={16} />}
            onClick={() => setRunning(!running)}
          >
            {running ? 'Pause' : 'Start'}
          </Button>
          <Button variant="ghost" size="md" icon={<RotateCcw size={16} />} onClick={() => { setRunning(false); setElapsed(0); setLaps([]); }}>
            Reset
          </Button>
          {running && (
            <Button variant="neon" size="md" icon={<Flag size={16} />} onClick={() => setLaps(l => [...l, elapsed])}>
              Lap
            </Button>
          )}
        </div>
      </GlassCard>

      {/* Laps */}
      {laps.length > 0 && (
        <GlassCard className="p-4">
          <p className="text-xs font-rajdhani font-bold tracking-widest uppercase mb-3" style={{ color: 'var(--text-muted)' }}>LAP TIMES</p>
          <div className="flex flex-wrap gap-2">
            {laps.map((l, i) => (
              <span key={i} className="font-orbitron text-sm text-[#0ea5e9] bg-[rgba(14,165,233,0.1)] border border-[rgba(14,165,233,0.3)] px-3 py-1 rounded-lg">
                L{i + 1}: {formatTime(l)}
              </span>
            ))}
          </div>
        </GlassCard>
      )}

      {/* Finish */}
      <GlassCard className="p-4">
        <p className="text-xs font-rajdhani font-bold tracking-widest uppercase mb-3" style={{ color: 'var(--text-muted)' }}>MARK FINISH</p>
        <div className="grid grid-cols-2 gap-3">
          {(['A', 'B'] as const).map((team) => (
            <motion.button
              key={team}
              whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.96 }}
              onClick={() => finishRace(team)}
              className="py-4 rounded-xl font-bebas text-lg tracking-wider text-black"
              style={{ background: 'linear-gradient(135deg, #0ea5e9, #0284c7)', boxShadow: '0 0 20px rgba(14,165,233,0.3)' }}
            >
              {team === 'A' ? liveScore.teamAName : liveScore.teamBName} FINISH
            </motion.button>
          ))}
        </div>
      </GlassCard>
    </div>
  );
}
