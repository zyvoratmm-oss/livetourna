import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, CreditCard as Edit, Trash2, Star, Upload } from 'lucide-react';
import GlassCard from '../../components/ui/GlassCard';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import InputField from '../../components/ui/InputField';
import { addDocument, updateDocument, deleteDocument, subscribeToCollection, sponsorsCol, uploadFile } from '../../lib/firestore';
import type { Sponsor } from '../../types';

const emptyForm = { name: '', website: '', tier: 'gold' as Sponsor['tier'], displayOrder: 0 };

export default function Sponsors() {
  const [sponsors, setSponsors] = useState<Sponsor[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<Sponsor | null>(null);
  const [form, setForm] = useState({ ...emptyForm });
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    return subscribeToCollection<Sponsor>(sponsorsCol, [], setSponsors);
  }, []);

  const tierColors = { title: '#ffd700', gold: '#f59e0b', silver: '#94a3b8', bronze: '#a16207' };
  const sorted = [...sponsors].sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name) return;
    setLoading(true);
    try {
      let logo = editItem?.logo || '';
      if (logoFile) logo = await uploadFile(`sponsors/logos/${Date.now()}_${logoFile.name}`, logoFile);
      const data = { ...form, logo };
      if (editItem) await updateDocument(sponsorsCol, editItem.id, data);
      else await addDocument(sponsorsCol, data);
      setShowModal(false);
    } finally {
      setLoading(false);
    }
  }

  function openEdit(s: Sponsor) {
    setEditItem(s);
    setForm({ name: s.name, website: s.website || '', tier: s.tier, displayOrder: s.displayOrder });
    setLogoPreview(s.logo || '');
    setShowModal(true);
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-bebas text-4xl tracking-widest" style={{ color: 'var(--text-primary)' }}>SPONSORS</h1>
          <p className="font-rajdhani text-sm" style={{ color: 'var(--text-muted)' }}>Manage sponsor logos and advertisements</p>
        </div>
        <Button variant="solid" icon={<Plus size={16} />} onClick={() => { setEditItem(null); setForm({ ...emptyForm }); setLogoPreview(''); setShowModal(true); }}>
          Add Sponsor
        </Button>
      </div>

      {sorted.length === 0 ? (
        <GlassCard className="p-16 text-center">
          <Star size={48} className="mx-auto mb-4" style={{ color: 'var(--text-muted)', opacity: 0.4 }} />
          <p className="font-rajdhani text-lg" style={{ color: 'var(--text-muted)' }}>No sponsors yet</p>
        </GlassCard>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
          <AnimatePresence>
            {sorted.map((s, i) => (
              <motion.div key={s.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
                <GlassCard className="p-4 text-center" hover style={{ border: `1px solid ${tierColors[s.tier]}30` }}>
                  {s.logo ? (
                    <img src={s.logo} alt={s.name} className="w-16 h-16 object-contain mx-auto mb-3 rounded-xl" />
                  ) : (
                    <div className="w-16 h-16 rounded-xl mx-auto mb-3 flex items-center justify-center bg-white/05">
                      <Star size={24} style={{ color: tierColors[s.tier] }} />
                    </div>
                  )}
                  <h3 className="font-rajdhani font-bold text-white text-base">{s.name}</h3>
                  <span className="text-xs font-rajdhani font-bold px-2 py-0.5 rounded mt-1 inline-block" style={{ color: tierColors[s.tier], background: `${tierColors[s.tier]}20` }}>
                    {s.tier.toUpperCase()}
                  </span>
                  <div className="flex justify-center gap-2 mt-3">
                    <button onClick={() => openEdit(s)} className="p-1.5 rounded-lg hover:bg-white/08 text-white/30 hover:text-white transition-all"><Edit size={13} /></button>
                    <button onClick={async () => { if (confirm('Delete sponsor?')) await deleteDocument(sponsorsCol, s.id); }} className="p-1.5 rounded-lg hover:bg-red-950/50 text-white/30 hover:text-red-400 transition-all"><Trash2 size={13} /></button>
                  </div>
                </GlassCard>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editItem ? 'Edit Sponsor' : 'Add Sponsor'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex flex-col items-center gap-2">
            <label className="cursor-pointer">
              <div className="w-20 h-20 rounded-2xl overflow-hidden flex items-center justify-center" style={{ background: 'rgba(255,255,255,0.05)', border: '2px dashed rgba(255,255,255,0.2)' }}>
                {logoPreview ? <img src={logoPreview} alt="" className="w-full h-full object-contain p-2" /> : <Upload size={24} className="text-white/30" />}
              </div>
              <input type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) { setLogoFile(f); setLogoPreview(URL.createObjectURL(f)); } }} />
            </label>
            <span className="text-white/30 text-xs font-rajdhani">Sponsor Logo</span>
          </div>

          <InputField label="Sponsor Name" value={form.name} onChange={(e) => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Company name" required />
          <InputField label="Website" value={form.website} onChange={(e) => setForm(f => ({ ...f, website: e.target.value }))} placeholder="https://..." />
          <div className="grid grid-cols-2 gap-4">
            <InputField label="Tier" value={form.tier} onChange={(e) => setForm(f => ({ ...f, tier: e.target.value as Sponsor['tier'] }))} as="select">
              <option value="title">Title</option>
              <option value="gold">Gold</option>
              <option value="silver">Silver</option>
              <option value="bronze">Bronze</option>
            </InputField>
            <InputField label="Display Order" type="number" value={String(form.displayOrder)} onChange={(e) => setForm(f => ({ ...f, displayOrder: parseInt(e.target.value) || 0 }))} placeholder="0" />
          </div>

          <div className="flex justify-end gap-3">
            <Button variant="ghost" onClick={() => setShowModal(false)}>Cancel</Button>
            <Button type="submit" variant="solid" loading={loading}>{editItem ? 'Update' : 'Add'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
