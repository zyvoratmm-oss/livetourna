import { useState, useEffect } from 'react';
import { Trophy, Star } from 'lucide-react';
import GlassCard from '../../components/ui/GlassCard';
import { subscribeToCollection, teamsCol, matchResultsCol, tournamentsCol } from '../../lib/firestore';
import type { Team, MatchResult, Tournament, SportType } from '../../types';
import { SPORT_CONFIGS, SPORT_CATEGORIES } from '../../types';
import { computeLeaderboardBySport, computeCumulativeLeaderboard, type TeamStat, type CumulativeStat } from '../../lib/leaderboard';

type LeaderboardTab = SportType | 'all';

export default function Leaderboards() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [matchResults, setMatchResults] = useState<MatchResult[]>([]);
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [selectedTournament, setSelectedTournament] = useState<string>('all');
  const [activeTab, setActiveTab] = useState<LeaderboardTab>('all');
  const [activeCategoryTab, setActiveCategoryTab] = useState<string | 'all'>('all');

  useEffect(() => {
    const u1 = subscribeToCollection<Team>(teamsCol, [], setTeams);
    const u2 = subscribeToCollection<MatchResult>(matchResultsCol, [], setMatchResults);
    const u3 = subscribeToCollection<Tournament>(tournamentsCol, [], setTournaments);
    return () => { u1(); u2(); u3(); };
  }, []);

  const filteredTeams = selectedTournament === 'all' ? teams : teams.filter(t => t.tournamentId === selectedTournament);
  const filteredResults = selectedTournament === 'all' ? matchResults : matchResults.filter(r => r.tournamentId === selectedTournament);

  const activeSports: SportType[] = [...new Set([
    ...filteredTeams.map(t => t.sport),
    ...filteredResults.map(r => r.sportId),
  ])].filter(s => !!SPORT_CONFIGS[s]) as SportType[];

  const sportStatsMap = new Map<SportType, TeamStat[]>();
  activeSports.forEach(sport => {
    sportStatsMap.set(sport, computeLeaderboardBySport(sport, filteredTeams, filteredResults));
  });

  const cumulativeStats: CumulativeStat[] = computeCumulativeLeaderboard(sportStatsMap, filteredTeams);

  const sportCategories = activeTab !== 'all' ? (SPORT_CATEGORIES[activeTab] ?? null) : null;

  function handleSportTabChange(tab: LeaderboardTab) {
    setActiveTab(tab);
    setActiveCategoryTab('all');
  }

  const currentSportStats: TeamStat[] = activeTab !== 'all'
    ? computeLeaderboardBySport(
        activeTab,
        filteredTeams,
        filteredResults,
        sportCategories && activeCategoryTab !== 'all' ? activeCategoryTab : undefined
      )
    : [];

  function renderPosIcon(i: number) {
    return (
      <span className={`font-orbitron text-sm font-bold ${
        i === 0 ? 'text-yellow-500' : i === 1 ? 'text-slate-400' : i === 2 ? 'text-amber-600' : ''
      }`} style={{ color: i >= 3 ? 'var(--text-muted)' : undefined }}>
        {i + 1}
      </span>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="font-bebas text-4xl tracking-widest" style={{ color: 'var(--text-primary)' }}>LEADERBOARDS</h1>
          <p className="font-rajdhani text-sm" style={{ color: 'var(--text-muted)' }}>Tournament standings and statistics</p>
        </div>
        {tournaments.length > 1 && (
          <select
            value={selectedTournament}
            onChange={e => { setSelectedTournament(e.target.value); handleSportTabChange('all'); }}
            className="px-3 py-2 rounded-xl text-sm font-rajdhani"
            style={{ background: 'var(--bg-input)', border: '1px solid var(--border-input)', color: 'var(--text-primary)' }}
          >
            <option value="all">All Tournaments</option>
            {tournaments.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        )}
      </div>

      {/* Sport Tabs */}
      <div className="flex gap-1.5 flex-wrap">
        <button
          onClick={() => handleSportTabChange('all')}
          className="px-4 py-2 rounded-xl text-sm font-rajdhani font-semibold tracking-wider uppercase transition-all"
          style={{
            background: activeTab === 'all' ? 'var(--bg-active)' : 'transparent',
            color: activeTab === 'all' ? 'var(--accent-cyan)' : 'var(--text-muted)',
            border: `1px solid ${activeTab === 'all' ? 'var(--border-neon)' : 'transparent'}`,
          }}
        >
          All Sports
        </button>
        {activeSports.map(s => {
          const cfg = SPORT_CONFIGS[s];
          const isActive = activeTab === s;
          return (
            <button
              key={s}
              onClick={() => handleSportTabChange(s)}
              className="px-4 py-2 rounded-xl text-sm font-rajdhani font-semibold tracking-wider uppercase transition-all"
              style={{
                background: isActive ? `${cfg.primaryColor}30` : 'transparent',
                color: isActive ? cfg.accentColor : 'var(--text-muted)',
                border: `1px solid ${isActive ? cfg.glowColor + '60' : 'transparent'}`,
              }}
            >
              {cfg.icon} {cfg.label}
            </button>
          );
        })}
      </div>

      {/* Category sub-tabs */}
      {sportCategories && activeTab !== 'all' && (
        <div className="flex gap-2 flex-wrap">
          <button
            onClick={() => setActiveCategoryTab('all')}
            className="px-3 py-1.5 rounded-lg text-xs font-rajdhani font-bold tracking-wider uppercase transition-all"
            style={{
              background: activeCategoryTab === 'all' ? 'var(--bg-active)' : 'transparent',
              color: activeCategoryTab === 'all' ? 'var(--accent-cyan)' : 'var(--text-muted)',
              border: `1px solid ${activeCategoryTab === 'all' ? 'var(--border-neon)' : 'var(--border-color)'}`,
            }}
          >
            All Categories
          </button>
          {sportCategories.map(cat => (
            <button
              key={cat.value}
              onClick={() => setActiveCategoryTab(cat.value)}
              className="px-3 py-1.5 rounded-lg text-xs font-rajdhani font-bold tracking-wider uppercase transition-all"
              style={{
                background: activeCategoryTab === cat.value ? 'var(--bg-active)' : 'transparent',
                color: activeCategoryTab === cat.value ? 'var(--accent-cyan)' : 'var(--text-muted)',
                border: `1px solid ${activeCategoryTab === cat.value ? 'var(--border-neon)' : 'var(--border-color)'}`,
              }}
            >
              {cat.label}
            </button>
          ))}
        </div>
      )}

      {/* All Sports — cumulative table */}
      {activeTab === 'all' && (
        <GlassCard className="overflow-hidden">
          <div className="p-4 flex items-center gap-2" style={{ borderBottom: '1px solid var(--border-color)' }}>
            <Trophy size={18} className="text-yellow-500" />
            <h2 className="font-bebas text-xl tracking-wider" style={{ color: 'var(--text-primary)' }}>CUMULATIVE POINTS TABLE</h2>
            <span className="text-xs font-rajdhani ml-2" style={{ color: 'var(--text-muted)' }}>Combined across all sports</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-color)' }}>
                  {['#', 'Team', 'P', 'W', 'L', 'PTS'].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-rajdhani font-bold tracking-widest uppercase" style={{ color: 'var(--text-muted)' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {cumulativeStats.map((s, i) => (
                  <tr key={s.teamId} className="transition-colors" style={{ borderBottom: '1px solid var(--border-color)' }}
                    onMouseEnter={e => (e.currentTarget.style.background = 'var(--bg-hover)')}
                    onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
                    <td className="px-4 py-3">{renderPosIcon(i)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        {s.teamLogo
                          ? <img src={s.teamLogo} alt="" className="w-7 h-7 rounded-lg object-cover" />
                          : <div className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold" style={{ background: `${s.jerseyColor}20`, color: s.jerseyColor }}>{s.teamName.charAt(0)}</div>
                        }
                        <span className="font-rajdhani font-bold" style={{ color: 'var(--text-primary)' }}>{s.teamName}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-orbitron text-sm" style={{ color: 'var(--text-secondary)' }}>{s.played}</td>
                    <td className="px-4 py-3 font-orbitron text-sm text-green-500">{s.wins}</td>
                    <td className="px-4 py-3 font-orbitron text-sm text-red-500">{s.losses}</td>
                    <td className="px-4 py-3">
                      <span className="font-orbitron text-base font-bold" style={{ color: 'var(--accent-cyan)' }}>{s.totalPoints}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </GlassCard>
      )}

      {/* Individual sport table */}
      {activeTab !== 'all' && (
        <GlassCard className="overflow-hidden">
          <div className="p-4 flex items-center gap-3 flex-wrap" style={{ borderBottom: '1px solid var(--border-color)' }}>
            <Trophy size={18} className="text-yellow-500" />
            <h2 className="font-bebas text-xl tracking-wider" style={{ color: 'var(--text-primary)' }}>
              {SPORT_CONFIGS[activeTab]?.label?.toUpperCase()} STANDINGS
              {sportCategories && activeCategoryTab !== 'all' && (
                <span className="ml-2 text-base font-rajdhani font-semibold" style={{ color: 'var(--text-muted)' }}>
                  — {sportCategories.find(c => c.value === activeCategoryTab)?.label}
                </span>
              )}
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-color)' }}>
                  {['#', 'Team', 'P', 'W', 'L', 'PF', 'PA', 'Diff', 'Bonus', 'PTS'].map(h => (
                    <th key={h} className="px-3 py-3 text-left text-xs font-rajdhani font-bold tracking-widest uppercase" style={{ color: 'var(--text-muted)' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {currentSportStats.map((s, i) => (
                  <tr key={s.team.id} className="transition-colors" style={{ borderBottom: '1px solid var(--border-color)' }}
                    onMouseEnter={e => (e.currentTarget.style.background = 'var(--bg-hover)')}
                    onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
                    <td className="px-3 py-3">{renderPosIcon(i)}</td>
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-2">
                        {s.team.logo
                          ? <img src={s.team.logo} alt="" className="w-7 h-7 rounded-lg object-cover" />
                          : <div className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold" style={{ background: `${s.team.jerseyColor}20`, color: s.team.jerseyColor }}>{s.team.name.charAt(0)}</div>
                        }
                        <span className="font-rajdhani font-bold" style={{ color: 'var(--text-primary)' }}>{s.team.name}</span>
                      </div>
                    </td>
                    <td className="px-3 py-3 font-orbitron text-sm" style={{ color: 'var(--text-secondary)' }}>{s.played}</td>
                    <td className="px-3 py-3 font-orbitron text-sm text-green-500">{s.wins}</td>
                    <td className="px-3 py-3 font-orbitron text-sm text-red-500">{s.losses}</td>
                    <td className="px-3 py-3 font-orbitron text-sm" style={{ color: 'var(--text-secondary)' }}>{s.showPfPa ? s.pointsFor : '—'}</td>
                    <td className="px-3 py-3 font-orbitron text-sm" style={{ color: 'var(--text-secondary)' }}>{s.showPfPa ? s.pointsAgainst : '—'}</td>
                    <td className="px-3 py-3 font-orbitron text-sm" style={{ color: s.showPfPa ? (s.pointsDiff >= 0 ? '#22c55e' : '#ef4444') : 'var(--text-muted)' }}>
                      {s.showPfPa ? (s.pointsDiff >= 0 ? `+${s.pointsDiff}` : String(s.pointsDiff)) : '—'}
                    </td>
                    <td className="px-3 py-3">
                      {s.bonus > 0
                        ? <span className="flex items-center gap-1 font-orbitron text-sm text-yellow-500"><Star size={10} />{s.bonus}</span>
                        : <span className="font-orbitron text-sm" style={{ color: 'var(--text-muted)' }}>0</span>
                      }
                    </td>
                    <td className="px-3 py-3">
                      <span className="font-orbitron text-base font-bold" style={{ color: 'var(--accent-cyan)' }}>{s.totalPoints}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </GlassCard>
      )}
    </div>
  );
}
