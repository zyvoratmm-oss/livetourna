import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  subscribeToDocument, subscribeToCollection,
  liveScoresCol, tournamentsCol, teamsCol, playersCol, sponsorsCol, sportOverlaysCol,
} from '../../lib/firestore';
import { where } from '../../lib/firestore';
import type { LiveScore, Tournament, Team, Player, Sponsor, SportType, SportOverlay } from '../../types';
import { SPORT_CONFIGS } from '../../types';
import VolleyballOverlay from './overlays/VolleyballOverlay';
import BadmintonOverlay from './overlays/BadmintonOverlay';
import TennisOverlay from './overlays/TennisOverlay';
import SquashOverlay from './overlays/SquashOverlay';
import SnookerOverlay from './overlays/SnookerOverlay';
import SwimmingOverlay from './overlays/SwimmingOverlay';
import type { OverlayContext } from './OverlayPage';
import { sportOverlayDocId } from '../../types';

export default function SportOverlayPage() {
  const { tournamentId, sport } = useParams<{ tournamentId: string; sport: string }>();

  const [activeMatchId, setActiveMatchId] = useState<string | null>(null);
  const [liveScore, setLiveScore] = useState<LiveScore | null>(null);
  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [teams, setTeams] = useState<Team[]>([]);
  const [players, setPlayers] = useState<Player[]>([]);
  const [sponsors, setSponsors] = useState<Sponsor[]>([]);

  // Subscribe to the sport overlay pointer document
  useEffect(() => {
    if (!tournamentId || !sport) return;
    const docId = sportOverlayDocId(tournamentId, sport as SportType);
    return subscribeToDocument<SportOverlay>(sportOverlaysCol, docId, (data) => {
      setActiveMatchId(data?.activeMatchId ?? null);
    });
  }, [tournamentId, sport]);

  // Subscribe to the active live score document whenever activeMatchId changes
  useEffect(() => {
    if (!activeMatchId) { setLiveScore(null); return; }
    return subscribeToDocument<LiveScore>(liveScoresCol, activeMatchId, setLiveScore);
  }, [activeMatchId]);

  // Subscribe to tournament-level data once
  useEffect(() => {
    if (!tournamentId) return;
    const u1 = subscribeToDocument<Tournament>(tournamentsCol, tournamentId, setTournament);
    const u2 = subscribeToCollection<Team>(teamsCol, [where('tournamentId', '==', tournamentId)], setTeams);
    const u3 = subscribeToCollection<Player>(playersCol, [where('tournamentId', '==', tournamentId)], setPlayers);
    const u4 = subscribeToCollection<Sponsor>(sponsorsCol, [where('tournamentId', '==', tournamentId)], setSponsors);
    return () => { u1(); u2(); u3(); u4(); };
  }, [tournamentId]);

  const sportCfg = sport && sport in SPORT_CONFIGS ? SPORT_CONFIGS[sport as SportType] : null;

  if (!liveScore) {
    return (
      <div className="w-screen h-screen overflow-hidden" style={{ background: 'transparent' }}>
        <div className="absolute bottom-0 left-0 right-0 flex justify-center pb-10">
          <div className="flex items-center gap-2 text-white/40 text-sm font-rajdhani">
            <div className="w-3 h-3 border border-white/30 border-t-transparent rounded-full animate-spin" />
            {sportCfg ? `Waiting for ${sportCfg.label} match...` : 'Waiting for match data...'}
          </div>
        </div>
      </div>
    );
  }

  const teamA = teams.find(t => t.name === liveScore.teamAName) ?? null;
  const teamB = teams.find(t => t.name === liveScore.teamBName) ?? null;
  const playersA = teamA ? players.filter(p => p.teamId === teamA.id) : [];
  const playersB = teamB ? players.filter(p => p.teamId === teamB.id) : [];

  const ctx: OverlayContext = { liveScore, tournament, teamA, teamB, playersA, playersB, sponsors };
  const activeSport = liveScore.sport;

  return (
    <div className="w-screen h-screen overflow-hidden relative" style={{ background: 'transparent' }}>
      {(activeSport === 'volleyball' || activeSport === 'throwball') && <VolleyballOverlay score={liveScore} />}
      {(activeSport === 'badminton' || activeSport === 'pickleball' || activeSport === 'table_tennis') && <BadmintonOverlay ctx={ctx} />}
      {activeSport === 'tennis' && <TennisOverlay score={liveScore} />}
      {activeSport === 'squash' && <SquashOverlay score={liveScore} />}
      {activeSport === 'snooker' && <SnookerOverlay score={liveScore} />}
      {activeSport === 'swimming' && <SwimmingOverlay score={liveScore} />}
    </div>
  );
}
