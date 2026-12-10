import React, { useEffect, useRef, useState } from 'react';
import { Activity, Send, CheckCircle2, XCircle, Loader2, Zap } from 'lucide-react';
import { api } from '../api';
import { buildProactiveBriefing } from '../clientEngine';

const QUICK_PROMPTS = [
  'Planifica mi semana en todas las cuentas',
  'Audita salud, fatiga creativa y leads',
  '¿Qué campaña debo pausar o escalar hoy?',
  'Revisa comentarios pendientes por responder',
  'Revisa mis mensajes sin leer',
];

export default function GeminiCopilot({ user, metaData, geminiConfigured, onExecuteAction }) {
  const [messages, setMessages] = useState([]);
  const briefedUserRef = useRef(null);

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
  }, [metaData, user]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [executingId, setExecutingId] = useState(null);

  const sendMessage = async (textToSend) => {
    const text = (textToSend ?? input).trim();
    if (!text || loading) return;

    const userMsg = { id: `u_${Date.now()}`, role: 'user', text };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);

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
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmAction = async (msgId, action) => {
    setExecutingId(action.id);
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
    } catch {
      // El toast de error lo maneja Dashboard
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
    <aside className="w-full lg:w-96 glass-panel rounded-3xl flex flex-col h-[680px] lg:h-[calc(100vh-7rem)] sticky top-20 overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b border-white/[0.08] flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-[#0866FF]/15 border border-[#0866FF]/30 flex items-center justify-center">
            <Activity className="w-4 h-4 text-[#0866FF]" />
          </div>
          <div>
            <h3 className="font-display text-sm font-semibold text-white">Asistente PulSay</h3>
            <p className="text-[11px] text-slate-400">
              {geminiConfigured ? 'Motor IA conectado' : 'Modo análisis inteligente'}
            </p>
          </div>
        </div>
        <span
          className={`w-2 h-2 rounded-full ${geminiConfigured ? 'bg-emerald-400' : 'bg-[#0866FF]'}`}
          title={geminiConfigured ? 'Motor IA activo' : 'Modo local activo'}
        />
      </div>

      {/* Mensajes */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg) => (
          <div key={msg.id} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
            <div
              className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-wrap ${msg.role === 'user'
                ? 'bg-[#0866FF] text-white rounded-br-sm shadow-md shadow-[#0866FF]/20'
                : 'glass-subtle text-slate-200 rounded-bl-sm'
                }`}
            >
              {msg.text}
            </div>

            {/* Tarjetas de Acción Propuesta */}
            {msg.proposedActions?.length > 0 && (
              <div className="mt-2 w-[92%] space-y-2">
                {msg.proposedActions.map((action) => (
                  <div
                    key={action.id}
                    className="p-3 rounded-xl bg-slate-950/90 border border-violet-500/30 text-xs space-y-2"
                  >
                    <div className="flex items-center gap-1.5 text-violet-300 font-medium">
                      <Zap className="w-3.5 h-3.5 shrink-0" />
                      <span>{action.label}</span>
                    </div>
                    {action.params?.reason && (
                      <p className="text-[11px] text-slate-400">{action.params.reason}</p>
                    )}
                    {action.params?.replyText && (
                      <p className="text-[11px] text-slate-300 italic bg-slate-900 p-2 rounded-lg">
                        "{action.params.replyText}"
                      </p>
                    )}

                    {action.status === 'pending' && (
                      <div className="flex items-center gap-2 pt-1">
                        <button
                          onClick={() => handleConfirmAction(msg.id, action)}
                          disabled={executingId === action.id}
                          className="flex-1 py-1.5 px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-medium flex items-center justify-center gap-1 transition cursor-pointer disabled:opacity-50"
                        >
                          {executingId === action.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          )}
                          Confirmar
                        </button>
                        <button
                          onClick={() => handleDismissAction(msg.id, action.id)}
                          className="py-1.5 px-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center gap-1 transition cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          Ignorar
                        </button>
                      </div>
                    )}

                    {action.status === 'executed' && (
                      <div className="text-emerald-400 text-[11px] font-medium flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Acción ejecutada en <span className="pop-mark-meta">Meta</span>
                      </div>
                    )}
                    {action.status === 'dismissed' && (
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
            <Loader2 className="w-4 h-4 animate-spin text-violet-400" />
            Analizando tus cuentas de <span className="pop-mark-meta">Meta</span>...
          </div>
        )}
      </div>

      {/* Sugerencias rápidas */}
      <div className="px-3 pb-2 flex flex-wrap gap-1.5">
        {QUICK_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            onClick={() => sendMessage(prompt)}
            disabled={loading}
            className="text-[11px] px-2.5 py-1 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700/70 transition cursor-pointer truncate max-w-full"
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
        className="p-3 border-t border-slate-800 flex items-center gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Pregunta o pide una acción al asistente..."
          className="flex-1 bg-white/[0.04] border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#0866FF]"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="p-2 rounded-xl bg-[#0866FF] hover:bg-[#0758DE] text-white transition disabled:opacity-40 cursor-pointer"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </aside>
  );
}
