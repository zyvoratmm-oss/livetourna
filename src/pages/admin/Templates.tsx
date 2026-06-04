import { useState, useEffect } from 'react';
import { Plus, Layers, CreditCard as Edit, Trash2 } from 'lucide-react';
import GlassCard from '../../components/ui/GlassCard';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import InputField from '../../components/ui/InputField';
import { addDocument, updateDocument, deleteDocument, subscribeToCollection, templatesCol } from '../../lib/firestore';
import type { Template } from '../../types';

const defaultTemplates: Omit<Template, 'id' | 'createdAt'>[] = [
  { name: 'Broadcast Pro', category: 'broadcast', primaryColor: '#00d4ff', secondaryColor: '#0a0a0f', glowColor: '#00d4ff', fontStyle: 'orbitron', animationSpeed: 'normal', glowIntensity: 'medium', layout: 'broadcast', isDefault: true },
  { name: 'Esports Neon', category: 'esports', primaryColor: '#39ff14', secondaryColor: '#0a0f00', glowColor: '#39ff14', fontStyle: 'exo', animationSpeed: 'fast', glowIntensity: 'high', layout: 'esports', isDefault: true },
  { name: 'Minimal Clean', category: 'minimal', primaryColor: '#ffffff', secondaryColor: '#1a1a1a', glowColor: '#ffffff', fontStyle: 'rajdhani', animationSpeed: 'slow', glowIntensity: 'low', layout: 'minimal', isDefault: true },
  { name: 'Championship Gold', category: 'championship', primaryColor: '#ffd700', secondaryColor: '#0a0800', glowColor: '#ffd700', fontStyle: 'bebas', animationSpeed: 'slow', glowIntensity: 'high', layout: 'broadcast', isDefault: true },
  { name: 'Dynamic Arena', category: 'dynamic', primaryColor: '#ff0040', secondaryColor: '#0f0008', glowColor: '#ff0040', fontStyle: 'exo', animationSpeed: 'fast', glowIntensity: 'high', layout: 'esports', isDefault: true },
];

const emptyForm = { name: '', category: 'broadcast' as Template['category'], primaryColor: '#00d4ff', secondaryColor: '#0a0a0f', glowColor: '#00d4ff', fontStyle: 'orbitron', animationSpeed: 'normal' as Template['animationSpeed'], glowIntensity: 'medium' as Template['glowIntensity'], layout: 'broadcast' as Template['layout'] };

