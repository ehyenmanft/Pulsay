import React, { useMemo, useState } from 'react';
import { UserCheck, Phone, Mail, Search } from 'lucide-react';
import { api } from '../api';

const STATUSES = ['Todos', 'Nuevo', 'Contactado', 'Cerrado'];

export default function LeadsCrmPanel({ leads = [], onRefresh, showToast }) {
  const [filter, setFilter] = useState('Todos');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    return leads.filter((l) => {
      const matchStatus = filter === 'Todos' || l.status === filter;
      const q = query.trim().toLowerCase();
      const matchQ =
        !q ||
        l.name.toLowerCase().includes(q) ||
        l.email.toLowerCase().includes(q) ||
        l.campaignName.toLowerCase().includes(q);
      return matchStatus && matchQ;
    });
  }, [leads, filter, query]);

  const handleStatusChange = async (leadId, nextStatus) => {
    try {
      await api.updateLeadStatus(leadId, nextStatus);
      showToast(`Lead actualizado a "${nextStatus}"`);
      await onRefresh();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <section className="glass-panel rounded-xl overflow-hidden">
      <div className="p-5 border-b border-slate-900/[0.08] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-[#0866FF]/15 border border-[#0866FF]/30 flex items-center justify-center">
            <UserCheck className="w-4 h-4 text-[#0866FF]" />
          </div>
          <div>
            <h3 className="font-display text-sm font-semibold text-slate-900">Centro de Leads (<span className="pop-mark-meta">Meta</span> Lead Ads CRM)</h3>
            <p className="text-[11px] text-slate-500">Prospectos capturados en tus formularios instantáneos sin usar CRM externo</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 bg-white/80 border border-slate-900/10 rounded-xl px-3 py-1.5">
            <Search className="w-3.5 h-3.5 text-slate-500" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar lead o campaña..."
              className="bg-transparent text-xs text-slate-900 placeholder-slate-500 focus:outline-none w-40"
            />
          </div>
          <div className="flex items-center gap-1">
            {STATUSES.map((st) => (
              <button
                key={st}
                onClick={() => setFilter(st)}
                className={`px-2.5 py-1.5 rounded-xl text-[11px] font-medium btn-tactile cursor-pointer ${
                  filter === st ? 'bg-[#0866FF] text-white' : 'glass-subtle text-slate-600 hover:text-white'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-white/[0.03] text-slate-500 uppercase text-[10px]">
            <tr>
              <th className="px-4 py-3">Prospecto</th>
              <th className="px-4 py-3">Campaña Origen</th>
              <th className="px-4 py-3">Contacto</th>
              <th className="px-4 py-3">Estado</th>
              <th className="px-4 py-3 text-right">Acción rápida</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200/70">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                  No hay leads con el filtro actual.
                </td>
              </tr>
            ) : (
              filtered.map((lead) => {
                const waDigits = (lead.phone || '').replace(/\D/g, '');
                return (
                  <tr key={lead.id} className="hover:bg-slate-900/[0.02]">
                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-slate-900">{lead.name}</div>
                      <div className="text-[11px] text-slate-500">{lead.email}</div>
                    </td>
                    <td className="px-4 py-3.5 text-slate-600">{lead.campaignName}</td>
                    <td className="px-4 py-3.5 font-metric text-slate-800">{lead.phone}</td>
                    <td className="px-4 py-3.5">
                      <select
                        value={lead.status}
                        onChange={(e) => handleStatusChange(lead.id, e.target.value)}
                        className="bg-white/85 border border-slate-900/10 rounded-lg px-2.5 py-1 text-[11px] text-white"
                      >
                        <option value="Nuevo" className="bg-white">Nuevo</option>
                        <option value="Contactado" className="bg-white">Contactado</option>
                        <option value="Cerrado" className="bg-white">Cerrado</option>
                      </select>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {waDigits && (
                          <a
                            href={`https://wa.me/${waDigits}`}
                            target="_blank"
                            rel="noreferrer"
                            className="px-2.5 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 text-[11px] inline-flex items-center gap-1 btn-tactile"
                          >
                            <Phone className="w-3 h-3" /> WhatsApp
                          </a>
                        )}
                        <a
                          href={`mailto:${lead.email}`}
                          className="px-2.5 py-1.5 rounded-lg glass-subtle hover:bg-white/10 text-slate-800 text-[11px] inline-flex items-center gap-1 btn-tactile"
                        >
                          <Mail className="w-3 h-3" /> Email
                        </a>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
