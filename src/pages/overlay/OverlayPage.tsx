import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  subscribeToDocument, subscribeToCollection,
  liveScoresCol, tournamentsCol, teamsCol, playersCol, sponsorsCol,
} from '../../lib/firestore';
import { where } from '../../lib/firestore';
import type { LiveScore, Tournament, Team, Player, Sponsor } from '../../types';
import VolleyballOverlay from './overlays/VolleyballOverlay';
import BadmintonOverlay from './overlays/BadmintonOverlay';
import TennisOverlay from './overlays/TennisOverlay';
import SquashOverlay from './overlays/SquashOverlay';
import SnookerOverlay from './overlays/SnookerOverlay';
import SwimmingOverlay from './overlays/SwimmingOverlay';

export interface OverlayContext {
  liveScore: LiveScore;
  tournament: Tournament | null;
  teamA: Team | null;
  teamB: Team | null;
  playersA: Player[];
  playersB: Player[];
  sponsors: Sponsor[];
}

export default function OverlayPage() {
  const { tournamentId, matchId } = useParams<{ tournamentId: string; matchId: string }>();
  const [liveScore, setLiveScore] = useState<LiveScore | null>(null);
  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [teams, setTeams] = useState<Team[]>([]);
  const [players, setPlayers] = useState<Player[]>([]);
  const [sponsors, setSponsors] = useState<Sponsor[]>([]);

  useEffect(() => {
    if (!matchId) return;
    return subscribeToDocument<LiveScore>(liveScoresCol, matchId, setLiveScore);
  }, [matchId]);

  useEffect(() => {
    if (!tournamentId) return;
    const u1 = subscribeToDocument<Tournament>(tournamentsCol, tournamentId, setTournament);
    const u2 = subscribeToCollection<Team>(teamsCol, [where('tournamentId', '==', tournamentId)], setTeams);
    const u3 = subscribeToCollection<Player>(playersCol, [where('tournamentId', '==', tournamentId)], setPlayers);
    const u4 = subscribeToCollection<Sponsor>(sponsorsCol, [where('tournamentId', '==', tournamentId)], setSponsors);
    return () => { u1(); u2(); u3(); u4(); };
  }, [tournamentId]);

  if (!liveScore) {
    return (
      <div className="w-screen h-screen overflow-hidden" style={{ background: 'transparent' }}>
        <div className="absolute bottom-0 left-0 right-0 flex justify-center pb-10">
          <div className="flex items-center gap-2 text-white/40 text-sm font-rajdhani">
            <div className="w-3 h-3 border border-white/30 border-t-transparent rounded-full animate-spin" />
            Waiting for match data...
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
  const sport = liveScore.sport;

  return (
    <div className="w-screen h-screen overflow-hidden relative" style={{ background: 'transparent' }}>
      {(sport === 'volleyball' || sport === 'throwball') && <VolleyballOverlay score={liveScore} />}
      {(sport === 'badminton' || sport === 'pickleball' || sport === 'table_tennis') && <BadmintonOverlay ctx={ctx} />}
      {sport === 'tennis' && <TennisOverlay score={liveScore} />}
      {sport === 'squash' && <SquashOverlay score={liveScore} />}
      {sport === 'snooker' && <SnookerOverlay score={liveScore} />}
      {sport === 'swimming' && <SwimmingOverlay score={liveScore} />}
    </div>
  );
}
