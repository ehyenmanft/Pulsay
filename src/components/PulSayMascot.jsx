import React, { useEffect, useRef, useState } from 'react';
import { Send, CheckCircle2, XCircle, Loader2, Zap, SlidersHorizontal, X, Sparkles, Move } from 'lucide-react';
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
  { id: 'white', label: 'Blanco Tinta', bg: '#FFFFFF', border: '#0B0B0F', eye: '#0B0B0F' },
  { id: 'yellow', label: 'Amarillo Pop', bg: '#FFE600', border: '#0B0B0F', eye: '#0B0B0F' },
  { id: 'pink', label: 'Rosa Warhol', bg: '#FF2A85', border: '#0B0B0F', eye: '#FFFFFF' },
  { id: 'cyan', label: 'Cyan Pop', bg: '#00D4FF', border: '#0B0B0F', eye: '#0B0B0F' },
  { id: 'obsidian', label: 'Negro Factory', bg: '#0B0B0F', border: '#FFE600', eye: '#FFE600' },
];

const LS_MASCOT = 'pulsay_mascot_prefs_v1';
const LS_POS = 'pulsay_mascot_pos_v1';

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

function getBottomMargin() {
  if (typeof window === 'undefined') return 92;
  return window.innerWidth < 768 ? 148 : 92;
}

function getDefaultPos() {
  const bottomMargin = getBottomMargin();
  const minTop = 76;
  const vw = typeof window !== 'undefined' && window.innerWidth >= 200 ? window.innerWidth : 1024;
  const vh = typeof window !== 'undefined' && window.innerHeight >= 200 ? window.innerHeight : 768;
  const defaultX = vw >= 1280 ? Math.max(16, vw - 344) : Math.max(16, vw - 84);
  return {
    x: defaultX,
    y: Math.max(minTop, vh - bottomMargin),
    custom: false,
  };
}

function getInitialPos() {
  const fallback = getDefaultPos();
  const bottomMargin = getBottomMargin();
  const minTop = 76;
  const vw = typeof window !== 'undefined' && window.innerWidth >= 200 ? window.innerWidth : 1024;
  const vh = typeof window !== 'undefined' && window.innerHeight >= 200 ? window.innerHeight : 768;
  try {
    const saved = JSON.parse(localStorage.getItem(LS_POS) || 'null');
    if (saved && saved.custom && typeof saved.x === 'number' && typeof saved.y === 'number') {
      return {
        x: Math.min(Math.max(12, saved.x), Math.max(12, vw - 76)),
        y: Math.min(Math.max(minTop, saved.y), Math.max(minTop, vh - bottomMargin)),
        custom: true,
      };
    }
  } catch {
    // ignore
  }
  return fallback;
}

