import React, { useState } from 'react';
import { PenLine, Wand2, Copy, Check, Send, ArrowUpRight, Loader2, Lightbulb, Video } from 'lucide-react';
import { api } from '../api';

const OBJECTIVES = ['Ventas / Conversión', 'Engagement / Comunidad', 'Educativo / Autoridad', 'Lanzamiento / Oferta'];
const FORMATS = ['Post Facebook', 'Carrusel Instagram', 'Guion de Reel / Video corto', 'Anuncio Meta Ads'];
const TONES = ['Directo y persuasivo', 'Cercano y amigable', 'Profesional B2B', 'Urgencia / Oferta'];

export default function ContentStudio({ pages = [], geminiConfigured, onPublishDirect, onLoadIntoComposer }) {
  const [pageId, setPageId] = useState(pages[0]?.id || '');
  const [objective, setObjective] = useState(OBJECTIVES[0]);
  const [format, setFormat] = useState(FORMATS[0]);
  const [tone, setTone] = useState(TONES[0]);
  const [topic, setTopic] = useState('');
  const [loading, setLoading] = useState(false);
  const [proposals, setProposals] = useState([]);
  const [copiedId, setCopiedId] = useState(null);
  const [error, setError] = useState('');

  const handleGenerate = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await api.generateContent({
        pageId: pageId || pages[0]?.id,
        objective,
        format,
        tone,
        topic,
      });
      setProposals(res.proposals || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = (id, text) => {
    navigator.clipboard?.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Formulario de generación */}
      <form
        onSubmit={handleGenerate}
        className="glass-panel rounded-xl p-4 sm:p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#E1306C]/15 border border-[#E1306C]/30 flex items-center justify-center">
              <Wand2 className="w-4 h-4 text-[#E1306C]" />
            </div>
            <div>
              <h3 className="font-display text-sm font-semibold text-slate-900">Estudio Creativo IA</h3>
              <p className="text-[11px] text-slate-500">
                Analiza tus campañas, posts top y preguntas de clientes para generar contenido que convierte.
              </p>
            </div>
          </div>
          <span className="text-[11px] px-2.5 py-1 rounded-full glass-subtle text-slate-600">
            {geminiConfigured ? 'IA Activa' : 'Modo Inteligente Local'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 2xl:grid-cols-4 gap-3">
          <div className="space-y-1">
            <label className="text-[11px] text-slate-500">Cuenta / Página</label>
            <select
              value={pageId || pages[0]?.id || ''}
              onChange={(e) => setPageId(e.target.value)}
              className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900"
            >
              {pages.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.igHandle})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] text-slate-500">Objetivo</label>
            <select
              value={objective}
              onChange={(e) => setObjective(e.target.value)}
              className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900"
            >
              {OBJECTIVES.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] text-slate-500">Formato</label>
            <select
              value={format}
              onChange={(e) => setFormat(e.target.value)}
              className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900"
            >
              {FORMATS.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] text-slate-500">Tono de voz</label>
            <select
              value={tone}
              onChange={(e) => setTone(e.target.value)}
              className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900"
            >
              {TONES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="Tema o producto (opcional: si lo dejas vacío, el asistente elige según tus métricas)..."
            className="flex-1 bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 placeholder-slate-500 focus:outline-none focus:border-violet-500"
          />
          <button
            type="submit"
            disabled={loading}
            className="px-5 py-2.5 rounded-xl meta-ig-gradient hover:opacity-95 text-white text-xs font-semibold flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50 shadow-lg shadow-[#833AB4]/20"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <PenLine className="w-4 h-4" />}
            Generar 3 propuestas
          </button>
        </div>

        {error && <div className="text-xs text-rose-400">{error}</div>}
      </form>

      {/* Resultados */}
      {proposals.length > 0 && (
        <div className="grid grid-cols-1 gap-4">
          {proposals.map((item, idx) => (
            <div
              key={item.id}
              className="glass-panel rounded-xl p-4 sm:p-5 space-y-3.5 hover:border-white/20 transition"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-violet-500/15 text-violet-300 border border-violet-500/30 text-[10px] font-semibold">
                    Opción {idx + 1}
                  </span>
                  <h4 className="text-sm font-semibold text-slate-900">{item.angle}</h4>
                </div>
                <span className="text-[11px] text-emerald-400 flex items-center gap-1">
                  <Lightbulb className="w-3.5 h-3.5" /> CTA: {item.cta}
                </span>
              </div>

              <p className="text-xs text-slate-500">{item.whyItWorks}</p>

              <div className="bg-white/80 border border-slate-200 rounded-xl p-3.5 space-y-2">
                <div className="text-[11px] font-semibold text-blue-400">Gancho: "{item.hook}"</div>
                <div className="text-xs text-slate-800 whitespace-pre-wrap leading-relaxed">{item.copy}</div>
              </div>

              <div className="bg-white/60 border border-slate-200/80 rounded-xl p-3 flex items-start gap-2 text-xs text-slate-600">
                <Video className="w-4 h-4 text-pink-400 shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold text-slate-800">Idea visual / Guion: </span>
                  {item.visualIdea}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => handleCopy(item.id, item.copy)}
                  className="flex-1 sm:flex-initial px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs text-slate-800 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {copiedId === item.id ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedId === item.id ? 'Copiado' : 'Copiar copy'}
                </button>
                <button
                  type="button"
                  onClick={() => onLoadIntoComposer(pageId || pages[0]?.id, item.copy)}
                  className="flex-1 sm:flex-initial px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs text-blue-600 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <ArrowUpRight className="w-3.5 h-3.5" /> Editar en Publicador
                </button>
                <button
                  type="button"
                  onClick={() => onPublishDirect(pageId || pages[0]?.id, item.copy)}
                  className="w-full sm:w-auto px-3.5 py-1.5 rounded-xl bg-[#1877F2] hover:bg-[#1465D8] text-xs font-medium text-white flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" /> Publicar en Facebook
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
