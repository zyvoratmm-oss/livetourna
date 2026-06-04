import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, CreditCard as Edit, Trash2, User, Upload } from 'lucide-react';
import GlassCard from '../../components/ui/GlassCard';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import InputField from '../../components/ui/InputField';
import BulkUploadModal, { type BulkRow } from '../../components/ui/BulkUploadModal';
import { addDocument, updateDocument, deleteDocument, subscribeToCollection, playersCol, teamsCol, uploadFile } from '../../lib/firestore';
import type { Player, Team, SportType } from '../../types';
import { SPORT_CONFIGS } from '../../types';

const SPORTS: SportType[] = ['volleyball', 'throwball', 'tennis', 'table_tennis', 'badminton', 'squash', 'snooker', 'swimming', 'pickleball'];

const emptyForm = { name: '', teamId: '', tournamentId: '', sport: 'volleyball' as SportType, role: '', jerseyNumber: '' };

const PLAYER_TEMPLATE_HEADERS = ['name', 'sport', 'jerseyNumber', 'role', 'teamName'];
const PLAYER_TEMPLATE_EXAMPLE = ['John Doe', 'volleyball', '7', 'Captain', 'Team Alpha'];
const PLAYER_TEMPLATE_NOTES = 'sport must be one of: volleyball, throwball, tennis, table_tennis, badminton, squash, snooker, swimming, pickleball. teamName must exactly match an existing team name.';