function MascotCharacter({ shape, colorId, expression = 'idle', size = 60, isDragging = false, onPointerDown, onToggleOpen }) {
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
    <div
      role="button"
      tabIndex={0}
      onPointerDown={onPointerDown}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onToggleOpen?.();
        }
      }}
      aria-label="Asistente PulSay (arrastrar o hacer clic)"
      className={`relative group select-none touch-none ${
        isDragging ? 'cursor-grabbing scale-105' : 'cursor-grab animate-pulsay-float'
      }`}
      style={{ width: size, height: size }}
    >
      <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-9 h-2 bg-slate-900/20 rounded-full blur-sm pointer-events-none" />

      <div
        className={`w-full h-full ${shapeClass} flex items-center justify-center relative transition-transform duration-150 group-hover:scale-105`}
        style={{
          backgroundColor: palette.bg,
          border: `2.5px solid ${palette.border}`,
          boxShadow: '4px 4px 0px #0B0B0F',
        }}
      >
        {shape === 'balloon' && (
          <span
            className="absolute -bottom-1.5 right-3 w-3.5 h-3.5 rotate-45 rounded-br-sm"
            style={{
              backgroundColor: palette.bg,
              borderRight: `2.5px solid ${palette.border}`,
              borderBottom: `2.5px solid ${palette.border}`,
            }}
          />
        )}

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
    </div>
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
  const [pos, setPos] = useState(getInitialPos);
  const [isDragging, setIsDragging] = useState(false);

  const dragRef = useRef({ active: false, startX: 0, startY: 0, origX: 0, origY: 0, moved: false });
  const briefedUserRef = useRef(null);

  useEffect(() => {
    localStorage.setItem(LS_MASCOT, JSON.stringify(prefs));
  }, [prefs]);

  useEffect(() => {
    localStorage.setItem(LS_POS, JSON.stringify(pos));
  }, [pos]);

  useEffect(() => {
    const onResize = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      if (vw < 200 || vh < 200) return;
      const bottomMargin = getBottomMargin();
      setPos((p) => {
        if (!p.custom) {
          return getDefaultPos();
        }
        return {
          x: Math.min(Math.max(12, p.x), Math.max(12, vw - 76)),
          y: Math.min(Math.max(76, p.y), Math.max(76, vh - bottomMargin)),
          custom: true,
        };
      });
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    const onMove = (e) => {
      if (!dragRef.current.active) return;
      const dx = e.clientX - dragRef.current.startX;
      const dy = e.clientY - dragRef.current.startY;
      if (Math.abs(dx) > 5 || Math.abs(dy) > 5) {
        dragRef.current.moved = true;
        setIsDragging(true);
      }
      const bottomMargin = getBottomMargin();
      const nextX = Math.min(Math.max(12, dragRef.current.origX + dx), Math.max(12, window.innerWidth - 76));
      const nextY = Math.min(Math.max(76, dragRef.current.origY + dy), Math.max(76, window.innerHeight - bottomMargin));
      setPos({ x: nextX, y: nextY, custom: true });
    };

    const onUp = () => {
      if (!dragRef.current.active) return;
      const wasClick = !dragRef.current.moved;
      dragRef.current.active = false;
      setIsDragging(false);
      if (wasClick) {
        setShowTip(false);
        onToggleOpen();
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [onToggleOpen]);

  const handlePointerDown = (e) => {
    e.preventDefault();
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      origX: pos.x,
      origY: pos.y,
      moved: false,
    };
  };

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

  // Posicionamiento inteligente del diálogo acotado al viewport
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1024;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 768;
  const openAbove = pos.y > vh * 0.48;
  const alignRight = pos.x > vw * 0.45;
  const panelWidth = Math.min(400, vw - 24);
  const panelHeight = Math.min(500, Math.round(vh * 0.68));
  const panelLeft = vw < 640
    ? 12
    : Math.max(12, Math.min(alignRight ? pos.x + 60 - panelWidth : pos.x, vw - panelWidth - 12));
  const panelTop = vw < 640
    ? Math.max(12, vh - Math.min(panelHeight, vh - 96) - 80)
    : openAbove
      ? Math.max(12, pos.y - panelHeight - 14)
      : Math.min(pos.y + 72, Math.max(12, vh - panelHeight - 12));

  return (
    <div style={{ left: pos.x, top: pos.y }} className="fixed z-50 pulsay-floating-mascot">
      {/* Ventana tipo Office Assistant anclada al viewport */}
      {open && (
        <section
          aria-label="Asistente PulSay"
          style={
            vw < 640
              ? { position: 'fixed', left: 12, right: 12, bottom: 76, height: panelHeight, maxHeight: 'calc(100dvh - 96px)' }
              : { position: 'fixed', left: panelLeft, top: panelTop, width: panelWidth, height: panelHeight, maxHeight: 'calc(100dvh - 24px)' }
          }
          className="glass-dock rounded-xl flex flex-col overflow-hidden shadow-2xl z-50"
        >
          <div className="p-3.5 border-b-2 border-[#0B0B0F] bg-[#FFE600] text-[#0B0B0F] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <Sparkles className="w-4 h-4 text-[#0B0B0F]" />
              <div>
                <h3 className="font-display text-sm font-extrabold text-[#0B0B0F] leading-none">Asistente PulSay</h3>
                <p className="text-[10px] font-bold text-[#0B0B0F]/80 mt-0.5 flex items-center gap-1">
                  <Move className="w-2.5 h-2.5" /> Arrastra el globo donde prefieras
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setShowCustomize((v) => !v)}
                className={`p-1.5 rounded-lg text-xs btn-tactile cursor-pointer ${
                  showCustomize ? 'bg-[#0866FF]/15 text-[#0866FF]' : 'text-slate-500 hover:text-slate-900 hover:bg-slate-900/5'
                }`}
                title="Personalizar forma y color"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={onToggleOpen}
                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-900/5 btn-tactile cursor-pointer"
                aria-label="Minimizar asistente"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {showCustomize && (
            <div className="p-3 border-b border-slate-900/[0.08] bg-slate-900/[0.03] space-y-2.5 text-[11px]">
              <div>
                <div className="text-slate-500 mb-1.5">Forma del asistente</div>
                <div className="flex flex-wrap gap-1.5">
                  {SHAPES.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setPrefs((p) => ({ ...p, shape: s.id }))}
                      className={`px-2.5 py-1 rounded-lg border btn-tactile cursor-pointer ${
                        prefs.shape === s.id
                          ? 'bg-[#0866FF] border-[#0866FF] text-white'
                          : 'glass-subtle text-slate-700'
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <div className="text-slate-500 mb-1.5">Color</div>
                <div className="flex items-center gap-2">
                  {COLORS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setPrefs((p) => ({ ...p, color: c.id }))}
                      title={c.label}
                      className={`w-6 h-6 rounded-full border-2 btn-tactile cursor-pointer ${
                        prefs.color === c.id ? 'ring-2 ring-[#0866FF] ring-offset-2 ring-offset-white' : ''
                      }`}
                      style={{ backgroundColor: c.bg, borderColor: c.border }}
                    />
                  ))}
                </div>
              </div>
            </div>
          )}

          <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
            {messages.map((msg) => (
              <div key={msg.id} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                <div
                  className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'bg-[#0866FF] text-white rounded-br-sm shadow-sm'
                      : 'bg-white/90 border border-slate-900/[0.08] text-slate-800 rounded-bl-sm'
                  }`}
                >
                  {msg.text}
                </div>

                {msg.proposedActions?.length > 0 && (
                  <div className="mt-2 w-[92%] space-y-2">
                    {msg.proposedActions.map((act) => (
                      <div key={act.id} className="p-3 rounded-xl bg-white/90 border border-slate-900/10 text-xs space-y-2 shadow-sm">
                        <div className="flex items-center gap-1.5 text-[#0866FF] font-semibold">
                          <Zap className="w-3.5 h-3.5 shrink-0" />
                          <span>{act.label}</span>
                        </div>
                        {act.params?.reason && <p className="text-[11px] text-slate-600">{act.params.reason}</p>}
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
                              className="py-1.5 px-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center gap-1 btn-tactile cursor-pointer"
                            >
                              <XCircle className="w-3.5 h-3.5" /> Ignorar
                            </button>
                          </div>
                        )}
                        {act.status === 'executed' && (
                          <div className="text-emerald-600 text-[11px] font-medium flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Acción ejecutada
                          </div>
                        )}
                        {act.status === 'dismissed' && (
                          <div className="text-slate-400 text-[11px]">Acción descartada</div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <Loader2 className="w-4 h-4 animate-spin text-[#0866FF]" />
                Analizando tus cuentas...
              </div>
            )}
          </div>

          <div className="px-3 pb-2 flex flex-wrap gap-1.5">
            {QUICK_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => sendMessage(prompt)}
                disabled={loading}
                className="text-[11px] px-2.5 py-1 rounded-full bg-white/80 hover:bg-white border border-slate-900/10 text-slate-700 transition cursor-pointer truncate max-w-full"
              >
                {prompt}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="p-3 border-t border-slate-900/[0.08] flex items-center gap-2 bg-white/50"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Pregúntale o pídele algo a PulSay..."
              className="flex-1 bg-white border border-slate-900/10 rounded-xl px-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#0866FF]"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="p-2 rounded-xl bg-[#0866FF] hover:bg-[#0758DE] text-white transition disabled:opacity-40 btn-tactile cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </section>
      )}

      {/* Bocadillo flotante + Globo arrastrable */}
      <div className="relative">
        {!open && showTip && (
          <div
            className={`absolute bottom-2 ${
              alignRight ? 'right-[72px]' : 'left-[72px]'
            } glass-dock rounded-2xl px-3.5 py-2 text-xs text-slate-800 w-max max-w-[min(14rem,calc(100vw-6.5rem))] shadow-xl flex items-start gap-2`}
          >
            <button
              type="button"
              onClick={() => {
                setShowTip(false);
                onToggleOpen();
              }}
              className="text-left hover:text-[#0866FF] cursor-pointer"
            >
              {pendingCount > 0
                ? `Tengo ${pendingCount} sugerencias listas para tus cuentas.`
                : '¿Planificamos o revisamos tus campañas hoy?'}
            </button>
            <button
              type="button"
              onClick={() => setShowTip(false)}
              className="text-slate-400 hover:text-slate-700 cursor-pointer shrink-0"
              aria-label="Cerrar aviso"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        )}

        {pendingCount > 0 && !open && (
          <span className="absolute -top-1 -right-1 z-10 w-5 h-5 rounded-full bg-[#E1306C] text-white text-[10px] font-metric font-bold flex items-center justify-center shadow pointer-events-none">
            {pendingCount}
          </span>
        )}

        <MascotCharacter
          shape={prefs.shape}
          colorId={prefs.color}
          expression={expression}
          size={60}
          isDragging={isDragging}
          onPointerDown={handlePointerDown}
          onToggleOpen={onToggleOpen}
        />
      </div>
    </div>
  );
}
