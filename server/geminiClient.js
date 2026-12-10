import { GoogleGenAI, Type } from '@google/genai';

const metaTools = [
  {
    functionDeclarations: [
      {
        name: 'toggle_campaign_status',
        description: 'Pausa o activa una campaña publicitaria de Meta Ads.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            campaignId: { type: Type.STRING, description: 'ID de la campaña (ej. cmp_301)' },
            campaignName: { type: Type.STRING, description: 'Nombre legible de la campaña' },
            nextStatus: { type: Type.STRING, description: 'ACTIVE o PAUSED' },
            reason: { type: Type.STRING, description: 'Breve justificación basada en métricas' },
          },
          required: ['campaignId', 'campaignName', 'nextStatus', 'reason'],
        },
      },
      {
        name: 'update_campaign_budget',
        description: 'Actualiza el presupuesto diario (en USD) de una campaña de Meta Ads.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            campaignId: { type: Type.STRING, description: 'ID de la campaña' },
            campaignName: { type: Type.STRING, description: 'Nombre legible de la campaña' },
            dailyBudget: { type: Type.NUMBER, description: 'Nuevo presupuesto diario en USD' },
            reason: { type: Type.STRING, description: 'Breve justificación basada en ROAS/CPA' },
          },
          required: ['campaignId', 'campaignName', 'dailyBudget', 'reason'],
        },
      },
      {
        name: 'publish_post',
        description: 'Publica un nuevo post orgánico en una Página de Facebook / Instagram.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            pageId: { type: Type.STRING, description: 'ID de la página' },
            pageName: { type: Type.STRING, description: 'Nombre de la página' },
            message: { type: Type.STRING, description: 'Texto de la publicación' },
          },
          required: ['pageId', 'pageName', 'message'],
        },
      },
      {
        name: 'reply_comment',
        description: 'Responde a un comentario pendiente en una publicación orgánica.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            commentId: { type: Type.STRING, description: 'ID del comentario' },
            author: { type: Type.STRING, description: 'Autor del comentario original' },
            replyText: { type: Type.STRING, description: 'Respuesta sugerida' },
          },
          required: ['commentId', 'author', 'replyText'],
        },
      },
    ],
  },
];

