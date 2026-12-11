import React, { useState } from 'react';

export default function ProfileEditForm({ user, onSave }) {
  const [draft, setDraft] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    company: user?.company || '',
  });
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave(draft);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="pt-3 border-t-2 border-[#0B0B0F]/15 grid grid-cols-1 sm:grid-cols-2 2xl:grid-cols-4 gap-2.5"
    >
      <input
        type="text"
        required
        value={draft.name}
        onChange={(e) => setDraft((p) => ({ ...p, name: e.target.value }))}
        placeholder="Nombre completo"
        className="w-full min-w-0 px-3 py-2 rounded-xl bg-white border-2 border-[#0B0B0F] text-xs font-semibold text-slate-900"
      />
      <input
        type="email"
        required
        value={draft.email}
        onChange={(e) => setDraft((p) => ({ ...p, email: e.target.value }))}
        placeholder="Correo electrónico"
        className="w-full min-w-0 px-3 py-2 rounded-xl bg-white border-2 border-[#0B0B0F] text-xs font-semibold text-slate-900"
      />
      <input
        type="tel"
        value={draft.phone}
        onChange={(e) => setDraft((p) => ({ ...p, phone: e.target.value }))}
        placeholder="Teléfono de contacto"
        className="w-full min-w-0 px-3 py-2 rounded-xl bg-white border-2 border-[#0B0B0F] text-xs font-semibold text-slate-900"
      />
      <div className="flex gap-2 min-w-0">
        <input
          type="text"
          value={draft.company}
          onChange={(e) => setDraft((p) => ({ ...p, company: e.target.value }))}
          placeholder="Empresa / Marca"
          className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-white border-2 border-[#0B0B0F] text-xs font-semibold text-slate-900"
        />
        <button
          type="submit"
          disabled={saving}
          className="px-3 py-2 rounded-xl pop-btn-primary text-xs btn-tactile cursor-pointer shrink-0 disabled:opacity-50"
        >
          {saving ? 'Guardando...' : 'Guardar'}
        </button>
      </div>
    </form>
  );
}
