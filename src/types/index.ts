export type SportType =
  | 'volleyball'
  | 'throwball'
  | 'tennis'
  | 'table_tennis'
  | 'badminton'
  | 'squash'
  | 'snooker'
  | 'swimming'
  | 'pickleball';

export type UserRole = 'super_admin' | 'tournament_admin' | 'scorer';

export type MatchStatus = 'upcoming' | 'live' | 'completed' | 'rescheduled';

export interface User {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  assignedSport?: SportType;
  createdAt: string;
}

export interface SportSettings {
  winningScore: number;
  numberOfSets: 1 | 3 | 5;
  isGoldenPoint: boolean;
  isDeuceEnabled: boolean;
  deuceCapScore?: number;
  bonusThresholdScore: number;
  pointsForWin: number;
  pointsForLoss: number;
  liveStreamUrl?: string;
  playersPerSide: 1 | 2;
  /** 'default' = live controller (timer/ball-by-ball), 'manual' = direct score entry */
  scoringMode?: 'default' | 'manual';
}

export const NO_PF_PA_SPORTS: SportType[] = ['swimming', 'tennis'];

export interface Tournament {
  id: string;
  name: string;
  logo?: string;
  banner?: string;
  startDate: string;
  endDate: string;
  location: string;
  organizer: string;
  sports: SportType[];
  sponsors: string[];
  liveStreamUrl?: string;
  sportSettings?: Partial<Record<SportType, SportSettings>>;
  status: 'draft' | 'active' | 'completed';
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface Team {
  id: string;
  tournamentId: string;
  name: string;
  logo?: string;
  jerseyColor: string;
  coachName: string;
  captainName?: string;
  captainPhoto?: string;
  owners?: string[];
  ownerPhotos?: string[];
  sport: SportType;
  players: string[];
  createdAt: string;
}

export interface Player {
  id: string;
  name: string;
  photo?: string;
  teamId: string;
  tournamentId: string;
  sport?: SportType;
  role: string;
  jerseyNumber: string;
  stats: Record<string, number>;
  createdAt: string;
}

export interface Fixture {
  id: string;
  tournamentId: string;
  sport: SportType;
  category?: string;
  teamAId: string;
  teamBId: string;
  teamAName: string;
  teamBName: string;
  teamALogo?: string;
  teamBLogo?: string;
  scheduledAt: string;
  venue: string;
  matchType: string;
  status: MatchStatus;
  matchId?: string;
  lineupSubmitted?: boolean;
  createdAt: string;
}

export interface Lineup {
  id: string;
  fixtureId: string;
  tournamentId: string;
  sport: SportType;
  category?: string;
  teamAId: string;
  teamBId: string;
  teamAPlayerIds: string[];
  teamBPlayerIds: string[];
  submittedBy: string;
  submittedAt: string;
  createdAt: string;
}

export const SPORT_CATEGORIES: Partial<Record<SportType, { value: string; label: string }[]>> = {
  badminton: [
    { value: 'men_doubles', label: "Men's Doubles" },
    { value: 'mixed_doubles', label: 'Mixed Doubles' },
  ],
  pickleball: [
    { value: 'men_doubles', label: "Men's Doubles" },
    { value: 'mixed_doubles', label: 'Mixed Doubles' },
  ],
};

export interface LiveScore {
  id: string;
  fixtureId: string;
  tournamentId: string;
  sport: SportType;
  category?: string;
  teamAName: string;
  teamBName: string;
  teamALogo?: string;
  teamBLogo?: string;
  teamAScore: number;
  teamBScore: number;
  teamASets: number;
  teamBSets: number;
  setScores: Array<{ a: number; b: number }>;
  currentSet: number;
  status: MatchStatus;
  servingTeam?: 'A' | 'B';
  timeout: { A: number; B: number };
  period?: string;
  extraData?: Record<string, unknown>;
  updatedAt: string;
}

export interface MatchResult {
  id: string;
  tournamentId: string;
  sportId: SportType;
  category?: string;
  fixtureId: string;
  matchId: string;
  playedAt: string;

  teamAId: string;
  teamBId: string;
  teamAName: string;
  teamBName: string;
  teamALogo?: string;
  teamBLogo?: string;