export default function Templates() {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<Template | null>(null);
  const [form, setForm] = useState({ ...emptyForm });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    return subscribeToCollection<Template>(templatesCol, [], setTemplates);
  }, []);

  async function seedDefaults() {
    for (const t of defaultTemplates) {
      await addDocument(templatesCol, t);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const data = { ...form, isDefault: false };
      if (editItem) await updateDocument(templatesCol, editItem.id, data);
      else await addDocument(templatesCol, data);
      setShowModal(false);
    } finally {
      setLoading(false);
    }
  }

  const categoryColors: Record<string, string> = {
    broadcast: '#00d4ff', esports: '#39ff14', minimal: '#ffffff', championship: '#ffd700', dynamic: '#ff0040', neon: '#ff00ff',
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-bebas text-4xl tracking-widest" style={{ color: 'var(--text-primary)' }}>TEMPLATES</h1>
          <p className="font-rajdhani text-sm" style={{ color: 'var(--text-muted)' }}>Overlay template management and customization</p>
        </div>
        <div className="flex gap-3">
          {templates.length === 0 && (
            <Button variant="ghost" onClick={seedDefaults}>Load Defaults</Button>
          )}
          <Button variant="solid" icon={<Plus size={16} />} onClick={() => { setEditItem(null); setForm({ ...emptyForm }); setShowModal(true); }}>
            New Template
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
        {templates.map((t) => (
          <GlassCard key={t.id} className="p-5 relative overflow-hidden" hover style={{ border: `1px solid ${t.primaryColor}30` }}>
            <div className="absolute top-0 left-0 right-0 h-1" style={{ background: `linear-gradient(90deg, ${t.primaryColor}, ${t.glowColor})` }} />
            <div className="flex items-start justify-between mb-3">
              <div>
                <h3 className="font-bebas text-xl tracking-wider" style={{ color: 'var(--text-primary)' }}>{t.name}</h3>
                <span className="text-xs font-rajdhani font-bold" style={{ color: categoryColors[t.category] || '#fff' }}>{t.category.toUpperCase()}</span>
              </div>
              {t.isDefault && (
                <span className="text-[10px] font-rajdhani font-bold px-2 py-0.5 rounded bg-white/10 text-white/50">DEFAULT</span>
              )}
            </div>

            <div className="flex items-center gap-3 mb-4">
              {[t.primaryColor, t.secondaryColor, t.glowColor].map((c, i) => (
                <div key={i} className="w-8 h-8 rounded-lg border border-white/20" style={{ background: c }} title={c} />
              ))}
            </div>

            <div className="flex flex-wrap gap-1.5 mb-4">
              {[t.layout, t.animationSpeed, t.glowIntensity + ' glow', t.fontStyle].map(tag => (
                <span key={tag} className="text-[10px] font-rajdhani font-bold px-2 py-0.5 rounded bg-white/05 text-white/40">{tag}</span>
              ))}
            </div>

            <div className="flex gap-2">
              <Button variant="ghost" size="sm" icon={<Edit size={12} />} onClick={() => {
                setEditItem(t);
                setForm({ name: t.name, category: t.category, primaryColor: t.primaryColor, secondaryColor: t.secondaryColor, glowColor: t.glowColor, fontStyle: t.fontStyle, animationSpeed: t.animationSpeed, glowIntensity: t.glowIntensity, layout: t.layout });
                setShowModal(true);
              }}>Edit</Button>
              {!t.isDefault && (
                <Button variant="danger" size="sm" icon={<Trash2 size={12} />} onClick={async () => { if (confirm('Delete template?')) await deleteDocument(templatesCol, t.id); }} />
              )}
            </div>
          </GlassCard>
        ))}

        {templates.length === 0 && (
          <GlassCard className="p-16 text-center col-span-3">
            <Layers size={48} className="mx-auto mb-4" style={{ color: 'var(--text-muted)', opacity: 0.4 }} />
            <p className="font-rajdhani text-lg" style={{ color: 'var(--text-muted)' }}>No templates yet</p>
            <Button variant="neon" className="mt-4" onClick={seedDefaults}>Load Default Templates</Button>
          </GlassCard>
        )}
      </div>

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editItem ? 'Edit Template' : 'Create Template'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <InputField label="Template Name" value={form.name} onChange={(e) => setForm(f => ({ ...f, name: e.target.value }))} placeholder="My Template" required />
          <div className="grid grid-cols-2 gap-4">
            <InputField label="Category" value={form.category} onChange={(e) => setForm(f => ({ ...f, category: e.target.value as Template['category'] }))} as="select">
              <option value="broadcast">Broadcast Pro</option>
              <option value="esports">Esports Neon</option>
              <option value="minimal">Minimal Clean</option>
              <option value="championship">Championship Gold</option>
              <option value="dynamic">Dynamic Arena</option>
              <option value="neon">Neon</option>
            </InputField>
            <InputField label="Layout" value={form.layout} onChange={(e) => setForm(f => ({ ...f, layout: e.target.value as Template['layout'] }))} as="select">
              <option value="broadcast">Broadcast</option>
              <option value="esports">Esports</option>
              <option value="minimal">Minimal</option>
              <option value="compact">Compact</option>
            </InputField>
            <InputField label="Animation Speed" value={form.animationSpeed} onChange={(e) => setForm(f => ({ ...f, animationSpeed: e.target.value as Template['animationSpeed'] }))} as="select">
              <option value="slow">Slow</option>
              <option value="normal">Normal</option>
              <option value="fast">Fast</option>
            </InputField>
            <InputField label="Glow Intensity" value={form.glowIntensity} onChange={(e) => setForm(f => ({ ...f, glowIntensity: e.target.value as Template['glowIntensity'] }))} as="select">
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </InputField>
          </div>
          <div className="grid grid-cols-3 gap-4">
            {[{ label: 'Primary', key: 'primaryColor' }, { label: 'Secondary', key: 'secondaryColor' }, { label: 'Glow', key: 'glowColor' }].map(({ label, key }) => (
              <div key={key}>
                <label className="text-white/60 text-xs font-rajdhani font-semibold tracking-widest uppercase mb-1.5 block">{label}</label>
                <div className="flex items-center gap-2">
                  <input type="color" value={form[key as keyof typeof form] as string} onChange={(e) => setForm(f => ({ ...f, [key]: e.target.value }))} className="w-10 h-10 rounded-lg cursor-pointer border border-white/10 bg-transparent" />
                  <span className="text-white/30 text-xs font-mono">{form[key as keyof typeof form] as string}</span>
                </div>
              </div>
            ))}
          </div>
          <div className="flex justify-end gap-3">
            <Button variant="ghost" onClick={() => setShowModal(false)}>Cancel</Button>
            <Button type="submit" variant="solid" loading={loading}>{editItem ? 'Update' : 'Create'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
