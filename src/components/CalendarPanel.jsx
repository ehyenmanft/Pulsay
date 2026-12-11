import React, { useState } from 'react';
import { CalendarClock, Trash2, Plus } from 'lucide-react';
import { api } from '../api';

function getDefaultScheduleDateTime() {
  const d = new Date(Date.now() + 24 * 60 * 60 * 1000);
  d.setMinutes(0, 0, 0);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:00`;
}

export default function CalendarPanel({ pages = [], scheduledPosts = [], onRefresh, showToast }) {
  const [pageId, setPageId] = useState(pages[0]?.id || '');
  const [platforms, setPlatforms] = useState(['Facebook', 'Instagram']);
  const [scheduledFor, setScheduledFor] = useState(getDefaultScheduleDateTime);
  const [message, setMessage] = useState('');
  const [imageUrl, setImageUrl] = useState('');

  const togglePlat = (plat) => {
    setPlatforms((prev) => (prev.includes(plat) ? prev.filter((p) => p !== plat) : [...prev, plat]));
  };

  const handleSchedule = async (e) => {
    e.preventDefault();
    if (!message.trim() || !scheduledFor) return;
    try {
      await api.schedulePost({
        pageId: pageId || pages[0]?.id,
        platforms,
        message,
        imageUrl: imageUrl.trim(),
        scheduledFor,
      });
      setMessage('');
      setImageUrl('');
      showToast('Publicación programada en el calendario de Meta');
      await onRefresh();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.deleteScheduledPost(id);
      showToast('Programación cancelada');
      await onRefresh();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleSchedule} className="glass-panel rounded-xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-[#833AB4]/20 border border-[#833AB4]/35 flex items-center justify-center shrink-0">
              <CalendarClock className="w-4 h-4 text-[#C084FC]" />
            </div>
            <div className="min-w-0">
              <h3 className="font-display text-sm font-semibold text-slate-900">Programador Nativo de Meta</h3>
              <p className="text-[11px] text-slate-500">Programa publicaciones futuras sin usar Metricool ni Hootsuite</p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2 w-full lg:w-auto">
            <select
              value={pageId || pages[0]?.id || ''}
              onChange={(e) => setPageId(e.target.value)}
              className="w-full sm:w-auto flex-1 min-w-0 max-w-full bg-white/80 border border-slate-900/10 rounded-xl px-3 py-1.5 text-xs text-slate-900"
            >
              {pages.map((p) => (
                <option key={p.id} value={p.id} className="bg-white">
                  {p.name}
                </option>
              ))}
            </select>
            <input
              type="datetime-local"
              value={scheduledFor}
              onChange={(e) => setScheduledFor(e.target.value)}
              className="w-full sm:w-auto flex-1 min-w-0 max-w-full bg-white/80 border border-slate-900/10 rounded-xl px-3 py-1.5 text-xs text-slate-900 font-metric"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {['Facebook', 'Instagram', 'Threads'].map((plat) => {
            const active = platforms.includes(plat);
            return (
              <button
                key={plat}
                type="button"
                onClick={() => togglePlat(plat)}
                className={`px-3 py-1 rounded-lg text-[11px] font-medium border btn-tactile cursor-pointer ${
                  active
                    ? plat === 'Facebook'
                      ? 'bg-[#1877F2] border-[#1877F2] text-white'
                      : 'bg-[#0866FF] border-[#0866FF] text-white'
                    : 'glass-subtle text-slate-600 hover:text-slate-900'
                }`}
              >
                {plat}
              </button>
            );
          })}
        </div>

        <textarea
          rows={2}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Texto de la publicación programada..."
          className="w-full bg-white/80 border border-slate-900/10 rounded-xl p-3 text-xs text-slate-900 placeholder-slate-500"
        />

        <input
          type="url"
          value={imageUrl}
          onChange={(e) => setImageUrl(e.target.value)}
          placeholder="URL pública de imagen (opcional para Facebook/Threads, requerida para Instagram)"
          className="w-full bg-white/80 border border-slate-900/10 rounded-xl px-3 py-2 text-xs text-slate-900 placeholder-slate-500"
        />

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={!message.trim() || platforms.length === 0}
            className="w-full sm:w-auto px-4 py-2 rounded-xl bg-[#0866FF] hover:bg-[#0758DE] text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 btn-tactile cursor-pointer disabled:opacity-40"
          >
            <Plus className="w-3.5 h-3.5" /> Programar publicación
          </button>
        </div>
      </form>

      {/* Próximas publicaciones */}
      <section className="glass-panel rounded-xl p-4 sm:p-5 space-y-3">
        <h3 className="font-display text-sm font-semibold text-slate-900">Calendario Editorial ({scheduledPosts.length})</h3>
        {scheduledPosts.length === 0 ? (
          <p className="text-xs text-slate-500">No hay publicaciones programadas.</p>
        ) : (
          <div className="space-y-2.5">
            {scheduledPosts.map((item) => (
              <div key={item.id} className="p-3.5 rounded-2xl glass-subtle flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-semibold text-slate-900">{item.pageName}</span>
                    <span className="text-[#60A5FA]">{item.platforms.join(' · ')}</span>
                    <span className="font-metric text-[11px] px-2 py-0.5 rounded-md bg-white/10 text-slate-800">
                      {item.scheduledFor.replace('T', ' ')}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600">{item.message}</p>
                </div>
                <button
                  onClick={() => handleDelete(item.id)}
                  className="p-2 rounded-xl glass-subtle hover:bg-rose-900/50 text-rose-300 btn-tactile cursor-pointer"
                  aria-label="Cancelar programación"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
