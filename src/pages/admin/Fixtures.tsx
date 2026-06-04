import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, CreditCard as Edit, Trash2, Calendar, MapPin, Clock, Play, Upload, ClipboardList, RotateCcw } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import GlassCard from '../../components/ui/GlassCard';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import InputField from '../../components/ui/InputField';
import LiveBadge from '../../components/ui/LiveBadge';
import BulkUploadModal, { type BulkRow, type UploadProgress } from '../../components/ui/BulkUploadModal';
import { addDocument, updateDocument, deleteDocument, subscribeToCollection, getDocuments, fixturesCol, teamsCol, tournamentsCol, liveScoresCol } from '../../lib/firestore';
import type { Fixture, Team, Tournament, SportType, LiveScore } from '../../types';
import { SPORT_CONFIGS, SPORT_CATEGORIES } from '../../types';

const SPORTS: SportType[] = ['volleyball', 'throwball', 'tennis', 'table_tennis', 'badminton', 'squash', 'snooker', 'swimming', 'pickleball'];

const emptyForm = { tournamentId: '', sport: 'volleyball' as SportType, category: '', teamAId: '', teamBId: '', scheduledAt: '', venue: '', matchType: 'group', status: 'upcoming' as Fixture['status'] };

const FIXTURE_TEMPLATE_HEADERS = ['S.No', 'ScheduledAt', 'TeamAName', 'TeamBName', 'Sport', 'Category', 'TournamentName'];
const FIXTURE_TEMPLATE_EXAMPLE = ['1', '2025-08-01T10:00:00.000Z', 'Team Alpha', 'Team Beta', 'badminton', 'men_doubles', 'Summer Tournament'];
const FIXTURE_TEMPLATE_NOTES = 'Sport values: volleyball / throwball / tennis / table_tennis / badminton / squash / snooker / swimming / pickleball. Category (optional, only for badminton or pickleball): men_doubles / mixed_doubles. ScheduledAt: ISO 8601 format e.g. 2025-08-01T10:00:00.000Z. TournamentName must match exactly. TeamAName and TeamBName must match teams registered in that tournament.';

function parseScheduledAt(raw: string): string {
  const s = raw.trim();
  if (!s) return '';
  const dt = new Date(s);
  return isNaN(dt.getTime()) ? '' : dt.toISOString();
}

/** Format setScores as "21-15, 21-17" */
function formatSetScores(setScores: Array<{ a: number; b: number }>): string {
  if (!setScores?.length) return '';
  return setScores.map(s => `${s.a}-${s.b}`).join(', ');
}

