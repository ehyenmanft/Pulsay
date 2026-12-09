import React, { useEffect, useMemo, useState } from 'react';
import {
  LogOut,
  RefreshCw,
  DollarSign,
  TrendingUp,
  MousePointerClick,
  Users,
  Pause,
  Play,
  Send,
  MessageSquare,
  CheckCircle2,
  AlertCircle,
  BarChart3,
  Layers,
  Globe,
  Inbox,
  Pencil,
  Trash2,
  Image as ImageIcon,
  Wand2,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import { api } from '../api';
import GeminiCopilot from './GeminiCopilot';
import ContentStudio from './ContentStudio';
import BrandLogo from './BrandLogo';

export default function Dashboard({ user, configStatus, onLogout }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedAccount, setSelectedAccount] = useState('all');
  const [activeTab, setActiveTab] = useState('overview');
  const [toast, setToast] = useState(null);

  // Estados para acciones inline
  const [editingBudgetId, setEditingBudgetId] = useState(null);
  const [budgetInput, setBudgetInput] = useState('');
  const [newPostPageId, setNewPostPageId] = useState('');
  const [selectedTargets, setSelectedTargets] = useState([]);
  const [newPostImageUrl, setNewPostImageUrl] = useState('');
  const [newPostText, setNewPostText] = useState('');
  const [editingPostId, setEditingPostId] = useState(null);
  const [editPostText, setEditPostText] = useState('');
  const [replyDrafts, setReplyDrafts] = useState({});
  const [selectedConvId, setSelectedConvId] = useState(null);
  const [dmDraft, setDmDraft] = useState('');

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await api.getOverview();
      setData(res);
      if (res.pages?.length > 0 && !newPostPageId) {
        setNewPostPageId(res.pages[0].id);
      }
      if (res.pages?.length > 0 && selectedTargets.length === 0) {
        setSelectedTargets([
          { pageId: res.pages[0].id, pageName: res.pages[0].name, platform: 'Facebook' },
        ]);
      }
      if (res.conversations?.length > 0 && !selectedConvId) {
        setSelectedConvId(res.conversations[0].id);
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [user.id]);

  // Filtrado por cuenta publicitaria seleccionada
  const filteredAccounts = useMemo(() => {
    if (!data) return [];
    if (selectedAccount === 'all') return data.adAccounts;
    return data.adAccounts.filter((a) => a.id === selectedAccount);
  }, [data, selectedAccount]);

  const filteredCampaigns = useMemo(() => {
    if (!data) return [];
    if (selectedAccount === 'all') return data.campaigns;
    return data.campaigns.filter((c) => c.accountId === selectedAccount);
  }, [data, selectedAccount]);

  // KPIs consolidados
  const kpis = useMemo(() => {
    const spend = filteredAccounts.reduce((s, a) => s + a.spend, 0);
    const revenue = filteredAccounts.reduce((s, a) => s + a.revenue, 0);
    const conversions = filteredAccounts.reduce((s, a) => s + a.conversions, 0);
    const clicks = filteredAccounts.reduce((s, a) => s + a.clicks, 0);
    const impressions = filteredAccounts.reduce((s, a) => s + a.impressions, 0);
    const followers = (data?.pages || []).reduce((s, p) => s + p.followers, 0);
    const organicReach = (data?.pages || []).reduce((s, p) => s + p.reach30d, 0);

    return {
      spend,
      revenue,
      roas: spend > 0 ? revenue / spend : 0,
      cpa: conversions > 0 ? spend / conversions : 0,
      ctr: impressions > 0 ? (clicks / impressions) * 100 : 0,
      followers,
      organicReach,
    };
  }, [filteredAccounts, data]);

  // Acciones directas y desde Gemini
  const handleToggleCampaign = async (cmp) => {
    const nextStatus = cmp.status === 'ACTIVE' ? 'PAUSED' : 'ACTIVE';
    try {
      await api.toggleCampaign(cmp.id, nextStatus);
      showToast(`Campaña "${cmp.name}" cambiada a ${nextStatus}`);
      await loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleSaveBudget = async (cmpId) => {
    try {
      await api.updateBudget(cmpId, Number(budgetInput));
      setEditingBudgetId(null);
      showToast('Presupuesto diario actualizado correctamente');
      await loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const togglePublishTarget = (page, platform) => {
    setSelectedTargets((prev) => {
      const exists = prev.some((t) => t.pageId === page.id && t.platform === platform);
      if (exists) {
        return prev.filter((t) => !(t.pageId === page.id && t.platform === platform));
      }
      return [...prev, { pageId: page.id, pageName: page.name, platform }];
    });
  };

  const selectAllTargets = () => {
    const all = [];
    for (const page of data?.pages || []) {
      for (const platform of ['Facebook', 'Instagram', 'Threads', 'WhatsApp']) {
        all.push({ pageId: page.id, pageName: page.name, platform });
      }
    }
    setSelectedTargets(all);
  };

  const handlePublishPost = async (e) => {
    e.preventDefault();
    if (!newPostText.trim()) return;
    if (selectedTargets.length === 0) {
      showToast('Selecciona al menos una cuenta/plataforma destino', 'error');
      return;
    }
    try {
      const res = await api.publishMulti(selectedTargets, newPostText, newPostImageUrl);
      const okCount = res.results.filter((r) => r.ok).length;
      const failList = res.results.filter((r) => !r.ok);
      setNewPostText('');
      setNewPostImageUrl('');
      if (failList.length === 0) {
        showToast(`Publicado simultáneamente en ${okCount} destinos`);
      } else {
        showToast(
          `Publicado en ${okCount}/${res.results.length} destinos. Error en: ${failList[0].target} (${failList[0].error})`,
          okCount > 0 ? 'success' : 'error'
        );
      }
      await loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleSaveEditPost = async (postId) => {
    try {
      await api.editPost(postId, editPostText);
      setEditingPostId(null);
      showToast('Publicación actualizada');
      await loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeletePost = async (postId) => {
    try {
      await api.deletePost(postId);
      showToast('Publicación eliminada');
      await loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleSendDm = async (e) => {
    e.preventDefault();
    if (!dmDraft.trim() || !selectedConvId) return;
    try {
      await api.sendDm(selectedConvId, dmDraft);
      setDmDraft('');
      showToast('Mensaje enviado');
      await loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleReplyComment = async (commentId) => {
    const text = (replyDrafts[commentId] || '').trim();
    if (!text) return;
    try {
      await api.replyComment(commentId, text);
      setReplyDrafts((prev) => ({ ...prev, [commentId]: '' }));
      showToast('Respuesta publicada en el comentario');
      await loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleExecuteGeminiAction = async (action) => {
    try {
      if (action.type === 'toggle_campaign_status') {
        await api.toggleCampaign(action.params.campaignId, action.params.nextStatus);
      } else if (action.type === 'update_campaign_budget') {
        await api.updateBudget(action.params.campaignId, action.params.dailyBudget);
      } else if (action.type === 'publish_post') {
        await api.publishPost(action.params.pageId, action.params.message);
      } else if (action.type === 'reply_comment') {
        await api.replyComment(action.params.commentId, action.params.replyText);
      } else if (action.type === 'reply_dm') {
        await api.sendDm(action.params.conversationId, action.params.replyText);
      }
      showToast(`Acción ejecutada: ${action.label}`);
      await loadData();
    } catch (err) {
      showToast(err.message, 'error');
      throw err;
    }
  };

  const META_IG_COLORS = ['#0866FF', '#E1306C', '#833AB4', '#F77737', '#10B981'];

  const spendPieData = useMemo(
    () =>
      filteredAccounts
        .filter((a) => a.spend > 0)
        .map((a) => ({ name: a.name, value: Number(a.spend.toFixed(2)) })),
    [filteredAccounts]
  );

  const revenuePieData = useMemo(
    () =>
      filteredCampaigns
        .filter((c) => c.revenue > 0)
        .map((c) => ({ name: c.name, value: Number(c.revenue.toFixed(2)) })),
    [filteredCampaigns]
  );

  const communityPieData = useMemo(
    () =>
      (data?.pages || [])
        .filter((p) => p.followers > 0)
        .map((p) => ({ name: p.name, value: p.followers })),
    [data]
  );

  return (
    <div className="min-h-screen bg-[#070912] text-slate-100 relative overflow-x-hidden">
      <div className="fixed -top-40 -left-40 w-[520px] h-[520px] bg-[#0866FF]/15 rounded-full blur-[140px] pointer-events-none" />
      <div className="fixed top-1/3 -right-40 w-[460px] h-[460px] bg-[#E1306C]/12 rounded-full blur-[140px] pointer-events-none" />
      <div className="fixed -bottom-40 left-1/3 w-[420px] h-[420px] bg-[#833AB4]/12 rounded-full blur-[140px] pointer-events-none" />
      {/* Toast */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl shadow-2xl border flex items-center gap-2.5 text-xs font-medium ${toast.type === 'error'
            ? 'bg-rose-950/95 border-rose-500/40 text-rose-200'
            : 'bg-emerald-950/95 border-emerald-500/40 text-emerald-200'
            }`}
        >
          {toast.type === 'error' ? <AlertCircle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
          {toast.message}
        </div>
      )}

      {/* Top Navigation */}
      <header className="sticky top-0 z-30 bg-[#070912]/70 backdrop-blur-2xl border-b border-white/[0.08]">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <BrandLogo size={36} />
            <div>
              <span className="font-bold text-white tracking-tight">Pulsay</span>
              <span className="ml-2 text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                {user.mode === 'meta' ? 'Meta Live' : 'Modo Demo'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Selector Multi-Cuenta */}
            <select
              value={selectedAccount}
              onChange={(e) => setSelectedAccount(e.target.value)}
              className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
            >
              <option value="all">Todas las cuentas ({data?.adAccounts?.length || 0})</option>
              {(data?.adAccounts || []).map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.name}
                </option>
              ))}
            </select>

            <button
              onClick={loadData}
              disabled={loading}
              className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 transition cursor-pointer"
              title="Actualizar métricas"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>

            <div className="hidden sm:flex items-center gap-2.5 pl-2 border-l border-slate-800">
              {user.avatar && (
                <img src={user.avatar} alt={user.name} className="w-8 h-8 rounded-full bg-slate-800" />
              )}
              <div className="text-left">
                <div className="text-xs font-medium text-white leading-tight">{user.name}</div>
                <div className="text-[10px] text-slate-400">{user.role}</div>
              </div>
            </div>

            <button
              onClick={onLogout}
              className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs text-slate-300 flex items-center gap-1.5 transition cursor-pointer"
              title="Cerrar sesión o cambiar de usuario"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Cambiar usuario</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Layout: Dashboard + Gemini Copilot */}
      <main className="max-w-[1600px] mx-auto px-4 sm:px-6 py-6 flex flex-col lg:flex-row gap-6">
        {/* Columna principal */}
        <div className="flex-1 min-w-0 space-y-6">
          {/* Tabs */}
          <div className="flex flex-wrap items-center gap-2 border-b border-white/[0.08] pb-3.5">
            <button
              onClick={() => setActiveTab('overview')}
              className={`px-4 py-2 rounded-xl text-xs font-medium flex items-center gap-2 transition cursor-pointer ${activeTab === 'overview'
                ? 'bg-[#0866FF] text-white shadow-lg shadow-[#0866FF]/25'
                : 'glass-subtle text-slate-300 hover:text-white'
                }`}
            >
              <BarChart3 className="w-4 h-4" /> Resumen & Métricas
            </button>
            <button
              onClick={() => setActiveTab('campaigns')}
              className={`px-4 py-2 rounded-xl text-xs font-medium flex items-center gap-2 transition cursor-pointer ${activeTab === 'campaigns'
                ? 'bg-[#0866FF] text-white shadow-lg shadow-[#0866FF]/25'
                : 'glass-subtle text-slate-300 hover:text-white'
                }`}
            >
              <Layers className="w-4 h-4" /> Campañas Ads ({filteredCampaigns.length})
            </button>
            <button
              onClick={() => setActiveTab('organic')}
              className={`px-4 py-2 rounded-xl text-xs font-medium flex items-center gap-2 transition cursor-pointer ${activeTab === 'organic'
                ? 'bg-[#0866FF] text-white shadow-lg shadow-[#0866FF]/25'
                : 'glass-subtle text-slate-300 hover:text-white'
                }`}
            >
              <Globe className="w-4 h-4" /> Publicaciones ({data?.posts?.length || 0})
            </button>
            <button
              onClick={() => setActiveTab('inbox')}
              className={`px-4 py-2 rounded-xl text-xs font-medium flex items-center gap-2 transition cursor-pointer ${activeTab === 'inbox'
                ? 'bg-[#0866FF] text-white shadow-lg shadow-[#0866FF]/25'
                : 'glass-subtle text-slate-300 hover:text-white'
                }`}
            >
              <Inbox className="w-4 h-4" /> Mensajes ({(data?.conversations || []).filter((c) => c.unread).length} nuevos)
            </button>
            <button
              onClick={() => setActiveTab('studio')}
              className={`px-4 py-2 rounded-xl text-xs font-medium flex items-center gap-2 transition cursor-pointer ${activeTab === 'studio'
                ? 'meta-ig-gradient text-white shadow-lg shadow-[#833AB4]/25'
                : 'glass-subtle text-slate-300 hover:text-white'
                }`}
            >
              <Wand2 className="w-4 h-4" /> Estudio Creativo IA
            </button>
          </div>

          {/* KPI Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-3.5">
            <KpiCard
              icon={<DollarSign className="w-4 h-4 text-blue-400" />}
              label="Gasto Publicitario"
              value={`$${kpis.spend.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
              sub="Últimos 7 días"
            />
            <KpiCard
              icon={<TrendingUp className="w-4 h-4 text-emerald-400" />}
              label="ROAS Global"
              value={`${kpis.roas.toFixed(2)}x`}
              sub={`Ingresos: $${kpis.revenue.toLocaleString('en-US', { maximumFractionDigits: 0 })}`}
            />
            <KpiCard
              icon={<MousePointerClick className="w-4 h-4 text-violet-400" />}
              label="CPA / CTR"
              value={`$${kpis.cpa.toFixed(2)}`}
              sub={`CTR promedio: ${kpis.ctr.toFixed(2)}%`}
            />
            <KpiCard
              icon={<Users className="w-4 h-4 text-pink-400" />}
              label="Seguidores Totales"
              value={kpis.followers.toLocaleString('en-US')}
              sub={`${data?.pages?.length || 0} páginas conectadas`}
            />
            <KpiCard
              icon={<Globe className="w-4 h-4 text-amber-400" />}
              label="Alcance Orgánico"
              value={kpis.organicReach.toLocaleString('en-US')}
              sub="Últimos 30 días"
            />
          </div>

          {/* TAB 1: OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                <div className="glass-panel rounded-3xl p-5">
                  <h3 className="font-display text-sm font-semibold text-white mb-4">Gasto vs Ingresos (Últimos 7 días)</h3>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={data?.timeseries || []}>
                        <defs>
                          <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                            <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                          </linearGradient>
                          <linearGradient id="spendGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.35} />
                            <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                        <XAxis dataKey="date" stroke="#64748b" fontSize={11} />
                        <YAxis stroke="#64748b" fontSize={11} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#0f172a',
                            borderColor: '#334155',
                            borderRadius: '12px',
                            fontSize: '12px',
                          }}
                        />
                        <Area type="monotone" dataKey="revenue" name="Ingresos ($)" stroke="#10b981" fill="url(#revGrad)" />
                        <Area type="monotone" dataKey="spend" name="Gasto ($)" stroke="#3b82f6" fill="url(#spendGrad)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="glass-panel rounded-3xl p-5">
                  <h3 className="font-display text-sm font-semibold text-white mb-4">ROAS por Cuenta Publicitaria</h3>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={filteredAccounts}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                        <XAxis dataKey="name" stroke="#64748b" fontSize={11} />
                        <YAxis stroke="#64748b" fontSize={11} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#0f172a',
                            borderColor: '#334155',
                            borderRadius: '12px',
                            fontSize: '12px',
                          }}
                        />
                        <Bar dataKey="roas" name="ROAS (x)" fill="#0866FF" radius={[8, 8, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {/* Gráficas de Torta (Donut Charts) */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <DonutCard
                  title="Distribución de Gasto"
                  subtitle="Por cuenta publicitaria ($)"
                  data={spendPieData}
                  colors={META_IG_COLORS}
                  prefix="$"
                />
                <DonutCard
                  title="Ingresos por Campaña"
                  subtitle="Contribución total ($)"
                  data={revenuePieData}
                  colors={META_IG_COLORS}
                  prefix="$"
                />
                <DonutCard
                  title="Comunidad por Marca"
                  subtitle="Seguidores conectados"
                  data={communityPieData}
                  colors={META_IG_COLORS}
                />
              </div>

              {/* Matriz Cruzada Multi-Cuenta */}
              <div className="glass-panel rounded-3xl overflow-hidden">
                <div className="p-4 border-b border-slate-800 flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-white">
                    Análisis Cruzado de Cuentas (Ads + Orgánico + Mensajería)
                  </h3>
                  <span className="text-[11px] text-slate-400">
                    Comparativa unificada de rendimiento por marca/portafolio
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-950/60 text-slate-400 uppercase text-[10px]">
                      <tr>
                        <th className="px-4 py-3">Página / Marca</th>
                        <th className="px-4 py-3">Canales Conectados</th>
                        <th className="px-4 py-3">Seguidores</th>
                        <th className="px-4 py-3">Alcance 30d</th>
                        <th className="px-4 py-3">Engagement</th>
                        <th className="px-4 py-3">DMs Sin Leer</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70">
                      {(data?.pages || []).map((pg) => {
                        const unreadDms = (data?.conversations || []).filter(
                          (c) => c.pageId === pg.id && c.unread
                        ).length;
                        return (
                          <tr key={pg.id} className="hover:bg-slate-800/30">
                            <td className="px-4 py-3 font-medium text-white">{pg.name}</td>
                            <td className="px-4 py-3 text-blue-400">{pg.platform}</td>
                            <td className="px-4 py-3 text-slate-200">{pg.followers.toLocaleString('en-US')}</td>
                            <td className="px-4 py-3 text-slate-200">{pg.reach30d.toLocaleString('en-US')}</td>
                            <td className="px-4 py-3 text-emerald-400 font-semibold">{pg.engagementRate}%</td>
                            <td className="px-4 py-3">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${unreadDms > 0
                                  ? 'bg-blue-500/15 text-blue-300 border border-blue-500/30'
                                  : 'bg-slate-800 text-slate-400'
                                  }`}
                              >
                                {unreadDms} pendientes
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: CAMPAÑAS ADS */}
          {activeTab === 'campaigns' && (
            <div className="glass-panel rounded-3xl overflow-hidden">
              <div className="p-4 border-b border-slate-800 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-white">Gestión de Campañas en Tiempo Real</h3>
                <span className="text-xs text-slate-400">Pausa, activa o ajusta presupuestos directamente</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-950/60 text-slate-400 uppercase text-[10px]">
                    <tr>
                      <th className="px-4 py-3">Campaña / Cuenta</th>
                      <th className="px-4 py-3">Estado</th>
                      <th className="px-4 py-3">Presupuesto/día</th>
                      <th className="px-4 py-3">Gasto</th>
                      <th className="px-4 py-3">ROAS</th>
                      <th className="px-4 py-3">CPA</th>
                      <th className="px-4 py-3 text-right">Acción</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {filteredCampaigns.map((cmp) => (
                      <tr key={cmp.id} className="hover:bg-slate-800/30">
                        <td className="px-4 py-3.5">
                          <div className="font-medium text-white">{cmp.name}</div>
                          <div className="text-[11px] text-slate-400">{cmp.accountName}</div>
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${cmp.status === 'ACTIVE'
                              ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                              : 'bg-slate-700/50 text-slate-300 border border-slate-600'
                              }`}
                          >
                            {cmp.status === 'ACTIVE' ? 'Activa' : 'Pausada'}
                          </span>
                        </td>
                        <td className="px-4 py-3.5">
                          {editingBudgetId === cmp.id ? (
                            <div className="flex items-center gap-1">
                              <input
                                type="number"
                                value={budgetInput}
                                onChange={(e) => setBudgetInput(e.target.value)}
                                className="w-20 bg-slate-950 border border-blue-500 rounded px-2 py-1 text-xs text-white"
                              />
                              <button
                                onClick={() => handleSaveBudget(cmp.id)}
                                className="px-2 py-1 bg-blue-600 rounded text-white text-[10px] cursor-pointer"
                              >
                                OK
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => {
                                setEditingBudgetId(cmp.id);
                                setBudgetInput(String(cmp.dailyBudget));
                              }}
                              className="text-slate-200 hover:text-blue-400 underline decoration-dotted cursor-pointer"
                              title="Clic para editar presupuesto"
                            >
                              ${cmp.dailyBudget}/día
                            </button>
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-slate-200">${cmp.spend.toFixed(2)}</td>
                        <td className="px-4 py-3.5 font-semibold text-emerald-400">{cmp.roas}x</td>
                        <td className="px-4 py-3.5 text-slate-300">${cmp.cpa.toFixed(2)}</td>
                        <td className="px-4 py-3.5 text-right">
                          <button
                            onClick={() => handleToggleCampaign(cmp)}
                            className={`px-3 py-1.5 rounded-lg text-[11px] font-medium inline-flex items-center gap-1 transition cursor-pointer ${cmp.status === 'ACTIVE'
                              ? 'bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30'
                              : 'bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30'
                              }`}
                          >
                            {cmp.status === 'ACTIVE' ? (
                              <>
                                <Pause className="w-3 h-3" /> Pausar
                              </>
                            ) : (
                              <>
                                <Play className="w-3 h-3" /> Activar
                              </>
                            )}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 3: ORGÁNICO FB & IG */}
          {activeTab === 'organic' && (
            <div className="space-y-6">
              {/* Publicar nuevo post multi-canal */}
              <form
                onSubmit={handlePublishPost}
                className="glass-panel rounded-3xl p-5 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-white">
                      Publicador Simultáneo Multi-Cuenta y Multi-Canal
                    </h3>
                    <p className="text-[11px] text-slate-400">
                      Selecciona todos los canales y cuentas donde quieres publicar al mismo tiempo.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={selectAllTargets}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] text-blue-300 cursor-pointer"
                  >
                    Seleccionar todo ({(data?.pages?.length || 0) * 4})
                  </button>
                </div>

                {/* Selector de múltiples cuentas y plataformas */}
                <div className="space-y-2.5">
                  {(data?.pages || []).map((p) => (
                    <div
                      key={p.id}
                      className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 flex flex-wrap items-center justify-between gap-2"
                    >
                      <span className="text-xs font-medium text-white">{p.name}</span>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {['Facebook', 'Instagram', 'Threads', 'WhatsApp'].map((plat) => {
                          const active = selectedTargets.some(
                            (t) => t.pageId === p.id && t.platform === plat
                          );
                          return (
                            <button
                              key={plat}
                              type="button"
                              onClick={() => togglePublishTarget(p, plat)}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition cursor-pointer ${active
                                ? 'bg-blue-600 border-blue-500 text-white'
                                : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white'
                                }`}
                            >
                              {plat === 'WhatsApp' ? 'WhatsApp Difusión' : plat}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>

                <textarea
                  rows={2}
                  value={newPostText}
                  onChange={(e) => setNewPostText(e.target.value)}
                  placeholder="Escribe el copy de tu publicación para enviarlo a todas las redes seleccionadas..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                />
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2">
                  <div className="flex-1 flex items-center gap-2 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2">
                    <ImageIcon className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <input
                      type="url"
                      value={newPostImageUrl}
                      onChange={(e) => setNewPostImageUrl(e.target.value)}
                      placeholder="URL pública de imagen (opcional en FB/Threads/WA, obligatoria en IG)..."
                      className="w-full bg-transparent text-xs text-white placeholder-slate-500 focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={!newPostText.trim() || selectedTargets.length === 0}
                    className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium flex items-center justify-center gap-1.5 transition disabled:opacity-40 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" /> Publicar en {selectedTargets.length} destinos
                  </button>
                </div>
              </form>

              {/* Lista de publicaciones y comentarios */}
              <div className="space-y-4">
                {(data?.posts || []).map((post) => (
                  <div key={post.id} className="glass-panel rounded-3xl p-5 space-y-3">
                    <div className="flex items-center justify-between text-xs gap-2">
                      <span className="font-semibold text-white">
                        {post.pageName} · <span className="text-blue-400">{post.platform}</span>
                      </span>
                      <div className="flex items-center gap-3">
                        <span className="text-slate-400">
                          {post.likes} likes · {post.reach.toLocaleString('en-US')} alcance
                        </span>
                        <button
                          onClick={() => {
                            setEditingPostId(post.id);
                            setEditPostText(post.message);
                          }}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                          title="Editar publicación"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeletePost(post.id)}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-900/60 text-rose-300 cursor-pointer"
                          title="Eliminar publicación"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {editingPostId === post.id ? (
                      <div className="space-y-2">
                        <textarea
                          rows={2}
                          value={editPostText}
                          onChange={(e) => setEditPostText(e.target.value)}
                          className="w-full bg-slate-950 border border-blue-500 rounded-xl p-2.5 text-xs text-white"
                        />
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() => setEditingPostId(null)}
                            className="px-3 py-1 rounded-lg bg-slate-800 text-xs text-slate-300 cursor-pointer"
                          >
                            Cancelar
                          </button>
                          <button
                            onClick={() => handleSaveEditPost(post.id)}
                            className="px-3 py-1 rounded-lg bg-blue-600 text-xs text-white cursor-pointer"
                          >
                            Guardar cambios
                          </button>
                        </div>
                      </div>
                    ) : (
                      <p className="text-sm text-slate-200">{post.message}</p>
                    )}

                    {post.comments?.length > 0 && (
                      <div className="pt-3 border-t border-slate-800 space-y-2.5">
                        <div className="text-[11px] font-medium text-slate-400 flex items-center gap-1.5">
                          <MessageSquare className="w-3.5 h-3.5" /> Comentarios
                        </div>
                        {post.comments.map((c) => (
                          <div key={c.id} className="bg-slate-950/70 rounded-xl p-3 text-xs space-y-2">
                            <div>
                              <span className="font-semibold text-slate-200">{c.author}: </span>
                              <span className="text-slate-300">{c.text}</span>
                            </div>
                            {c.replied ? (
                              <div className="text-emerald-400 text-[11px]">
                                ↳ Respondido: "{c.replyText}"
                              </div>
                            ) : (
                              <div className="flex items-center gap-2">
                                <input
                                  type="text"
                                  value={replyDrafts[c.id] || ''}
                                  onChange={(e) =>
                                    setReplyDrafts((prev) => ({ ...prev, [c.id]: e.target.value }))
                                  }
                                  placeholder="Escribe una respuesta..."
                                  className="flex-1 bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white"
                                />
                                <button
                                  onClick={() => handleReplyComment(c.id)}
                                  className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-medium cursor-pointer"
                                >
                                  Responder
                                </button>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 4: MENSAJES / INBOX (MESSENGER & IG DM) */}
          {activeTab === 'inbox' && (
            <div className="glass-panel rounded-3xl overflow-hidden grid grid-cols-1 md:grid-cols-3 min-h-[480px]">
              {/* Lista de conversaciones */}
              <div className="border-b md:border-b-0 md:border-r border-slate-800 divide-y divide-slate-800/70">
                <div className="p-3.5 text-xs font-semibold text-slate-300 bg-slate-950/40">
                  Bandeja Unificada (Messenger & IG DM)
                </div>
                {(data?.conversations || []).length === 0 ? (
                  <div className="p-4 text-xs text-slate-500">No hay conversaciones disponibles.</div>
                ) : (
                  (data?.conversations || []).map((conv) => (
                    <button
                      key={conv.id}
                      onClick={() => setSelectedConvId(conv.id)}
                      className={`w-full p-3.5 text-left transition cursor-pointer ${selectedConvId === conv.id ? 'bg-blue-600/15' : 'hover:bg-slate-800/40'
                        }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-semibold text-white">{conv.participantName}</span>
                        {conv.unread && (
                          <span className="w-2 h-2 rounded-full bg-blue-500" title="Sin responder" />
                        )}
                      </div>
                      <div className="text-[10px] text-blue-400 mb-1">
                        {conv.pageName} · {conv.platform}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate">
                        {conv.messages[conv.messages.length - 1]?.text}
                      </div>
                    </button>
                  ))
                )}
              </div>

              {/* Hilo de mensajes */}
              <div className="md:col-span-2 flex flex-col justify-between">
                {(() => {
                  const activeConv = (data?.conversations || []).find((c) => c.id === selectedConvId);
                  if (!activeConv) {
                    return (
                      <div className="flex-1 flex items-center justify-center text-xs text-slate-500 p-6">
                        Selecciona una conversación para leer y responder mensajes.
                      </div>
                    );
                  }
                  return (
                    <>
                      <div className="p-4 border-b border-slate-800 flex items-center justify-between">
                        <div>
                          <div className="text-sm font-semibold text-white">{activeConv.participantName}</div>
                          <div className="text-[11px] text-slate-400">
                            {activeConv.pageName} · {activeConv.platform}
                          </div>
                        </div>
                      </div>

                      <div className="flex-1 p-4 space-y-3 overflow-y-auto max-h-80">
                        {activeConv.messages.map((m) => (
                          <div
                            key={m.id}
                            className={`flex flex-col ${m.sender === 'page' ? 'items-end' : 'items-start'}`}
                          >
                            <div
                              className={`max-w-[80%] px-3.5 py-2 rounded-2xl text-xs ${m.sender === 'page'
                                ? 'bg-blue-600 text-white rounded-br-sm'
                                : 'bg-slate-800 text-slate-200 rounded-bl-sm'
                                }`}
                            >
                              {m.text}
                            </div>
                          </div>
                        ))}
                      </div>

                      <form onSubmit={handleSendDm} className="p-3.5 border-t border-slate-800 flex items-center gap-2">
                        <input
                          type="text"
                          value={dmDraft}
                          onChange={(e) => setDmDraft(e.target.value)}
                          placeholder={`Responder a ${activeConv.participantName}...`}
                          className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
                        />
                        <button
                          type="submit"
                          disabled={!dmDraft.trim()}
                          className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
                        >
                          <Send className="w-3.5 h-3.5" /> Enviar
                        </button>
                      </form>
                    </>
                  );
                })()}
              </div>
            </div>
          )}
          {/* TAB 5: ESTUDIO CREATIVO IA */}
          {activeTab === 'studio' && (
            <ContentStudio
              pages={data?.pages || []}
              geminiConfigured={configStatus.geminiConfigured}
              onPublishDirect={async (pageId, copy) => {
                try {
                  await api.publishPost(pageId, copy, '', 'Facebook');
                  showToast('Publicación generada por IA enviada a Facebook');
                  await loadData();
                  setActiveTab('organic');
                } catch (err) {
                  showToast(err.message, 'error');
                }
              }}
              onLoadIntoComposer={(pageId, copy) => {
                setNewPostPageId(pageId);
                setNewPostText(copy);
                setActiveTab('organic');
                showToast('Copy cargado en el publicador; agrega una imagen o ajusta detalles.');
              }}
            />
          )}
        </div>

        {/* Copiloto Gemini lateral */}
        <GeminiCopilot
          geminiConfigured={configStatus.geminiConfigured}
          onExecuteAction={handleExecuteGeminiAction}
        />
      </main>
    </div>
  );
}

function KpiCard({ icon, label, value, sub }) {
  return (
    <div className="glass-panel rounded-2xl p-4 space-y-1.5">
      <div className="flex items-center justify-between">
        <span className="text-[11px] text-slate-400 font-medium">{label}</span>
        {icon}
      </div>
      <div className="font-metric text-xl font-bold text-white tracking-tight">{value}</div>
      <div className="text-[11px] text-slate-400">{sub}</div>
    </div>
  );
}

function DonutCard({ title, subtitle, data = [], colors = [], prefix = '' }) {
  const sorted = [...data].sort((a, b) => b.value - a.value).slice(0, 5);
  const total = sorted.reduce((sum, item) => sum + item.value, 0);

  return (
    <div className="glass-panel rounded-3xl p-5 flex flex-col">
      <div className="mb-2">
        <h3 className="font-display text-sm font-semibold text-white">{title}</h3>
        <p className="text-[11px] text-slate-400">{subtitle}</p>
      </div>
      <div className="h-44 w-full">
        {sorted.length === 0 ? (
          <div className="h-full flex items-center justify-center text-xs text-slate-500">
            Sin datos disponibles
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={sorted}
                cx="50%"
                cy="50%"
                startAngle={90}
                endAngle={-270}
                innerRadius={44}
                outerRadius={68}
                paddingAngle={3}
                dataKey="value"
                stroke="rgba(255,255,255,0.08)"
              >
                {sorted.map((_, idx) => (
                  <Cell key={idx} fill={colors[idx % colors.length]} />
                ))}
              </Pie>
              <Tooltip
                formatter={(val) => {
                  const pct = total > 0 ? ((Number(val) / total) * 100).toFixed(1) : '0.0';
                  return `${prefix}${Number(val).toLocaleString('en-US')} (${pct}%)`;
                }}
                contentStyle={{
                  backgroundColor: 'rgba(11, 15, 26, 0.94)',
                  borderColor: 'rgba(255, 255, 255, 0.14)',
                  borderRadius: '14px',
                  fontSize: '12px',
                  color: '#fff',
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Leyenda accesible con porcentajes exactos */}
      {sorted.length > 0 && (
        <div className="mt-2 space-y-1.5 border-t border-white/[0.06] pt-3">
          {sorted.map((item, idx) => {
            const pct = total > 0 ? ((item.value / total) * 100).toFixed(1) : '0.0';
            return (
              <div key={item.name} className="flex items-center justify-between text-[11px] gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: colors[idx % colors.length] }}
                  />
                  <span className="text-slate-300 truncate">{item.name}</span>
                </div>
                <span className="font-metric text-slate-200 shrink-0">{pct}%</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
