import React, { useState } from 'react';
import { Pause, Play, Copy, AlertTriangle, ShieldAlert, Users, Plus, Activity } from 'lucide-react';
import { api } from '../api';

export default function AdsGranularPanel({ data, onRefresh, showToast }) {
  const [submittingAud, setSubmittingAud] = useState(false);
  const [submittingCmp, setSubmittingCmp] = useState(false);
  const [audName, setAudName] = useState('');
  const [audSubtype, setAudSubtype] = useState('CUSTOM');
  const [audAccountId, setAudAccountId] = useState(data?.adAccounts?.[0]?.id || '');
  const [originAudienceId, setOriginAudienceId] = useState('');

  // Wizard de Campaña Completa
  const [showWizard, setShowWizard] = useState(false);
  const [cmpAccountId, setCmpAccountId] = useState('');
  const [cmpName, setCmpName] = useState('');
  const [cmpObjective, setCmpObjective] = useState('OUTCOME_SALES');
  const [cmpBudget, setCmpBudget] = useState('25');
  const [cmpCountry, setCmpCountry] = useState('US');
  const [cmpPageId, setCmpPageId] = useState('');
  const [cmpHeadline, setCmpHeadline] = useState('');
  const [cmpText, setCmpText] = useState('');
  const [cmpLink, setCmpLink] = useState('');
  const [cmpImage, setCmpImage] = useState('');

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
    if (!audName.trim() || submittingAud) return;
    setSubmittingAud(true);
    try {
      await api.createAudience({
        accountId: audAccountId || data?.adAccounts?.[0]?.id,
        name: audName,
        subtype: audSubtype,
        originAudienceId: originAudienceId || data?.audiences?.[0]?.id,
      });
      setAudName('');
      showToast('Audiencia creada en la cuenta publicitaria');
      await onRefresh();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmittingAud(false);
    }
  };

  const handleCreateWizard = async (e) => {
    e.preventDefault();
    if (!cmpName.trim() || submittingCmp) return;
    setSubmittingCmp(true);
    try {
      await api.createCampaignWizard({
        accountId: cmpAccountId || data?.adAccounts?.[0]?.id,
        campaignName: cmpName,
        objective: cmpObjective,
        dailyBudget: Number(cmpBudget || 25),
        country: cmpCountry || 'US',
        pageId: cmpPageId || data?.pages?.[0]?.id,
        headline: cmpHeadline,
        primaryText: cmpText,
        linkUrl: cmpLink,
        imageUrl: cmpImage,
      });
      setCmpName('');
      setShowWizard(false);
      showToast('Campaña, conjunto y anuncio creados en estado PAUSED');
      await onRefresh();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmittingCmp(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Creador Completo de Campañas (Ads Manager) */}
      <section className="glass-panel rounded-xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-sm font-semibold text-slate-900 flex flex-wrap items-center gap-1.5">
              <span>Creador de Campañas</span>
              <span className="inline-flex items-center gap-1">
                (<span className="pop-mark-meta text-[11px] mx-0.5">Meta</span> Ads Manager)
              </span>
            </h3>
            <p className="text-[11px] text-slate-500">
              Crea Campaña, Conjunto de Anuncios y Anuncio directamente desde PulSay (se crea pausada por seguridad).
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowWizard((v) => !v)}
            className="px-3.5 py-2 rounded-xl pop-btn-meta text-xs inline-flex items-center gap-1.5 btn-tactile cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> {showWizard ? 'Cerrar creador' : 'Nueva campaña completa'}
          </button>
        </div>

        {showWizard && (
          <form onSubmit={handleCreateWizard} className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3 pt-2 border-t border-slate-200">
            <select
              value={cmpAccountId || data?.adAccounts?.[0]?.id || ''}
              onChange={(e) => setCmpAccountId(e.target.value)}
              className="bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900"
            >
              {(data?.adAccounts || []).map((a) => (
                <option key={a.id} value={a.id}>{a.name}</option>
              ))}
            </select>
            <input
              type="text"
              required
              value={cmpName}
              onChange={(e) => setCmpName(e.target.value)}
              placeholder="Nombre de la campaña..."
              className="bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900"
            />
            <select
              value={cmpObjective}
              onChange={(e) => setCmpObjective(e.target.value)}
              className="bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900"
            >
              <option value="OUTCOME_SALES">Ventas / Conversiones</option>
              <option value="OUTCOME_LEADS">Generación de Leads</option>
              <option value="OUTCOME_TRAFFIC">Tráfico</option>
              <option value="OUTCOME_AWARENESS">Reconocimiento</option>
            </select>
            <input
              type="number"
              min="1"
              value={cmpBudget}
              onChange={(e) => setCmpBudget(e.target.value)}
              placeholder="Presupuesto diario (USD)"
              className="bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900"
            />
            <input
              type="text"
              value={cmpCountry}
              onChange={(e) => setCmpCountry(e.target.value.toUpperCase())}
              placeholder="País ISO (ej. US, VE, MX, ES)"
              className="bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900"
            />
            <select
              value={cmpPageId || data?.pages?.[0]?.id || ''}
              onChange={(e) => setCmpPageId(e.target.value)}
              className="bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900"
            >
              <option value="">Página de Facebook (opcional)</option>
              {(data?.pages || []).map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
            <input
              type="text"
              value={cmpHeadline}
              onChange={(e) => setCmpHeadline(e.target.value)}
              placeholder="Título del anuncio (opcional)"
              className="bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900"
            />
            <input
              type="text"
              value={cmpText}
              onChange={(e) => setCmpText(e.target.value)}
              placeholder="Texto principal del anuncio (opcional)"
              className="bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900"
            />
            <input
              type="url"
              value={cmpLink}
              onChange={(e) => setCmpLink(e.target.value)}
              placeholder="URL de destino (para crear anuncio)"
              className="bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900"
            />
            <input
              type="url"
              value={cmpImage}
              onChange={(e) => setCmpImage(e.target.value)}
              placeholder="URL imagen creatividad (opcional)"
              className="sm:col-span-2 bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl pop-btn-primary text-xs btn-tactile cursor-pointer"
            >
              Crear campaña (Pausada)
            </button>
          </form>
        )}
      </section>

      {/* Monitor de Salud, Píxel y Facturación */}
      <section className="glass-panel rounded-xl p-4 sm:p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-display text-sm font-semibold text-slate-900">Salud de Cuentas, Píxel y Facturación</h3>
            <p className="text-[11px] text-slate-500">Límites de gasto, eventos de conversión en 24h y rechazos</p>
          </div>
          <Activity className="w-4 h-4 text-[#0866FF]" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {(data?.accountHealth || []).length === 0 ? (
            <div className="md:col-span-3 rounded-2xl glass-subtle p-6 text-center text-xs text-slate-500">
              No hay cuentas publicitarias conectadas para mostrar diagnóstico de píxel y gasto.
            </div>
          ) : (
            (data?.accountHealth || []).map((h) => {
            const pct = h.spendCap > 0 ? Math.min(100, Math.round((h.currentSpend / h.spendCap) * 100)) : 0;
            return (
              <div key={h.accountId} className="glass-subtle rounded-2xl p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-900 truncate">{h.accountName}</span>
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-md font-semibold ${
                      h.pixelStatus === 'ACTIVO'
                        ? 'bg-emerald-500/15 text-emerald-700'
                        : 'bg-amber-500/15 text-amber-700'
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
                  <div className="text-[11px] text-rose-600 font-medium flex items-center gap-1.5 pt-1">
                    <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                    {h.rejectedAds} anuncio rechazado requiere revisión
                  </div>
                )}
              </div>
            );
          })
          )}
        </div>
      </section>

      {/* Conjuntos de Anuncios (Ad Sets) */}
      <section className="glass-panel rounded-xl overflow-hidden">
        <div className="p-4 border-b border-slate-900/[0.08] flex flex-wrap items-center justify-between gap-1.5">
          <h3 className="font-display text-sm font-semibold text-slate-900">Conjuntos de Anuncios (Ad Sets)</h3>
          <span className="text-xs text-slate-500">Control granular de segmentación y frecuencia</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[580px] text-left text-xs">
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
              {(data?.adSets || []).length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-6 text-center text-slate-500">
                    No hay conjuntos de anuncios activos o sincronizados todavía.
                  </td>
                </tr>
              ) : (
                (data?.adSets || []).map((adSet) => (
                <tr key={adSet.id} className="hover:bg-slate-900/[0.02]">
                  <td className="px-4 py-3 font-medium text-slate-900">{adSet.name}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-semibold ${
                        adSet.status === 'ACTIVE'
                          ? 'bg-emerald-500/15 text-emerald-700'
                          : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {adSet.status === 'ACTIVE' ? 'Activo' : 'Pausado'}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-metric text-slate-800">${adSet.dailyBudget}</td>
                  <td className="px-4 py-3 font-metric text-slate-800">
                    {adSet.frequency}x
                    {adSet.frequency >= 3.5 && (
                      <span className="ml-1.5 text-[10px] text-amber-700 font-semibold">(Alta)</span>
                    )}
                  </td>
                  <td className="px-4 py-3 font-metric text-slate-800">{adSet.ctr}%</td>
                  <td className="px-4 py-3 font-metric text-emerald-700 font-semibold">{adSet.roas}x</td>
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
              ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Anuncios Individuales y Fatiga Creativa */}
      <section className="glass-panel rounded-xl p-4 sm:p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-display text-sm font-semibold text-slate-900">Anuncios, Fatiga Creativa y Rechazos</h3>
            <p className="text-[11px] text-slate-500">Duplica ganadores o detecta creatividades saturadas/rechazadas</p>
          </div>
        </div>
        <div className="space-y-2.5">
          {(data?.ads || []).length === 0 ? (
            <div className="rounded-2xl glass-subtle p-6 text-center text-xs text-slate-500">
              No hay anuncios individuales sincronizados en esta cuenta.
            </div>
          ) : (
            (data?.ads || []).map((ad) => {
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
                      <span className="px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-700 font-semibold text-[10px] inline-flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3" /> Fatiga creativa
                      </span>
                    )}
                    {rejected && (
                      <span className="px-2 py-0.5 rounded-md bg-rose-500/20 text-rose-700 font-semibold text-[10px] inline-flex items-center gap-1">
                        <ShieldAlert className="w-3 h-3" /> Rechazado por Meta
                      </span>
                    )}
                  </div>
                  {rejected ? (
                    <p className="text-[11px] text-rose-700">{ad.rejectedReason}</p>
                  ) : (
                    <div className="text-[11px] text-slate-500 font-metric">
                      Gasto: ${ad.spend} · CTR: {ad.ctr}% · Frecuencia: {ad.frequency}x · Conv: {ad.conversions}
                    </div>
                  )}
                </div>
                <button
                  onClick={() => handleDuplicateAd(ad)}
                  className="px-3 py-1.5 rounded-xl bg-[#0866FF]/15 hover:bg-[#0866FF]/25 text-[#0866FF] text-xs font-semibold inline-flex items-center gap-1.5 btn-tactile cursor-pointer self-start sm:self-center"
                >
                  <Copy className="w-3.5 h-3.5" /> Duplicar
                </button>
              </div>
            );
          })
          )}
        </div>
      </section>

      {/* Audiencias Personalizadas y Similares */}
      <section className="glass-panel rounded-xl p-4 sm:p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Users className="w-4 h-4 text-[#E1306C]" />
          <h3 className="font-display text-sm font-semibold text-slate-900">Biblioteca de Audiencias</h3>
        </div>

        <form onSubmit={handleCreateAudience} className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2.5">
          <select
            value={audAccountId || data?.adAccounts?.[0]?.id || ''}
            onChange={(e) => setAudAccountId(e.target.value)}
            className="w-full min-w-0 bg-white/80 border border-slate-900/10 rounded-xl px-3 py-2 text-xs text-slate-900"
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
            className="w-full min-w-0 bg-white/80 border border-slate-900/10 rounded-xl px-3 py-2 text-xs text-slate-900"
          />
          <select
            value={audSubtype}
            onChange={(e) => setAudSubtype(e.target.value)}
            className="w-full min-w-0 bg-white/80 border border-slate-900/10 rounded-xl px-3 py-2 text-xs text-slate-900"
          >
            <option value="CUSTOM" className="bg-white">Personalizada (IG/Web)</option>
            <option value="LOOKALIKE" className="bg-white">Similar (Lookalike 1-2%)</option>
          </select>
          {audSubtype === 'LOOKALIKE' && (data?.audiences || []).length > 0 && (
            <select
              value={originAudienceId || data?.audiences?.[0]?.id || ''}
              onChange={(e) => setOriginAudienceId(e.target.value)}
              className="sm:col-span-2 xl:col-span-3 w-full min-w-0 bg-white/80 border border-slate-900/10 rounded-xl px-3 py-2 text-xs text-slate-900"
            >
              {(data?.audiences || []).map((a) => (
                <option key={a.id} value={a.id}>Origen: {a.name}</option>
              ))}
            </select>
          )}
          <button
            type="submit"
            disabled={!audName.trim() || submittingAud}
            className="px-4 py-2 rounded-xl bg-[#0866FF] hover:bg-[#0758DE] text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 btn-tactile cursor-pointer disabled:opacity-40"
          >
            <Plus className="w-3.5 h-3.5" /> {submittingAud ? 'Creando...' : 'Crear audiencia'}
          </button>
        </form>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {(data?.audiences || []).length === 0 ? (
            <div className="sm:col-span-2 lg:col-span-3 rounded-2xl glass-subtle p-6 text-center text-xs text-slate-500">
              Aún no hay audiencias registradas. Crea una arriba para usarla en tus campañas.
            </div>
          ) : (
            (data?.audiences || []).map((aud) => (
            <div key={aud.id} className="glass-subtle rounded-2xl p-3.5 space-y-1">
              <div className="text-xs font-semibold text-slate-900">{aud.name}</div>
              <div className="text-[11px] text-slate-500 flex justify-between">
                <span>{aud.subtype}</span>
                <span className="font-metric text-slate-800">{aud.size.toLocaleString('en-US')}</span>
              </div>
            </div>
          ))
          )}
        </div>
      </section>
    </div>
  );
}
