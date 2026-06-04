import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, CreditCard as Edit, Trash2, Trophy, Calendar, MapPin, Eye, Upload, ChevronDown, ChevronUp, Link } from 'lucide-react';
import GlassCard from '../../components/ui/GlassCard';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import InputField from '../../components/ui/InputField';
import { addDocument, updateDocument, deleteDocument, subscribeToCollection, tournamentsCol, uploadFile } from '../../lib/firestore';
import { useAuth } from '../../contexts/AuthContext';
import type { Tournament, SportType, SportSettings } from '../../types';
import { SPORT_CONFIGS, DEFAULT_SPORT_SETTINGS } from '../../types';
import { useNavigate } from 'react-router-dom';

const SPORTS: SportType[] = ['volleyball', 'throwball', 'tennis', 'table_tennis', 'badminton', 'squash', 'snooker', 'swimming', 'pickleball'];

const emptyForm = {
  name: '', location: '', organizer: '', startDate: '', endDate: '',
  sports: [] as SportType[], status: 'active' as Tournament['status'],
};

function SportSettingsPanel({ sport, settings, onChange }: {
  sport: SportType;
  settings: SportSettings;
  onChange: (s: SportSettings) => void;
}) {
  const cfg = SPORT_CONFIGS[sport];
  const [expanded, setExpanded] = useState(true);

  function update(patch: Partial<SportSettings>) {
    onChange({ ...settings, ...patch });
  }

  return (
    <div className="rounded-xl overflow-hidden" style={{ border: `1px solid ${cfg.glowColor}30`, background: `${cfg.primaryColor}10` }}>
      <button
        type="button"
        onClick={() => setExpanded(e => !e)}
        className="w-full flex items-center justify-between px-4 py-2.5"
      >
        <span className="font-rajdhani font-bold text-sm" style={{ color: cfg.accentColor }}>
          {cfg.icon} {cfg.label} Settings
        </span>
        {expanded ? <ChevronUp size={14} style={{ color: cfg.accentColor }} /> : <ChevronDown size={14} style={{ color: cfg.accentColor }} />}
      </button>

      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="px-4 pb-4 grid grid-cols-2 gap-3">
              <InputField
                label="Winning Score"
                type="number"
                value={String(settings.winningScore)}
                onChange={e => update({ winningScore: Number(e.target.value) })}
              />
              <div>
                <label className="text-white/60 text-xs font-rajdhani font-semibold tracking-widest uppercase mb-1.5 block">Number of Sets</label>
                <select
                  value={settings.numberOfSets}
                  onChange={e => update({ numberOfSets: Number(e.target.value) as 1 | 3 | 5 })}
                  className="w-full px-3 py-2 rounded-xl text-sm font-rajdhani"
                  style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.15)', color: 'var(--text-primary)' }}
                >
                  <option value={1}>Best of 1</option>
                  <option value={3}>Best of 3</option>
                  <option value={5}>Best of 5</option>
                </select>
              </div>
              <div>
                <label className="text-white/60 text-xs font-rajdhani font-semibold tracking-widest uppercase mb-1.5 block">Players Per Side</label>
                <select
                  value={settings.playersPerSide ?? 1}
                  onChange={e => update({ playersPerSide: Number(e.target.value) as 1 | 2 })}
                  className="w-full px-3 py-2 rounded-xl text-sm font-rajdhani"
                  style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.15)', color: 'var(--text-primary)' }}
                >
                  <option value={1}>1 — Singles</option>
                  <option value={2}>2 — Doubles</option>
                </select>
              </div>
              <InputField
                label="Points for Win"
                type="number"
                value={String(settings.pointsForWin)}
                onChange={e => update({ pointsForWin: Number(e.target.value) })}
              />
              <InputField
                label="Points for Loss"
                type="number"
                value={String(settings.pointsForLoss)}
                onChange={e => update({ pointsForLoss: Number(e.target.value) })}
              />
              <InputField
                label="Bonus Threshold Score"
                type="number"
                value={String(settings.bonusThresholdScore)}
                onChange={e => update({ bonusThresholdScore: Number(e.target.value) })}
              />
              <div className="flex flex-col gap-2 pt-5">
                <label className="flex items-center gap-2 cursor-pointer">
                  <div
                    className="w-9 h-5 rounded-full transition-all relative cursor-pointer"
                    style={{ background: settings.isGoldenPoint ? cfg.glowColor : 'rgba(255,255,255,0.12)' }}
                    onClick={() => update({ isGoldenPoint: !settings.isGoldenPoint })}
                  >
                    <div className="absolute top-0.5 w-4 h-4 rounded-full bg-white transition-all shadow" style={{ left: settings.isGoldenPoint ? '18px' : '2px' }} />
                  </div>
                  <span className="text-white/60 text-xs font-rajdhani font-semibold">Golden Point</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <div
                    className="w-9 h-5 rounded-full transition-all relative cursor-pointer"
                    style={{ background: settings.isDeuceEnabled ? cfg.glowColor : 'rgba(255,255,255,0.12)' }}
                    onClick={() => update({ isDeuceEnabled: !settings.isDeuceEnabled })}
                  >
                    <div className="absolute top-0.5 w-4 h-4 rounded-full bg-white transition-all shadow" style={{ left: settings.isDeuceEnabled ? '18px' : '2px' }} />
                  </div>
                  <span className="text-white/60 text-xs font-rajdhani font-semibold">Deuce</span>
                </label>
              </div>
              {settings.isDeuceEnabled && (
                <InputField
                  label="Deuce Cap Score"
                  type="number"
                  value={String(settings.deuceCapScore ?? '')}
                  onChange={e => update({ deuceCapScore: e.target.value ? Number(e.target.value) : undefined })}
                  placeholder="e.g. 30 (optional)"
                />
              )}
              <InputField
                label="Live Stream URL"
                value={settings.liveStreamUrl ?? ''}
                onChange={e => update({ liveStreamUrl: e.target.value })}
                placeholder="https://..."
                icon={<Link size={13} />}
                className="col-span-2"
              />
              {(sport === 'swimming' || sport === 'snooker') && (
                <div className="col-span-2">
                  <label className="text-white/60 text-xs font-rajdhani font-semibold tracking-widest uppercase mb-1.5 block">Scoring Mode</label>
                  <select
                    value={settings.scoringMode ?? 'default'}
                    onChange={e => update({ scoringMode: e.target.value as 'default' | 'manual' })}
                    className="w-full px-3 py-2 rounded-xl text-sm font-rajdhani"
                    style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.15)', color: 'var(--text-primary)' }}
                  >
                    <option value="default">{sport === 'swimming' ? 'Default — Stopwatch Timer' : 'Default — Ball by Ball'}</option>
                    <option value="manual">{sport === 'swimming' ? 'Manual — Enter Time (lowest wins)' : 'Manual — Enter Final Scores (highest wins)'}</option>
                  </select>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function Tournaments() {
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [showLiveUrlModal, setShowLiveUrlModal] = useState(false);
  const [editItem, setEditItem] = useState<Tournament | null>(null);
  const [liveUrlTarget, setLiveUrlTarget] = useState<Tournament | null>(null);
  const [form, setForm] = useState({ ...emptyForm });
  const [sportSettings, setSportSettings] = useState<Partial<Record<SportType, SportSettings>>>({});
  const [liveUrlSettings, setLiveUrlSettings] = useState<Partial<Record<SportType, string>>>({});
  const [loading, setLoading] = useState(false);
  const [liveUrlLoading, setLiveUrlLoading] = useState(false);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState('');
  const [bannerPreview, setBannerPreview] = useState('');
  const { currentUser } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    return subscribeToCollection<Tournament>(tournamentsCol, [], setTournaments);
  }, []);

  function openCreate() {
    setEditItem(null);
    setForm({ ...emptyForm });
    setSportSettings({});
    setLogoFile(null); setBannerFile(null);
    setLogoPreview(''); setBannerPreview('');
    setShowModal(true);
  }

  function openEdit(t: Tournament) {
    setEditItem(t);
    setForm({ name: t.name, location: t.location, organizer: t.organizer, startDate: t.startDate, endDate: t.endDate, sports: t.sports, status: t.status });
    setSportSettings(t.sportSettings || {});
    setLogoPreview(t.logo || ''); setBannerPreview(t.banner || '');
    setShowModal(true);
  }

  function openLiveUrls(t: Tournament) {
    setLiveUrlTarget(t);
    const urls: Partial<Record<SportType, string>> = {};
    t.sports.forEach(s => {
      urls[s] = t.sportSettings?.[s]?.liveStreamUrl ?? '';
    });
    setLiveUrlSettings(urls);
    setShowLiveUrlModal(true);
  }

  function toggleSport(sport: SportType) {
    setForm(f => {
      const included = f.sports.includes(sport);
      const newSports = included ? f.sports.filter(s => s !== sport) : [...f.sports, sport];
      if (!included) {
        setSportSettings(prev => ({ ...prev, [sport]: DEFAULT_SPORT_SETTINGS[sport] }));
      } else {
        setSportSettings(prev => {
          const next = { ...prev };
          delete next[sport];
          return next;
        });
      }
      return { ...f, sports: newSports };
    });
  }

  function updateSportSettings(sport: SportType, settings: SportSettings) {
    setSportSettings(prev => ({ ...prev, [sport]: settings }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name || !form.startDate || !form.endDate) return;
    setLoading(true);
    try {
      let logo = editItem?.logo || '';
      let banner = editItem?.banner || '';
      if (logoFile) logo = await uploadFile(`tournaments/logos/${Date.now()}_${logoFile.name}`, logoFile);
      if (bannerFile) banner = await uploadFile(`tournaments/banners/${Date.now()}_${bannerFile.name}`, bannerFile);
      const data = { ...form, logo, banner, sponsors: [], sportSettings, createdBy: currentUser?.uid || '' };
      if (editItem) {
        await updateDocument(tournamentsCol, editItem.id, data);
      } else {
        await addDocument(tournamentsCol, data);
      }
      setShowModal(false);
    } finally {
      setLoading(false);
    }
  }

  async function handleLiveUrlSave() {
    if (!liveUrlTarget) return;
    setLiveUrlLoading(true);
    try {
      const updatedSettings = { ...(liveUrlTarget.sportSettings || {}) };
      liveUrlTarget.sports.forEach(s => {
        updatedSettings[s] = {
          ...(updatedSettings[s] || DEFAULT_SPORT_SETTINGS[s]),
          liveStreamUrl: liveUrlSettings[s] || '',
        };
      });
      await updateDocument(tournamentsCol, liveUrlTarget.id, { sportSettings: updatedSettings });
      setShowLiveUrlModal(false);
    } finally {
      setLiveUrlLoading(false);
    }
  }

  async function handleDelete(t: Tournament) {
    if (!confirm(`Delete tournament "${t.name}"?`)) return;
    await deleteDocument(tournamentsCol, t.id);
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>, type: 'logo' | 'banner') {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    if (type === 'logo') { setLogoFile(file); setLogoPreview(url); }
    else { setBannerFile(file); setBannerPreview(url); }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-bebas text-4xl tracking-widest" style={{ color: 'var(--text-primary)' }}>TOURNAMENTS</h1>
          <p className="font-rajdhani text-sm" style={{ color: 'var(--text-muted)' }}>Manage all tournaments and competitions</p>
        </div>
        <Button variant="solid" icon={<Plus size={16} />} onClick={openCreate}>New Tournament</Button>
      </div>

      {tournaments.length === 0 ? (
        <GlassCard className="p-16 text-center">
          <Trophy size={48} className="mx-auto mb-4" style={{ color: 'var(--text-muted)', opacity: 0.4 }} />
          <p className="font-rajdhani text-lg" style={{ color: 'var(--text-muted)' }}>No tournaments yet</p>
          <Button variant="neon" className="mt-4" icon={<Plus size={16} />} onClick={openCreate}>Create First Tournament</Button>
        </GlassCard>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          <AnimatePresence>
            {tournaments.map((t, i) => (
              <motion.div key={t.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }} transition={{ delay: i * 0.05 }}>
                <GlassCard className="overflow-hidden" hover>
                  <div className="h-28 relative overflow-hidden" style={{ background: t.banner ? undefined : 'linear-gradient(135deg, #0d1117, #1a2332)' }}>
                    {t.banner && <img src={t.banner} alt="" className="w-full h-full object-cover" />}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                    <div className="absolute top-3 left-3">
                      <span className={`sport-badge ${t.status === 'active' ? 'bg-green-950/80 text-green-400 border border-green-500/30' : t.status === 'completed' ? 'bg-white/10 text-white/50' : 'bg-yellow-950/80 text-yellow-400'}`}>
                        {t.status}
                      </span>
                    </div>
                    {t.logo && (
                      <div className="absolute bottom-3 left-3 w-10 h-10 rounded-xl overflow-hidden border border-white/20">
                        <img src={t.logo} alt="" className="w-full h-full object-cover" />
                      </div>
                    )}
                  </div>

                  <div className="p-4">
                    <h3 className="font-bebas text-xl tracking-wider" style={{ color: 'var(--text-primary)' }}>{t.name}</h3>
                    <div className="flex items-center gap-2 mt-1">
                      <MapPin size={12} className="text-white/30" />
                      <span className="text-white/40 text-xs font-rajdhani">{t.location}</span>
                    </div>
                    <div className="flex items-center gap-2 mt-1">
                      <Calendar size={12} className="text-white/30" />
                      <span className="text-white/40 text-xs font-rajdhani">{t.startDate} — {t.endDate}</span>
                    </div>

                    <div className="flex flex-wrap gap-1.5 mt-3">
                      {t.sports.slice(0, 5).map((s) => {
                        const cfg = SPORT_CONFIGS[s];
                        if (!cfg) return null;
                        return (
                          <span key={s} className="text-[10px] font-rajdhani font-bold px-2 py-0.5 rounded" style={{ background: `${cfg.primaryColor}30`, color: cfg.accentColor, border: `1px solid ${cfg.primaryColor}50` }}>
                            {cfg.label}
                          </span>
                        );
                      })}
                      {t.sports.length > 5 && <span className="text-[10px] font-rajdhani" style={{ color: 'var(--text-muted)' }}>+{t.sports.length - 5}</span>}
                    </div>

                    <div className="flex items-center gap-2 mt-4 flex-wrap">
                      <Button variant="neon" size="sm" icon={<Eye size={12} />} onClick={() => navigate(`/tournament/${t.id}`)}>View</Button>
                      <Button variant="ghost" size="sm" icon={<Edit size={12} />} onClick={() => openEdit(t)}>Edit</Button>
                      <Button variant="ghost" size="sm" icon={<Link size={12} />} onClick={() => openLiveUrls(t)}>Live URLs</Button>
                      <Button variant="danger" size="sm" icon={<Trash2 size={12} />} onClick={() => handleDelete(t)} />
                    </div>
                  </div>
                </GlassCard>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      {/* Create / Edit Modal */}
      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editItem ? 'Edit Tournament' : 'Create Tournament'} size="lg">
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-2 gap-4">
            <InputField label="Tournament Name" value={form.name} onChange={(e) => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Championship 2025" required className="col-span-2" />
            <InputField label="Location" value={form.location} onChange={(e) => setForm(f => ({ ...f, location: e.target.value }))} placeholder="City, Venue" icon={<MapPin size={14} />} />
            <InputField label="Organizer" value={form.organizer} onChange={(e) => setForm(f => ({ ...f, organizer: e.target.value }))} placeholder="Organization name" />
            <InputField label="Start Date" type="date" value={form.startDate} onChange={(e) => setForm(f => ({ ...f, startDate: e.target.value }))} required />
            <InputField label="End Date" type="date" value={form.endDate} onChange={(e) => setForm(f => ({ ...f, endDate: e.target.value }))} required />
            <InputField label="Status" value={form.status} onChange={(e) => setForm(f => ({ ...f, status: e.target.value as Tournament['status'] }))} as="select" className="col-span-2">
              <option value="draft">Draft</option>
              <option value="active">Active</option>
              <option value="completed">Completed</option>
            </InputField>
          </div>

          {/* Image uploads */}
          <div className="grid grid-cols-2 gap-4">
            {[{ label: 'Logo', type: 'logo' as const, preview: logoPreview }, { label: 'Banner', type: 'banner' as const, preview: bannerPreview }].map(({ label, type, preview }) => (
              <div key={type}>
                <label className="text-white/60 text-xs font-rajdhani font-semibold tracking-widest uppercase mb-1.5 block">{label}</label>
                <label className="flex flex-col items-center justify-center gap-2 h-24 border border-dashed border-white/20 rounded-xl cursor-pointer hover:border-[rgba(0,212,255,0.4)] transition-all relative overflow-hidden">
                  {preview ? (
                    <img src={preview} alt="" className="absolute inset-0 w-full h-full object-cover" />
                  ) : (
                    <>
                      <Upload size={20} className="text-white/30" />
                      <span className="text-white/30 text-xs font-rajdhani">Upload {label}</span>
                    </>
                  )}
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => handleFileChange(e, type)} />
                </label>
              </div>
            ))}
          </div>

          {/* Sports selection */}
          <div>
            <label className="text-white/60 text-xs font-rajdhani font-semibold tracking-widest uppercase mb-2 block">Sports Included</label>
            <div className="flex flex-wrap gap-2">
              {SPORTS.map((sport) => {
                const cfg = SPORT_CONFIGS[sport];
                const selected = form.sports.includes(sport);
                return (
                  <button
                    type="button"
                    key={sport}
                    onClick={() => toggleSport(sport)}
                    className="px-3 py-1.5 rounded-lg text-xs font-rajdhani font-bold transition-all"
                    style={{
                      background: selected ? `${cfg.primaryColor}50` : 'rgba(255,255,255,0.04)',
                      border: `1px solid ${selected ? cfg.glowColor : 'rgba(255,255,255,0.1)'}`,
                      color: selected ? cfg.accentColor : 'rgba(255,255,255,0.4)',
                      boxShadow: selected ? `0 0 10px ${cfg.glowColor}30` : 'none',
                    }}
                  >
                    {cfg.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Per-sport config panels */}
          {form.sports.length > 0 && (
            <div className="space-y-3">
              <label className="text-white/60 text-xs font-rajdhani font-semibold tracking-widest uppercase block">Sport Configuration</label>
              {form.sports.map(sport => (
                <SportSettingsPanel
                  key={sport}
                  sport={sport}
                  settings={sportSettings[sport] || DEFAULT_SPORT_SETTINGS[sport]}
                  onChange={s => updateSportSettings(sport, s)}
                />
              ))}
            </div>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="ghost" onClick={() => setShowModal(false)}>Cancel</Button>
            <Button type="submit" variant="solid" loading={loading}>{editItem ? 'Update' : 'Create'} Tournament</Button>
          </div>
        </form>
      </Modal>

      {/* Live URLs Quick-Edit Modal */}
      <Modal isOpen={showLiveUrlModal} onClose={() => setShowLiveUrlModal(false)} title="Edit Live Stream URLs" size="sm">
        <div className="space-y-4">
          <p className="text-white/40 text-xs font-rajdhani">Set a live stream URL per sport. Viewers will be redirected to this URL when a match is live.</p>
          {liveUrlTarget?.sports.map(sport => {
            const cfg = SPORT_CONFIGS[sport];
            if (!cfg) return null;
            return (
              <div key={sport}>
                <label className="flex items-center gap-2 text-xs font-rajdhani font-bold tracking-widest uppercase mb-1.5" style={{ color: cfg.accentColor }}>
                  <span>{cfg.icon}</span> {cfg.label}
                </label>
                <input
                  type="url"
                  value={liveUrlSettings[sport] ?? ''}
                  onChange={e => setLiveUrlSettings(prev => ({ ...prev, [sport]: e.target.value }))}
                  placeholder="https://..."
                  className="w-full px-3 py-2.5 rounded-xl text-sm font-rajdhani"
                  style={{ background: 'rgba(255,255,255,0.06)', border: `1px solid ${cfg.glowColor}30`, color: 'var(--text-primary)' }}
                />
              </div>
            );
          })}
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="ghost" onClick={() => setShowLiveUrlModal(false)}>Cancel</Button>
            <Button variant="solid" loading={liveUrlLoading} onClick={handleLiveUrlSave}>Save URLs</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
