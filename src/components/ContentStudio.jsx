import React, { useState } from 'react';
import { Sparkles, Wand2, Copy, Check, Send, ArrowUpRight, Loader2, Lightbulb, Video } from 'lucide-react';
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
        className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-500 to-pink-500 flex items-center justify-center">
              <Wand2 className="w-4 h-4 text-white" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-white">Estudio Creativo IA</h3>
              <p className="text-[11px] text-slate-400">
                Analiza tus campañas, posts top y preguntas de clientes para generar contenido que convierte.
              </p>
            </div>
          </div>
          <span className="text-[11px] px-2.5 py-1 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
            {geminiConfigured ? 'Gemini API Activa' : 'Modo Local (sin API Key)'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="space-y-1">
            <label className="text-[11px] text-slate-400">Cuenta / Página</label>
            <select
              value={pageId || pages[0]?.id || ''}
              onChange={(e) => setPageId(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
            >
              {pages.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.igHandle})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] text-slate-400">Objetivo</label>
            <select
              value={objective}
              onChange={(e) => setObjective(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
            >
              {OBJECTIVES.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] text-slate-400">Formato</label>
            <select
              value={format}
              onChange={(e) => setFormat(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
            >
              {FORMATS.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] text-slate-400">Tono de voz</label>
            <select
              value={tone}
              onChange={(e) => setTone(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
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
            placeholder="Tema o producto (opcional: si lo dejas vacío, Gemini elige según tus métricas)..."
            className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-violet-500"
          />
          <button
            type="submit"
            disabled={loading}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 hover:from-violet-500 hover:to-blue-500 text-white text-xs font-semibold flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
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
              className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 space-y-3.5 hover:border-violet-500/40 transition"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-violet-500/15 text-violet-300 border border-violet-500/30 text-[10px] font-semibold">
                    Opción {idx + 1}
                  </span>
                  <h4 className="text-sm font-semibold text-white">{item.angle}</h4>
                </div>
                <span className="text-[11px] text-emerald-400 flex items-center gap-1">
                  <Lightbulb className="w-3.5 h-3.5" /> CTA: {item.cta}
                </span>
              </div>

              <p className="text-xs text-slate-400">{item.whyItWorks}</p>

              <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3.5 space-y-2">
                <div className="text-[11px] font-semibold text-blue-400">Gancho: "{item.hook}"</div>
                <div className="text-xs text-slate-200 whitespace-pre-wrap leading-relaxed">{item.copy}</div>
              </div>

              <div className="bg-slate-950/50 border border-slate-800/70 rounded-xl p-3 flex items-start gap-2 text-xs text-slate-300">
                <Video className="w-4 h-4 text-pink-400 shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold text-slate-200">Idea visual / Guion: </span>
                  {item.visualIdea}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => handleCopy(item.id, item.copy)}
                  className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedId === item.id ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedId === item.id ? 'Copiado' : 'Copiar copy'}
                </button>
                <button
                  type="button"
                  onClick={() => onLoadIntoComposer(pageId || pages[0]?.id, item.copy)}
                  className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs text-blue-300 flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowUpRight className="w-3.5 h-3.5" /> Editar en Publicador
                </button>
                <button
                  type="button"
                  onClick={() => onPublishDirect(pageId || pages[0]?.id, item.copy)}
                  className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-medium text-white flex items-center gap-1.5 cursor-pointer"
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
