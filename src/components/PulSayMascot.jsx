import React, { useEffect, useRef, useState } from 'react';
import { Send, CheckCircle2, XCircle, Loader2, Zap, SlidersHorizontal, X, Sparkles } from 'lucide-react';
import { api } from '../api';
import { buildProactiveBriefing } from '../clientEngine';

const QUICK_PROMPTS = [
  'Planifica mi semana en todas las cuentas',
  'Audita salud, fatiga creativa y leads',
  '¿Qué campaña debo pausar o escalar hoy?',
  'Revisa comentarios pendientes por responder',
  'Revisa mis mensajes sin leer',
];

const SHAPES = [
  { id: 'balloon', label: 'Globo' },
  { id: 'teardrop', label: 'Gota' },
  { id: 'squircle', label: 'Cápsula' },
  { id: 'cloud', label: 'Nube' },
];

const COLORS = [
  { id: 'white', label: 'Blanco', bg: '#FFFFFF', border: 'rgba(255,255,255,0.9)', eye: '#0F172A' },
  { id: 'pearl', label: 'Perla', bg: '#E2E8F0', border: 'rgba(255,255,255,0.75)', eye: '#0F172A' },
  { id: 'meta', label: 'Meta', bg: '#1877F2', border: 'rgba(96,165,250,0.8)', eye: '#FFFFFF' },
  { id: 'ig', label: 'Sunset', bg: '#DD2A7B', border: 'rgba(244,114,182,0.8)', eye: '#FFFFFF' },
  { id: 'obsidian', label: 'Obsidiana', bg: '#181526', border: 'rgba(255,255,255,0.28)', eye: '#60A5FA' },
];

const LS_MASCOT = 'pulsay_mascot_prefs_v1';

function loadPrefs() {
  try {
    const p = JSON.parse(localStorage.getItem(LS_MASCOT) || '{}');
    return {
      shape: p.shape || 'balloon',
      color: p.color || 'white',
    };
  } catch {
    return { shape: 'balloon', color: 'white' };
  }
}

function MascotCharacter({ shape, colorId, expression = 'idle', size = 60, onClick }) {
  const palette = COLORS.find((c) => c.id === colorId) || COLORS[0];

  const shapeClass =
    shape === 'teardrop'
      ? 'rounded-[50%_50%_50%_18%]'
      : shape === 'squircle'
        ? 'rounded-[20px]'
        : shape === 'cloud'
          ? 'rounded-[28px_28px_20px_20px]'
          : 'rounded-full';

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Abrir asistente PulSay"
      className="relative group cursor-pointer focus:outline-none animate-pulsay-float btn-tactile"
      style={{ width: size, height: size }}
    >
      {/* Sombra suave bajo el globo */}
      <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-9 h-2 bg-black/45 rounded-full blur-sm pointer-events-none" />

      {/* Cuerpo del globo */}
      <div
        className={`w-full h-full ${shapeClass} flex items-center justify-center relative transition-transform duration-200 group-hover:scale-105`}
        style={{
          backgroundColor: palette.bg,
          border: `2px solid ${palette.border}`,
          boxShadow: '0 12px 28px rgba(0, 0, 0, 0.45), inset 0 -4px 10px rgba(0, 0, 0, 0.08)',
        }}
      >
        {/* Colita de globo clásico si es 'balloon' */}
        {shape === 'balloon' && (
          <span
            className="absolute -bottom-1.5 right-3 w-3.5 h-3.5 rotate-45 rounded-br-sm"
            style={{ backgroundColor: palette.bg, borderRight: `2px solid ${palette.border}`, borderBottom: `2px solid ${palette.border}` }}
          />
        )}

        {/* Ojos expresivos (puntos o rayas según expresión) */}
        <svg width={size * 0.56} height={size * 0.34} viewBox="0 0 36 20" fill="none">
          {expression === 'thinking' ? (
            <>
              <line x1="6" y1="10" x2="14" y2="10" stroke={palette.eye} strokeWidth="2.8" strokeLinecap="round" />
              <line x1="22" y1="10" x2="30" y2="10" stroke={palette.eye} strokeWidth="2.8" strokeLinecap="round" />
            </>
          ) : expression === 'happy' ? (
            <>
              <path d="M6 12C7.5 8 12.5 8 14 12" stroke={palette.eye} strokeWidth="2.6" strokeLinecap="round" />
              <path d="M22 12C23.5 8 28.5 8 30 12" stroke={palette.eye} strokeWidth="2.6" strokeLinecap="round" />
            </>
          ) : (
            <g className="animate-pulsay-blink">
              <circle cx="10.5" cy="10" r={expression === 'alert' ? 3.4 : 2.8} fill={palette.eye} />
              <circle cx="25.5" cy="10" r={expression === 'alert' ? 3.4 : 2.8} fill={palette.eye} />
            </g>
          )}
        </svg>
      </div>
    </button>
  );
}

