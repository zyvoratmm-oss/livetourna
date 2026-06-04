import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Monitor, Copy, ExternalLink, CheckCircle, Radio, Tv2, Zap, Star } from 'lucide-react';
import GlassCard from '../../components/ui/GlassCard';
import Button from '../../components/ui/Button';
import LiveBadge from '../../components/ui/LiveBadge';
import {
  subscribeToCollection, setDocument,
  liveScoresCol, sportOverlaysCol,
} from '../../lib/firestore';
import type { LiveScore, SportType, SportOverlay } from '../../types';
import { SPORT_CONFIGS, sportOverlayDocId } from '../../types';

export default function Overlays() {
  const [liveMatches, setLiveMatches] = useState<LiveScore[]>([]);
  const [sportOverlays, setSportOverlays] = useState<SportOverlay[]>([]);
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => {
    return subscribeToCollection<LiveScore>(liveScoresCol, [], setLiveMatches);
  }, []);

  useEffect(() => {
    return subscribeToCollection<SportOverlay>(sportOverlaysCol, [], setSportOverlays);
  }, []);

  const live = liveMatches.filter(m => m.status === 'live');

  // Build one entry per (tournament, sport) combination that has had any match
  const seenSports = Array.from(
    new Set(liveMatches.map(m => `${m.tournamentId}::${m.sport}`))
  ).map(key => {
    const [tid, s] = key.split('::');
    return { tournamentId: tid, sport: s as SportType };
  });

  function copyUrl(url: string, id: string) {
    navigator.clipboard.writeText(window.location.origin + url);
    setCopied(id);
    setTimeout(() => setCopied(null), 2000);
  }

  function sportOverlayUrl(tournamentId: string, sport: SportType) {
    return `/overlay/${tournamentId}/sport/${sport}`;
  }

  function matchOverlayUrl(match: LiveScore) {
    return `/overlay/${match.tournamentId}/${match.id}`;
  }

  async function setActiveMatch(tournamentId: string, sport: SportType, matchId: string) {
    const docId = sportOverlayDocId(tournamentId, sport);
    await setDocument(sportOverlaysCol, docId, { tournamentId, sport, activeMatchId: matchId });
  }

  function getActiveMatchId(tournamentId: string, sport: SportType): string | null {
    const docId = sportOverlayDocId(tournamentId, sport);
    return sportOverlays.find(o => o.id === docId)?.activeMatchId ?? null;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-bebas text-4xl tracking-widest" style={{ color: 'var(--text-primary)' }}>OVERLAY MANAGER</h1>
        <p className="font-rajdhani text-sm" style={{ color: 'var(--text-muted)' }}>OBS-compatible broadcast overlay URLs · realtime · transparent</p>
      </div>

      {/* OBS Setup */}
      <GlassCard className="p-5" neonColor="blue">
        <h3 className="font-bebas text-lg tracking-wider mb-3 flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
          <Tv2 size={16} className="text-[#00d4ff]" /> OBS BROWSER SOURCE SETUP
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <ol className="space-y-2 text-white/50 font-rajdhani text-sm">
            <li className="flex gap-2.5"><span className="text-[#00d4ff] font-bold font-orbitron text-xs w-5 shrink-0">1.</span>In OBS, add a <span className="text-[#00d4ff] ml-1">Browser Source</span></li>
            <li className="flex gap-2.5"><span className="text-[#00d4ff] font-bold font-orbitron text-xs w-5 shrink-0">2.</span>Paste the <span className="text-yellow-400 font-bold mx-1">Sport Overlay URL</span> from the section below</li>
            <li className="flex gap-2.5"><span className="text-[#00d4ff] font-bold font-orbitron text-xs w-5 shrink-0">3.</span>Set resolution: <span className="font-orbitron text-white mx-1">1920 × 1080</span></li>
            <li className="flex gap-2.5"><span className="text-[#00d4ff] font-bold font-orbitron text-xs w-5 shrink-0">4.</span>Enable <span className="text-[#00d4ff] mx-1">Custom CSS</span> below</li>
            <li className="flex gap-2.5"><span className="text-[#00d4ff] font-bold font-orbitron text-xs w-5 shrink-0">5.</span>Score changes appear <span className="text-green-400 font-bold ml-1">instantly</span> — no refresh needed</li>
          </ol>
          <div>
            <p className="text-white/40 text-xs font-rajdhani tracking-widest uppercase mb-1.5">Custom CSS (paste into OBS)</p>
            <div className="relative">
              <pre className="text-xs bg-white/04 border border-white/08 rounded-xl px-4 py-3 text-green-400 font-mono leading-relaxed overflow-x-auto">
                {`body {\n  background-color: rgba(0,0,0,0) !important;\n  margin: 0;\n  overflow: hidden;\n}`}
              </pre>
              <button
                onClick={() => {
                  navigator.clipboard.writeText('body{background-color:rgba(0,0,0,0)!important;margin:0;overflow:hidden;}');
                  setCopied('css');
                  setTimeout(() => setCopied(null), 2000);
                }}
                className="absolute top-2 right-2 p-1.5 rounded-lg hover:bg-white/10 text-white/30 hover:text-white transition-all"
              >
                {copied === 'css' ? <CheckCircle size={13} className="text-green-400" /> : <Copy size={13} />}
              </button>
            </div>
          </div>
        </div>
      </GlassCard>

      {/* Tip banner */}
      <GlassCard className="p-4 flex items-start gap-3" style={{ border: '1px solid rgba(251,191,36,0.25)' }}>
        <Star size={15} className="text-yellow-400 mt-0.5 shrink-0" />
        <div>
          <p className="text-yellow-400 font-rajdhani text-sm font-bold mb-0.5">Use Sport Overlay URLs for OBS — they never change</p>
          <p className="font-rajdhani text-xs" style={{ color: 'var(--text-muted)' }}>
            Each sport has one permanent URL. As matches start and end, the overlay automatically switches to the active game — no need to update OBS.
            When two matches run simultaneously, use the "Set Active" button below to choose which one feeds the overlay.
          </p>
        </div>
      </GlassCard>

      {/* Feature badges */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: 'Transparent BG', sub: 'OBS chroma-key ready', color: '#06b6d4' },
          { label: 'Realtime Updates', sub: 'Firebase snapshot sync', color: '#22c55e' },
          { label: '1920×1080', sub: 'Full HD broadcast', color: '#f59e0b' },
          { label: 'Auto-Advances', sub: 'Next match, same URL', color: '#ec4899' },
        ].map(({ label, sub, color }) => (
          <GlassCard key={label} className="p-3 text-center">
            <div className="w-2 h-2 rounded-full mx-auto mb-2" style={{ background: color, boxShadow: `0 0 8px ${color}` }} />
            <p className="font-bebas text-sm text-white tracking-wider">{label}</p>
            <p className="text-white/35 font-rajdhani text-[10px] mt-0.5">{sub}</p>
          </GlassCard>
        ))}
      </div>

      {/* ── Sport Overlay Links (permanent, recommended) ── */}
      {seenSports.length > 0 && (
        <div>
          <h2 className="font-bebas text-2xl tracking-wider mb-3 flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
            <Zap size={18} className="text-yellow-400" /> SPORT OVERLAY LINKS
            <span className="text-sm font-rajdhani font-normal tracking-normal ml-2 px-2 py-0.5 rounded-lg bg-yellow-400/10 text-yellow-400 border border-yellow-400/20">Recommended for OBS</span>
          </h2>
          <div className="space-y-4">
            {seenSports.map(({ tournamentId, sport }) => {
              const cfg = SPORT_CONFIGS[sport];
              const url = sportOverlayUrl(tournamentId, sport);
              const copyKey = `sport_${sport}_${tournamentId}`;
              const activeMatchId = getActiveMatchId(tournamentId, sport);
              const activeMatch = activeMatchId ? liveMatches.find(m => m.id === activeMatchId) : null;
              const liveMatchesForSport = live.filter(m => m.tournamentId === tournamentId && m.sport === sport);

              return (
                <motion.div key={`${tournamentId}_${sport}`} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
                  <GlassCard className="overflow-hidden" style={{ border: `1px solid ${cfg.glowColor}35` }}>
                    <div className="p-5">
                      <div className="flex items-start justify-between gap-4 flex-wrap">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-3 mb-2 flex-wrap">
                            <span className="text-xs font-rajdhani font-bold px-2 py-1 rounded"
                              style={{ background: `${cfg.primaryColor}30`, color: cfg.accentColor }}>
                              {cfg.label}
                            </span>
                            {liveMatchesForSport.length > 0
                              ? <LiveBadge size="sm" />
                              : <span className="text-xs font-rajdhani text-white/30">No live match</span>
                            }
                            {activeMatch && (
                              <span className="text-xs font-rajdhani font-semibold" style={{ color: 'var(--text-muted)' }}>
                                Active: <span style={{ color: cfg.accentColor }}>{activeMatch.teamAName} vs {activeMatch.teamBName}</span>
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-2 mt-2">
                            <code className="text-xs bg-white/05 border border-white/08 px-3 py-2 rounded-xl text-white/60 font-mono flex-1 truncate">
                              {window.location.origin}{url}
                            </code>
                            <button
                              onClick={() => copyUrl(url, copyKey)}
                              className="p-2 rounded-xl hover:bg-white/08 transition-all text-white/40 hover:text-white shrink-0 border border-white/08"
                              title="Copy URL"
                            >
                              {copied === copyKey ? <CheckCircle size={15} className="text-green-400" /> : <Copy size={15} />}
                            </button>
                          </div>
                        </div>

                        <div className="flex flex-col gap-2 shrink-0">
                          <Button variant="neon" size="sm" icon={<ExternalLink size={12} />}
                            onClick={() => window.open(url, '_blank', 'width=1920,height=1080')}>
                            Open Overlay
                          </Button>
                          <Button variant="ghost" size="sm" icon={<Copy size={12} />}
                            onClick={() => copyUrl(url, copyKey + '_b')}>
                            {copied === copyKey + '_b' ? 'Copied!' : 'Copy URL'}
                          </Button>
                        </div>
                      </div>

                      {/* Multiple live matches — admin picks which feeds the overlay */}
                      {liveMatchesForSport.length > 1 && (
                        <div className="mt-4 pt-4" style={{ borderTop: `1px solid ${cfg.glowColor}20` }}>
                          <p className="font-rajdhani text-xs font-bold tracking-wider uppercase mb-2" style={{ color: cfg.accentColor }}>
                            {liveMatchesForSport.length} matches live — select which feeds this overlay:
                          </p>
                          <div className="space-y-2">
                            {liveMatchesForSport.map(m => {
                              const isActive = activeMatchId === m.id;
                              return (
                                <div key={m.id}
                                  className="flex items-center gap-3 p-3 rounded-xl transition-all"
                                  style={{
                                    background: isActive ? `${cfg.primaryColor}20` : 'rgba(255,255,255,0.03)',
                                    border: `1px solid ${isActive ? cfg.glowColor + '50' : 'rgba(255,255,255,0.06)'}`,
                                  }}>
                                  <div className="flex-1 min-w-0">
                                    <p className="font-bebas text-sm tracking-wider truncate" style={{ color: 'var(--text-primary)' }}>
                                      {m.teamAName}
                                      <span className="font-orbitron mx-2 text-sm" style={{ color: cfg.glowColor }}>
                                        {m.teamAScore}–{m.teamBScore}
                                      </span>
                                      {m.teamBName}
                                    </p>
                                    <p className="text-[10px] font-rajdhani" style={{ color: 'var(--text-muted)' }}>
                                      Set {m.currentSet} · {m.teamASets}–{m.teamBSets} sets
                                    </p>
                                  </div>
                                  {isActive ? (
                                    <span className="flex items-center gap-1 text-xs font-rajdhani font-bold px-2 py-1 rounded-lg"
                                      style={{ background: `${cfg.glowColor}20`, color: cfg.accentColor, border: `1px solid ${cfg.glowColor}40` }}>
                                      <CheckCircle size={11} /> Active
                                    </span>
                                  ) : (
                                    <button
                                      onClick={() => setActiveMatch(tournamentId, sport, m.id)}
                                      className="text-xs font-rajdhani font-bold px-3 py-1 rounded-lg transition-all hover:opacity-90"
                                      style={{ background: `${cfg.primaryColor}30`, color: cfg.accentColor, border: `1px solid ${cfg.primaryColor}50` }}
                                    >
                                      Set Active
                                    </button>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* Live preview (only shown when there's an active match) */}
                      {activeMatch && (
                        <div className="mt-4 rounded-xl overflow-hidden border border-white/06 bg-black relative" style={{ height: 130 }}>
                          <div className="absolute top-1.5 left-2.5 z-10 flex items-center gap-1.5">
                            <div className="w-1.5 h-1.5 bg-red-400 rounded-full animate-pulse" />
                            <span className="text-white/30 font-rajdhani text-[9px] tracking-wider">LIVE PREVIEW</span>
                          </div>
                          <iframe
                            src={url}
                            title="overlay-preview"
                            className="absolute inset-0"
                            style={{
                              width: '192%', height: '192%',
                              transform: 'scale(0.52)', transformOrigin: 'top left',
                              pointerEvents: 'none', border: 'none', background: 'black',
                            }}
                          />
                        </div>
                      )}
                    </div>
                  </GlassCard>
                </motion.div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Live match per-match links (reference / legacy) ── */}
      {live.length > 0 && (
        <div>
          <h2 className="font-bebas text-xl text-white/40 tracking-wider mb-3 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-red-400 animate-pulse shrink-0" /> LIVE MATCH LINKS
            <span className="text-sm font-rajdhani font-normal tracking-normal ml-1 px-2 py-0.5 rounded-lg bg-white/04 text-white/25 border border-white/08">Per-match</span>
          </h2>
          <div className="space-y-2">
            {live.map((match) => {
              const cfg = SPORT_CONFIGS[match.sport];
              const url = matchOverlayUrl(match);
              return (
                <GlassCard key={match.id} className="p-4" style={{ border: `1px solid ${cfg.primaryColor}15` }}>
                  <div className="flex items-center gap-4 flex-wrap">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <LiveBadge size="sm" />
                        <span className="text-[10px] font-rajdhani font-bold px-2 py-0.5 rounded"
                          style={{ background: `${cfg.primaryColor}20`, color: cfg.accentColor }}>{cfg.label}</span>
                      </div>
                      <p className="font-bebas text-base tracking-wider" style={{ color: 'var(--text-primary)' }}>
                        {match.teamAName}
                        <span className="font-orbitron text-sm mx-2" style={{ color: cfg.glowColor }}>{match.teamAScore}–{match.teamBScore}</span>
                        {match.teamBName}
                      </p>
                      <code className="text-[10px] bg-white/04 border border-white/06 px-2 py-1 rounded-lg text-white/30 font-mono block mt-1 truncate">
                        {window.location.origin}{url}
                      </code>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button onClick={() => copyUrl(url, match.id + '_live')}
                        className="p-1.5 rounded-lg hover:bg-white/08 text-white/30 hover:text-white transition-all">
                        {copied === match.id + '_live' ? <CheckCircle size={13} className="text-green-400" /> : <Copy size={13} />}
                      </button>
                      <button onClick={() => window.open(url, '_blank', 'width=1920,height=1080')}
                        className="p-1.5 rounded-lg hover:bg-white/08 text-white/30 hover:text-white transition-all">
                        <ExternalLink size={13} />
                      </button>
                    </div>
                  </div>
                </GlassCard>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Completed ── */}
      {liveMatches.filter(m => m.status !== 'live').length > 0 && (
        <div>
          <h2 className="font-bebas text-lg text-white/25 tracking-wider mb-2 flex items-center gap-2">
            <Radio size={13} /> COMPLETED MATCHES
          </h2>
          <div className="space-y-1.5">
            {liveMatches.filter(m => m.status !== 'live').map((match) => {
              const cfg = SPORT_CONFIGS[match.sport];
              const url = matchOverlayUrl(match);
              return (
                <GlassCard key={match.id} className="p-3">
                  <div className="flex items-center gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="text-[10px] font-rajdhani font-bold px-1.5 py-0.5 rounded"
                          style={{ background: `${cfg.primaryColor}15`, color: cfg.accentColor }}>{cfg.label}</span>
                        <span className="text-[10px] font-rajdhani text-green-500/50">COMPLETED</span>
                      </div>
                      <p className="font-bebas text-sm text-white/40 tracking-wider truncate">
                        {match.teamAName} vs {match.teamBName}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button onClick={() => copyUrl(url, match.id + '_done')}
                        className="p-1.5 rounded-lg hover:bg-white/08 text-white/20 hover:text-white transition-all">
                        {copied === match.id + '_done' ? <CheckCircle size={12} className="text-green-400" /> : <Copy size={12} />}
                      </button>
                      <button onClick={() => window.open(url, '_blank')}
                        className="p-1.5 rounded-lg hover:bg-white/08 text-white/20 hover:text-white transition-all">
                        <ExternalLink size={12} />
                      </button>
                    </div>
                  </div>
                </GlassCard>
              );
            })}
          </div>
        </div>
      )}

      {/* Empty state */}
      {liveMatches.length === 0 && (
        <GlassCard className="p-16 text-center">
          <Monitor size={48} className="mx-auto mb-4" style={{ color: 'var(--text-muted)', opacity: 0.4 }} />
          <p className="font-rajdhani text-lg" style={{ color: 'var(--text-muted)' }}>No matches found</p>
          <p className="text-white/20 font-rajdhani text-sm mt-2">Go to Live Scoring, start a match, then return here to get your overlay URL</p>
        </GlassCard>
      )}
    </div>
  );
}