/** Get date-only string in local time for grouping (YYYY-MM-DD) */
function toLocalDateKey(iso: string): string {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function formatDateTab(key: string): string {
  const [y, m, d] = key.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export default function Fixtures() {
  const [fixtures, setFixtures] = useState<Fixture[]>([]);
  const [liveScores, setLiveScores] = useState<LiveScore[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [editItem, setEditItem] = useState<Fixture | null>(null);
  const [form, setForm] = useState({ ...emptyForm });
  const [loading, setLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'all' | 'upcoming' | 'live' | 'completed' | 'rescheduled'>('all');
  const [dateTab, setDateTab] = useState<'all' | string>('all');
  const navigate = useNavigate();

  useEffect(() => {
    const u1 = subscribeToCollection<Fixture>(fixturesCol, [], setFixtures);
    const u2 = subscribeToCollection<Team>(teamsCol, [], setTeams);
    const u3 = subscribeToCollection<Tournament>(tournamentsCol, [], setTournaments);
    const u4 = subscribeToCollection<LiveScore>(liveScoresCol, [], setLiveScores);
    return () => { u1(); u2(); u3(); u4(); };
  }, []);

  // Sort all fixtures ascending by scheduledAt
  const sorted = [...fixtures].sort((a, b) => {
    const ta = a.scheduledAt ? new Date(a.scheduledAt).getTime() : Infinity;
    const tb = b.scheduledAt ? new Date(b.scheduledAt).getTime() : Infinity;
    return ta - tb;
  });

  // Derive date tabs from non-rescheduled fixtures that have a date
  const dateTabs: string[] = Array.from(
    new Set(
      sorted
        .filter(f => f.status !== 'rescheduled' && f.scheduledAt && !isNaN(new Date(f.scheduledAt).getTime()))
        .map(f => toLocalDateKey(f.scheduledAt))
        .filter(Boolean)
    )
  ).sort();

  // Apply status filter first
  const statusFiltered = statusFilter === 'all' ? sorted : sorted.filter(f => f.status === statusFilter);

  // Apply date tab filter (skip for rescheduled-only view)
  const mainList = (() => {
    const base = statusFilter === 'all'
      ? statusFiltered.filter(f => f.status !== 'rescheduled')
      : statusFiltered;
    if (dateTab === 'all') return base;
    return base.filter(f => f.scheduledAt && toLocalDateKey(f.scheduledAt) === dateTab);
  })();

  const rescheduledFixtures = sorted.filter(f => f.status === 'rescheduled');

  function openCreate() {
    setEditItem(null); setForm({ ...emptyForm }); setShowModal(true);
  }

  function openEdit(f: Fixture) {
    setEditItem(f);
    const dtLocal = f.scheduledAt && !isNaN(new Date(f.scheduledAt).getTime())
      ? new Date(f.scheduledAt).toISOString().slice(0, 16)
      : '';
    setForm({ tournamentId: f.tournamentId, sport: f.sport, category: f.category || '', teamAId: f.teamAId, teamBId: f.teamBId, scheduledAt: dtLocal, venue: f.venue || '', matchType: f.matchType, status: f.status });
    setShowModal(true);
  }

  async function handleReschedule(f: Fixture) {
    if (!confirm(`Mark "${f.teamAName} vs ${f.teamBName}" as rescheduled?`)) return;
    await updateDocument(fixturesCol, f.id, { status: 'rescheduled' });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.teamAId || !form.teamBId || form.teamAId === form.teamBId) {
      alert('Please select two different teams.');
      return;
    }
    setLoading(true);
    try {
      const teamA = teams.find(t => t.id === form.teamAId);
      const teamB = teams.find(t => t.id === form.teamBId);
      const sportCategories = SPORT_CATEGORIES[form.sport];
      const scheduledAtIso = form.scheduledAt
        ? new Date(form.scheduledAt).toISOString()
        : '';
      const data = {
        ...form,
        scheduledAt: scheduledAtIso,
        venue: form.venue || '',
        category: sportCategories && form.category ? form.category : '',
        teamAName: teamA?.name || '',
        teamBName: teamB?.name || '',
        teamALogo: teamA?.logo || '',
        teamBLogo: teamB?.logo || '',
      };
      if (editItem) await updateDocument(fixturesCol, editItem.id, data);
      else await addDocument(fixturesCol, data);
      setShowModal(false);
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(f: Fixture) {
    if (!confirm('Delete this fixture?')) return;
    await deleteDocument(fixturesCol, f.id);
  }

  async function handleBulkUpload(rows: BulkRow[], onProgress: (p: UploadProgress) => void): Promise<{ success: number; errors: string[] }> {
    const errors: string[] = [];

    interface ValidatedRow {
      tournamentId: string;
      sport: SportType;
      category: string;
      teamAId: string;
      teamBId: string;
      teamAName: string;
      teamBName: string;
      teamALogo: string;
      teamBLogo: string;
      scheduledAt: string;
      matchType: string;
    }
    const validated: ValidatedRow[] = [];

    const existingFixtures = await getDocuments<Fixture>(fixturesCol);

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const rowLabel = `Row ${i + 2}`;

      const tournamentName = row['TournamentName']?.trim() || row['tournamentName']?.trim() || '';
      if (!tournamentName) { errors.push(`${rowLabel}: TournamentName is required`); continue; }
      const tournament = tournaments.find(t => t.name.toLowerCase() === tournamentName.toLowerCase());
      if (!tournament) { errors.push(`${rowLabel}: Tournament "${tournamentName}" not found`); continue; }
      const tournamentId = tournament.id;

      const teamAName = row['TeamAName']?.trim() || row['teamAName']?.trim() || '';
      const teamBName = row['TeamBName']?.trim() || row['teamBName']?.trim() || '';
      if (!teamAName || !teamBName) { errors.push(`${rowLabel}: TeamAName and TeamBName are required`); continue; }
      if (teamAName.toLowerCase() === teamBName.toLowerCase()) { errors.push(`${rowLabel}: Team A and Team B cannot be the same`); continue; }

      const tournamentTeams = teams.filter(t => t.tournamentId === tournamentId);
      const teamA = tournamentTeams.find(t => t.name.toLowerCase() === teamAName.toLowerCase());
      const teamB = tournamentTeams.find(t => t.name.toLowerCase() === teamBName.toLowerCase());
      if (!teamA) { errors.push(`${rowLabel}: Team "${teamAName}" not found in tournament "${tournamentName}"`); continue; }
      if (!teamB) { errors.push(`${rowLabel}: Team "${teamBName}" not found in tournament "${tournamentName}"`); continue; }

      const sportRaw = row['Sport']?.trim() || row['sport']?.trim() || '';
      const sport = sportRaw.toLowerCase() as SportType;
      if (!SPORT_CONFIGS[sport]) { errors.push(`${rowLabel}: Unknown sport "${sportRaw}". Use: volleyball, throwball, tennis, table_tennis, badminton, squash, snooker, swimming, pickleball`); continue; }

      const rawCategory = row['Category']?.trim() || row['category']?.trim() || '';
      const sportCategories = SPORT_CATEGORIES[sport];
      let category = '';
      if (rawCategory) {
        if (!sportCategories) { errors.push(`${rowLabel}: Sport "${sport}" does not support categories`); continue; }
        const catMatch = sportCategories.find(c => c.value === rawCategory.toLowerCase() || c.label.toLowerCase() === rawCategory.toLowerCase());
        if (!catMatch) { errors.push(`${rowLabel}: Unknown category "${rawCategory}" for sport "${sport}". Use: men_doubles, mixed_doubles`); continue; }
        category = catMatch.value;
      }

      const dup = existingFixtures.find(f =>
        f.tournamentId === tournamentId &&
        f.sport === sport &&
        f.category === category &&
        ((f.teamAId === teamA.id && f.teamBId === teamB.id) || (f.teamAId === teamB.id && f.teamBId === teamA.id))
      );
      if (dup) {
        const catLabel = category ? SPORT_CATEGORIES[sport]?.find(c => c.value === category)?.label : null;
        errors.push(`${rowLabel}: Fixture already exists — ${teamAName} vs ${teamBName} (${SPORT_CONFIGS[sport].label}${catLabel ? ` · ${catLabel}` : ''})`);
        continue;
      }

      const scheduledAtRaw = row['ScheduledAt']?.trim() || row['scheduledAt']?.trim() || '';
      const scheduledAt = parseScheduledAt(scheduledAtRaw);

      validated.push({
        tournamentId,
        sport,
        category,
        teamAId: teamA.id,
        teamBId: teamB.id,
        teamAName: teamA.name,
        teamBName: teamB.name,
        teamALogo: teamA.logo || '',
        teamBLogo: teamB.logo || '',
        scheduledAt,
        matchType: 'group',
      });
    }

    if (errors.length > 0) {
      return { success: 0, errors };
    }

    const writtenIds: string[] = [];
    try {
      for (let i = 0; i < validated.length; i++) {
        onProgress({ current: i + 1, total: validated.length });
        const id = await addDocument(fixturesCol, {
          ...validated[i],
          status: 'upcoming' as Fixture['status'],
        });
        writtenIds.push(id as string);
      }
    } catch (err) {
      await Promise.allSettled(writtenIds.map(id => deleteDocument(fixturesCol, id)));
      return {
        success: 0,
        errors: [`Upload failed at row ${writtenIds.length + 1} — all ${writtenIds.length} previously saved fixture${writtenIds.length !== 1 ? 's' : ''} have been rolled back. Please try again.`],
      };
    }

    return { success: writtenIds.length, errors: [] };
  }

  const statusColors: Record<string, string> = {
    upcoming: 'text-blue-400 bg-blue-950/50 border-blue-500/30',
    live: 'text-red-400 bg-red-950/50 border-red-500/30',
    completed: 'text-white/40 bg-white/05 border-white/10',
    rescheduled: 'text-amber-400 bg-amber-950/50 border-amber-500/30',
  };
  const sportCategories = SPORT_CATEGORIES[form.sport];

  function FixtureCard({ f, i }: { f: Fixture; i: number }) {
    const cfg = SPORT_CONFIGS[f.sport];
    const catLabel = f.category ? SPORT_CATEGORIES[f.sport]?.find(c => c.value === f.category)?.label : null;
    const score = liveScores.find(s => s.fixtureId === f.id);
    const scoreStr = f.status === 'completed' && score?.setScores?.length
      ? formatSetScores(score.setScores)
      : null;

    return (
      <motion.div key={f.id} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={{ delay: i * 0.03 }}>
        <GlassCard className="p-4" style={{ border: `1px solid ${cfg.primaryColor}25` }}>
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-3 flex-1 min-w-0">
              <div className="flex flex-col gap-1 shrink-0">
                <span className="text-xs font-rajdhani font-bold px-2 py-1 rounded" style={{ background: `${cfg.primaryColor}30`, color: cfg.accentColor }}>
                  {cfg.label}
                </span>
                {catLabel && (
                  <span className="text-[10px] font-rajdhani font-bold px-2 py-0.5 rounded text-center" style={{ background: 'rgba(255,255,255,0.06)', color: 'rgba(255,255,255,0.5)' }}>
                    {catLabel}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-3 flex-1 min-w-0">
                <div className="text-right flex-1">
                  {f.teamALogo && <img src={f.teamALogo} alt="" className="w-7 h-7 rounded-lg object-cover inline-block mr-2" />}
                  <span className="font-rajdhani font-bold text-base" style={{ color: 'var(--text-primary)' }}>{f.teamAName}</span>
                </div>
                <div className="text-center shrink-0 min-w-[80px]">
                  {f.status === 'live'
                    ? <LiveBadge />
                    : scoreStr
                      ? (
                        <div>
                          <p className="font-orbitron text-xs font-bold" style={{ color: cfg.accentColor }}>{scoreStr}</p>
                          <p className="text-[10px] font-rajdhani text-green-500/80 mt-0.5">COMPLETED</p>
                        </div>
                      )
                      : <span className={`sport-badge border ${statusColors[f.status] || statusColors.upcoming}`}>{f.status}</span>
                  }
                </div>
                <div className="flex-1">
                  {f.teamBLogo && <img src={f.teamBLogo} alt="" className="w-7 h-7 rounded-lg object-cover inline-block mr-2" />}
                  <span className="font-rajdhani font-bold text-base" style={{ color: 'var(--text-primary)' }}>{f.teamBName}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0 text-xs font-rajdhani" style={{ color: 'var(--text-muted)' }}>
              {f.scheduledAt && !isNaN(new Date(f.scheduledAt).getTime()) && (
                <>
                  <Clock size={12} />
                  <span>{new Date(f.scheduledAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span>
                </>
              )}
              {f.venue && (
                <>
                  <MapPin size={12} className={f.scheduledAt && !isNaN(new Date(f.scheduledAt).getTime()) ? 'ml-1' : ''} />
                  <span>{f.venue}</span>
                </>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0 flex-wrap">
              {(f.status === 'upcoming' || f.status === 'rescheduled') && (
                <Button
                  variant="ghost"
                  size="sm"
                  icon={<ClipboardList size={12} />}
                  onClick={() => navigate(`/admin/lineups?fixtureId=${f.id}`)}
                >
                  {f.lineupSubmitted ? 'Lineup' : 'Set Lineup'}
                </Button>
              )}
              {f.status === 'upcoming' && (
                <Button
                  variant="ghost"
                  size="sm"
                  icon={<RotateCcw size={12} />}
                  onClick={() => handleReschedule(f)}
                  className="text-amber-400 hover:text-amber-300"
                >
                  Reschedule
                </Button>
              )}
              {(f.status === 'upcoming' || f.status === 'rescheduled') && (
                <Button variant="success" size="sm" icon={<Play size={12} />} onClick={() => navigate(`/admin/live-scoring/${f.id}`)}>Go Live</Button>
              )}
              {f.status === 'live' && (
                <Button variant="danger" size="sm" icon={<Play size={12} />} onClick={() => navigate(`/admin/live-scoring/${f.id}`)}>Control</Button>
              )}
              <Button variant="ghost" size="sm" icon={<Edit size={12} />} onClick={() => openEdit(f)} />
              <Button variant="danger" size="sm" icon={<Trash2 size={12} />} onClick={() => handleDelete(f)} />
            </div>
          </div>
        </GlassCard>
      </motion.div>
    );
  }

  const showAll = statusFilter === 'all';

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="font-bebas text-4xl tracking-widest" style={{ color: 'var(--text-primary)' }}>FIXTURES</h1>
          <p className="font-rajdhani text-sm" style={{ color: 'var(--text-muted)' }}>Schedule and manage match fixtures</p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="ghost" icon={<Upload size={16} />} size="sm" onClick={() => setShowBulkModal(true)}>Bulk Upload</Button>
          <Button variant="solid" icon={<Plus size={16} />} onClick={openCreate}>Schedule Fixture</Button>
        </div>
      </div>

      {/* Status filter tabs */}
      <div className="flex gap-2 flex-wrap">
        {(['all', 'upcoming', 'live', 'completed', 'rescheduled'] as const).map((s) => (
          <button key={s} onClick={() => { setStatusFilter(s); setDateTab('all'); }}
            className={`px-4 py-2 rounded-xl text-sm font-rajdhani font-semibold tracking-wider uppercase transition-all ${statusFilter === s ? 'bg-[rgba(0,212,255,0.15)] text-[#00d4ff] border border-[rgba(0,212,255,0.3)]' : 'border border-transparent hover:border-white/10'}`}
            style={{ color: statusFilter === s ? undefined : 'var(--text-muted)' }}>
            {s}
          </button>
        ))}
      </div>

      {/* Date pagination tabs — shown when not filtering rescheduled-only */}
      {statusFilter !== 'rescheduled' && dateTabs.length > 1 && (
        <div className="flex gap-2 flex-wrap">
          <button
            onClick={() => setDateTab('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-rajdhani font-semibold tracking-wider uppercase transition-all border ${dateTab === 'all' ? 'bg-[rgba(0,212,255,0.15)] text-[#00d4ff] border-[rgba(0,212,255,0.3)]' : 'border-transparent hover:border-white/10'}`}
            style={{ color: dateTab === 'all' ? undefined : 'var(--text-muted)' }}>
            All Dates
          </button>
          {dateTabs.map(key => (
            <button
              key={key}
              onClick={() => setDateTab(key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-rajdhani font-semibold tracking-wider uppercase transition-all border ${dateTab === key ? 'bg-[rgba(0,212,255,0.15)] text-[#00d4ff] border-[rgba(0,212,255,0.3)]' : 'border-transparent hover:border-white/10'}`}
              style={{ color: dateTab === key ? undefined : 'var(--text-muted)' }}>
              {formatDateTab(key)}
            </button>
          ))}
        </div>
      )}

      {mainList.length === 0 && (!showAll || rescheduledFixtures.length === 0) ? (
        <GlassCard className="p-16 text-center">
          <Calendar size={48} className="mx-auto mb-4" style={{ color: 'var(--text-muted)', opacity: 0.4 }} />
          <p className="font-rajdhani text-lg" style={{ color: 'var(--text-muted)' }}>No fixtures found</p>
          <Button variant="neon" className="mt-4" icon={<Plus size={16} />} onClick={openCreate}>Schedule First Fixture</Button>
        </GlassCard>
      ) : (
        <div className="space-y-6">
          {mainList.length > 0 && (
            <div className="space-y-3">
              <AnimatePresence>
                {mainList.map((f, i) => <FixtureCard key={f.id} f={f} i={i} />)}
              </AnimatePresence>
            </div>
          )}

          {showAll && dateTab === 'all' && rescheduledFixtures.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <RotateCcw size={16} className="text-amber-400" />
                <h2 className="font-rajdhani font-bold text-lg text-amber-400 tracking-wider uppercase">Rescheduled</h2>
                <div className="flex-1 h-px bg-amber-500/20" />
              </div>
              <AnimatePresence>
                {rescheduledFixtures.map((f, i) => <FixtureCard key={f.id} f={f} i={i} />)}
              </AnimatePresence>
            </div>
          )}
        </div>
      )}

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editItem ? 'Edit Fixture' : 'Schedule Fixture'} size="md">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <InputField label="Tournament" value={form.tournamentId} onChange={(e) => setForm(f => ({ ...f, tournamentId: e.target.value }))} as="select" className="col-span-2">
              <option value="">Select tournament</option>
              {tournaments.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
            </InputField>
            <InputField label="Sport" value={form.sport} onChange={(e) => setForm(f => ({ ...f, sport: e.target.value as SportType, category: '' }))} as="select" className={sportCategories ? '' : 'col-span-2'}>
              {SPORTS.map(s => <option key={s} value={s}>{SPORT_CONFIGS[s].label}</option>)}
            </InputField>
            {sportCategories && (
              <InputField label="Category" value={form.category} onChange={(e) => setForm(f => ({ ...f, category: e.target.value }))} as="select">
                <option value="">Select category</option>
                {sportCategories.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
              </InputField>
            )}
            <InputField label="Team A" value={form.teamAId} onChange={(e) => setForm(f => ({ ...f, teamAId: e.target.value }))} as="select">
              <option value="">Select team A</option>
              {teams.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
            </InputField>
            <InputField label="Team B" value={form.teamBId} onChange={(e) => setForm(f => ({ ...f, teamBId: e.target.value }))} as="select">
              <option value="">Select team B</option>
              {teams.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
            </InputField>
            <InputField label="Date & Time (Optional)" type="datetime-local" value={form.scheduledAt} onChange={(e) => setForm(f => ({ ...f, scheduledAt: e.target.value }))} />
            <InputField label="Venue (Optional)" value={form.venue} onChange={(e) => setForm(f => ({ ...f, venue: e.target.value }))} placeholder="Court / Arena" icon={<MapPin size={14} />} />
            <InputField label="Match Type" value={form.matchType} onChange={(e) => setForm(f => ({ ...f, matchType: e.target.value }))} as="select">
              <option value="group">Group Stage</option>
              <option value="quarter">Quarter Final</option>
              <option value="semi">Semi Final</option>
              <option value="final">Final</option>
              <option value="friendly">Friendly</option>
            </InputField>
            <InputField label="Status" value={form.status} onChange={(e) => setForm(f => ({ ...f, status: e.target.value as Fixture['status'] }))} as="select">
              <option value="upcoming">Upcoming</option>
              <option value="live">Live</option>
              <option value="completed">Completed</option>
              <option value="rescheduled">Rescheduled</option>
            </InputField>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="ghost" onClick={() => setShowModal(false)}>Cancel</Button>
            <Button type="submit" variant="solid" loading={loading}>{editItem ? 'Update' : 'Schedule'}</Button>
          </div>
        </form>
      </Modal>

      <BulkUploadModal
        isOpen={showBulkModal}
        onClose={() => setShowBulkModal(false)}
        title="BULK UPLOAD FIXTURES"
        templateHeaders={FIXTURE_TEMPLATE_HEADERS}
        templateExampleRow={FIXTURE_TEMPLATE_EXAMPLE}
        templateNotes={FIXTURE_TEMPLATE_NOTES}
        templateFilename="fixtures_template.csv"
        onUpload={handleBulkUpload}
      />
    </div>
  );
}