export default function PulSayMascot({ user, metaData, geminiConfigured, open, onToggleOpen, onExecuteAction }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [executingId, setExecutingId] = useState(null);
  const [expression, setExpression] = useState('idle');
  const [showCustomize, setShowCustomize] = useState(false);
  const [showTip, setShowTip] = useState(true);
  const [prefs, setPrefs] = useState(loadPrefs);
  const briefedUserRef = useRef(null);

  useEffect(() => {
    localStorage.setItem(LS_MASCOT, JSON.stringify(prefs));
  }, [prefs]);

  useEffect(() => {
    if (!metaData || !user?.id) return;
    if (briefedUserRef.current === user.id) return;
    briefedUserRef.current = user.id;

    const briefing = buildProactiveBriefing(metaData, user);
    setMessages([
      {
        id: `brief_${user.id}_${Date.now()}`,
        role: 'assistant',
        text: briefing.reply,
        proposedActions: (briefing.proposedActions || []).map((a) => ({ ...a, status: 'pending' })),
      },
    ]);
    if (briefing.proposedActions?.length > 0) {
      setExpression('alert');
    } else {
      setExpression('happy');
      setTimeout(() => setExpression('idle'), 2400);
    }
  }, [metaData, user]);

  const pendingCount = messages.reduce(
    (acc, m) => acc + (m.proposedActions || []).filter((a) => a.status === 'pending').length,
    0
  );

  const sendMessage = async (textToSend) => {
    const text = (textToSend ?? input).trim();
    if (!text || loading) return;

    const userMsg = { id: `u_${Date.now()}`, role: 'user', text };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);
    setExpression('thinking');

    try {
      const res = await api.askGemini(
        text,
        nextHistory.map((m) => ({ role: m.role, text: m.text }))
      );

      setMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          role: 'assistant',
          text: res.reply,
          proposedActions: (res.proposedActions || []).map((a) => ({ ...a, status: 'pending' })),
        },
      ]);
      setExpression('happy');
      setTimeout(() => setExpression('idle'), 2000);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `e_${Date.now()}`,
          role: 'assistant',
          text: `No se pudo procesar la consulta: ${err.message}`,
          proposedActions: [],
        },
      ]);
      setExpression('idle');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmAction = async (msgId, action) => {
    setExecutingId(action.id);
    setExpression('thinking');
    try {
      await onExecuteAction(action);
      setMessages((prev) =>
        prev.map((m) =>
          m.id !== msgId
            ? m
            : {
                ...m,
                proposedActions: m.proposedActions.map((a) =>
                  a.id === action.id ? { ...a, status: 'executed' } : a
                ),
              }
        )
      );
      setExpression('happy');
      setTimeout(() => setExpression('idle'), 2200);
    } catch {
      setExpression('idle');
    } finally {
      setExecutingId(null);
    }
  };

  const handleDismissAction = (msgId, actionId) => {
    setMessages((prev) =>
      prev.map((m) =>
        m.id !== msgId
          ? m
          : {
              ...m,
              proposedActions: m.proposedActions.map((a) =>
                a.id === actionId ? { ...a, status: 'dismissed' } : a
              ),
            }
      )
    );
  };

  return (
    <div className="fixed bottom-20 md:bottom-6 right-4 sm:right-6 z-40 flex flex-col items-end gap-3">
      {/* Ventana tipo Office Assistant al pulsar el globo */}
      {open && (
        <section
          aria-label="Asistente PulSay"
          className="w-[calc(100vw-2rem)] sm:w-[400px] h-[520px] max-h-[72dvh] glass-dock rounded-[26px] flex flex-col overflow-hidden shadow-2xl"
        >
          {/* Header */}
          <div className="p-3.5 border-b border-white/[0.08] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <Sparkles className="w-4 h-4 text-[#1877F2]" />
              <div>
                <h3 className="font-display text-sm font-bold text-white leading-none">Asistente PulSay</h3>
                <p className="text-[10px] text-slate-400 mt-0.5">
                  {geminiConfigured ? 'Motor IA conectado' : 'Conectado a tus cuentas Meta'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setShowCustomize((v) => !v)}
                className={`p-1.5 rounded-lg text-xs btn-tactile cursor-pointer ${
                  showCustomize ? 'bg-[#1877F2]/25 text-[#60A5FA]' : 'text-slate-400 hover:text-white hover:bg-white/10'
                }`}
                title="Personalizar forma y color"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={onToggleOpen}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 btn-tactile cursor-pointer"
                aria-label="Minimizar asistente"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Panel de personalización (Forma y Color del globo) */}
          {showCustomize && (
            <div className="p-3 border-b border-white/[0.08] bg-white/[0.03] space-y-2.5 text-[11px]">
              <div>
                <div className="text-slate-400 mb-1.5">Forma del asistente</div>
                <div className="flex flex-wrap gap-1.5">
                  {SHAPES.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setPrefs((p) => ({ ...p, shape: s.id }))}
                      className={`px-2.5 py-1 rounded-lg border btn-tactile cursor-pointer ${
                        prefs.shape === s.id
                          ? 'bg-[#1877F2] border-[#1877F2] text-white'
                          : 'glass-subtle text-slate-300'
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <div className="text-slate-400 mb-1.5">Color</div>
                <div className="flex items-center gap-2">
                  {COLORS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setPrefs((p) => ({ ...p, color: c.id }))}
                      title={c.label}
                      className={`w-6 h-6 rounded-full border-2 btn-tactile cursor-pointer ${
                        prefs.color === c.id ? 'ring-2 ring-[#1877F2] ring-offset-2 ring-offset-[#0B0A10]' : ''
                      }`}
                      style={{ backgroundColor: c.bg, borderColor: c.border }}
                    />
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Mensajes */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
            {messages.map((msg) => (
              <div key={msg.id} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                <div
                  className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'bg-[#1877F2] text-white rounded-br-sm'
                      : 'glass-subtle text-slate-200 rounded-bl-sm'
                  }`}
                >
                  {msg.text}
                </div>

                {msg.proposedActions?.length > 0 && (
                  <div className="mt-2 w-[92%] space-y-2">
                    {msg.proposedActions.map((act) => (
                      <div key={act.id} className="p-3 rounded-xl bg-white/[0.04] border border-white/10 text-xs space-y-2">
                        <div className="flex items-center gap-1.5 text-[#60A5FA] font-medium">
                          <Zap className="w-3.5 h-3.5 shrink-0" />
                          <span>{act.label}</span>
                        </div>
                        {act.params?.reason && <p className="text-[11px] text-slate-400">{act.params.reason}</p>}
                        {act.status === 'pending' && (
                          <div className="flex items-center gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => handleConfirmAction(msg.id, act)}
                              disabled={executingId === act.id}
                              className="flex-1 py-1.5 px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-medium flex items-center justify-center gap-1 btn-tactile cursor-pointer disabled:opacity-50"
                            >
                              {executingId === act.id ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <CheckCircle2 className="w-3.5 h-3.5" />
                              )}
                              Confirmar
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDismissAction(msg.id, act.id)}
                              className="py-1.5 px-2.5 rounded-lg glass-subtle text-slate-300 flex items-center gap-1 btn-tactile cursor-pointer"
                            >
                              <XCircle className="w-3.5 h-3.5" /> Ignorar
                            </button>
                          </div>
                        )}
                        {act.status === 'executed' && (
                          <div className="text-emerald-400 text-[11px] font-medium flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Acción ejecutada
                          </div>
                        )}
                        {act.status === 'dismissed' && (
                          <div className="text-slate-500 text-[11px]">Acción descartada</div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Loader2 className="w-4 h-4 animate-spin text-[#1877F2]" />
                Analizando tus cuentas...
              </div>
            )}
          </div>

          {/* Sugerencias rápidas estilo Office Assistant */}
          <div className="px-3 pb-2 flex flex-wrap gap-1.5">
            {QUICK_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => sendMessage(prompt)}
                disabled={loading}
                className="text-[11px] px-2.5 py-1 rounded-full glass-subtle hover:bg-white/10 text-slate-300 transition cursor-pointer truncate max-w-full"
              >
                {prompt}
              </button>
            ))}
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="p-3 border-t border-white/[0.08] flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Pregúntale o pídele algo a PulSay..."
              className="flex-1 bg-white/[0.04] border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#1877F2]"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="p-2 rounded-xl bg-[#1877F2] hover:bg-[#1464D0] text-white transition disabled:opacity-40 btn-tactile cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </section>
      )}

      {/* Bocadillo flotante cuando está minimizado + Globo animado */}
      <div className="flex items-end gap-3">
        {!open && showTip && (
          <div className="glass-dock rounded-2xl px-3.5 py-2 text-xs text-slate-200 max-w-[230px] shadow-xl flex items-start gap-2">
            <button
              type="button"
              onClick={() => {
                setShowTip(false);
                onToggleOpen();
              }}
              className="text-left hover:text-white cursor-pointer"
            >
              {pendingCount > 0
                ? `Tengo ${pendingCount} sugerencias listas para tus cuentas.`
                : '¿Planificamos o revisamos tus campañas hoy?'}
            </button>
            <button
              type="button"
              onClick={() => setShowTip(false)}
              className="text-slate-500 hover:text-white cursor-pointer shrink-0"
              aria-label="Cerrar aviso"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        )}

        <div className="relative">
          {pendingCount > 0 && !open && (
            <span className="absolute -top-1 -right-1 z-10 w-5 h-5 rounded-full bg-[#DD2A7B] text-white text-[10px] font-metric font-bold flex items-center justify-center shadow">
              {pendingCount}
            </span>
          )}
          <MascotCharacter
            shape={prefs.shape}
            colorId={prefs.color}
            expression={expression}
            size={60}
            onClick={() => {
              setShowTip(false);
              onToggleOpen();
            }}
          />
        </div>
      </div>
    </div>
  );
}
