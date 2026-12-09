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
  PanelLeftClose,
  PanelLeftOpen,
  Activity,
  Download,
  Printer,
  Zap,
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
import PulSayMascot from './PulSayMascot';
import ContentStudio from './ContentStudio';
import BrandLogo from './BrandLogo';
import AdsGranularPanel from './AdsGranularPanel';
import AutomationPanel from './AutomationPanel';
import LeadsCrmPanel from './LeadsCrmPanel';
import CalendarPanel from './CalendarPanel';

export default function Dashboard({ user, configStatus, themeMode, onThemeChange, onLogout }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedAccount, setSelectedAccount] = useState('all');
  const [activeTab, setActiveTab] = useState('overview');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);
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
  const [networkFilter, setNetworkFilter] = useState('all');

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
      } else if (action.type === 'duplicate_ad') {
        await api.duplicateAd(action.params.adId);
      } else if (action.type === 'update_lead_status') {
        await api.updateLeadStatus(action.params.leadId, action.params.status);
      } else if (action.type === 'create_rule') {
        await api.createRule(action.params);
      } else if (action.type === 'schedule_post') {
        await api.schedulePost({
          pageId: action.params.pageId,
          platforms: action.params.platforms || ['Facebook'],
          message: action.params.message,
          scheduledFor: action.params.scheduledFor,
        });
      }
      showToast(`Acción ejecutada: ${action.label}`);
      await loadData();
    } catch (err) {
      showToast(err.message, 'error');
      throw err;
    }
  };

  const META_IG_COLORS = ['#1877F2', '#DD2A7B', '#8134AF', '#F58529', '#10B981'];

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

  const handleExportCsv = () => {
    if (!data?.campaigns?.length) return;
    const headers = ['Cuenta', 'Campaña', 'Estado', 'Presupuesto Diario', 'Gasto', 'Ingresos', 'ROAS', 'CPA', 'CTR'];
    const rows = filteredCampaigns.map((c) => [
      `"${c.accountName}"`,
      `"${c.name}"`,
      c.status,
      c.dailyBudget,
      c.spend,
      c.revenue,
      c.roas,
      c.cpa,
      c.ctr,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pulsay-reporte-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Reporte CSV descargado');
  };

  const handlePrintPdf = () => {
    window.print();
  };

  const unreadCount = (data?.conversations || []).filter((c) => c.unread).length;

  const navItems = [
    { id: 'overview', label: 'Resumen', icon: BarChart3 },
    { id: 'campaigns', label: 'Campañas y Ads', icon: Layers, badge: filteredCampaigns.length },
    { id: 'organic', label: 'Publicaciones', icon: Globe, badge: data?.posts?.length || 0 },
    { id: 'inbox', label: 'Mensajes y leads', icon: Inbox, badge: unreadCount, highlight: unreadCount > 0 },
    { id: 'automation', label: 'Automatización', icon: Zap, badge: (data?.rules || []).filter((r) => r.active).length },
    { id: 'studio', label: 'Estudio', icon: Wand2 },
  ];

  const activeNavTitle = navItems.find((n) => n.id === activeTab)?.label || 'Resumen';

  return (
    <div className="min-h-[100dvh] bg-daylight-mesh text-slate-900 flex pb-16 md:pb-0">
      {/* Toast */}
      {toast && (
        <div
          className={`fixed bottom-20 md:bottom-5 right-5 z-50 px-4 py-2.5 rounded-lg shadow-lg border flex items-center gap-2 text-xs font-medium ${toast.type === 'error'
            ? 'bg-rose-600 border-rose-500 text-white'
            : 'bg-zinc-900 border-zinc-800 text-white'
            }`}
        >
          {toast.type === 'error' ? <AlertCircle className="w-4 h-4 shrink-0" /> : <CheckCircle2 className="w-4 h-4 shrink-0" />}
          {toast.message}
        </div>
      )}

      {/* Sidebar Workspace Fijo (Desktop) */}
      <aside className="hidden md:flex flex-col w-56 sticky top-0 h-[100dvh] bg-white border-r border-slate-200 shrink-0">
        <div className="h-14 px-4 flex items-center justify-between border-b border-slate-200">
          <div className="flex items-center gap-2.5">
            <BrandLogo size={28} />
            <span className="font-display text-sm font-bold text-slate-900">PulSay</span>
          </div>
          <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
            {user.mode === 'meta' ? 'Live' : 'Demo'}
          </span>
        </div>

        <nav className="flex-1 p-2.5 space-y-0.5" aria-label="Navegación principal">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full px-3 py-2 rounded-lg text-xs font-medium flex items-center justify-between btn-tactile cursor-pointer ${
                  isActive
                    ? 'bg-[#0866FF]/10 text-[#0866FF] font-semibold'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge !== undefined && (
                  <span
                    className={`text-[10px] font-metric px-1.5 py-0.5 rounded ${
                      isActive
                        ? 'bg-[#0866FF]/15 text-[#0866FF]'
                        : item.highlight
                          ? 'bg-rose-500/15 text-rose-600'
                          : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-200 space-y-2">
          <div className="flex items-center gap-2.5 px-2 py-1.5">
            {user.avatar ? (
              <img src={user.avatar} alt={user.name} className="w-7 h-7 rounded-md bg-slate-100 shrink-0" />
            ) : (
              <div className="w-7 h-7 rounded-md bg-[#0866FF]/10 flex items-center justify-center text-[11px] font-bold text-[#0866FF] shrink-0">
                {user.name?.slice(0, 2).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <div className="text-xs font-medium text-slate-900 truncate">{user.name}</div>
              <div className="text-[10px] text-slate-500 truncate">{user.role}</div>
            </div>
          </div>

          <button
            onClick={onLogout}
            className="w-full py-1.5 px-2.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-xs text-slate-600 flex items-center justify-center gap-1.5 btn-tactile cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Cambiar usuario
          </button>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar minimalista */}
        <header className="sticky top-0 z-20 h-14 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="md:hidden">
              <BrandLogo size={28} />
            </div>
            <span className="text-xs text-slate-500 hidden sm:inline">PulSay</span>
            <span className="text-xs text-slate-400 hidden sm:inline">/</span>
            <h1 className="font-display text-sm font-semibold text-slate-900 truncate">
              {activeNavTitle}
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <select
              aria-label="Filtrar por cuenta publicitaria"
              value={selectedAccount}
              onChange={(e) => setSelectedAccount(e.target.value)}
              className="bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-[#0866FF] max-w-[155px] sm:max-w-none"
            >
              <option value="all">Todas las cuentas ({data?.adAccounts?.length || 0})</option>
              {(data?.adAccounts || []).map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.name}
                </option>
              ))}
            </select>

            <select
              aria-label="Seleccionar tema"
              value={themeMode}
              onChange={(e) => onThemeChange(e.target.value)}
              className="bg-white border border-slate-200 rounded-lg px-2 py-1.5 text-xs text-slate-700 cursor-pointer"
            >
              <option value="light">Claro</option>
              <option value="dark">Oscuro</option>
              <option value="system">Auto</option>
            </select>

            <button
              onClick={loadData}
              disabled={loading}
              aria-label="Actualizar métricas"
              className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600 btn-tactile cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>

            <button
              onClick={handleExportCsv}
              title="Exportar CSV"
              className="hidden sm:inline-flex p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600 btn-tactile cursor-pointer"
              aria-label="Exportar reporte CSV"
            >
              <Download className="w-4 h-4" />
            </button>

            <button
              onClick={handlePrintPdf}
              title="Imprimir / Guardar PDF"
              className="hidden sm:inline-flex p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600 btn-tactile cursor-pointer"
              aria-label="Imprimir o guardar PDF"
            >
              <Printer className="w-4 h-4" />
            </button>

            <button
              onClick={() => setAssistantOpen((v) => !v)}
              aria-expanded={assistantOpen}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 btn-tactile cursor-pointer ${
                assistantOpen
                  ? 'bg-[#0866FF] text-white'
                  : 'border border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Activity className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Asistente</span>
            </button>

            <button
              onClick={onLogout}
              aria-label="Cambiar usuario"
              className="md:hidden p-1.5 rounded-lg border border-slate-200 text-slate-600 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        <main className="max-w-[1360px] w-full mx-auto px-4 sm:px-6 py-6 flex flex-col lg:flex-row gap-6">
          <div className="flex-1 min-w-0 space-y-6">
            {/* Skeleton Loader inicial */}
            {loading && !data ? (
              <div className="space-y-6 animate-pulse">
                <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-3.5">
                  {[...Array(5)].map((_, i) => (
                    <div key={i} className="glass-panel rounded-2xl h-24" />
                  ))}
                </div>
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                  <div className="glass-panel rounded-xl h-72" />
                  <div className="glass-panel rounded-xl h-72" />
                </div>
              </div>
            ) : (
              <>
                {user.mode === 'meta' && (data?.pages?.length || 0) === 0 && (
                  <div className="glass-panel rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 border-l-4 border-l-[#0866FF]">
                    <div className="text-xs text-slate-700">
                      <strong className="text-slate-900">No se detectaron Páginas de Facebook ni cuentas de Instagram en este token.</strong>{' '}
                      En el cuadro de inicio de sesión de Meta, marca las Páginas donde tienes control total para ver tus posts, visualizaciones y DMs.
                    </div>
                    <button
                      type="button"
                      onClick={() => api.startMetaOAuth(true)}
                      className="px-3.5 py-2 rounded-lg bg-[#0866FF] hover:bg-[#0758DE] text-white text-xs font-medium btn-tactile cursor-pointer shrink-0"
                    >
                      Seleccionar páginas y cuentas en Meta
                    </button>
                  </div>
                )}

                {/* Asymmetric Bento KPI Strip */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                  {/* Hero ROAS & Revenue Card */}
                  <div className="lg:col-span-5 glass-panel rounded-xl p-5 flex flex-col justify-between">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-slate-600">Rendimiento Global (30 días)</span>
                      <TrendingUp className="w-4 h-4 text-[#F58529]" />
                    </div>
                    <div className="my-3 flex items-baseline gap-3">
                      <span className="font-metric text-4xl font-bold text-slate-900 tracking-tight">
                        {kpis.roas.toFixed(2)}x
                      </span>
                      <span className="text-xs text-emerald-400 font-medium">ROAS consolidado</span>
                    </div>
                    <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-900/[0.08] text-xs">
                      <div>
                        <div className="text-[11px] text-slate-500">Ingresos</div>
                        <div className="font-metric font-semibold text-slate-900">
                          ${kpis.revenue.toLocaleString('en-US', { maximumFractionDigits: 0 })}
                        </div>
                      </div>
                      <div>
                        <div className="text-[11px] text-slate-500">Gasto Ads</div>
                        <div className="font-metric font-semibold text-slate-800">
                          ${kpis.spend.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 2x2 Compact Bento Grid */}
                  <div className="lg:col-span-7 grid grid-cols-2 gap-3.5">
                    <KpiCard
                      icon={<MousePointerClick className="w-4 h-4 text-[#1877F2]" />}
                      label="CPA / CTR"
                      value={`$${kpis.cpa.toFixed(2)}`}
                      sub={`CTR promedio: ${kpis.ctr.toFixed(2)}%`}
                    />
                    <KpiCard
                      icon={<Users className="w-4 h-4 text-[#DD2A7B]" />}
                      label="Seguidores Totales"
                      value={kpis.followers.toLocaleString('en-US')}
                      sub={`${data?.pages?.length || 0} marcas conectadas`}
                    />
                    <KpiCard
                      icon={<Globe className="w-4 h-4 text-[#8134AF]" />}
                      label="Alcance Orgánico"
                      value={kpis.organicReach.toLocaleString('en-US')}
                      sub="Últimos 30 días"
                    />
                    <KpiCard
                      icon={<Inbox className="w-4 h-4 text-[#F58529]" />}
                      label="DMs y Leads Activos"
                      value={`${unreadCount} / ${(data?.leads || []).length}`}
                      sub="Sin leer / total CRM"
                    />
                  </div>
                </div>

                {/* TAB 1: OVERVIEW */}
                {activeTab === 'overview' && (
                  <div className="space-y-6">
                    <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                      <div className="glass-panel rounded-xl p-5">
                        <h3 className="font-display text-sm font-semibold text-slate-900 mb-4">Gasto vs Ingresos (Últimos 7 días)</h3>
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
                              <CartesianGrid strokeDasharray="3 3" stroke="rgba(15,23,42,0.08)" />
                              <XAxis dataKey="date" stroke="#64748b" fontSize={11} />
                              <YAxis stroke="#64748b" fontSize={11} />
                              <Tooltip
                                contentStyle={{
                                  backgroundColor: 'rgba(255,255,255,0.96)',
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

                      <div className="glass-panel rounded-xl p-5">
                        <h3 className="font-display text-sm font-semibold text-slate-900 mb-4">ROAS por Cuenta Publicitaria</h3>
                        <div className="h-64">
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={filteredAccounts}>
                              <CartesianGrid strokeDasharray="3 3" stroke="rgba(15,23,42,0.08)" />
                              <XAxis dataKey="name" stroke="#64748b" fontSize={11} />
                              <YAxis stroke="#64748b" fontSize={11} />
                              <Tooltip
                                contentStyle={{
                                  backgroundColor: 'rgba(255,255,255,0.96)',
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
                    <div className="glass-panel rounded-xl overflow-hidden">
                      <div className="p-4 border-b border-slate-200 flex items-center justify-between">
                        <h3 className="text-sm font-semibold text-slate-900">
                          Análisis Cruzado de Cuentas (Ads + Orgánico + Mensajería)
                        </h3>
                        <span className="text-[11px] text-slate-500">
                          Comparativa unificada de rendimiento por marca/portafolio
                        </span>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-white/[0.04] text-slate-500 uppercase text-[10px]">
                            <tr>
                              <th className="px-4 py-3">Página / Marca</th>
                              <th className="px-4 py-3">Canales Conectados</th>
                              <th className="px-4 py-3">Seguidores</th>
                              <th className="px-4 py-3">Alcance 30d</th>
                              <th className="px-4 py-3">Engagement</th>
                              <th className="px-4 py-3">DMs Sin Leer</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200/70">
                            {(data?.pages || []).map((pg) => {
                              const unreadDms = (data?.conversations || []).filter(
                                (c) => c.pageId === pg.id && c.unread
                              ).length;
                              return (
                                <tr key={pg.id} className="hover:bg-slate-100/30">
                                  <td className="px-4 py-3 font-medium text-slate-900">{pg.name}</td>
                                  <td className="px-4 py-3 text-blue-400">{pg.platform}</td>
                                  <td className="px-4 py-3 text-slate-800">{pg.followers.toLocaleString('en-US')}</td>
                                  <td className="px-4 py-3 text-slate-800">{pg.reach30d.toLocaleString('en-US')}</td>
                                  <td className="px-4 py-3 text-emerald-400 font-semibold">{pg.engagementRate}%</td>
                                  <td className="px-4 py-3">
                                    <span
                                      className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${unreadDms > 0
                                        ? 'bg-blue-500/15 text-blue-300 border border-blue-500/30'
                                        : 'bg-slate-100 text-slate-500'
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
                  <div className="space-y-6">
                    <div className="glass-panel rounded-xl overflow-hidden">
                      <div className="p-4 border-b border-slate-200 flex items-center justify-between">
                        <h3 className="text-sm font-semibold text-slate-900">Gestión de Campañas en Tiempo Real</h3>
                        <span className="text-xs text-slate-500">Pausa, activa o ajusta presupuestos directamente</span>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-white/[0.04] text-slate-500 uppercase text-[10px]">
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
                          <tbody className="divide-y divide-slate-200/70">
                            {filteredCampaigns.map((cmp) => (
                              <tr key={cmp.id} className="hover:bg-slate-100/30">
                                <td className="px-4 py-3.5">
                                  <div className="font-medium text-slate-900">{cmp.name}</div>
                                  <div className="text-[11px] text-slate-500">{cmp.accountName}</div>
                                </td>
                                <td className="px-4 py-3.5">
                                  <span
                                    className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${cmp.status === 'ACTIVE'
                                      ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                                      : 'bg-slate-700/50 text-slate-600 border border-slate-600'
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
                                        className="w-20 bg-white border border-blue-500 rounded px-2 py-1 text-xs text-slate-900"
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
                                      className="text-slate-800 hover:text-blue-400 underline decoration-dotted cursor-pointer"
                                      title="Clic para editar presupuesto"
                                    >
                                      ${cmp.dailyBudget}/día
                                    </button>
                                  )}
                                </td>
                                <td className="px-4 py-3.5 text-slate-800">${cmp.spend.toFixed(2)}</td>
                                <td className="px-4 py-3.5 font-semibold text-emerald-400">{cmp.roas}x</td>
                                <td className="px-4 py-3.5 text-slate-600">${cmp.cpa.toFixed(2)}</td>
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

                    <AdsGranularPanel data={data} onRefresh={loadData} showToast={showToast} />
                  </div>
                )}

                {/* TAB 3: ORGÁNICO FB & IG */}
                {activeTab === 'organic' && (
                  <div className="space-y-6">
                    {/* Publicar nuevo post multi-canal */}
                    <form
                      onSubmit={handlePublishPost}
                      className="glass-panel rounded-xl p-5 space-y-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h3 className="text-sm font-semibold text-slate-900">
                            Publicador Simultáneo Multi-Cuenta y Multi-Canal
                          </h3>
                          <p className="text-[11px] text-slate-500">
                            Selecciona todos los canales y cuentas donde quieres publicar al mismo tiempo.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={selectAllTargets}
                          className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-[11px] text-blue-300 cursor-pointer"
                        >
                          Seleccionar todo ({(data?.pages?.length || 0) * 4})
                        </button>
                      </div>

                      {/* Selector de múltiples cuentas y plataformas */}
                      <div className="space-y-2.5">
                        {(data?.pages || []).map((p) => (
                          <div
                            key={p.id}
                            className="p-3 rounded-xl bg-white/75 border border-slate-200 flex flex-wrap items-center justify-between gap-2"
                          >
                            <span className="text-xs font-medium text-slate-900">{p.name}</span>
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
                                      : 'bg-white border-slate-200 text-slate-500 hover:text-white'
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
                        className="w-full bg-white border border-slate-200 rounded-xl p-3 text-xs text-slate-900 placeholder-slate-500 focus:outline-none focus:border-blue-500"
                      />
                      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2">
                        <div className="flex-1 flex items-center gap-2 bg-white border border-slate-200 rounded-xl px-3 py-2">
                          <ImageIcon className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                          <input
                            type="url"
                            value={newPostImageUrl}
                            onChange={(e) => setNewPostImageUrl(e.target.value)}
                            placeholder="URL pública de imagen (opcional en FB/Threads/WA, obligatoria en IG)..."
                            className="w-full bg-transparent text-xs text-slate-900 placeholder-slate-500 focus:outline-none"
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

                    <CalendarPanel
                      pages={data?.pages || []}
                      scheduledPosts={data?.scheduledPosts || []}
                      onRefresh={loadData}
                      showToast={showToast}
                    />

                    {/* Visualizador por Red (FB, IG, Threads, WhatsApp) */}
                    <div className="glass-panel rounded-xl p-4 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h3 className="text-sm font-semibold text-slate-900">Visualizador por Red Social</h3>
                          <p className="text-[11px] text-slate-500">
                            Explora publicaciones, visualizaciones, comentarios y canales conectados por cada red de Meta.
                          </p>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {[
                            { id: 'all', label: `Todas (${data?.posts?.length || 0})` },
                            { id: 'Facebook', label: `Facebook (${(data?.posts || []).filter((p) => p.platform.includes('Facebook')).length})` },
                            { id: 'Instagram', label: `Instagram (${(data?.posts || []).filter((p) => p.platform.includes('Instagram')).length})` },
                            { id: 'Threads', label: `Threads (${(data?.posts || []).filter((p) => p.platform.includes('Threads')).length})` },
                            { id: 'WhatsApp', label: `WhatsApp (${(data?.whatsappAccounts?.length || 0) + (data?.posts || []).filter((p) => p.platform.includes('WhatsApp')).length})` },
                          ].map((tab) => (
                            <button
                              key={tab.id}
                              type="button"
                              onClick={() => setNetworkFilter(tab.id)}
                              className={`px-3 py-1.5 rounded-lg text-xs font-medium btn-tactile cursor-pointer ${
                                networkFilter === tab.id
                                  ? 'bg-[#0866FF] text-white'
                                  : 'glass-subtle text-slate-600 hover:text-slate-900'
                              }`}
                            >
                              {tab.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {(networkFilter === 'WhatsApp' || networkFilter === 'all') && (data?.whatsappAccounts || []).length > 0 && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-200">
                          {(data?.whatsappAccounts || []).map((wa) => (
                            <div key={wa.id} className="glass-subtle rounded-lg p-3 text-xs space-y-1">
                              <div className="font-semibold text-slate-900">WhatsApp Business: {wa.name}</div>
                              <div className="text-[11px] text-slate-500">{wa.businessName}</div>
                              {(wa.phones || []).map((ph, idx) => (
                                <div key={idx} className="font-metric text-[11px] text-emerald-600">
                                  {ph.display_phone_number} · {ph.verified_name} ({ph.quality_rating || 'GREEN'})
                                </div>
                              ))}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Lista de publicaciones y comentarios */}
                    <div className="space-y-4">
                      {(data?.posts || [])
                        .filter((p) => networkFilter === 'all' || p.platform.toLowerCase().includes(networkFilter.toLowerCase()))
                        .map((post) => (
                        <div key={post.id} className="glass-panel rounded-xl p-5 space-y-3">
                          <div className="flex items-center justify-between text-xs gap-2">
                            <span className="font-semibold text-slate-900">
                              {post.pageName} · <span className="text-[#0866FF]">{post.platform}</span>
                            </span>
                            <div className="flex items-center gap-3">
                              <span className="text-slate-500 font-metric">
                                {post.likes} likes · {post.commentsCount} com · {post.reach.toLocaleString('en-US')} alc
                              </span>
                              {post.permalink && (
                                <a
                                  href={post.permalink}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="text-[11px] text-[#0866FF] hover:underline"
                                >
                                  Ver original
                                </a>
                              )}
                              <button
                                onClick={() => {
                                  setEditingPostId(post.id);
                                  setEditPostText(post.message);
                                }}
                                className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer"
                                title="Editar publicación"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => handleDeletePost(post.id)}
                                className="p-1.5 rounded-lg bg-slate-100 hover:bg-rose-900/60 text-rose-300 cursor-pointer"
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
                                className="w-full bg-white border border-blue-500 rounded-xl p-2.5 text-xs text-slate-900"
                              />
                              <div className="flex justify-end gap-2">
                                <button
                                  onClick={() => setEditingPostId(null)}
                                  className="px-3 py-1 rounded-lg bg-slate-100 text-xs text-slate-600 cursor-pointer"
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
                            <div className="space-y-2.5">
                              {post.imageUrl && (
                                <img
                                  src={post.imageUrl}
                                  alt="Vista previa de publicación"
                                  className="max-h-64 rounded-lg border border-slate-200 object-cover"
                                />
                              )}
                              <p className="text-sm text-slate-800">{post.message}</p>
                            </div>
                          )}

                          {post.comments?.length > 0 && (
                            <div className="pt-3 border-t border-slate-200 space-y-2.5">
                              <div className="text-[11px] font-medium text-slate-500 flex items-center gap-1.5">
                                <MessageSquare className="w-3.5 h-3.5" /> Comentarios
                              </div>
                              {post.comments.map((c) => (
                                <div key={c.id} className="bg-white/75 rounded-xl p-3 text-xs space-y-2">
                                  <div>
                                    <span className="font-semibold text-slate-800">{c.author}: </span>
                                    <span className="text-slate-600">{c.text}</span>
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
                                        className="flex-1 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-900"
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
                  <div className="space-y-6">
                    <div className="glass-panel rounded-xl overflow-hidden grid grid-cols-1 md:grid-cols-3 min-h-[480px]">
                      {/* Lista de conversaciones */}
                      <div className="border-b md:border-b-0 md:border-r border-slate-200 divide-y divide-slate-200/70">
                        <div className="p-3.5 text-xs font-semibold text-slate-600 bg-white/[0.03]">
                          Bandeja Unificada (Messenger & IG DM)
                        </div>
                        {(data?.conversations || []).length === 0 ? (
                          <div className="p-4 text-xs text-slate-500">No hay conversaciones disponibles.</div>
                        ) : (
                          (data?.conversations || []).map((conv) => (
                            <button
                              key={conv.id}
                              onClick={() => setSelectedConvId(conv.id)}
                              className={`w-full p-3.5 text-left transition cursor-pointer ${selectedConvId === conv.id ? 'bg-blue-600/15' : 'hover:bg-slate-100/40'
                                }`}
                            >
                              <div className="flex items-center justify-between mb-1">
                                <span className="text-xs font-semibold text-slate-900">{conv.participantName}</span>
                                {conv.unread && (
                                  <span className="w-2 h-2 rounded-full bg-blue-500" title="Sin responder" />
                                )}
                              </div>
                              <div className="text-[10px] text-blue-400 mb-1">
                                {conv.pageName} · {conv.platform}
                              </div>
                              <div className="text-[11px] text-slate-500 truncate">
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
                              <div className="p-4 border-b border-slate-200 flex items-center justify-between">
                                <div>
                                  <div className="text-sm font-semibold text-slate-900">{activeConv.participantName}</div>
                                  <div className="text-[11px] text-slate-500">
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
                                        : 'bg-slate-100 text-slate-800 rounded-bl-sm'
                                        }`}
                                    >
                                      {m.text}
                                    </div>
                                  </div>
                                ))}
                              </div>

                              {/* Respuestas rápidas */}
                              {(data?.quickReplies || []).length > 0 && (
                                <div className="px-3.5 pt-2.5 flex flex-wrap gap-1.5 border-t border-slate-900/[0.06]">
                                  {(data?.quickReplies || []).map((qr, i) => (
                                    <button
                                      key={i}
                                      type="button"
                                      onClick={() => setDmDraft(qr)}
                                      className="text-[11px] px-2.5 py-1 rounded-lg glass-subtle hover:bg-white/10 text-slate-600 truncate max-w-[260px] btn-tactile cursor-pointer"
                                    >
                                      {qr}
                                    </button>
                                  ))}
                                </div>
                              )}

                              <form onSubmit={handleSendDm} className="p-3.5 border-t border-slate-900/[0.08] flex items-center gap-2">
                                <input
                                  type="text"
                                  value={dmDraft}
                                  onChange={(e) => setDmDraft(e.target.value)}
                                  placeholder={`Responder a ${activeConv.participantName}...`}
                                  className="flex-1 bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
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

                    <LeadsCrmPanel
                      leads={data?.leads || []}
                      onRefresh={loadData}
                      showToast={showToast}
                    />
                  </div>
                )}

                {/* TAB 5: AUTOMATIZACIÓN */}
                {activeTab === 'automation' && (
                  <AutomationPanel data={data} onRefresh={loadData} showToast={showToast} />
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
              </>
            )}
          </div>

        </main>
      </div>

      {/* Asistente flotante animado estilo Office (globo personalizable) */}
      <PulSayMascot
        user={user}
        metaData={data}
        geminiConfigured={configStatus.geminiConfigured}
        open={assistantOpen}
        onToggleOpen={() => setAssistantOpen((v) => !v)}
        onExecuteAction={handleExecuteGeminiAction}
      />

      {/* Navegación móvil inferior (<=5 items) */}
      <nav
        aria-label="Navegación móvil"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/90 backdrop-blur-2xl border-t border-slate-900/[0.08] px-2 py-1.5 flex items-center justify-around"
      >
        {navItems.slice(0, 5).map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`min-w-[56px] min-h-[44px] px-2 py-1 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium btn-tactile cursor-pointer ${isActive ? 'text-[#60A5FA]' : 'text-slate-500'
                }`}
            >
              <Icon className="w-4 h-4" />
              <span className="truncate max-w-[64px]">{item.label.split(' ')[0]}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}

