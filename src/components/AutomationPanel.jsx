import React, { useState } from 'react';
import { Zap, Play, Plus, Trash2, MessageSquare, Power } from 'lucide-react';
import { api } from '../api';

export default function AutomationPanel({ data, onRefresh, showToast }) {
  // Reglas Ads
  const [ruleName, setRuleName] = useState('');
  const [metric, setMetric] = useState('roas');
  const [operator, setOperator] = useState('<');
  const [threshold, setThreshold] = useState('2.0');
  const [action, setAction] = useState('PAUSE');

  // Disparadores Comentarios / DM
  const [keyword, setKeyword] = useState('');
  const [replyPublic, setReplyPublic] = useState('');
  const [replyDm, setReplyDm] = useState('');

  const handleCreateRule = async (e) => {
    e.preventDefault();
    if (!ruleName.trim()) return;
    try {
      await api.createRule({
        accountId: data?.adAccounts?.[0]?.id,
        name: ruleName,
        metric,
        operator,
        threshold,
        action,
      });
      setRuleName('');
      showToast('Regla automatizada creada');
      await onRefresh();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleEvaluateRules = async () => {
    try {
      const res = await api.evaluateRules(data?.campaigns || []);
      showToast(`Evaluación completada: ${res.executed} acciones aplicadas`);
      await onRefresh();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleRunTriggers = async () => {
    try {
      const res = await api.runCommentTriggers(data?.posts || [], data?.commentTriggers || []);
      showToast(`Disparadores ejecutados: ${res.replied} respuestas enviadas`);
      await onRefresh();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleToggleRule = async (id) => {
    try {
      await api.toggleRule(id);
      await onRefresh();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleCreateTrigger = async (e) => {
    e.preventDefault();
    if (!keyword.trim()) return;
    try {
      await api.createTrigger({ keyword, replyPublic, replyDm });
      setKeyword('');
      setReplyPublic('');
      setReplyDm('');
      showToast('Disparador de comentarios/DM guardado');
      await onRefresh();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteTrigger = async (id) => {
    try {
      await api.deleteTrigger(id);
      showToast('Disparador eliminado');
      await onRefresh();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Motor de Reglas de Meta Ads */}
      <section className="glass-panel rounded-xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-[#0866FF]/15 border border-[#0866FF]/30 flex items-center justify-center shrink-0">
              <Zap className="w-4 h-4 text-[#0866FF]" />
            </div>
            <div className="min-w-0">
              <h3 className="font-display text-sm font-semibold text-slate-900">Reglas Automatizadas de Meta Ads</h3>
              <p className="text-[11px] text-slate-500">Protege tu ROAS y escala presupuestos sin herramientas externas</p>
            </div>
          </div>
          <button
            onClick={handleEvaluateRules}
            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium inline-flex items-center gap-1.5 btn-tactile cursor-pointer shrink-0"
          >
            <Play className="w-3.5 h-3.5" /> Evaluar y ejecutar ahora
          </button>
        </div>

        <form onSubmit={handleCreateRule} className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-6 gap-2.5">
          <input
            type="text"
            value={ruleName}
            onChange={(e) => setRuleName(e.target.value)}
            placeholder="Nombre (ej. Pausar si CPA > 30)"
            className="sm:col-span-2 xl:col-span-2 w-full min-w-0 bg-white/80 border border-slate-900/10 rounded-xl px-3 py-2 text-xs text-slate-900"
          />
          <select
            value={metric}
            onChange={(e) => setMetric(e.target.value)}
            className="w-full min-w-0 bg-white/80 border border-slate-900/10 rounded-xl px-3 py-2 text-xs text-slate-900"
          >
            <option value="roas" className="bg-white">ROAS</option>
            <option value="cpa" className="bg-white">CPA ($)</option>
            <option value="ctr" className="bg-white">CTR (%)</option>
          </select>
          <div className="flex gap-1.5 min-w-0">
            <select
              value={operator}
              onChange={(e) => setOperator(e.target.value)}
              className="bg-white/80 border border-slate-900/10 rounded-xl px-2 py-2 text-xs text-slate-900 shrink-0"
            >
              <option value=">" className="bg-white">&gt;</option>
              <option value="<" className="bg-white">&lt;</option>
            </select>
            <input
              type="number"
              step="0.1"
              value={threshold}
              onChange={(e) => setThreshold(e.target.value)}
              className="w-full min-w-0 bg-white/80 border border-slate-900/10 rounded-xl px-2.5 py-2 text-xs text-slate-900 font-metric"
            />
          </div>
          <select
            value={action}
            onChange={(e) => setAction(e.target.value)}
            className="w-full min-w-0 bg-white/80 border border-slate-900/10 rounded-xl px-3 py-2 text-xs text-slate-900"
          >
            <option value="PAUSE" className="bg-white">Pausar campaña</option>
            <option value="SCALE_20" className="bg-white">Subir presupuesto +20%</option>
          </select>
          <button
            type="submit"
            disabled={!ruleName.trim()}
            className="px-3 py-2 rounded-xl bg-[#0866FF] hover:bg-[#0758DE] text-white text-xs font-medium inline-flex items-center justify-center gap-1 btn-tactile cursor-pointer disabled:opacity-40"
          >
            <Plus className="w-3.5 h-3.5" /> Crear
          </button>
        </form>

        <div className="space-y-2">
          {(data?.rules || []).length === 0 ? (
            <div className="rounded-2xl glass-subtle p-6 text-center text-xs text-slate-500">
              No hay reglas automatizadas todavía. Crea una regla arriba para proteger tu presupuesto y ROAS.
            </div>
          ) : (
            (data?.rules || []).map((r) => (
            <div key={r.id} className="p-3.5 rounded-2xl glass-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-xs font-semibold text-slate-900 break-words">{r.name}</div>
                <div className="text-[11px] text-slate-500 font-metric break-words">
                  Si {r.metric.toUpperCase()} {r.operator} {r.threshold} → {r.action === 'PAUSE' ? 'Pausar' : 'Escalar +20%'} · Última ejecución: {r.lastTriggered}
                </div>
              </div>
              <button
                onClick={() => handleToggleRule(r.id)}
                className={`px-3 py-1.5 rounded-xl text-[11px] font-semibold inline-flex items-center gap-1.5 btn-tactile cursor-pointer self-start sm:self-center shrink-0 ${
                  r.active ? 'bg-emerald-500/15 text-emerald-700' : 'bg-slate-200 text-slate-600'
                }`}
              >
                <Power className="w-3 h-3" /> {r.active ? 'Activa' : 'Inactiva'}
              </button>
            </div>
          ))
          )}
        </div>
      </section>

      {/* Disparadores de Comentarios y DMs */}
      <section className="glass-panel rounded-xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-[#E1306C]/15 border border-[#E1306C]/30 flex items-center justify-center shrink-0">
              <MessageSquare className="w-4 h-4 text-[#E1306C]" />
            </div>
            <div className="min-w-0">
              <h3 className="font-display text-sm font-semibold text-slate-900">Disparadores por Palabra Clave (Comentarios → DM)</h3>
              <p className="text-[11px] text-slate-500">Automatiza respuestas públicas y mensajes privados cuando alguien comenta una palabra clave</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleRunTriggers}
            className="px-3.5 py-2 rounded-xl bg-[#0866FF] hover:bg-[#0758DE] text-white text-xs font-medium inline-flex items-center gap-1.5 btn-tactile cursor-pointer shrink-0"
          >
            <Play className="w-3.5 h-3.5" /> Ejecutar disparadores ahora
          </button>
        </div>

        <form onSubmit={handleCreateTrigger} className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2.5">
          <input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Palabra clave (ej. INFO, PRECIO)"
            className="w-full min-w-0 bg-white/80 border border-slate-900/10 rounded-xl px-3 py-2 text-xs text-slate-900 uppercase"
          />
          <input
            type="text"
            value={replyPublic}
            onChange={(e) => setReplyPublic(e.target.value)}
            placeholder="Respuesta en el comentario..."
            className="w-full min-w-0 bg-white/80 border border-slate-900/10 rounded-xl px-3 py-2 text-xs text-slate-900"
          />
          <input
            type="text"
            value={replyDm}
            onChange={(e) => setReplyDm(e.target.value)}
            placeholder="Mensaje privado (DM) automático..."
            className="w-full min-w-0 bg-white/80 border border-slate-900/10 rounded-xl px-3 py-2 text-xs text-slate-900"
          />
          <button
            type="submit"
            disabled={!keyword.trim()}
            className="px-4 py-2 rounded-xl bg-[#E1306C] hover:bg-[#c9265d] text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 btn-tactile cursor-pointer disabled:opacity-40"
          >
            <Plus className="w-3.5 h-3.5" /> Agregar disparador
          </button>
        </form>

        <div className="space-y-2">
          {(data?.commentTriggers || []).length === 0 ? (
            <div className="rounded-2xl glass-subtle p-6 text-center text-xs text-slate-500">
              Aún no hay disparadores por palabra clave. Agrega uno arriba (ej. INFO o PRECIO) para automatizar respuestas.
            </div>
          ) : (
            (data?.commentTriggers || []).map((t) => (
            <div key={t.id} className="p-3.5 rounded-2xl glass-subtle flex items-start justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <span className="inline-block px-2 py-0.5 rounded-md bg-[#E1306C]/15 text-[#BE185D] font-metric text-[11px] font-semibold">
                  {t.keyword}
                </span>
                <div className="text-xs text-slate-600 break-words">
                  <strong className="text-slate-500">Comentario:</strong> {t.replyPublic}
                </div>
                <div className="text-xs text-slate-600 break-words">
                  <strong className="text-slate-500">DM:</strong> {t.replyDm}
                </div>
              </div>
              <button
                onClick={() => handleDeleteTrigger(t.id)}
                className="p-2 rounded-xl glass-subtle hover:bg-rose-500/20 text-rose-600 btn-tactile cursor-pointer"
                aria-label="Eliminar disparador"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))
          )}
        </div>
      </section>
    </div>
  );
}