const openAiMetaTools = [
  {
    type: 'function',
    function: {
      name: 'toggle_campaign_status',
      description: 'Pausa o activa una campaña publicitaria de Meta Ads.',
      parameters: {
        type: 'object',
        properties: {
          campaignId: { type: 'string', description: 'ID de la campaña (ej. cmp_301)' },
          campaignName: { type: 'string', description: 'Nombre legible de la campaña' },
          nextStatus: { type: 'string', enum: ['ACTIVE', 'PAUSED'], description: 'ACTIVE o PAUSED' },
          reason: { type: 'string', description: 'Breve justificación basada en métricas' },
        },
        required: ['campaignId', 'campaignName', 'nextStatus', 'reason'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'update_campaign_budget',
      description: 'Actualiza el presupuesto diario (en USD) de una campaña de Meta Ads.',
      parameters: {
        type: 'object',
        properties: {
          campaignId: { type: 'string', description: 'ID de la campaña' },
          campaignName: { type: 'string', description: 'Nombre legible de la campaña' },
          dailyBudget: { type: 'number', description: 'Nuevo presupuesto diario en USD' },
          reason: { type: 'string', description: 'Breve justificación basada en ROAS/CPA' },
        },
        required: ['campaignId', 'campaignName', 'dailyBudget', 'reason'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'publish_post',
      description: 'Publica un nuevo post orgánico en una Página de Facebook / Instagram.',
      parameters: {
        type: 'object',
        properties: {
          pageId: { type: 'string', description: 'ID de la página' },
          pageName: { type: 'string', description: 'Nombre de la página' },
          message: { type: 'string', description: 'Texto de la publicación' },
        },
        required: ['pageId', 'pageName', 'message'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'reply_comment',
      description: 'Responde a un comentario pendiente en una publicación orgánica.',
      parameters: {
        type: 'object',
        properties: {
          commentId: { type: 'string', description: 'ID del comentario' },
          author: { type: 'string', description: 'Autor del comentario original' },
          replyText: { type: 'string', description: 'Respuesta sugerida' },
        },
        required: ['commentId', 'author', 'replyText'],
      },
    },
  },
];

export function getAiProviderStatus() {
  const groqConfigured = Boolean(process.env.GROQ_API_KEY);
  const geminiConfigured = Boolean(process.env.GEMINI_API_KEY);
  const preferred = (process.env.AI_PROVIDER || '').toLowerCase();
  let activeProvider = 'local';
  if (preferred === 'gemini' && geminiConfigured) activeProvider = 'gemini';
  else if (preferred === 'groq' && groqConfigured) activeProvider = 'groq';
  else if (groqConfigured) activeProvider = 'groq';
  else if (geminiConfigured) activeProvider = 'gemini';
  return {
    activeProvider,
    groqConfigured,
    groqModel: process.env.GROQ_MODEL || 'openai/gpt-oss-120b',
    geminiConfigured,
    geminiModel: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
  };
}

function mapToolCallsToActions(calls = []) {
  return calls.map((fc, idx) => {
    const args = fc.args || {};
    let label = fc.name;
    if (fc.name === 'toggle_campaign_status') {
      label = `${args.nextStatus === 'PAUSED' ? 'Pausar' : 'Activar'} "${args.campaignName}"`;
    } else if (fc.name === 'update_campaign_budget') {
      label = `Cambiar presupuesto de "${args.campaignName}" a $${args.dailyBudget}/día`;
    } else if (fc.name === 'publish_post') {
      label = `Publicar en "${args.pageName}"`;
    } else if (fc.name === 'reply_comment') {
      label = `Responder a ${args.author}`;
    }

    return {
      id: `act_${Date.now()}_${idx}`,
      type: fc.name,
      label,
      params: args,
    };
  });
}

async function askGroqCopilot({ message, safeHistory, systemInstruction }) {
  const apiKey = process.env.GROQ_API_KEY;
  const baseUrl = (process.env.GROQ_BASE_URL || 'https://api.groq.com/openai/v1').replace(/\/+$/, '');
  const candidateModels = [...new Set([process.env.GROQ_MODEL || 'openai/gpt-oss-120b', 'openai/gpt-oss-20b'])];

  const messages = [
    { role: 'system', content: systemInstruction },
    ...safeHistory.map((m) => ({
      role: m.role === 'assistant' ? 'assistant' : 'user',
      content: m.text,
    })),
    { role: 'user', content: message },
  ];

  let lastError = null;
  for (const model of candidateModels) {
    try {
      const res = await fetch(`${baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          messages,
          tools: openAiMetaTools,
          tool_choice: 'auto',
          temperature: 0.3,
        }),
      });

      const data = await res.json();
      if (!res.ok || data.error) {
        throw new Error(data?.error?.message || `Groq HTTP ${res.status}`);
      }

      const choice = data.choices?.[0]?.message || {};
      const rawCalls = Array.isArray(choice.tool_calls) ? choice.tool_calls : [];
      const parsedCalls = rawCalls
        .map((tc) => {
          try {
            return {
              name: tc.function?.name,
              args: typeof tc.function?.arguments === 'string' ? JSON.parse(tc.function.arguments) : tc.function?.arguments || {},
            };
          } catch {
            return null;
          }
        })
        .filter(Boolean);

      const proposedActions = mapToolCallsToActions(parsedCalls);
      let replyText = (choice.content || '').trim();
      if (!replyText && proposedActions.length > 0) {
        replyText = 'He preparado las siguientes acciones recomendadas. Confirma las que quieras ejecutar en tu cuenta de Meta:';
      }

      return {
        reply: replyText,
        proposedActions,
        usedFallback: false,
        provider: 'groq',
        model,
      };
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError || new Error('Groq chat failed');
}

async function generateGroqStudioProposals(prompt) {
  const apiKey = process.env.GROQ_API_KEY;
  const baseUrl = (process.env.GROQ_BASE_URL || 'https://api.groq.com/openai/v1').replace(/\/+$/, '');
  const candidateModels = [...new Set([process.env.GROQ_MODEL || 'openai/gpt-oss-120b', 'openai/gpt-oss-20b'])];

  let lastError = null;
  for (const model of candidateModels) {
    try {
      const res = await fetch(`${baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          temperature: 0.7,
          response_format: { type: 'json_object' },
          messages: [
            {
              role: 'system',
              content:
                'Responde exclusivamente con un objeto JSON válido con la clave "proposals", que sea un arreglo de exactamente 3 objetos con las claves: angle, hook, copy, visualIdea, cta, whyItWorks.',
            },
            { role: 'user', content: prompt },
          ],
        }),
      });

      const data = await res.json();
      if (!res.ok || data.error) {
        throw new Error(data?.error?.message || `Groq HTTP ${res.status}`);
      }
      const parsed = JSON.parse(data.choices?.[0]?.message?.content || '{}');
      if (Array.isArray(parsed.proposals) && parsed.proposals.length > 0) {
        return {
          proposals: parsed.proposals.slice(0, 3).map((p, i) => ({
            id: `prop_${Date.now()}_${i + 1}`,
            ...p,
          })),
          usedFallback: false,
          provider: 'groq',
          model,
        };
      }
    } catch (err) {
      lastError = err;
    }
  }
  if (lastError) throw lastError;
  return null;
}

function buildFallbackResponse(message, metaContext) {
  const q = message.toLowerCase();
  const campaigns = metaContext.campaigns || [];
  const adAccounts = metaContext.adAccounts || [];
  const posts = metaContext.posts || [];

  const totalSpend = adAccounts.reduce((acc, a) => acc + a.spend, 0);
  const totalRev = adAccounts.reduce((acc, a) => acc + a.revenue, 0);
  const avgRoas = totalSpend > 0 ? (totalRev / totalSpend).toFixed(2) : '0.00';

  const bestCmp = [...campaigns].sort((a, b) => b.roas - a.roas)[0];
  const worstCmp = [...campaigns].filter((c) => c.status === 'ACTIVE').sort((a, b) => a.roas - b.roas)[0];
  const pendingComment = posts.flatMap((p) => p.comments || []).find((c) => !c.replied);

  const proposedActions = [];
  const lines = [
    `📊 **Resumen rápido (${adAccounts.length} cuentas publicitarias)** *(Modo local sin API key de IA)*:`,
    `- Gasto total: **$${totalSpend.toFixed(2)}** | Ingresos: **$${totalRev.toFixed(2)}** | ROAS global: **${avgRoas}x**`,
  ];

  if (bestCmp) {
    lines.push(`- Mejor campaña: **${bestCmp.name}** (${bestCmp.accountName}) con ROAS **${bestCmp.roas}x** y CPA **$${bestCmp.cpa}**.`);
  }

  if ((q.includes('pausa') || q.includes('optimiz') || q.includes('peor') || q.includes('recomend') || q.includes('accion')) && worstCmp) {
    lines.push(`- ⚠️ **${worstCmp.name}** tiene el rendimiento más bajo (ROAS **${worstCmp.roas}x**, CPA **$${worstCmp.cpa}**). Te propongo pausarla o ajustar su presupuesto.`);
    proposedActions.push({
      id: `act_${Date.now()}_1`,
      type: 'toggle_campaign_status',
      label: `Pausar "${worstCmp.name}"`,
      params: {
        campaignId: worstCmp.id,
        campaignName: worstCmp.name,
        nextStatus: 'PAUSED',
        reason: `ROAS bajo (${worstCmp.roas}x) y CPA elevado ($${worstCmp.cpa}).`,
      },
    });
  }

  if ((q.includes('escal') || q.includes('presupuesto') || q.includes('subir') || q.includes('optimiz')) && bestCmp) {
    const newBudget = Math.round(bestCmp.dailyBudget * 1.2);
    proposedActions.push({
      id: `act_${Date.now()}_2`,
      type: 'update_campaign_budget',
      label: `Subir presupuesto de "${bestCmp.name}" a $${newBudget}/día`,
      params: {
        campaignId: bestCmp.id,
        campaignName: bestCmp.name,
        dailyBudget: newBudget,
        reason: `ROAS sólido de ${bestCmp.roas}x; escalado seguro del +20%.`,
      },
    });
  }

  if ((q.includes('coment') || q.includes('respond') || q.includes('orgánic') || q.includes('organic')) && pendingComment) {
    lines.push(`- 💬 Tienes un comentario sin responder de **${pendingComment.author}**: *"${pendingComment.text}"*.`);
    proposedActions.push({
      id: `act_${Date.now()}_3`,
      type: 'reply_comment',
      label: `Responder a ${pendingComment.author}`,
      params: {
        commentId: pendingComment.id,
        author: pendingComment.author,
        replyText: `¡Hola ${pendingComment.author}! Con gusto te ayudamos por mensaje directo con todos los detalles. 😊`,
      },
    });
  }

  if (proposedActions.length === 0) {
    lines.push('\nPuedes pedirme cosas como: *"Analiza mis cuentas y dime qué optimizar"*, *"Pausa la campaña con peor ROAS"* o *"Responde comentarios pendientes"*.');
  }

  return {
    reply: lines.join('\n'),
    proposedActions,
    usedFallback: true,
  };
}

export async function askGeminiCopilot({ message, history = [], metaContext, userName }) {
  const status = getAiProviderStatus();
  if (status.activeProvider === 'local') {
    return buildFallbackResponse(message, metaContext);
  }

  const systemInstruction = `Eres PulSay AI, un estratega senior de Meta Ads y Redes Sociales conectado al dashboard multi-cuenta de ${userName}.
Responde siempre en español, de forma clara, directa y accionable.
Tienes acceso a los datos en tiempo real de todas las cuentas del usuario (campañas, gasto, ROAS, CPA, páginas orgánicas, publicaciones y comentarios).
Si el usuario pide tomar una acción (pausar/activar campaña, cambiar presupuesto, publicar un post o responder un comentario), o si detectas una optimización muy clara, INVOCA las herramientas (function calls) correspondientes para proponer la acción al usuario. El sistema pedirá confirmación al usuario antes de ejecutarla.

DATOS ACTUALES DE META DEL USUARIO:
${JSON.stringify(metaContext, null, 2)}`;

  const safeHistory = Array.isArray(history)
    ? history.filter((m) => m && typeof m.text === 'string').slice(-8)
    : [];

  const tryGemini = async () => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) return null;
    const ai = new GoogleGenAI({ apiKey });
    const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
    const contents = [
      ...safeHistory.map((m) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.text }],
      })),
      { role: 'user', parts: [{ text: message }] },
    ];
    const response = await ai.models.generateContent({
      model,
      contents,
      config: {
        systemInstruction,
        tools: metaTools,
        temperature: 0.3,
      },
    });
    const proposedActions = mapToolCallsToActions(response.functionCalls || []);
    let replyText = response.text || '';
    if (!replyText && proposedActions.length > 0) {
      replyText = 'He preparado las siguientes acciones recomendadas. Confirma las que quieras ejecutar en tu cuenta de Meta:';
    }
    return {
      reply: replyText,
      proposedActions,
      usedFallback: false,
      provider: 'gemini',
      model,
    };
  };

  const order = status.activeProvider === 'groq' ? ['groq', 'gemini'] : ['gemini', 'groq'];
  for (const provider of order) {
    try {
      if (provider === 'groq' && status.groqConfigured) {
        return await askGroqCopilot({ message, safeHistory, systemInstruction });
      }
      if (provider === 'gemini' && status.geminiConfigured) {
        const res = await tryGemini();
        if (res) return res;
      }
    } catch {
      // Probar siguiente proveedor configurado o caer al motor local
    }
  }

  return buildFallbackResponse(message, metaContext);
}