  teamAScore: number;
  teamBScore: number;
  teamASets: number;
  teamBSets: number;
  setScores: Array<{ a: number; b: number }>;

  winner: 'A' | 'B';
  teamAMatchPoints: number;
  teamBMatchPoints: number;
  teamAPointsFor: number;
  teamAPointsAgainst: number;
  teamAPointsDiff: number;
  teamBPointsFor: number;
  teamBPointsAgainst: number;
  teamBPointsDiff: number;
  teamABonus: number;
  teamBBonus: number;
  teamATotalPoints: number;
  teamBTotalPoints: number;

  teamAPlayerIds: string[];
  teamBPlayerIds: string[];

  createdAt: string;
  updatedAt: string;
}

export interface Sponsor {
  id: string;
  tournamentId?: string;
  name: string;
  logo: string;
  website?: string;
  tier: 'title' | 'gold' | 'silver' | 'bronze';
  displayOrder: number;
  createdAt: string;
}

export interface Template {
  id: string;
  name: string;
  sport?: SportType;
  category: 'broadcast' | 'esports' | 'minimal' | 'championship' | 'dynamic' | 'neon';
  primaryColor: string;
  secondaryColor: string;
  glowColor: string;
  fontStyle: string;
  animationSpeed: 'slow' | 'normal' | 'fast';
  glowIntensity: 'low' | 'medium' | 'high';
  layout: 'compact' | 'broadcast' | 'esports' | 'minimal';
  isDefault: boolean;
  createdAt: string;
}

export interface SportConfig {
  name: string;
  label: string;
  icon: string;
  primaryColor: string;
  secondaryColor: string;
  glowColor: string;
  accentColor: string;
  /** Readable badge text color on both light and dark backgrounds */
  labelColor: string;
  bgGradient: string;
}

export const SPORT_CONFIGS: Record<SportType, SportConfig> = {
  volleyball: {
    name: 'volleyball',
    label: 'Volleyball',
    icon: '🏐',
    primaryColor: '#1e40af',
    secondaryColor: '#1d4ed8',
    glowColor: '#3b82f6',
    accentColor: '#00d4ff',
    labelColor: '#1d4ed8',
    bgGradient: 'linear-gradient(135deg, #0a1628 0%, #1e3a8a 100%)',
  },
  throwball: {
    name: 'throwball',
    label: 'Throwball',
    icon: '🎯',
    primaryColor: '#c2410c',
    secondaryColor: '#ea580c',
    glowColor: '#f97316',
    accentColor: '#fbbf24',
    labelColor: '#c2410c',
    bgGradient: 'linear-gradient(135deg, #1a0800 0%, #7c2d12 100%)',
  },
  tennis: {
    name: 'tennis',
    label: 'Tennis',
    icon: '🎾',
    primaryColor: '#4d7c0f',
    secondaryColor: '#65a30d',
    glowColor: '#84cc16',
    accentColor: '#d9f99d',
    labelColor: '#4d7c0f',
    bgGradient: 'linear-gradient(135deg, #0a1500 0%, #3a5c08 100%)',
  },
  table_tennis: {
    name: 'table_tennis',
    label: 'Table Tennis',
    icon: '🏓',
    primaryColor: '#991b1b',
    secondaryColor: '#dc2626',
    glowColor: '#ef4444',
    accentColor: '#fca5a5',
    labelColor: '#b91c1c',
    bgGradient: 'linear-gradient(135deg, #1a0000 0%, #7f1d1d 100%)',
  },
  badminton: {
    name: 'badminton',
    label: 'Badminton',
    icon: '🏸',
    primaryColor: '#0e7490',
    secondaryColor: '#0891b2',
    glowColor: '#06b6d4',
    accentColor: '#67e8f9',
    labelColor: '#0e7490',
    bgGradient: 'linear-gradient(135deg, #001520 0%, #0c4a6e 100%)',
  },
  squash: {
    name: 'squash',
    label: 'Squash',
    icon: '🏸',
    primaryColor: '#0c4a6e',
    secondaryColor: '#0369a1',
    glowColor: '#0ea5e9',
    accentColor: '#7dd3fc',
    labelColor: '#0369a1',
    bgGradient: 'linear-gradient(135deg, 0d0020 0%, #4c1d95 100%)',
  },
  snooker: {
    name: 'snooker',
    label: 'Snooker',
    icon: '🎱',
    primaryColor: '#166534',
    secondaryColor: '#15803d',
    glowColor: '#22c55e',
    accentColor: '#ffd700',
    labelColor: '#15803d',
    bgGradient: 'linear-gradient(135deg, #001a08 0%, #14532d 100%)',
  },
  swimming: {
    name: 'swimming',
    label: 'Swimming',
    icon: '🏊',
    primaryColor: '#0369a1',
    secondaryColor: '#0284c7',
    glowColor: '#0ea5e9',
    accentColor: '#7dd3fc',
    labelColor: '#0369a1',
    bgGradient: 'linear-gradient(135deg, #001020 0%, #0c4a6e 100%)',
  },
  pickleball: {
    name: 'pickleball',
    label: 'Pickleball',
    icon: '🥒',
    primaryColor: '#3d6b00',
    secondaryColor: '#4d7c0f',
    glowColor: '#84cc16',
    accentColor: '#d9f99d',
    labelColor: '#4d7c0f',
    bgGradient: 'linear-gradient(135deg, #0a1400 0%, #365314 100%)',
  },
};

export const DEFAULT_SPORT_SETTINGS: Record<SportType, SportSettings> = {
  volleyball: { winningScore: 25, numberOfSets: 5, isGoldenPoint: true, isDeuceEnabled: false, deuceCapScore: 2, bonusThresholdScore: 100, pointsForWin: 3, pointsForLoss: 0, playersPerSide: 1 },
  throwball: { winningScore: 25, numberOfSets: 5, isGoldenPoint: true, isDeuceEnabled: false, deuceCapScore: 2, bonusThresholdScore: 100, pointsForWin: 3, pointsForLoss: 0, playersPerSide: 1 },
  tennis: { winningScore: 6, numberOfSets: 3, isGoldenPoint: false, isDeuceEnabled: true, bonusThresholdScore: 20, pointsForWin: 100, pointsForLoss: 0, playersPerSide: 1 },
  table_tennis: { winningScore: 21, numberOfSets: 5, isGoldenPoint: true, isDeuceEnabled: false, deuceCapScore: 0, bonusThresholdScore: 50, pointsForWin: 100, pointsForLoss: 0, playersPerSide: 1 },
  badminton: { winningScore: 21, numberOfSets: 3, isGoldenPoint: true, isDeuceEnabled: false, deuceCapScore: 30, bonusThresholdScore: 60, pointsForWin: 100, pointsForLoss: 0, playersPerSide: 2 },
  squash: { winningScore: 15, numberOfSets: 5, isGoldenPoint: true, isDeuceEnabled: false, bonusThresholdScore: 40, pointsForWin: 100, pointsForLoss: 0, playersPerSide: 1 },
  snooker: { winningScore: 147, numberOfSets: 1, isGoldenPoint: true, isDeuceEnabled: false, bonusThresholdScore: 400, pointsForWin: 100, pointsForLoss: 0, playersPerSide: 1 },
  swimming: { winningScore: 1, numberOfSets: 1, isGoldenPoint: true, isDeuceEnabled: false, bonusThresholdScore: 0, pointsForWin: 100, pointsForLoss: 0, playersPerSide: 1 },
  pickleball: { winningScore: 21, numberOfSets: 3, isGoldenPoint: true, isDeuceEnabled: false, deuceCapScore: 0, bonusThresholdScore: 35, pointsForWin: 100, pointsForLoss: 0, playersPerSide: 2 },
};

// Tracks the currently active match for a sport's permanent overlay URL.
// Document ID convention: `${tournamentId}_${sport}`
export interface SportOverlay {
  id: string;
  tournamentId: string;
  sport: SportType;
  // The live_scores document ID that the sport overlay should display. Null means "waiting".
  activeMatchId: string | null;
  updatedAt: string;
}

// Builds the deterministic Firestore document ID for a sport overlay pointer
export function sportOverlayDocId(tournamentId: string, sport: SportType): string {
  return `${tournamentId}_${sport}`;
}
