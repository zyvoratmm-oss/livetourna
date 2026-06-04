import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, CreditCard as Edit, Trash2, Users, Upload, X } from 'lucide-react';
import GlassCard from '../../components/ui/GlassCard';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import InputField from '../../components/ui/InputField';
import BulkUploadModal, { type BulkRow } from '../../components/ui/BulkUploadModal';
import { addDocument, updateDocument, deleteDocument, subscribeToCollection, teamsCol, tournamentsCol, uploadFile } from '../../lib/firestore';
import type { Team, Tournament, SportType } from '../../types';
import { SPORT_CONFIGS } from '../../types';

const SPORTS: SportType[] = ['volleyball', 'throwball', 'tennis', 'table_tennis', 'badminton', 'squash', 'snooker', 'swimming', 'pickleball'];

const emptyForm = {
  name: '', jerseyColor: '#00d4ff', coachName: '', sport: 'volleyball' as SportType, tournamentId: '',
  captainName: '', owners: [''],
};

const TEAM_TEMPLATE_HEADERS = ['name', 'coachName', 'sport', 'jerseyColor', 'tournamentName'];
const TEAM_TEMPLATE_EXAMPLE = ['Team Alpha', 'Coach Smith', 'volleyball', '#00d4ff', 'Summer Tournament'];
const TEAM_TEMPLATE_NOTES = 'sport must be one of: volleyball, throwball, tennis, table_tennis, badminton, squash, snooker, swimming, pickleball. tournamentName must match an existing tournament name.';