export async function generateStudioProposals({ pageName = 'tu marca', objective, format, tone, topic, metaContext = {} }) {
  const apiKey = process.env.GEMINI_API_KEY;
  const cleanTopic = (topic || '').trim();

  const buildLocalProposals = () => {
    const baseTopic = cleanTopic || `impulsar ${objective || 'conversiones'} en ${pageName}`;
    return [
      {
        id: `prop_${Date.now()}_1`,
        angle: 'Ángulo de Dolor → Solución',
        hook: `¿Sigues perdiendo tiempo intentando resolver ${baseTopic} sin resultados claros?`,
        copy: `En ${pageName} lo simplificamos para ti (${format} · Tono ${tone}).\n\n✅ Resultados medibles desde la primera semana\n✅ Proceso guiado sin fricción\n\nEscríbenos hoy y recibe una evaluación personalizada.`,
        visualIdea: 'Carrusel o reel corto mostrando el antes y después con métricas reales en pantalla.',
        cta: 'Enviar mensaje ahora',
        whyItWorks: 'Ataca directamente la objeción principal y reduce la fricción con un CTA conversacional.',
      },
      {
        id: `prop_${Date.now()}_2`,
        angle: 'Prueba Social + Autoridad',
        hook: `Lo que cambió cuando nuestros clientes aplicaron esto en ${pageName}:`,
        copy: `Más allá de prometer, mostramos datos reales.\n\nDescubre cómo optimizamos ${baseTopic} con un enfoque ${tone.toLowerCase()} orientado a ${objective}.\n\n👇 Comenta INFO o guarda este post para aplicarlo hoy.`,
        visualIdea: 'Captura de testimonio / caso real sobre fondo limpio con tipografía de alto contraste.',
        cta: 'Comenta INFO',
        whyItWorks: 'Combina evidencia social con un disparador de comentario ideal para automatizar DMs.',
      },
      {
        id: `prop_${Date.now()}_3`,
        angle: 'Oferta Directa / Escasez',
        hook: `Solo esta semana: accede a ${pageName} con condiciones preferenciales`,
        copy: `Si estabas esperando el momento ideal para avanzar con ${baseTopic}, es ahora.\n\n⚡ Cupos limitados para esta ronda\n📲 Atención directa por WhatsApp o DM\n\nHaz clic en el enlace o respóndenos ahora.`,
        visualIdea: 'Pieza de alto contraste con foco en el beneficio principal y sello de tiempo limitado.',
        cta: 'Ir al enlace / WhatsApp',
        whyItWorks: 'Genera urgencia clara para audiencias tibias y retargeting de carrito/leads.',
      },
    ];
  };

  const status = getAiProviderStatus();
  if (status.activeProvider === 'local') {
    return { proposals: buildLocalProposals(), usedFallback: true, provider: 'local' };
  }

  const prompt = `Genera exactamente 3 propuestas creativas en español para ${pageName}.
Objetivo: ${objective}
Formato: ${format}
Tono: ${tone}
Tema o producto: ${cleanTopic || 'elige el ángulo más rentable según los datos de la cuenta'}
Contexto resumido de métricas: ${JSON.stringify({
    campaignsCount: (metaContext.campaigns || []).length,
    pagesCount: (metaContext.pages || []).length,
    topPosts: (metaContext.posts || []).slice(0, 3).map((p) => p.message?.slice(0, 80)),
  })}`;

  const order = status.activeProvider === 'groq' ? ['groq', 'gemini'] : ['gemini', 'groq'];
  for (const provider of order) {
    try {
      if (provider === 'groq' && status.groqConfigured) {
        const res = await generateGroqStudioProposals(prompt);
        if (res) return res;
      }
      if (provider === 'gemini' && status.geminiConfigured) {
        const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
        const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
        const response = await ai.models.generateContent({
          model,
          contents: prompt,
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                proposals: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      angle: { type: Type.STRING },
                      hook: { type: Type.STRING },
                      copy: { type: Type.STRING },
                      visualIdea: { type: Type.STRING },
                      cta: { type: Type.STRING },
                      whyItWorks: { type: Type.STRING },
                    },
                    required: ['angle', 'hook', 'copy', 'visualIdea', 'cta', 'whyItWorks'],
                  },
                },
              },
              required: ['proposals'],
            },
            temperature: 0.7,
          },
        });

        const parsed = JSON.parse(response.text || '{}');
        if (Array.isArray(parsed.proposals) && parsed.proposals.length > 0) {
          return {
            proposals: parsed.proposals.slice(0, 3).map((p, i) => ({
              id: `prop_${Date.now()}_${i + 1}`,
              ...p,
            })),
            usedFallback: false,
            provider: 'gemini',
            model,
          };
        }
      }
    } catch {
      // Fallback limpio al siguiente proveedor o motor local
    }
  }

  return { proposals: buildLocalProposals(), usedFallback: true, provider: 'local' };
}
