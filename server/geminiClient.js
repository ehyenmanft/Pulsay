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
    `📊 **Resumen rápido (${adAccounts.length} cuentas publicitarias)** *(Modo local sin GEMINI_API_KEY)*:`,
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
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return buildFallbackResponse(message, metaContext);
  }

  const ai = new GoogleGenAI({ apiKey });
  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

  const systemInstruction = `Eres MetaPulse AI, un estratega senior de Meta Ads y Redes Sociales conectado al dashboard multi-cuenta de ${userName}.
Responde siempre en español, de forma clara, directa y accionable.
Tienes acceso a los datos en tiempo real de todas las cuentas del usuario (campañas, gasto, ROAS, CPA, páginas orgánicas, publicaciones y comentarios).
Si el usuario pide tomar una acción (pausar/activar campaña, cambiar presupuesto, publicar un post o responder un comentario), o si detectas una optimización muy clara, INVOCA las herramientas (function calls) correspondientes para proponer la acción al usuario. El sistema pedirá confirmación al usuario antes de ejecutarla.

DATOS ACTUALES DE META DEL USUARIO:
${JSON.stringify(metaContext, null, 2)}`;

  const safeHistory = Array.isArray(history)
    ? history.filter((m) => m && typeof m.text === 'string').slice(-8)
    : [];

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

  const functionCalls = response.functionCalls || [];
  const proposedActions = functionCalls.map((fc, idx) => {
    let label = fc.name;
    if (fc.name === 'toggle_campaign_status') {
      label = `${fc.args.nextStatus === 'PAUSED' ? 'Pausar' : 'Activar'} "${fc.args.campaignName}"`;
    } else if (fc.name === 'update_campaign_budget') {
      label = `Cambiar presupuesto de "${fc.args.campaignName}" a $${fc.args.dailyBudget}/día`;
    } else if (fc.name === 'publish_post') {
      label = `Publicar en "${fc.args.pageName}"`;
    } else if (fc.name === 'reply_comment') {
      label = `Responder a ${fc.args.author}`;
    }

    return {
      id: `act_${Date.now()}_${idx}`,
      type: fc.name,
      label,
      params: fc.args,
    };
  });

  let replyText = response.text || '';
  if (!replyText && proposedActions.length > 0) {
    replyText = 'He preparado las siguientes acciones recomendadas. Confirma las que quieras ejecutar en tu cuenta de Meta:';
  }

  return {
    reply: replyText,
    proposedActions,
    usedFallback: false,
  };
}