export default function Players() {
  const [players, setPlayers] = useState<Player[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [editItem, setEditItem] = useState<Player | null>(null);
  const [form, setForm] = useState({ ...emptyForm });
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState('');
  const [loading, setLoading] = useState(false);
  const [filterTeam, setFilterTeam] = useState('');

  useEffect(() => {
    const u1 = subscribeToCollection<Player>(playersCol, [], setPlayers);
    const u2 = subscribeToCollection<Team>(teamsCol, [], setTeams);
    return () => { u1(); u2(); };
  }, []);

  const filtered = filterTeam ? players.filter(p => p.teamId === filterTeam) : players;

  function openCreate() {
    setEditItem(null);
    setForm({ ...emptyForm });
    setPhotoFile(null); setPhotoPreview('');
    setShowModal(true);
  }

  function openEdit(p: Player) {
    setEditItem(p);
    setForm({ name: p.name, teamId: p.teamId, tournamentId: p.tournamentId, sport: p.sport, role: p.role, jerseyNumber: p.jerseyNumber });
    setPhotoPreview(p.photo || '');
    setShowModal(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name) return;
    setLoading(true);
    try {
      let photo = editItem?.photo || '';
      if (photoFile) photo = await uploadFile(`players/photos/${Date.now()}_${photoFile.name}`, photoFile);
      const data = { ...form, photo, stats: editItem?.stats || {} };
      if (editItem) await updateDocument(playersCol, editItem.id, data);
      else await addDocument(playersCol, data);
      setShowModal(false);
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(p: Player) {
    if (!confirm(`Delete player "${p.name}"?`)) return;
    await deleteDocument(playersCol, p.id);
  }

  async function handleBulkUpload(rows: BulkRow[]): Promise<{ success: number; errors: string[] }> {
    let success = 0;
    const errors: string[] = [];

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const rowLabel = `Row ${i + 2}`;

      if (!row.name?.trim()) { errors.push(`${rowLabel}: Missing name`); continue; }

      const sport = (row.sport?.trim() || 'volleyball') as SportType;
      if (!SPORT_CONFIGS[sport]) { errors.push(`${rowLabel}: Unknown sport "${row.sport}"`); continue; }

      let teamId = '';
      let tournamentId = '';
      if (row.teamName?.trim()) {
        const found = teams.find(t => t.name.toLowerCase() === row.teamName.trim().toLowerCase());
        if (!found) { errors.push(`${rowLabel}: Team "${row.teamName}" not found`); continue; }
        teamId = found.id;
        tournamentId = found.tournamentId || '';
      }

      try {
        await addDocument(playersCol, {
          name: row.name.trim(),
          sport,
          jerseyNumber: row.jerseyNumber?.trim() || '',
          role: row.role?.trim() || '',
          teamId,
          tournamentId,
          photo: '',
          stats: {},
        });
        success++;
      } catch {
        errors.push(`${rowLabel}: Failed to save "${row.name}"`);
      }
    }

    return { success, errors };
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="font-bebas text-4xl tracking-widest" style={{ color: 'var(--text-primary)' }}>PLAYERS</h1>
          <p className="font-rajdhani text-sm" style={{ color: 'var(--text-muted)' }}>Manage players and athlete profiles</p>
        </div>
        <div className="flex items-center gap-3">
          <select value={filterTeam} onChange={(e) => setFilterTeam(e.target.value)} className="bg-white/04 border border-white/10 rounded-xl px-3 py-2 text-white text-sm font-rajdhani focus:outline-none focus:border-[rgba(0,212,255,0.4)]">
            <option value="">All Teams</option>
            {teams.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
          <Button variant="ghost" icon={<Upload size={16} />} size="sm" onClick={() => setShowBulkModal(true)}>Bulk Upload</Button>
          <Button variant="solid" icon={<Plus size={16} />} onClick={openCreate}>Add Player</Button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <GlassCard className="p-16 text-center">
          <User size={48} className="mx-auto mb-4" style={{ color: 'var(--text-muted)', opacity: 0.4 }} />
          <p className="font-rajdhani text-lg" style={{ color: 'var(--text-muted)' }}>No players yet</p>
          <div className="flex items-center justify-center gap-3 mt-4">
            <Button variant="ghost" icon={<Upload size={14} />} size="sm" onClick={() => setShowBulkModal(true)}>Bulk Upload</Button>
            <Button variant="neon" icon={<Plus size={16} />} onClick={openCreate}>Add First Player</Button>
          </div>
        </GlassCard>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6 gap-4">
          <AnimatePresence>
            {filtered.map((p, i) => {
              const team = teams.find(t => t.id === p.teamId);
              const cfg = SPORT_CONFIGS[p.sport] ?? SPORT_CONFIGS['volleyball'];
              return (
                <motion.div key={p.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ delay: i * 0.03 }}>
                  <GlassCard className="p-3 text-center" hover>
                    <div className="relative inline-block mb-2">
                      {p.photo ? (
                        <img src={p.photo} alt={p.name} className="w-16 h-16 rounded-2xl object-cover mx-auto border border-white/15" />
                      ) : (
                        <div className="w-16 h-16 rounded-2xl mx-auto flex items-center justify-center" style={{ background: `${cfg.primaryColor}25` }}>
                          <User size={22} style={{ color: cfg.accentColor }} />
                        </div>
                      )}
                      {p.jerseyNumber && (
                        <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full text-[9px] font-bold flex items-center justify-center" style={{ background: cfg.primaryColor, color: '#fff' }}>
                          {p.jerseyNumber}
                        </span>
                      )}
                    </div>
                    <p className="font-rajdhani font-bold text-sm leading-tight" style={{ color: 'var(--text-primary)' }}>{p.name}</p>
                    {p.role && <p className="text-[10px] font-rajdhani mt-0.5" style={{ color: 'var(--text-muted)' }}>{p.role}</p>}
                    {team && <p className="text-[10px] font-rajdhani mt-1" style={{ color: cfg.accentColor }}>{team.name}</p>}
                    {((p.stats?.matchesPlayed ?? 0) > 0) && (
                      <div className="flex justify-center gap-2 mt-2 pt-2" style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                        <span className="text-[9px] font-orbitron text-white/40">{p.stats.matchesPlayed}MP</span>
                        <span className="text-[9px] font-orbitron text-green-400">{p.stats.wins ?? 0}W</span>
                        <span className="text-[9px] font-orbitron text-red-400">{p.stats.losses ?? 0}L</span>
                      </div>
                    )}
                    <div className="flex justify-center gap-1.5 mt-3">
                      <button onClick={() => openEdit(p)} className="p-1.5 rounded-lg hover:bg-white/08 text-white/30 hover:text-white transition-all"><Edit size={12} /></button>
                      <button onClick={() => handleDelete(p)} className="p-1.5 rounded-lg hover:bg-red-950/50 text-white/30 hover:text-red-400 transition-all"><Trash2 size={12} /></button>
                    </div>
                  </GlassCard>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}

      {/* Single player modal */}
      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editItem ? 'Edit Player' : 'Add Player'} size="md">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex justify-center">
            <label className="relative cursor-pointer group">
              <div className="w-20 h-20 rounded-2xl overflow-hidden flex items-center justify-center" style={{ background: 'rgba(255,255,255,0.05)', border: '2px dashed rgba(255,255,255,0.2)' }}>
                {photoPreview ? <img src={photoPreview} alt="" className="w-full h-full object-cover" /> : <Upload size={24} className="text-white/30 group-hover:text-white/60 transition-colors" />}
              </div>
              <input type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) { setPhotoFile(f); setPhotoPreview(URL.createObjectURL(f)); } }} />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <InputField label="Player Name" value={form.name} onChange={(e) => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Full name" required className="col-span-2" />
            <InputField label="Sport" value={form.sport} onChange={(e) => setForm(f => ({ ...f, sport: e.target.value as SportType }))} as="select">
              {SPORTS.map(s => <option key={s} value={s}>{SPORT_CONFIGS[s].label}</option>)}
            </InputField>
            <InputField label="Jersey Number" value={form.jerseyNumber} onChange={(e) => setForm(f => ({ ...f, jerseyNumber: e.target.value }))} placeholder="#" />
            <InputField label="Team" value={form.teamId} onChange={(e) => setForm(f => ({ ...f, teamId: e.target.value }))} as="select">
              <option value="">Select team</option>
              {teams.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
            </InputField>
            <InputField label="Role" value={form.role} onChange={(e) => setForm(f => ({ ...f, role: e.target.value }))} placeholder="Captain, Setter..." />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="ghost" onClick={() => setShowModal(false)}>Cancel</Button>
            <Button type="submit" variant="solid" loading={loading}>{editItem ? 'Update' : 'Add'} Player</Button>
          </div>
        </form>
      </Modal>

      {/* Bulk upload modal */}
      <BulkUploadModal
        isOpen={showBulkModal}
        onClose={() => setShowBulkModal(false)}
        title="BULK UPLOAD PLAYERS"
        templateHeaders={PLAYER_TEMPLATE_HEADERS}
        templateExampleRow={PLAYER_TEMPLATE_EXAMPLE}
        templateNotes={PLAYER_TEMPLATE_NOTES}
        templateFilename="players_template.csv"
        onUpload={handleBulkUpload}
      />
    </div>
  );
}