function KpiCard({ icon, label, value, sub }) {
  return (
    <div className="glass-panel rounded-2xl p-4 space-y-1.5">
      <div className="flex items-center justify-between">
        <span className="text-[11px] text-slate-500 font-medium">{label}</span>
        {icon}
      </div>
      <div className="font-metric text-xl font-bold text-slate-900 tracking-tight">{value}</div>
      <div className="text-[11px] text-slate-500">{sub}</div>
    </div>
  );
}

function DonutCard({ title, subtitle, data = [], colors = [], prefix = '' }) {
  const sorted = [...data].sort((a, b) => b.value - a.value).slice(0, 5);
  const total = sorted.reduce((sum, item) => sum + item.value, 0);

  return (
    <div className="glass-panel rounded-xl p-5 flex flex-col">
      <div className="mb-2">
        <h3 className="font-display text-sm font-semibold text-slate-900">{title}</h3>
        <p className="text-[11px] text-slate-500">{subtitle}</p>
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
                  backgroundColor: 'rgba(255,255,255,0.96)',
                  borderColor: 'rgba(255, 255, 255, 0.14)',
                  borderRadius: '14px',
                  fontSize: '12px',
                  color: '#0f172a',
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Leyenda accesible con porcentajes exactos */}
      {sorted.length > 0 && (
        <div className="mt-2 space-y-1.5 border-t border-slate-900/[0.06] pt-3">
          {sorted.map((item, idx) => {
            const pct = total > 0 ? ((item.value / total) * 100).toFixed(1) : '0.0';
            return (
              <div key={item.name} className="flex items-center justify-between text-[11px] gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: colors[idx % colors.length] }}
                  />
                  <span className="text-slate-600 truncate">{item.name}</span>
                </div>
                <span className="font-metric text-slate-800 shrink-0">{pct}%</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