export default function Teams() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [editItem, setEditItem] = useState<Team | null>(null);
  const [form, setForm] = useState({ ...emptyForm });
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState('');
  const [captainPhotoFile, setCaptainPhotoFile] = useState<File | null>(null);
  const [captainPhotoPreview, setCaptainPhotoPreview] = useState('');
  const [ownerPhotoFiles, setOwnerPhotoFiles] = useState<(File | null)[]>([null]);
  const [ownerPhotoPreviews, setOwnerPhotoPreviews] = useState<string[]>(['']);
  const [loading, setLoading] = useState(false);
  const [filterTournament, setFilterTournament] = useState('');

  useEffect(() => {
    const u1 = subscribeToCollection<Team>(teamsCol, [], setTeams);
    const u2 = subscribeToCollection<Tournament>(tournamentsCol, [], setTournaments);
    return () => { u1(); u2(); };
  }, []);

  const filtered = filterTournament ? teams.filter(t => t.tournamentId === filterTournament) : teams;

  function openCreate() {
    setEditItem(null);
    setForm({ ...emptyForm, owners: [''] });
    setLogoFile(null); setLogoPreview('');
    setCaptainPhotoFile(null); setCaptainPhotoPreview('');
    setOwnerPhotoFiles([null]); setOwnerPhotoPreviews(['']);
    setShowModal(true);
  }

  function openEdit(team: Team) {
    setEditItem(team);
    const owners = team.owners && team.owners.length > 0 ? team.owners : [''];
    const ownerPhotos = team.ownerPhotos && team.ownerPhotos.length > 0 ? team.ownerPhotos : owners.map(() => '');
    setForm({
      name: team.name,
      jerseyColor: team.jerseyColor,
      coachName: team.coachName,
      sport: team.sport,
      tournamentId: team.tournamentId,
      captainName: team.captainName || '',
      owners,
    });
    setLogoPreview(team.logo || '');
    setCaptainPhotoPreview(team.captainPhoto || '');
    setOwnerPhotoPreviews(ownerPhotos);
    setOwnerPhotoFiles(owners.map(() => null));
    setShowModal(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name) return;
    setLoading(true);
    try {
      let logo = editItem?.logo || '';
      if (logoFile) logo = await uploadFile(`teams/logos/${Date.now()}_${logoFile.name}`, logoFile);

      let captainPhoto = editItem?.captainPhoto || '';
      if (captainPhotoFile) captainPhoto = await uploadFile(`teams/photos/${Date.now()}_captain_${captainPhotoFile.name}`, captainPhotoFile);

      const ownerPhotos: string[] = [];
      for (let i = 0; i < form.owners.length; i++) {
        if (ownerPhotoFiles[i]) {
          const url = await uploadFile(`teams/photos/${Date.now()}_owner${i}_${ownerPhotoFiles[i]!.name}`, ownerPhotoFiles[i]!);
          ownerPhotos.push(url);
        } else {
          ownerPhotos.push(editItem?.ownerPhotos?.[i] || ownerPhotoPreviews[i] || '');
        }
      }

      const owners = form.owners.filter(o => o.trim());
      const data = {
        name: form.name,
        jerseyColor: form.jerseyColor,
        coachName: form.coachName,
        sport: form.sport,
        tournamentId: form.tournamentId,
        logo,
        captainName: form.captainName,
        captainPhoto,
        owners,
        ownerPhotos: ownerPhotos.slice(0, owners.length),
        players: editItem?.players || [],
      };
      if (editItem) await updateDocument(teamsCol, editItem.id, data);
      else await addDocument(teamsCol, data);
      setShowModal(false);
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(team: Team) {
    if (!confirm(`Delete team "${team.name}"?`)) return;
    await deleteDocument(teamsCol, team.id);
  }

  async function handleBulkUpload(rows: BulkRow[]): Promise<{ success: number; errors: string[] }> {
    let success = 0;
    const errors: string[] = [];
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const rowLabel = `Row ${i + 2}`;
      if (!row.name?.trim()) { errors.push(`${rowLabel}: Missing team name`); continue; }
      const sport = (row.sport?.trim() || 'volleyball') as SportType;
      if (!SPORT_CONFIGS[sport]) { errors.push(`${rowLabel}: Unknown sport "${row.sport}"`); continue; }
      let tournamentId = '';
      if (row.tournamentName?.trim()) {
        const found = tournaments.find(t => t.name.toLowerCase() === row.tournamentName.trim().toLowerCase());
        if (!found) { errors.push(`${rowLabel}: Tournament "${row.tournamentName}" not found`); continue; }
        tournamentId = found.id;
      }
      try {
        await addDocument(teamsCol, {
          name: row.name.trim(),
          coachName: row.coachName?.trim() || '',
          sport,
          jerseyColor: row.jerseyColor?.trim() || '#00d4ff',
          tournamentId,
          logo: '',
          players: [],
          owners: [],
          ownerPhotos: [],
          captainName: '',
          captainPhoto: '',
        });
        success++;
      } catch {
        errors.push(`${rowLabel}: Failed to save "${row.name}"`);
      }
    }
    return { success, errors };
  }

  function addOwner() {
    setForm(f => ({ ...f, owners: [...f.owners, ''] }));
    setOwnerPhotoFiles(p => [...p, null]);
    setOwnerPhotoPreviews(p => [...p, '']);
  }

  function removeOwner(idx: number) {
    setForm(f => ({ ...f, owners: f.owners.filter((_, i) => i !== idx) }));
    setOwnerPhotoFiles(p => p.filter((_, i) => i !== idx));
    setOwnerPhotoPreviews(p => p.filter((_, i) => i !== idx));
  }

  function PhotoUpload({ preview, onFile, label, size = 'sm' }: { preview: string; onFile: (f: File) => void; label: string; size?: 'sm' | 'md' }) {
    const dim = size === 'md' ? 'w-16 h-16' : 'w-12 h-12';
    return (
      <label className="relative cursor-pointer group block">
        <div className={`${dim} rounded-full overflow-hidden flex items-center justify-center`}
          style={{ background: 'rgba(255,255,255,0.05)', border: '2px dashed rgba(255,255,255,0.2)' }}>
          {preview
            ? <img src={preview} alt="" className="w-full h-full object-cover" />
            : <Upload size={16} className="text-white/30 group-hover:text-white/60 transition-colors" />
          }
        </div>
        <input type="file" accept="image/*" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) onFile(f); }} />
        <span className="block text-center text-[10px] font-rajdhani text-white/30 mt-1">{label}</span>
      </label>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="font-bebas text-4xl tracking-widest" style={{ color: 'var(--text-primary)' }}>TEAMS</h1>
          <p className="font-rajdhani text-sm" style={{ color: 'var(--text-muted)' }}>Manage teams and rosters</p>
        </div>
        <div className="flex items-center gap-3">
          <select
            value={filterTournament}
            onChange={(e) => setFilterTournament(e.target.value)}
            className="bg-white/04 border border-white/10 rounded-xl px-3 py-2 text-white text-sm font-rajdhani focus:outline-none focus:border-[rgba(0,212,255,0.4)]"
          >
            <option value="">All Tournaments</option>
            {tournaments.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
          <Button variant="ghost" icon={<Upload size={16} />} size="sm" onClick={() => setShowBulkModal(true)}>Bulk Upload</Button>
          <Button variant="solid" icon={<Plus size={16} />} onClick={openCreate}>New Team</Button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <GlassCard className="p-16 text-center">
          <Users size={48} className="mx-auto mb-4" style={{ color: 'var(--text-muted)', opacity: 0.4 }} />
          <p className="font-rajdhani text-lg" style={{ color: 'var(--text-muted)' }}>No teams yet</p>
          <div className="flex items-center justify-center gap-3 mt-4">
            <Button variant="ghost" icon={<Upload size={14} />} size="sm" onClick={() => setShowBulkModal(true)}>Bulk Upload</Button>
            <Button variant="neon" icon={<Plus size={16} />} onClick={openCreate}>Create First Team</Button>
          </div>
        </GlassCard>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
          <AnimatePresence>
            {filtered.map((team, i) => {
              const cfg = SPORT_CONFIGS[team.sport];
              return (
                <motion.div key={team.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }} transition={{ delay: i * 0.04 }}>
                  <GlassCard className="p-5 text-center" hover style={{ border: `1px solid ${team.jerseyColor}30` }}>
                    {team.logo ? (
                      <img src={team.logo} alt={team.name} className="w-16 h-16 rounded-2xl mx-auto mb-3 object-cover border-2" style={{ borderColor: team.jerseyColor + '60' }} />
                    ) : (
                      <div className="w-16 h-16 rounded-2xl mx-auto mb-3 flex items-center justify-center" style={{ background: `${team.jerseyColor}20`, border: `2px solid ${team.jerseyColor}40` }}>
                        <Users size={24} style={{ color: team.jerseyColor }} />
                      </div>
                    )}
                    <h3 className="font-bebas text-xl tracking-wider" style={{ color: 'var(--text-primary)' }}>{team.name}</h3>
                    {cfg && (
                      <span className="text-xs font-rajdhani font-bold px-2 py-0.5 rounded mt-1 inline-block" style={{ background: `${cfg.primaryColor}30`, color: cfg.accentColor }}>
                        {cfg.label}
                      </span>
                    )}
                    {team.coachName && <p className="text-xs font-rajdhani mt-2" style={{ color: 'var(--text-muted)' }}>Coach: {team.coachName}</p>}
                    {team.captainName && <p className="text-xs font-rajdhani mt-1" style={{ color: 'var(--text-muted)' }}>Captain: {team.captainName}</p>}
                    {team.owners && team.owners.filter(Boolean).length > 0 && (
                      <p className="text-xs font-rajdhani mt-1" style={{ color: 'var(--text-muted)' }}>
                        Owner{team.owners.filter(Boolean).length > 1 ? 's' : ''}: {team.owners.filter(Boolean).join(', ')}
                      </p>
                    )}
                    <p className="text-xs font-rajdhani mt-1" style={{ color: 'var(--text-muted)' }}>{team.players?.length || 0} Players</p>
                    <div className="flex items-center justify-center gap-2 mt-4">
                      <Button variant="ghost" size="sm" icon={<Edit size={12} />} onClick={() => openEdit(team)}>Edit</Button>
                      <Button variant="danger" size="sm" icon={<Trash2 size={12} />} onClick={() => handleDelete(team)} />
                    </div>
                  </GlassCard>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}

      <BulkUploadModal
        isOpen={showBulkModal}
        onClose={() => setShowBulkModal(false)}
        title="BULK UPLOAD TEAMS"
        templateHeaders={TEAM_TEMPLATE_HEADERS}
        templateExampleRow={TEAM_TEMPLATE_EXAMPLE}
        templateNotes={TEAM_TEMPLATE_NOTES}
        templateFilename="teams_template.csv"
        onUpload={handleBulkUpload}
      />

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editItem ? 'Edit Team' : 'Create Team'} size="md">
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Team Logo */}
          <div className="flex flex-col items-center gap-2">
            <label className="relative cursor-pointer group">
              <div className="w-20 h-20 rounded-2xl overflow-hidden flex items-center justify-center" style={{ background: 'rgba(255,255,255,0.05)', border: '2px dashed rgba(255,255,255,0.2)' }}>
                {logoPreview ? <img src={logoPreview} alt="" className="w-full h-full object-cover" /> : <Upload size={24} className="text-white/30 group-hover:text-white/60 transition-colors" />}
              </div>
              <input type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) { setLogoFile(f); setLogoPreview(URL.createObjectURL(f)); } }} />
            </label>
            <span className="text-white/40 text-xs font-rajdhani">Team Logo</span>
          </div>

          <InputField label="Team Name" value={form.name} onChange={(e) => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Team name" required />
          <InputField label="Coach Name" value={form.coachName} onChange={(e) => setForm(f => ({ ...f, coachName: e.target.value }))} placeholder="Head coach name" />

          <div className="grid grid-cols-2 gap-4">
            <InputField label="Sport" value={form.sport} onChange={(e) => setForm(f => ({ ...f, sport: e.target.value as SportType }))} as="select">
              {SPORTS.map(s => <option key={s} value={s}>{SPORT_CONFIGS[s].label}</option>)}
            </InputField>
            <InputField label="Tournament" value={form.tournamentId} onChange={(e) => setForm(f => ({ ...f, tournamentId: e.target.value }))} as="select">
              <option value="">Select tournament</option>
              {tournaments.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
            </InputField>
          </div>

          <div>
            <label className="text-white/60 text-xs font-rajdhani font-semibold tracking-widest uppercase mb-1.5 block">Jersey Color</label>
            <div className="flex items-center gap-3">
              <input type="color" value={form.jerseyColor} onChange={(e) => setForm(f => ({ ...f, jerseyColor: e.target.value }))} className="w-12 h-10 rounded-lg cursor-pointer border border-white/10 bg-transparent" />
              <span className="font-rajdhani text-sm" style={{ color: 'var(--text-muted)' }}>{form.jerseyColor}</span>
            </div>
          </div>

          {/* Owners section */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <label className="text-white/60 text-xs font-rajdhani font-semibold tracking-widest uppercase">Owners</label>
              <button type="button" onClick={addOwner}
                className="text-xs font-rajdhani font-bold px-2 py-1 rounded-lg transition-all"
                style={{ background: 'rgba(0,212,255,0.1)', color: '#00d4ff', border: '1px solid rgba(0,212,255,0.2)' }}>
                + Add Owner
              </button>
            </div>
            <div className="space-y-3">
              {form.owners.map((owner, idx) => (
                <div key={idx} className="flex items-center gap-3 p-3 rounded-xl" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)' }}>
                  <div className="shrink-0">
                    <label className="cursor-pointer group block">
                      <div className="w-12 h-12 rounded-full overflow-hidden flex items-center justify-center"
                        style={{ background: 'rgba(255,255,255,0.05)', border: '2px dashed rgba(255,255,255,0.15)' }}>
                        {ownerPhotoPreviews[idx]
                          ? <img src={ownerPhotoPreviews[idx]} alt="" className="w-full h-full object-cover" />
                          : <Upload size={14} className="text-white/30 group-hover:text-white/50" />
                        }
                      </div>
                      <input type="file" accept="image/*" className="hidden" onChange={e => {
                        const f = e.target.files?.[0];
                        if (f) {
                          setOwnerPhotoFiles(p => { const n = [...p]; n[idx] = f; return n; });
                          setOwnerPhotoPreviews(p => { const n = [...p]; n[idx] = URL.createObjectURL(f); return n; });
                        }
                      }} />
                    </label>
                  </div>
                  <div className="flex-1">
                    <input
                      type="text"
                      value={owner}
                      onChange={e => setForm(f => { const o = [...f.owners]; o[idx] = e.target.value; return { ...f, owners: o }; })}
                      placeholder={`Owner ${idx + 1} name`}
                      className="w-full px-3 py-2 rounded-lg text-sm font-rajdhani"
                      style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: 'var(--text-primary)', outline: 'none' }}
                    />
                  </div>
                  {form.owners.length > 1 && (
                    <button type="button" onClick={() => removeOwner(idx)} className="shrink-0 text-white/30 hover:text-red-400 transition-colors">
                      <X size={16} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Captain section */}
          <div>
            <label className="text-white/60 text-xs font-rajdhani font-semibold tracking-widest uppercase mb-3 block">Captain</label>
            <div className="flex items-center gap-3 p-3 rounded-xl" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)' }}>
              <div className="shrink-0">
                <label className="cursor-pointer group block">
                  <div className="w-12 h-12 rounded-full overflow-hidden flex items-center justify-center"
                    style={{ background: 'rgba(255,255,255,0.05)', border: '2px dashed rgba(255,255,255,0.15)' }}>
                    {captainPhotoPreview
                      ? <img src={captainPhotoPreview} alt="" className="w-full h-full object-cover" />
                      : <Upload size={14} className="text-white/30 group-hover:text-white/50" />
                    }
                  </div>
                  <input type="file" accept="image/*" className="hidden" onChange={e => {
                    const f = e.target.files?.[0];
                    if (f) { setCaptainPhotoFile(f); setCaptainPhotoPreview(URL.createObjectURL(f)); }
                  }} />
                </label>
              </div>
              <div className="flex-1">
                <input
                  type="text"
                  value={form.captainName}
                  onChange={e => setForm(f => ({ ...f, captainName: e.target.value }))}
                  placeholder="Captain name"
                  className="w-full px-3 py-2 rounded-lg text-sm font-rajdhani"
                  style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: 'var(--text-primary)', outline: 'none' }}
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="ghost" onClick={() => setShowModal(false)}>Cancel</Button>
            <Button type="submit" variant="solid" loading={loading}>{editItem ? 'Update' : 'Create'} Team</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
