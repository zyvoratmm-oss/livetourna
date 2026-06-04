import type { Team, MatchResult, SportType } from '../types';
import { NO_PF_PA_SPORTS } from '../types';

export interface TeamStat {
  team: Team;
  sport: SportType;
  played: number;
  wins: number;
  losses: number;
  pointsFor: number;
  pointsAgainst: number;
  pointsDiff: number;
  bonus: number;
  matchPoints: number;
  totalPoints: number;
  showPfPa: boolean;
}

export interface CumulativeStat {
  teamId: string;
  teamName: string;
  teamLogo?: string;
  jerseyColor: string;
  played: number;
  wins: number;
  losses: number;
  totalPoints: number;
  sports: SportType[];
}

export function computeLeaderboardBySport(
  sport: SportType,
  teams: Team[],
  matchResults: MatchResult[],
  category?: string
): TeamStat[] {
  const showPfPa = !NO_PF_PA_SPORTS.includes(sport);

  const statsMap: Record<string, TeamStat> = {};
  teams.forEach(team => {
    statsMap[team.id] = {
      team, sport, played: 0, wins: 0, losses: 0,
      pointsFor: 0, pointsAgainst: 0, pointsDiff: 0,
      bonus: 0, matchPoints: 0, totalPoints: 0, showPfPa,
    };
  });

  matchResults
    .filter(r => r.sportId === sport && (category === undefined || r.category === category))
    .forEach(r => {
    if (statsMap[r.teamAId]) {
      const st = statsMap[r.teamAId];
      st.played++;
      if (r.winner === 'A') st.wins++; else st.losses++;
      st.matchPoints += r.teamAMatchPoints;
      if (showPfPa) {
        st.pointsFor += r.teamAPointsFor;
        st.pointsAgainst += r.teamAPointsAgainst;
        st.bonus += r.teamABonus;
      }
    }
    if (statsMap[r.teamBId]) {
      const st = statsMap[r.teamBId];
      st.played++;
      if (r.winner === 'B') st.wins++; else st.losses++;
      st.matchPoints += r.teamBMatchPoints;
      if (showPfPa) {
        st.pointsFor += r.teamBPointsFor;
        st.pointsAgainst += r.teamBPointsAgainst;
        st.bonus += r.teamBBonus;
      }
    }
  });

  const result = Object.values(statsMap);
  result.forEach(st => {
    st.pointsDiff = st.pointsFor - st.pointsAgainst;
    st.totalPoints = st.matchPoints + st.bonus;
  });

  return result.sort((a, b) => b.totalPoints - a.totalPoints || b.wins - a.wins || b.pointsDiff - a.pointsDiff);
}

export function computeCumulativeLeaderboard(
  sportStats: Map<SportType, TeamStat[]>,
  allTeams: Team[]
): CumulativeStat[] {
  const cumMap: Record<string, CumulativeStat> = {};

  allTeams.forEach(team => {
    cumMap[team.id] = {
      teamId: team.id,
      teamName: team.name,
      teamLogo: team.logo,
      jerseyColor: team.jerseyColor,
      played: 0, wins: 0, losses: 0, totalPoints: 0, sports: [],
    };
  });

  sportStats.forEach((stats) => {
    stats.forEach(st => {
      const key = st.team.id;
      if (!cumMap[key]) {
        cumMap[key] = {
          teamId: st.team.id,
          teamName: st.team.name,
          teamLogo: st.team.logo,
          jerseyColor: st.team.jerseyColor,
          played: 0, wins: 0, losses: 0, totalPoints: 0, sports: [],
        };
      }
      const c = cumMap[key];
      c.played += st.played;
      c.wins += st.wins;
      c.losses += st.losses;
      c.totalPoints += st.totalPoints;
      if (!c.sports.includes(st.sport)) c.sports.push(st.sport);
    });
  });

  return Object.values(cumMap).sort((a, b) => b.totalPoints - a.totalPoints || b.wins - a.wins);
}

/**
 * Calculate all derived fields for a match result from raw scores + sport settings.
 * Used at endMatch() time and when editing a result.
 */
export function buildMatchResultStats(
  rawScores: {
    setScores: Array<{ a: number; b: number }>;
    teamASets: number;
    teamBSets: number;
  },
  sportSettings: { pointsForWin: number; pointsForLoss: number; bonusThresholdScore: number },
  showPfPa: boolean
) {
  const teamAScore = rawScores.setScores.reduce((s, x) => s + x.a, 0);
  const teamBScore = rawScores.setScores.reduce((s, x) => s + x.b, 0);

  const winner: 'A' | 'B' =
    rawScores.teamASets !== rawScores.teamBSets
      ? rawScores.teamASets > rawScores.teamBSets ? 'A' : 'B'
      : teamAScore >= teamBScore ? 'A' : 'B';

  const teamAMatchPoints = winner === 'A' ? sportSettings.pointsForWin : sportSettings.pointsForLoss;
  const teamBMatchPoints = winner === 'B' ? sportSettings.pointsForWin : sportSettings.pointsForLoss;

  const teamAPointsFor = showPfPa ? teamAScore : 0;
  const teamAPointsAgainst = showPfPa ? teamBScore : 0;
  const teamBPointsFor = showPfPa ? teamBScore : 0;
  const teamBPointsAgainst = showPfPa ? teamAScore : 0;

  const teamABonus = showPfPa && sportSettings.bonusThresholdScore > 0 && teamAScore >= sportSettings.bonusThresholdScore ? 1 : 0;
  const teamBBonus = showPfPa && sportSettings.bonusThresholdScore > 0 && teamBScore >= sportSettings.bonusThresholdScore ? 1 : 0;

  return {
    teamAScore,
    teamBScore,
    winner,
    teamAMatchPoints,
    teamBMatchPoints,
    teamAPointsFor,
    teamAPointsAgainst,
    teamAPointsDiff: teamAPointsFor - teamAPointsAgainst,
    teamBPointsFor,
    teamBPointsAgainst,
    teamBPointsDiff: teamBPointsFor - teamBPointsAgainst,
    teamABonus,
    teamBBonus,
    teamATotalPoints: teamAMatchPoints + teamABonus,
    teamBTotalPoints: teamBMatchPoints + teamBBonus,
  };
}
