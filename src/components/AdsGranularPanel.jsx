import React, { useState } from 'react';
import { Pause, Play, Copy, AlertTriangle, ShieldAlert, Users, Plus, Activity } from 'lucide-react';
import { api } from '../api';

export default function AdsGranularPanel({ data, onRefresh, showToast }) {
  const [audName, setAudName] = useState('');
  const [audSubtype, setAudSubtype] = useState('CUSTOM');
  const [audAccountId, setAudAccountId] = useState(data?.adAccounts?.[0]?.id || '');

  const handleToggleAdSet = async (adSet) => {
    const next = adSet.status === 'ACTIVE' ? 'PAUSED' : 'ACTIVE';
    try {
      await api.toggleAdSet(adSet.id, next);
      showToast(`Conjunto "${adSet.name}" cambiado a ${next}`);
      await onRefresh();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDuplicateAd = async (ad) => {
    try {
      await api.duplicateAd(ad.id);
      showToast(`Anuncio "${ad.name}" duplicado como activo`);
      await onRefresh();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleCreateAudience = async (e) => {
    e.preventDefault();
    if (!audName.trim()) return;
    try {
      await api.createAudience({
        accountId: audAccountId || data?.adAccounts?.[0]?.id,
        name: audName,
        subtype: audSubtype,
      });
      setAudName('');
      showToast('Audiencia creada en la cuenta publicitaria');
      await onRefresh();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Monitor de Salud, Píxel y Facturación */}
      <section className="glass-panel rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-display text-sm font-semibold text-slate-900">Salud de Cuentas, Píxel y Facturación</h3>
            <p className="text-[11px] text-slate-500">Límites de gasto, eventos de conversión en 24h y rechazos</p>
          </div>
          <Activity className="w-4 h-4 text-[#0866FF]" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {(data?.accountHealth || []).map((h) => {
            const pct = h.spendCap > 0 ? Math.min(100, Math.round((h.currentSpend / h.spendCap) * 100)) : 0;
            return (
              <div key={h.accountId} className="glass-subtle rounded-2xl p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-900 truncate">{h.accountName}</span>
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-md font-medium ${
                      h.pixelStatus === 'ACTIVO'
                        ? 'bg-emerald-500/15 text-emerald-300'
                        : 'bg-amber-500/15 text-amber-300'
                    }`}
                  >
                    Píxel {h.pixelStatus}
                  </span>
                </div>
                <div className="text-[11px] text-slate-500 flex justify-between">
                  <span>Gasto / Límite</span>
                  <span className="font-metric text-slate-800">
                    ${h.currentSpend.toLocaleString('en-US')} / ${h.spendCap.toLocaleString('en-US')}
                  </span>
                </div>
                <div className="h-1.5 w-full bg-white/10 rounded-full overflow-hidden">
                  <div className="h-full bg-[#0866FF] rounded-full" style={{ width: `${pct}%` }} />
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
                  <span>Eventos 24h: <strong className="font-metric text-slate-800">{h.events24h}</strong></span>
                  <span>Saldo: <strong className="font-metric text-slate-800">${h.balanceDue}</strong></span>
                </div>
                {h.rejectedAds > 0 && (
                  <div className="text-[11px] text-rose-300 flex items-center gap-1.5 pt-1">
                    <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                    {h.rejectedAds} anuncio rechazado requiere revisión
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Conjuntos de Anuncios (Ad Sets) */}
      <section className="glass-panel rounded-xl overflow-hidden">
        <div className="p-4 border-b border-slate-900/[0.08] flex items-center justify-between">
          <h3 className="font-display text-sm font-semibold text-slate-900">Conjuntos de Anuncios (Ad Sets)</h3>
          <span className="text-xs text-slate-500">Control granular de segmentación y frecuencia</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-white/[0.03] text-slate-500 uppercase text-[10px]">
              <tr>
                <th className="px-4 py-3">Conjunto</th>
                <th className="px-4 py-3">Estado</th>
                <th className="px-4 py-3">Presupuesto/día</th>
                <th className="px-4 py-3">Frecuencia</th>
                <th className="px-4 py-3">CTR</th>
                <th className="px-4 py-3">ROAS</th>
                <th className="px-4 py-3 text-right">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70">
              {(data?.adSets || []).map((adSet) => (
                <tr key={adSet.id} className="hover:bg-slate-900/[0.02]">
                  <td className="px-4 py-3 font-medium text-slate-900">{adSet.name}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-medium ${
                        adSet.status === 'ACTIVE'
                          ? 'bg-emerald-500/15 text-emerald-300'
                          : 'bg-white/10 text-slate-600'
                      }`}
                    >
                      {adSet.status === 'ACTIVE' ? 'Activo' : 'Pausado'}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-metric text-slate-800">${adSet.dailyBudget}</td>
                  <td className="px-4 py-3 font-metric text-slate-800">
                    {adSet.frequency}x
                    {adSet.frequency >= 3.5 && (
                      <span className="ml-1.5 text-[10px] text-amber-300">(Alta)</span>
                    )}
                  </td>
                  <td className="px-4 py-3 font-metric text-slate-800">{adSet.ctr}%</td>
                  <td className="px-4 py-3 font-metric text-emerald-400 font-semibold">{adSet.roas}x</td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => handleToggleAdSet(adSet)}
                      className="px-2.5 py-1 rounded-lg glass-subtle hover:bg-white/10 text-[11px] text-slate-800 inline-flex items-center gap-1 btn-tactile cursor-pointer"
                    >
                      {adSet.status === 'ACTIVE' ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                      {adSet.status === 'ACTIVE' ? 'Pausar' : 'Activar'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Anuncios Individuales y Fatiga Creativa */}
      <section className="glass-panel rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-display text-sm font-semibold text-slate-900">Anuncios, Fatiga Creativa y Rechazos</h3>
            <p className="text-[11px] text-slate-500">Duplica ganadores o detecta creatividades saturadas/rechazadas</p>
          </div>
        </div>
        <div className="space-y-2.5">
          {(data?.ads || []).map((ad) => {
            const fatigued = ad.frequency >= 3.2 && ad.ctr < 2.2;
            const rejected = ad.status === 'DISAPPROVED';
            return (
              <div
                key={ad.id}
                className="p-3.5 rounded-2xl glass-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-slate-900">{ad.name}</span>
                    {fatigued && (
                      <span className="px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-300 text-[10px] inline-flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3" /> Fatiga creativa
                      </span>
                    )}
                    {rejected && (
                      <span className="px-2 py-0.5 rounded-md bg-rose-500/20 text-rose-300 text-[10px] inline-flex items-center gap-1">
                        <ShieldAlert className="w-3 h-3" /> Rechazado por <span className="pop-mark-meta">Meta</span>
                      </span>
                    )}
                  </div>
                  {rejected ? (
                    <p className="text-[11px] text-rose-300">{ad.rejectedReason}</p>
                  ) : (
                    <div className="text-[11px] text-slate-500 font-metric">
                      Gasto: ${ad.spend} · CTR: {ad.ctr}% · Frecuencia: {ad.frequency}x · Conv: {ad.conversions}
                    </div>
                  )}
                </div>
                <button
                  onClick={() => handleDuplicateAd(ad)}
                  className="px-3 py-1.5 rounded-xl bg-[#0866FF]/20 hover:bg-[#0866FF]/30 text-[#60A5FA] text-xs font-medium inline-flex items-center gap-1.5 btn-tactile cursor-pointer self-start sm:self-center"
                >
                  <Copy className="w-3.5 h-3.5" /> Duplicar
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Audiencias Personalizadas y Similares */}
      <section className="glass-panel rounded-xl p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Users className="w-4 h-4 text-[#E1306C]" />
          <h3 className="font-display text-sm font-semibold text-slate-900">Biblioteca de Audiencias</h3>
        </div>

        <form onSubmit={handleCreateAudience} className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
          <select
            value={audAccountId || data?.adAccounts?.[0]?.id || ''}
            onChange={(e) => setAudAccountId(e.target.value)}
            className="bg-white/80 border border-slate-900/10 rounded-xl px-3 py-2 text-xs text-slate-900"
          >
            {(data?.adAccounts || []).map((a) => (
              <option key={a.id} value={a.id} className="bg-white">
                {a.name}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={audName}
            onChange={(e) => setAudName(e.target.value)}
            placeholder="Nombre de nueva audiencia..."
            className="sm:col-span-1 bg-white/80 border border-slate-900/10 rounded-xl px-3 py-2 text-xs text-slate-900"
          />
          <select
            value={audSubtype}
            onChange={(e) => setAudSubtype(e.target.value)}
            className="bg-white/80 border border-slate-900/10 rounded-xl px-3 py-2 text-xs text-slate-900"
          >
            <option value="CUSTOM" className="bg-white">Personalizada (IG/Web)</option>
            <option value="LOOKALIKE" className="bg-white">Similar (Lookalike 1-2%)</option>
          </select>
          <button
            type="submit"
            disabled={!audName.trim()}
            className="px-4 py-2 rounded-xl bg-[#0866FF] hover:bg-[#0758DE] text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 btn-tactile cursor-pointer disabled:opacity-40"
          >
            <Plus className="w-3.5 h-3.5" /> Crear audiencia
          </button>
        </form>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {(data?.audiences || []).map((aud) => (
            <div key={aud.id} className="glass-subtle rounded-2xl p-3.5 space-y-1">
              <div className="text-xs font-semibold text-slate-900">{aud.name}</div>
              <div className="text-[11px] text-slate-500 flex justify-between">
                <span>{aud.subtype}</span>
                <span className="font-metric text-slate-800">{aud.size.toLocaleString('en-US')}</span>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
