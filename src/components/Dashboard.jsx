import React, { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import {
  LogOut,
  RefreshCw,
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
  Activity,
  Download,
  Printer,
  Zap,
  Building2,
  Repeat2,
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
import BrandLogo from './BrandLogo';
import ActivePermissionsField from './ActivePermissionsField';
import ThemeNotch from './ThemeNotch';
import ArtStyleDropdown from './ArtStyleDropdown';
import NetworkAccountSidebar from './NetworkAccountSidebar';
import NetworkNotifiersBar from './NetworkNotifiersBar';

const PulSayMascot = lazy(() => import('./PulSayMascot'));
const ContentStudio = lazy(() => import('./ContentStudio'));
const AdsGranularPanel = lazy(() => import('./AdsGranularPanel'));
const AutomationPanel = lazy(() => import('./AutomationPanel'));
const LeadsCrmPanel = lazy(() => import('./LeadsCrmPanel'));
const CalendarPanel = lazy(() => import('./CalendarPanel'));
const BusinessSuiteHub = lazy(() => import('./BusinessSuiteHub'));
const ExecutivePresentation = lazy(() => import('./ExecutivePresentation'));
const MetaSetupGuide = lazy(() => import('./MetaSetupGuide'));

const PanelFallback = () => <div className="glass-panel rounded-2xl h-48 animate-pulse" />;

export default function Dashboard({ user, configStatus, themeMode, onThemeChange, artStyle, onArtStyleChange, onUserUpdated, onLogout }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedAccount, setSelectedAccount] = useState('all');
  const [activeTab, setActiveTab] = useState('overview');
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [networkSidebarOpen, setNetworkSidebarOpen] = useState(false);
  const [sidebarNetwork, setSidebarNetwork] = useState('facebook');
  const [webhookEvents, setWebhookEvents] = useState([]);
  const [toast, setToast] = useState(null);

  // Estados para acciones inline
  const [editingBudgetId, setEditingBudgetId] = useState(null);
  const [budgetInput, setBudgetInput] = useState('');
  const [selectedTargets, setSelectedTargets] = useState([]);
  const [submittingPost, setSubmittingPost] = useState(false);
  const [submittingDm, setSubmittingDm] = useState(false);
  const [newPostImageUrl, setNewPostImageUrl] = useState('');
  const [postMediaType, setPostMediaType] = useState('post');
  const [carouselUrlsInput, setCarouselUrlsInput] = useState('');
  const [whatsappPhoneId, setWhatsappPhoneId] = useState('');
  const [whatsappTo, setWhatsappTo] = useState('');
  const [whatsappTemplate, setWhatsappTemplate] = useState('');
  const [whatsappTemplateLang, setWhatsappTemplateLang] = useState('es');
  const [whatsappTemplateParams, setWhatsappTemplateParams] = useState('');
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [newPostText, setNewPostText] = useState('');
  const [editingPostId, setEditingPostId] = useState(null);
  const [editPostText, setEditPostText] = useState('');
  const [replyDrafts, setReplyDrafts] = useState({});
  const [selectedConvId, setSelectedConvId] = useState(null);
  const [dmDraft, setDmDraft] = useState('');
  const [networkFilter, setNetworkFilter] = useState('all');
  const [editingProfile, setEditingProfile] = useState(false);
  const [profileDraft, setProfileDraft] = useState({
    name: user.name || '',
    email: user.email || '',
    phone: user.phone || '',
    company: user.company || '',
  });

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    try {
      const res = await api.updateProfile(profileDraft);
      if (res?.user && onUserUpdated) {
        onUserUpdated(res.user);
      }
      setEditingProfile(false);
      showToast('Datos de contacto actualizados');
      await loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const [res, events] = await Promise.all([api.getOverview(), api.getWebhookEvents()]);
      setData(res);
      setWebhookEvents(events || []);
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

  const togglePublishTarget = (page, platform, defaultPhoneId = '') => {
    setSelectedTargets((prev) => {
      const exists = prev.some((t) => t.pageId === page.id && t.platform === platform);
      if (exists) {
        return prev.filter((t) => !(t.pageId === page.id && t.platform === platform));
      }
      if (platform === 'WhatsApp' && defaultPhoneId && !whatsappPhoneId) {
        setWhatsappPhoneId(defaultPhoneId);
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
    if (all.length === 0) {
      for (const wa of data?.whatsappAccounts || []) {
        all.push({ pageId: wa.id, pageName: wa.name || 'WhatsApp Business', platform: 'WhatsApp' });
      }
    }
    setSelectedTargets(all);
  };

  const handlePublishPost = async (e) => {
    e.preventDefault();
    if (!newPostText.trim() || submittingPost) return;
    if (selectedTargets.length === 0) {
      showToast('Selecciona al menos una cuenta/plataforma destino', 'error');
      return;
    }
    setSubmittingPost(true);
    try {
      const mediaUrls = postMediaType === 'carousel'
        ? carouselUrlsInput.split(/[\n,]+/).map((u) => u.trim()).filter(Boolean)
        : [];
      const res = await api.publishMulti(selectedTargets, newPostText, newPostImageUrl, {
        mediaType: postMediaType,
        mediaUrls,
        whatsappPhoneId: whatsappPhoneId || data?.whatsappAccounts?.[0]?.phones?.[0]?.id || '',
        whatsappTo,
        whatsappTemplate,
        whatsappTemplateLang,
        whatsappTemplateParams,
      });
      const okCount = res.results.filter((r) => r.ok).length;
      const failList = res.results.filter((r) => !r.ok);
      setNewPostText('');
      setNewPostImageUrl('');
      setCarouselUrlsInput('');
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
    } finally {
      setSubmittingPost(false);
    }
  };

  const handleMediaUpload = async (file) => {
    if (!file || uploadingMedia) return;
    setUploadingMedia(true);
    try {
      const url = await api.uploadMedia(file);
      if (postMediaType === 'carousel') {
        setCarouselUrlsInput((prev) => (prev ? `${prev}\n${url}` : url));
      } else {
        setNewPostImageUrl(url);
      }
      showToast('Archivo subido y listo para publicar');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setUploadingMedia(false);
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
    if (!dmDraft.trim() || !selectedConvId || submittingDm) return;
    setSubmittingDm(true);
    try {
      await api.sendDm(selectedConvId, dmDraft);
      setDmDraft('');
      showToast('Mensaje enviado');
      await loadData();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmittingDm(false);
    }
  };

  const handleReplyComment = async (commentId, options = {}) => {
    const text = (replyDrafts[commentId] || '').trim();
    if (!text) return;
    try {
      await api.replyComment(commentId, text, options);
      setReplyDrafts((prev) => ({ ...prev, [commentId]: '' }));
      showToast('Respuesta publicada en el comentario');
      await loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const safeStartMetaOAuth = (reauthorize = false, useStandardScopes = false) => {
    try {
      api.startMetaOAuth(reauthorize, useStandardScopes);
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

  const META_IG_COLORS = ['#FFE600', '#FF2A85', '#00D4FF', '#B8FF00', '#FF5A00'];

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
    { id: 'overview', label: 'Resumen', shortLabel: 'Resumen', icon: BarChart3, accent: '#FFE600', accentText: '#0B0B0F' },
    { id: 'campaigns', label: 'Campañas y Ads', shortLabel: 'Ads', icon: Layers, badge: filteredCampaigns.length, accent: '#FF2A85', accentText: '#FFFFFF' },
    { id: 'organic', label: 'Publicaciones', shortLabel: 'Posts', icon: Globe, badge: data?.posts?.length || 0, accent: '#00D4FF', accentText: '#0B0B0F' },
    { id: 'inbox', label: 'Mensajes y leads', shortLabel: 'Inbox', icon: Inbox, badge: unreadCount, highlight: unreadCount > 0, accent: '#B8FF00', accentText: '#0B0B0F' },
    { id: 'automation', label: 'Automatización', shortLabel: 'Auto', icon: Zap, badge: (data?.rules || []).filter((r) => r.active).length, accent: '#FF5A00', accentText: '#FFFFFF' },
    { id: 'studio', label: 'Estudio', shortLabel: 'Estudio', icon: Wand2, accent: '#FFE600', accentText: '#0B0B0F' },
    { id: 'suite', label: 'Business Suite', shortLabel: 'Suite', icon: Building2, accent: '#00D4FF', accentText: '#0B0B0F' },
  ];

  const activeNavItem = navItems.find((n) => n.id === activeTab) || navItems[0];
  const activeNavTitle = activeNavItem.label;

  const notifiersProps = {
    userId: user.id,
    data,
    webhookEvents,
    onOpenConversation: (convId) => {
      setSelectedConvId(convId);
      setActiveTab('inbox');
    },
    onOpenPosts: (net) => {
      setNetworkFilter(net || 'all');
      setActiveTab('organic');
    },
    onOpenLeads: () => setActiveTab('inbox'),
    onOpenCampaigns: () => setActiveTab('campaigns'),
    onOpenNetworkConfig: (netId) => {
      setSidebarNetwork(netId || 'facebook');
      setNetworkSidebarOpen(true);
    },
    onQuickReplyDm: async (convId, text) => {
      try {
        await api.sendDm(convId, text);
        showToast('Respuesta enviada');
        await loadData();
      } catch (err) {
        showToast(err.message, 'error');
        throw err;
      }
    },
    onQuickReplyComment: async (commentId, text, options) => {
      try {
        await api.replyComment(commentId, text, options);
        showToast('Comentario respondido');
        await loadData();
      } catch (err) {
        showToast(err.message, 'error');
        throw err;
      }
    },
  };

  return (
    <div className="min-h-[100dvh] bg-daylight-mesh text-slate-900 flex pb-24 md:pb-0">
      {/* Toast Pop Art */}
      {toast && (
        <div
          className={`fixed bottom-20 md:bottom-5 left-3 right-3 sm:left-auto sm:right-5 sm:max-w-md z-50 px-4 py-2.5 rounded-xl border-2 border-[#0B0B0F] shadow-[4px_4px_0px_#0B0B0F] flex items-center gap-2 text-xs font-bold ${toast.type === 'error'
              ? 'bg-[#FF2A85] text-white'
              : 'bg-[#FFE600] text-[#0B0B0F]'
            }`}
        >
          {toast.type === 'error' ? <AlertCircle className="w-4 h-4 shrink-0" /> : <CheckCircle2 className="w-4 h-4 shrink-0" />}
          <span className="min-w-0 break-words">{toast.message}</span>
        </div>
      )}

      {/* Sidebar Workspace Fijo (Desktop) — Estilo Serigrafía */}
      <aside className="hidden md:flex flex-col w-52 lg:w-56 2xl:w-60 sticky top-0 h-[100dvh] bg-white border-r-[2.5px] border-[#0B0B0F] shrink-0">
        <div className="h-16 px-4 flex items-center justify-between border-b-[2.5px] border-[#0B0B0F] shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <BrandLogo size={30} />
            <span className="font-display text-base font-extrabold text-slate-900 truncate">PulSay</span>
          </div>
          <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded bg-[#B8FF00] text-[#0B0B0F] border-2 border-[#0B0B0F] shrink-0">
            {user.mode === 'meta' ? 'Live' : user.mode === 'pulsay' ? 'PulSay' : 'Demo'}
          </span>
        </div>

        <nav className="flex-1 p-3 space-y-1.5 overflow-y-auto" aria-label="Navegación principal">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                style={
                  isActive
                    ? { backgroundColor: item.accent, color: item.accentText }
                    : undefined
                }
                className={`w-full px-3 py-2.5 rounded-xl text-xs font-bold flex items-center justify-between btn-tactile cursor-pointer ${isActive
                    ? 'border-2 border-[#0B0B0F] shadow-[3px_3px_0px_#0B0B0F]'
                    : 'border-2 border-transparent text-slate-700 hover:text-[#0B0B0F] hover:bg-[#FFF8D6] hover:border-[#0B0B0F]'
                  }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge !== undefined && (
                  <span
                    className={`text-[10px] font-metric font-bold px-1.5 py-0.5 rounded border border-[#0B0B0F] ${isActive
                        ? 'bg-white text-[#0B0B0F]'
                        : item.highlight
                          ? 'bg-[#FF2A85] text-white'
                          : 'bg-slate-100 text-slate-800'
                      }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t-[2.5px] border-[#0B0B0F] space-y-2.5 bg-[#FFFDF5]">
          <div className="flex items-center gap-2.5 px-2 py-1.5">
            {user.avatar ? (
              <img src={user.avatar} alt={user.name} className="w-8 h-8 rounded-lg border-2 border-[#0B0B0F] bg-slate-100 shrink-0" />
            ) : (
              <div className="w-8 h-8 rounded-lg bg-[#FFE600] border-2 border-[#0B0B0F] flex items-center justify-center text-[11px] font-extrabold text-[#0B0B0F] shrink-0">
                {user.name?.slice(0, 2).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <div className="text-xs font-extrabold text-slate-900 truncate">{user.name}</div>
              <div className="text-[10px] font-bold text-slate-500 truncate">{user.role}</div>
            </div>
          </div>

          <button
            onClick={onLogout}
            className="w-full py-2 px-2.5 rounded-xl bg-white border-2 border-[#0B0B0F] shadow-[2px_2px_0px_#0B0B0F] hover:bg-[#FFE600] text-xs font-bold text-slate-900 flex items-center justify-center gap-1.5 btn-tactile cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Cerrar sesión
          </button>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar Pop Art */}
        <header className="sticky top-0 z-20 bg-white border-b-[2.5px] border-[#0B0B0F] px-3.5 sm:px-6 py-2.5 space-y-2">
          <div className="flex items-center justify-between gap-2 min-w-0">
            <div className="flex items-center gap-2 min-w-0">
              <div className="md:hidden shrink-0">
                <BrandLogo size={28} />
              </div>
              <span className="text-xs font-bold text-slate-500 hidden xl:inline shrink-0">PulSay</span>
              <span className="text-xs font-bold text-slate-400 hidden xl:inline shrink-0">/</span>
              <h1 className="font-display text-xs sm:text-base font-extrabold text-slate-900 min-w-0 flex items-center">
                <span
                  style={{ backgroundColor: activeNavItem.accent, color: activeNavItem.accentText }}
                  className="px-2 py-0.5 rounded-md border-2 border-[#0B0B0F] shadow-[2px_2px_0px_#0B0B0F] truncate max-w-[165px] min-[420px]:max-w-none"
                >
                  {activeNavTitle}
                </span>
              </h1>
            </div>

            {/* Notificadores por red inline en escritorio (lg+) */}
            <div className="hidden lg:flex items-center">
              <NetworkNotifiersBar {...notifiersProps} />
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <select
                aria-label="Filtrar por cuenta publicitaria"
                value={selectedAccount}
                onChange={(e) => setSelectedAccount(e.target.value)}
                className="hidden 2xl:block bg-white border-2 border-[#0B0B0F] shadow-[2px_2px_0px_#0B0B0F] rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-900 focus:outline-none max-w-[200px] cursor-pointer"
              >
                <option value="all">Todas las cuentas ({data?.adAccounts?.length || 0})</option>
                {(data?.adAccounts || []).map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.name}
                  </option>
                ))}
              </select>

              <div className="hidden 2xl:flex items-center gap-2">
                <ArtStyleDropdown value={artStyle} onChange={onArtStyleChange} />
                <ThemeNotch value={themeMode} onChange={onThemeChange} />
              </div>

              <button
                onClick={loadData}
                disabled={loading}
                aria-label="Actualizar métricas"
                className="p-1.5 sm:p-2 rounded-xl bg-white border-2 border-[#0B0B0F] shadow-[2px_2px_0px_#0B0B0F] hover:bg-[#00D4FF] text-[#0B0B0F] btn-tactile cursor-pointer"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              </button>

              <button
                onClick={handleExportCsv}
                title="Exportar CSV"
                className="hidden xl:inline-flex p-2 rounded-xl bg-white border-2 border-[#0B0B0F] shadow-[2px_2px_0px_#0B0B0F] hover:bg-[#B8FF00] text-[#0B0B0F] btn-tactile cursor-pointer"
                aria-label="Exportar reporte CSV"
              >
                <Download className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => setNetworkSidebarOpen(true)}
                className="xl:hidden px-2 sm:px-2.5 py-1.5 rounded-xl bg-[#FFE600] border-2 border-[#0B0B0F] shadow-[2px_2px_0px_#0B0B0F] text-xs font-extrabold text-[#0B0B0F] inline-flex items-center gap-1 btn-tactile cursor-pointer"
                aria-label="Abrir cuentas por red"
              >
                <Layers className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden min-[380px]:inline">Redes</span>
              </button>

              <button
                onClick={handlePrintPdf}
                title="Imprimir / Guardar PDF"
                className="hidden xl:inline-flex p-2 rounded-xl bg-white border-2 border-[#0B0B0F] shadow-[2px_2px_0px_#0B0B0F] hover:bg-[#FFE600] text-[#0B0B0F] btn-tactile cursor-pointer"
                aria-label="Imprimir o guardar PDF"
              >
                <Printer className="w-4 h-4" />
              </button>

              <button
                onClick={() => setAssistantOpen((v) => !v)}
                aria-expanded={assistantOpen}
                aria-label="Abrir Asistente PulSay"
                className={`px-2 sm:px-3 py-1.5 rounded-xl text-xs font-extrabold border-2 border-[#0B0B0F] shadow-[2px_2px_0px_#0B0B0F] flex items-center gap-1.5 btn-tactile cursor-pointer ${assistantOpen
                    ? 'bg-[#FF2A85] text-white'
                    : 'bg-[#FFE600] text-[#0B0B0F] hover:bg-[#FFEA2B]'
                  }`}
              >
                <Activity className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">Asistente</span>
              </button>

              <button
                onClick={onLogout}
                aria-label="Cerrar sesión"
                className="md:hidden p-1.5 sm:p-2 rounded-xl bg-white border-2 border-[#0B0B0F] shadow-[2px_2px_0px_#0B0B0F] text-slate-900 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Sub-barra de notificadores por red en móvil y tablet (< lg) */}
          <div className="lg:hidden flex items-center justify-between gap-2 pt-1.5 border-t border-[#0B0B0F]/10">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 hidden min-[360px]:inline">
              Notificaciones:
            </span>
            <NetworkNotifiersBar {...notifiersProps} />
          </div>

          {/* Sub-barra compacta en pantallas < 2xl para filtro de cuenta, estilo y tema sin desbordar */}
          <div className="2xl:hidden flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-[#0B0B0F]/10">
            <select
              aria-label="Filtrar por cuenta publicitaria"
              value={selectedAccount}
              onChange={(e) => setSelectedAccount(e.target.value)}
              className="flex-1 min-w-[140px] max-w-xs bg-white border-2 border-[#0B0B0F] shadow-[2px_2px_0px_#0B0B0F] rounded-xl px-2.5 py-1 text-xs font-bold text-slate-900 focus:outline-none cursor-pointer"
            >
              <option value="all">Todas las cuentas ({data?.adAccounts?.length || 0})</option>
              {(data?.adAccounts || []).map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.name}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-1.5 flex-wrap">
              <div className="2xl:hidden flex items-center gap-1.5">
                <ArtStyleDropdown value={artStyle} onChange={onArtStyleChange} />
                <ThemeNotch value={themeMode} onChange={onThemeChange} />
              </div>
              <button
                type="button"
                onClick={handleExportCsv}
                title="Exportar CSV"
                aria-label="Exportar reporte CSV"
                className="xl:hidden p-1.5 rounded-xl bg-white border-2 border-[#0B0B0F] shadow-[2px_2px_0px_#0B0B0F] hover:bg-[#B8FF00] text-[#0B0B0F] btn-tactile cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handlePrintPdf}
                title="Imprimir / Guardar PDF"
                aria-label="Imprimir o guardar PDF"
                className="xl:hidden p-1.5 rounded-xl bg-white border-2 border-[#0B0B0F] shadow-[2px_2px_0px_#0B0B0F] hover:bg-[#FFE600] text-[#0B0B0F] btn-tactile cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </header>

        <main className="max-w-[1360px] w-full mx-auto px-3.5 sm:px-6 py-4 sm:py-6 flex flex-col lg:flex-row gap-5 sm:gap-6">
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
                {user.mode === 'pulsay' && (
                  <div className="glass-panel rounded-2xl p-4 sm:p-5 bg-[#FFF8D6] flex flex-wrap items-center justify-between gap-4">
                    <div className="space-y-1 max-w-2xl">
                      <div className="flex items-center gap-2">
                        <span className="pop-mark-yellow text-[11px]">Paso Siguiente</span>
                        <span className="text-sm font-extrabold text-slate-900">
                          Conecta tus cuentas de Meta para cargar métricas, publicaciones y mensajes
                        </span>
                      </div>
                      <p className="text-xs text-slate-700 leading-relaxed">
                        Tu perfil de PulSay (<strong>{user.name}</strong> · {user.email}{user.phone ? ` · ${user.phone}` : ''}) ya está activo. Pulsa el botón para vincular Facebook, Instagram, Threads, WhatsApp y Meta Ads.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => safeStartMetaOAuth(true, false)}
                      className="px-4 py-2.5 rounded-xl pop-btn-meta text-xs flex items-center gap-2 btn-tactile cursor-pointer shrink-0"
                    >
                      Conectar cuentas de Meta
                    </button>
                  </div>
                )}

                {user.mode === 'meta' && ((data?.pages?.length || 0) === 0 || (data?.metaDiagnostics?.errors?.length || 0) > 0) && (
                  <div className="glass-panel rounded-2xl p-4 sm:p-5 space-y-3 bg-[#FFF8D6]">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1 max-w-2xl">
                        <div className="flex items-center gap-2">
                          <span className="pop-mark-meta text-[11px]">Vincular Páginas de Facebook</span>
                          <span className="text-xs font-extrabold text-slate-900">
                            {(data?.pages?.length || 0) === 0 && (data?.instagramProfiles?.length || 0) === 0
                              ? 'Meta no devolvió ninguna Página de Facebook ni cuenta de Instagram en este token.'
                              : (data?.pages?.length || 0) === 0
                                ? 'Tu cuenta Meta está conectada, pero aún falta seleccionar tus Páginas de Facebook.'
                                : 'Algunas consultas de Meta reportaron restricciones de permisos.'}
                          </span>
                        </div>
                        <p className="text-xs text-slate-700 leading-relaxed">
                          Pulsa <strong>Seleccionar páginas (Business)</strong> o <strong>Reconectar con permisos estándar</strong> y marca tus Páginas de Facebook en el cuadro de Meta para ver sus publicaciones, estadísticas y mensajes en el panel.
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => safeStartMetaOAuth(true, true)}
                          className="px-3.5 py-2 rounded-xl pop-btn-primary text-xs btn-tactile cursor-pointer"
                        >
                          Reconectar con permisos estándar
                        </button>
                        <button
                          type="button"
                          onClick={() => safeStartMetaOAuth(true, false)}
                          className="px-3.5 py-2 rounded-xl pop-btn-pink text-xs btn-tactile cursor-pointer"
                        >
                          Seleccionar páginas (Business)
                        </button>
                      </div>
                    </div>

                    {data?.metaDiagnostics && (
                      <div className="pt-2 border-t-2 border-[#0B0B0F]/15 grid grid-cols-1 md:grid-cols-2 gap-2.5 text-[11px]">
                        <div className="bg-white rounded-xl p-2.5 border-2 border-[#0B0B0F] min-w-0">
                          <div className="font-extrabold text-slate-900 mb-1">
                            Permisos activos ({data.metaDiagnostics.granted?.length || 0}):
                          </div>
                          <ActivePermissionsField
                            permissions={data.metaDiagnostics.granted || []}
                            emptyText="Ninguno detectado"
                            className="text-slate-600"
                          />
                        </div>
                        <div className="bg-white rounded-xl p-2.5 border-2 border-[#0B0B0F]">
                          <div className="font-extrabold text-slate-900 mb-1">
                            Errores / permisos faltantes ({(data.metaDiagnostics.errors?.length || 0) + (data.metaDiagnostics.declined?.length || 0)}):
                          </div>
                          <div className="text-[#FF2A85] font-semibold break-words">
                            {[...(data.metaDiagnostics.declined || []), ...(data.metaDiagnostics.errors || [])].join(' · ') || 'Sin errores de API; el token no tiene páginas asignadas.'}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {user.mode === 'meta' && ((data?.pages?.length || 0) === 0 || (data?.posts?.length || 0) === 0) && (
                  <Suspense fallback={<PanelFallback />}>
                    <MetaSetupGuide data={data} onRefresh={loadData} />
                  </Suspense>
                )}

                {/* Barra rápida interactiva de acciones */}
                <div className="flex flex-wrap items-center justify-between gap-2.5 glass-panel rounded-xl px-4 py-2.5">
                  <div className="text-xs font-bold text-slate-700 flex items-center gap-2">
                    <span className="pop-mark-yellow text-[11px]">Acciones Rápidas</span>
                    <span className="hidden sm:inline text-slate-600">Salta directo a tu flujo de trabajo</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveTab('organic')}
                      className="px-2.5 py-1 rounded-lg bg-[#00D4FF] text-[#0B0B0F] border-2 border-[#0B0B0F] shadow-[2px_2px_0px_#0B0B0F] text-[11px] font-extrabold btn-tactile cursor-pointer"
                    >
                      + Publicar Multi-Red
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('campaigns')}
                      className="px-2.5 py-1 rounded-lg bg-[#FF2A85] text-white border-2 border-[#0B0B0F] shadow-[2px_2px_0px_#0B0B0F] text-[11px] font-extrabold btn-tactile cursor-pointer"
                    >
                      Controlar Ads
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('inbox')}
                      className="px-2.5 py-1 rounded-lg bg-[#B8FF00] text-[#0B0B0F] border-2 border-[#0B0B0F] shadow-[2px_2px_0px_#0B0B0F] text-[11px] font-extrabold btn-tactile cursor-pointer"
                    >
                      Inbox ({unreadCount})
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('suite')}
                      className="px-2.5 py-1 rounded-lg bg-white text-[#0B0B0F] border-2 border-[#0B0B0F] shadow-[2px_2px_0px_#0B0B0F] hover:bg-[#FFF4B8] text-[11px] font-extrabold btn-tactile cursor-pointer"
                    >
                      Centro Business Suite
                    </button>
                    <button
                      type="button"
                      onClick={() => setAssistantOpen(true)}
                      className="px-2.5 py-1 rounded-lg bg-[#FFE600] text-[#0B0B0F] border-2 border-[#0B0B0F] shadow-[2px_2px_0px_#0B0B0F] text-[11px] font-extrabold btn-tactile cursor-pointer"
                    >
                      Preguntar a PulSay IA
                    </button>
                  </div>
                </div>

                {/* Asymmetric Bento KPI Strip */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                  {/* Hero ROAS & Revenue Card */}
                  <div className="lg:col-span-5 glass-panel rounded-xl overflow-hidden flex flex-col justify-between">
                    <div className="h-2.5 grid grid-cols-3 border-b-2 border-[#0B0B0F]">
                      <div className="bg-[#FFE600]" />
                      <div className="bg-[#FF2A85]" />
                      <div className="bg-[#00D4FF]" />
                    </div>
                    <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold uppercase tracking-wide text-slate-700">
                          Rendimiento Global (30 días)
                        </span>
                        <span className="w-7 h-7 rounded-lg bg-[#FFE600] border-2 border-[#0B0B0F] flex items-center justify-center shrink-0">
                          <TrendingUp className="w-4 h-4 text-[#0B0B0F]" />
                        </span>
                      </div>
                      <div className="my-3 flex flex-wrap items-baseline gap-2.5 sm:gap-3">
                        <span className="font-metric text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
                          {kpis.roas.toFixed(2)}x
                        </span>
                        <span className="pop-mark-lime text-xs">ROAS consolidado</span>
                      </div>
                      <div className="grid grid-cols-2 gap-3 pt-3 border-t-2 border-[#0B0B0F]/15 text-xs">
                        <div className="min-w-0">
                          <div className="text-[11px] font-bold text-slate-500">Ingresos</div>
                          <div className="font-metric font-extrabold text-slate-900 text-sm truncate">
                            ${kpis.revenue.toLocaleString('en-US', { maximumFractionDigits: 0 })}
                          </div>
                        </div>
                        <div className="min-w-0">
                          <div className="text-[11px] font-bold text-slate-500">Gasto Ads</div>
                          <div className="font-metric font-extrabold text-slate-800 text-sm truncate">
                            ${kpis.spend.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 2x2 Compact Bento Grid (Interactivo) */}
                  <div className="lg:col-span-7 grid grid-cols-1 min-[380px]:grid-cols-2 gap-3 sm:gap-3.5">
                    <KpiCard
                      icon={<MousePointerClick className="w-4 h-4 text-[#0B0B0F]" />}
                      accent="#00D4FF"
                      label="CPA / CTR"
                      value={`$${kpis.cpa.toFixed(2)}`}
                      sub={`CTR promedio: ${kpis.ctr.toFixed(2)}%`}
                      onClick={() => setActiveTab('campaigns')}
                    />
                    <KpiCard
                      icon={<Users className="w-4 h-4 text-white" />}
                      accent="#FF2A85"
                      label="Seguidores Totales"
                      value={kpis.followers.toLocaleString('en-US')}
                      sub={`${data?.pages?.length || 0} marcas conectadas`}
                      onClick={() => setActiveTab('organic')}
                    />
                    <KpiCard
                      icon={<Globe className="w-4 h-4 text-[#0B0B0F]" />}
                      accent="#FFE600"
                      label="Alcance Orgánico"
                      value={kpis.organicReach.toLocaleString('en-US')}
                      sub="Últimos 30 días"
                      onClick={() => setActiveTab('organic')}
                    />
                    <KpiCard
                      icon={<Inbox className="w-4 h-4 text-[#0B0B0F]" />}
                      accent="#B8FF00"
                      label="DMs y Leads Activos"
                      value={`${unreadCount} / ${(data?.leads || []).length}`}
                      sub="Sin leer / total CRM"
                      onClick={() => setActiveTab('inbox')}
                    />
                  </div>
                </div>

                {/* TAB 1: OVERVIEW */}
                {activeTab === 'overview' && (
                  <div className="space-y-6">
                    {/* Perfil del Usuario y Activos Meta Conectados */}
                    <div className="glass-panel rounded-2xl p-4 sm:p-5 space-y-4">
                      <div className="flex flex-col xl:flex-row xl:items-start justify-between gap-4">
                        <div className="flex flex-col sm:flex-row sm:items-start gap-3.5 min-w-0 flex-1">
                          {(data?.userProfile?.avatar || user.avatar) ? (
                            <img
                              src={data?.userProfile?.avatar || user.avatar}
                              alt={data?.userProfile?.name || user.name}
                              className="w-14 h-14 rounded-2xl border-2 border-[#0B0B0F] shadow-[3px_3px_0px_#0B0B0F] object-cover shrink-0"
                            />
                          ) : (
                            <div className="w-14 h-14 rounded-2xl bg-[#FFE600] border-2 border-[#0B0B0F] shadow-[3px_3px_0px_#0B0B0F] flex items-center justify-center font-display text-lg font-extrabold text-[#0B0B0F] shrink-0">
                              {(data?.userProfile?.name || user.name || 'US').slice(0, 2).toUpperCase()}
                            </div>
                          )}
                          <div className="space-y-0.5 min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="font-display text-base font-extrabold text-slate-900 break-words">
                                {data?.userProfile?.name || user.name}
                              </h3>
                              <span className={`${user.mode === 'meta' ? 'pop-mark-meta' : 'pop-mark-lime'} text-[10px]`}>
                                {user.mode === 'meta' ? 'Meta Live' : 'Cuenta PulSay'}
                              </span>
                            </div>
                            <div className="text-xs font-medium text-slate-600 flex flex-wrap items-center gap-x-3 gap-y-0.5">
                              <span className="break-all sm:break-words">{data?.userProfile?.email || user.email || 'Correo protegido por Meta'}</span>
                              {(data?.userProfile?.phone || user.phone) && (
                                <span className="font-metric font-bold text-slate-800">
                                  Tel: {data?.userProfile?.phone || user.phone}
                                </span>
                              )}
                              {(data?.userProfile?.company || user.company) && (
                                <span>Empresa: {data?.userProfile?.company || user.company}</span>
                              )}
                              <span className="break-all sm:break-words">ID: <span className="font-metric font-bold text-slate-800">{data?.userProfile?.id || user.id}</span></span>
                            </div>
                            <div className="flex flex-wrap items-center gap-2 pt-1.5">
                              <button
                                type="button"
                                onClick={() => safeStartMetaOAuth(true, false)}
                                className="px-2.5 py-1 rounded-lg pop-btn-meta text-[11px] btn-tactile cursor-pointer"
                              >
                                {user.mode === 'meta' ? 'Reconectar / Agregar cuentas Meta' : 'Conectar cuentas de Meta'}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setProfileDraft({
                                    name: data?.userProfile?.name || user.name || '',
                                    email: data?.userProfile?.email || user.email || '',
                                    phone: data?.userProfile?.phone || user.phone || '',
                                    company: data?.userProfile?.company || user.company || '',
                                  });
                                  setEditingProfile((v) => !v);
                                }}
                                className="px-2.5 py-1 rounded-lg bg-white border-2 border-[#0B0B0F] shadow-[2px_2px_0px_#0B0B0F] hover:bg-[#FFE600] text-[11px] font-extrabold text-[#0B0B0F] btn-tactile cursor-pointer"
                              >
                                {editingProfile ? 'Cerrar edición' : 'Editar datos de contacto'}
                              </button>
                            </div>
                            {(data?.businesses || []).length > 0 && (
                              <div className="flex flex-wrap gap-1.5 pt-1">
                                {data.businesses.map((b) => (
                                  <span
                                    key={b.id}
                                    className="text-[10px] font-extrabold px-2 py-0.5 rounded bg-[#00D4FF] text-[#0B0B0F] border border-[#0B0B0F]"
                                  >
                                    Portafolio: {b.name}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-2 text-xs">
                          <span className="px-2.5 py-1 rounded-lg bg-[#FFF8D6] border-2 border-[#0B0B0F] font-bold text-slate-900">
                            {data?.pages?.length || 0} Páginas FB
                          </span>
                          <span className="px-2.5 py-1 rounded-lg bg-[#FF2A85] border-2 border-[#0B0B0F] font-bold text-white">
                            {data?.instagramProfiles?.length || 0} Instagram
                          </span>
                          <span className="px-2.5 py-1 rounded-lg bg-[#B8FF00] border-2 border-[#0B0B0F] font-bold text-[#0B0B0F]">
                            {data?.adAccounts?.length || 0} Ads
                          </span>
                          <span className="px-2.5 py-1 rounded-lg bg-[#00D4FF] border-2 border-[#0B0B0F] font-bold text-[#0B0B0F]">
                            {data?.whatsappAccounts?.length || 0} WhatsApp
                          </span>
                        </div>
                      </div>

                      {/* Formulario inline para editar datos de contacto del usuario */}
                      {editingProfile && (
                        <form onSubmit={handleSaveProfile} className="pt-3 border-t-2 border-[#0B0B0F]/15 grid grid-cols-1 sm:grid-cols-2 2xl:grid-cols-4 gap-2.5">
                          <input
                            type="text"
                            required
                            value={profileDraft.name}
                            onChange={(e) => setProfileDraft((p) => ({ ...p, name: e.target.value }))}
                            placeholder="Nombre completo"
                            className="w-full min-w-0 px-3 py-2 rounded-xl bg-white border-2 border-[#0B0B0F] text-xs font-semibold text-slate-900"
                          />
                          <input
                            type="email"
                            required
                            value={profileDraft.email}
                            onChange={(e) => setProfileDraft((p) => ({ ...p, email: e.target.value }))}
                            placeholder="Correo electrónico"
                            className="w-full min-w-0 px-3 py-2 rounded-xl bg-white border-2 border-[#0B0B0F] text-xs font-semibold text-slate-900"
                          />
                          <input
                            type="tel"
                            value={profileDraft.phone}
                            onChange={(e) => setProfileDraft((p) => ({ ...p, phone: e.target.value }))}
                            placeholder="Teléfono de contacto"
                            className="w-full min-w-0 px-3 py-2 rounded-xl bg-white border-2 border-[#0B0B0F] text-xs font-semibold text-slate-900"
                          />
                          <div className="flex gap-2 min-w-0">
                            <input
                              type="text"
                              value={profileDraft.company}
                              onChange={(e) => setProfileDraft((p) => ({ ...p, company: e.target.value }))}
                              placeholder="Empresa / Marca"
                              className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-white border-2 border-[#0B0B0F] text-xs font-semibold text-slate-900"
                            />
                            <button
                              type="submit"
                              className="px-3 py-2 rounded-xl pop-btn-primary text-xs btn-tactile cursor-pointer shrink-0"
                            >
                              Guardar
                            </button>
                          </div>
                        </form>
                      )}

                      {/* Perfil de Facebook conectado (Solo lectura) */}
                      {(user.mode === 'meta' || data?.facebookProfile || user?.facebookProfile) && (() => {
                        const fbProfile = data?.facebookProfile || user?.facebookProfile || {
                          id: data?.userProfile?.id || user.metaId || user.id,
                          name: data?.userProfile?.name || user.name,
                          email: data?.userProfile?.email || user.email,
                          avatar: data?.userProfile?.avatar || user.avatar,
                        };
                        const grantedPerms = data?.metaDiagnostics?.granted || [];
                        return (
                          <div className="pt-3 border-t-2 border-[#0B0B0F]/15 space-y-2.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <span className="pop-mark-facebook text-[11px]">Facebook</span>
                                <span className="text-xs font-extrabold text-slate-900">
                                  Información del perfil conectado
                                </span>
                              </div>
                              <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded bg-[#FFF8D6] border-2 border-[#0B0B0F] text-[#0B0B0F]">
                                Solo lectura
                              </span>
                            </div>

                            <div className="rounded-xl p-3.5 bg-[#FFFDF5] border-2 border-[#0B0B0F] shadow-[2px_2px_0px_#0B0B0F] grid grid-cols-1 sm:grid-cols-2 2xl:grid-cols-4 gap-3 text-xs">
                              <div className="flex items-center gap-2.5 min-w-0">
                                {fbProfile.avatar ? (
                                  <img
                                    src={fbProfile.avatar}
                                    alt={fbProfile.name || 'Facebook'}
                                    className="w-9 h-9 rounded-full border-2 border-[#1877F2] object-cover shrink-0"
                                  />
                                ) : (
                                  <div className="w-9 h-9 rounded-full bg-[#1877F2] text-white border-2 border-[#0B0B0F] flex items-center justify-center font-extrabold text-xs shrink-0">
                                    FB
                                  </div>
                                )}
                                <div className="min-w-0">
                                  <div className="text-[10px] font-bold uppercase text-slate-500">Nombre en Facebook</div>
                                  <div className="font-extrabold text-slate-900 truncate">{fbProfile.name || '—'}</div>
                                </div>
                              </div>

                              <div className="min-w-0">
                                <div className="text-[10px] font-bold uppercase text-slate-500">ID de Facebook</div>
                                <div className="font-metric font-bold text-slate-900 truncate">{fbProfile.id || '—'}</div>
                              </div>

                              <div className="min-w-0">
                                <div className="text-[10px] font-bold uppercase text-slate-500">Correo de Facebook</div>
                                <div className="font-semibold text-slate-900 truncate">
                                  {fbProfile.email || 'No compartido por privacidad'}
                                </div>
                              </div>

                              <div className="min-w-0">
                                <div className="text-[10px] font-bold uppercase text-slate-500">
                                  Permisos activos ({grantedPerms.length})
                                </div>
                                <ActivePermissionsField
                                  permissions={grantedPerms}
                                  emptyText="Perfil público (solo lectura)"
                                  className="font-medium text-slate-700"
                                />
                              </div>
                            </div>
                          </div>
                        );
                      })()}

                      {/* Tarjetas de Perfiles Instagram y Páginas conectadas */}
                      {((data?.instagramProfiles?.length || 0) > 0 || (data?.pages?.length || 0) > 0) && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 2xl:grid-cols-3 gap-3 pt-3 border-t-2 border-[#0B0B0F]/15">
                          {(data?.instagramProfiles || []).map((ig) => (
                            <div
                              key={ig.id}
                              className="rounded-xl p-3 bg-[#FFFDF5] border-2 border-[#0B0B0F] shadow-[2px_2px_0px_#0B0B0F] flex items-start gap-3"
                            >
                              {ig.avatar ? (
                                <img src={ig.avatar} alt={ig.username} className="w-10 h-10 rounded-full border-2 border-[#0B0B0F] object-cover shrink-0" />
                              ) : (
                                <div className="w-10 h-10 rounded-full bg-[#FF2A85] text-white border-2 border-[#0B0B0F] flex items-center justify-center font-bold text-xs shrink-0">
                                  IG
                                </div>
                              )}
                              <div className="min-w-0 flex-1 space-y-1">
                                <div className="flex items-center justify-between gap-1">
                                  <span className="text-xs font-extrabold text-slate-900 truncate">
                                    @{ig.username || ig.name}
                                  </span>
                                  <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-[#FF2A85] text-white border border-[#0B0B0F] shrink-0">
                                    Instagram
                                  </span>
                                </div>
                                {ig.biography && (
                                  <p className="text-[11px] text-slate-600 line-clamp-2">{ig.biography}</p>
                                )}
                                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[10px] font-metric font-bold text-slate-700">
                                  <span>{ig.followers.toLocaleString('en-US')} seg.</span>
                                  <span>{ig.follows.toLocaleString('en-US')} sig.</span>
                                  <span>{ig.mediaCount} posts</span>
                                </div>
                              </div>
                            </div>
                          ))}

                          {(data?.pages || []).map((pg) => (
                            <div
                              key={pg.id}
                              className="rounded-xl p-3 bg-white border-2 border-[#0B0B0F] shadow-[2px_2px_0px_#0B0B0F] flex items-start gap-3"
                            >
                              {pg.avatar ? (
                                <img src={pg.avatar} alt={pg.name} className="w-10 h-10 rounded-xl border-2 border-[#0B0B0F] object-cover shrink-0" />
                              ) : (
                                <div className="w-10 h-10 rounded-xl bg-[#00D4FF] text-[#0B0B0F] border-2 border-[#0B0B0F] flex items-center justify-center font-bold text-xs shrink-0">
                                  FB
                                </div>
                              )}
                              <div className="min-w-0 flex-1 space-y-1">
                                <div className="flex items-center justify-between gap-1">
                                  <span className="text-xs font-extrabold text-slate-900 truncate">{pg.name}</span>
                                  <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-[#1877F2] text-white border border-[#0B0B0F] shrink-0">
                                    {pg.platform}
                                  </span>
                                </div>
                                <div className="text-[11px] text-slate-500 truncate">{pg.category || 'Página Meta'}</div>
                                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[10px] font-metric font-bold text-slate-700">
                                  <span>{pg.followers.toLocaleString('en-US')} seg.</span>
                                  <span>{pg.reach30d.toLocaleString('en-US')} alcance</span>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Presentación Explicativa Automática basada en métricas */}
                    <Suspense fallback={<PanelFallback />}>
                      <ExecutivePresentation
                        data={data}
                        kpis={kpis}
                        campaigns={filteredCampaigns}
                        artStyle={artStyle}
                        onNavigateTab={(tab) => setActiveTab(tab)}
                        onOpenAssistant={() => setAssistantOpen(true)}
                      />
                    </Suspense>

                    <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 sm:gap-6">
                      <div className="glass-panel rounded-xl p-4 sm:p-5 min-w-0">
                        <h3 className="font-display text-sm font-extrabold text-slate-900 mb-4 flex flex-wrap items-center gap-2">
                          <span className="pop-mark-pink text-xs">Gasto vs Ingresos</span>
                          <span className="text-xs font-bold text-slate-500">(Últimos 7 días)</span>
                        </h3>
                        <div className="h-56 sm:h-64">
                          <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={data?.timeseries || []}>
                              <defs>
                                <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                                  <stop offset="5%" stopColor="#00D4FF" stopOpacity={0.45} />
                                  <stop offset="95%" stopColor="#00D4FF" stopOpacity={0} />
                                </linearGradient>
                                <linearGradient id="spendGrad" x1="0" y1="0" x2="0" y2="1">
                                  <stop offset="5%" stopColor="#FF2A85" stopOpacity={0.45} />
                                  <stop offset="95%" stopColor="#FF2A85" stopOpacity={0} />
                                </linearGradient>
                              </defs>
                              <CartesianGrid strokeDasharray="3 3" stroke="rgba(100,116,139,0.2)" />
                              <XAxis dataKey="date" stroke="var(--art-ink, #64748b)" tick={{ fontSize: 10 }} />
                              <YAxis width={42} stroke="var(--art-ink, #64748b)" tick={{ fontSize: 10 }} />
                              <Tooltip
                                contentStyle={{
                                  backgroundColor: '#FFFDF5',
                                  border: '2px solid #0B0B0F',
                                  boxShadow: '3px 3px 0px #0B0B0F',
                                  borderRadius: '10px',
                                  fontSize: '12px',
                                  color: '#0B0B0F',
                                }}
                              />
                              <Area type="monotone" dataKey="revenue" name="Ingresos ($)" stroke="#00D4FF" strokeWidth={2.5} fill="url(#revGrad)" />
                              <Area type="monotone" dataKey="spend" name="Gasto ($)" stroke="#FF2A85" strokeWidth={2.5} fill="url(#spendGrad)" />
                            </AreaChart>
                          </ResponsiveContainer>
                        </div>
                      </div>

                      <div className="glass-panel rounded-xl p-4 sm:p-5 min-w-0">
                        <h3 className="font-display text-sm font-extrabold text-slate-900 mb-4 flex flex-wrap items-center gap-2">
                          <span className="pop-mark-yellow text-xs">ROAS</span>
                          <span>por Cuenta Publicitaria</span>
                        </h3>
                        <div className="h-56 sm:h-64">
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={filteredAccounts}>
                              <CartesianGrid strokeDasharray="3 3" stroke="rgba(100,116,139,0.2)" />
                              <XAxis dataKey="name" stroke="var(--art-ink, #64748b)" tick={{ fontSize: 10 }} />
                              <YAxis width={42} stroke="var(--art-ink, #64748b)" tick={{ fontSize: 10 }} />
                              <Tooltip
                                contentStyle={{
                                  backgroundColor: '#FFFDF5',
                                  border: '2px solid #0B0B0F',
                                  boxShadow: '3px 3px 0px #0B0B0F',
                                  borderRadius: '10px',
                                  fontSize: '12px',
                                  color: '#0B0B0F',
                                }}
                              />
                              <Bar dataKey="roas" name="ROAS (x)" fill="#FFE600" stroke="#0B0B0F" strokeWidth={2} radius={[8, 8, 0, 0]} />
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                      </div>
                    </div>

                    {/* Gráficas de Torta (Donut Charts) */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 2xl:grid-cols-3 gap-5 sm:gap-6">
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
                      <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-1.5">
                        <h3 className="text-sm font-semibold text-slate-900">
                          Análisis Cruzado de Cuentas (Ads + Orgánico + Mensajería)
                        </h3>
                        <span className="text-[11px] text-slate-500">
                          Comparativa unificada de rendimiento por marca/portafolio
                        </span>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full min-w-[580px] text-left text-xs">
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
                      <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-1.5">
                        <h3 className="text-sm font-semibold text-slate-900">Gestión de Campañas en Tiempo Real</h3>
                        <span className="text-xs text-slate-500">Pausa, activa o ajusta presupuestos directamente</span>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full min-w-[620px] text-left text-xs">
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
                            {filteredCampaigns.length === 0 ? (
                              <tr>
                                <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                                  No hay campañas sincronizadas en esta cuenta todavía.
                                </td>
                              </tr>
                            ) : (
                              filteredCampaigns.map((cmp) => (
                              <tr key={cmp.id} className="hover:bg-slate-100/30">
                                <td className="px-4 py-3.5">
                                  <div className="font-medium text-slate-900">{cmp.name}</div>
                                  <div className="text-[11px] text-slate-500">{cmp.accountName}</div>
                                </td>
                                <td className="px-4 py-3.5">
                                  <span
                                    className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${cmp.status === 'ACTIVE'
                                      ? 'bg-emerald-500/15 text-emerald-700 border border-emerald-500/30'
                                      : 'bg-slate-200 text-slate-700 border border-slate-300'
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
                                      className="text-slate-800 hover:text-blue-600 underline decoration-dotted cursor-pointer"
                                      title="Clic para editar presupuesto"
                                    >
                                      ${cmp.dailyBudget}/día
                                    </button>
                                  )}
                                </td>
                                <td className="px-4 py-3.5 text-slate-800">${cmp.spend.toFixed(2)}</td>
                                <td className="px-4 py-3.5 font-semibold text-emerald-700">{cmp.roas}x</td>
                                <td className="px-4 py-3.5 text-slate-600">${cmp.cpa.toFixed(2)}</td>
                                <td className="px-4 py-3.5 text-right">
                                  <button
                                    onClick={() => handleToggleCampaign(cmp)}
                                    className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 transition cursor-pointer ${cmp.status === 'ACTIVE'
                                      ? 'bg-amber-500/15 hover:bg-amber-500/25 text-amber-700 border border-amber-500/30'
                                      : 'bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-700 border border-emerald-500/30'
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
                            ))
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    <Suspense fallback={<PanelFallback />}>
                      <AdsGranularPanel data={data} onRefresh={loadData} showToast={showToast} />
                    </Suspense>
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
                          className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-[11px] font-bold text-blue-700 cursor-pointer"
                        >
                          Seleccionar todo ({(data?.pages?.length || 0) * 4 || (data?.whatsappAccounts?.length || 0)})
                        </button>
                      </div>

                      {/* Selector de múltiples cuentas y plataformas */}
                      <div className="space-y-2.5">
                        {(data?.pages || []).length === 0 && (data?.whatsappAccounts || []).length === 0 && (
                          <div className="p-4 rounded-xl glass-subtle text-center text-xs text-slate-500 space-y-2">
                            <p>Aún no tienes páginas o cuentas de WhatsApp conectadas para publicar.</p>
                            <button
                              type="button"
                              onClick={() => setNetworkSidebarOpen(true)}
                              className="text-xs font-bold text-[#0866FF] hover:underline cursor-pointer"
                            >
                              Conectar mis redes en la barra lateral →
                            </button>
                          </div>
                        )}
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
                                      ? plat === 'Facebook'
                                        ? 'bg-[#1877F2] border-[#1877F2] text-white'
                                        : 'bg-blue-600 border-blue-500 text-white'
                                      : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900'
                                      }`}
                                  >
                                    {plat === 'WhatsApp' ? 'WhatsApp Difusión' : plat}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        ))}
                        {(data?.whatsappAccounts || []).map((wa) => {
                          const active = selectedTargets.some(
                            (t) => t.pageId === wa.id && t.platform === 'WhatsApp'
                          );
                          const defaultPhone = wa.phones?.[0]?.id || '';
                          return (
                            <div
                              key={`wa-${wa.id}`}
                              className="p-3 rounded-xl bg-white/75 border border-slate-200 flex flex-wrap items-center justify-between gap-2"
                            >
                              <div className="min-w-0">
                                <span className="text-xs font-medium text-slate-900">{wa.name || 'WhatsApp Business'}</span>
                                {wa.phones?.[0]?.display_phone_number && (
                                  <span className="ml-2 text-[11px] font-metric text-emerald-700">
                                    {wa.phones[0].display_phone_number}
                                  </span>
                                )}
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  togglePublishTarget(
                                    { id: wa.id, name: wa.name || 'WhatsApp Business' },
                                    'WhatsApp',
                                    defaultPhone
                                  )
                                }
                                className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition cursor-pointer ${active
                                  ? 'bg-[#25D366] border-[#0B0B0F] text-[#0B0B0F] font-bold'
                                  : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900'
                                  }`}
                              >
                                WhatsApp Difusión
                              </button>
                            </div>
                          );
                        })}
                      </div>

                      {/* Selector de formato omnicanal */}
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[11px] font-bold text-slate-600 mr-1">Formato:</span>
                        {[
                          { id: 'post', label: 'Post / Imagen' },
                          { id: 'carousel', label: 'Carrusel (2+ URLs)' },
                          { id: 'reel', label: 'Reel / Video (.mp4)' },
                          { id: 'story', label: 'Historia (IG)' },
                        ].map((fmt) => (
                          <button
                            key={fmt.id}
                            type="button"
                            onClick={() => setPostMediaType(fmt.id)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                              postMediaType === fmt.id
                                ? 'bg-[#0866FF] border-[#0866FF] text-white'
                                : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            {fmt.label}
                          </button>
                        ))}
                      </div>

                      <textarea
                        rows={2}
                        value={newPostText}
                        onChange={(e) => setNewPostText(e.target.value)}
                        placeholder="Escribe el copy de tu publicación para enviarlo a todas las redes seleccionadas..."
                        className="w-full bg-white border border-slate-200 rounded-xl p-3 text-xs text-slate-900 placeholder-slate-500 focus:outline-none focus:border-blue-500"
                      />

                      {postMediaType === 'carousel' ? (
                        <textarea
                          rows={2}
                          value={carouselUrlsInput}
                          onChange={(e) => setCarouselUrlsInput(e.target.value)}
                          placeholder="Pega 2 a 10 URLs públicas de imágenes (separadas por coma o salto de línea)..."
                          className="w-full bg-white border border-slate-200 rounded-xl p-3 text-xs text-slate-900 placeholder-slate-500 focus:outline-none focus:border-blue-500"
                        />
                      ) : null}

                      {selectedTargets.some((t) => t.platform === 'WhatsApp') && user.mode !== 'demo' && (() => {
                        const waPhones = (data?.whatsappAccounts || []).flatMap((wa) =>
                          (wa.phones || [])
                            .filter((ph) => ph.id)
                            .map((ph) => ({
                              id: ph.id,
                              label: `${wa.name || 'WhatsApp Business'} · ${ph.display_phone_number || ph.id}`,
                            }))
                        );
                        const waTemplates = (data?.whatsappAccounts || []).flatMap((wa) => wa.templates || []);
                        return (
                          <div className="p-3 rounded-xl bg-[#FFF8D6] border-2 border-[#0B0B0F] space-y-2">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-[11px] font-extrabold text-[#0B0B0F]">
                                Configuración de envío por WhatsApp Business
                              </span>
                              {waPhones.length === 0 && (
                                <button
                                  type="button"
                                  onClick={() => setNetworkSidebarOpen(true)}
                                  className="text-[11px] font-extrabold text-[#0866FF] hover:underline cursor-pointer"
                                >
                                  Conectar mi número de WhatsApp →
                                </button>
                              )}
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 2xl:grid-cols-4 gap-2">
                              {waPhones.length > 0 ? (
                                <select
                                  value={whatsappPhoneId || waPhones[0].id}
                                  onChange={(e) => setWhatsappPhoneId(e.target.value)}
                                  className="bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-900"
                                >
                                  {waPhones.map((ph) => (
                                    <option key={ph.id} value={ph.id}>
                                      {ph.label}
                                    </option>
                                  ))}
                                </select>
                              ) : (
                                <input
                                  type="text"
                                  value={whatsappPhoneId}
                                  onChange={(e) => setWhatsappPhoneId(e.target.value)}
                                  placeholder="ID del número (Phone Number ID)"
                                  className="bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-900"
                                />
                              )}
                              <input
                                type="text"
                                value={whatsappTo}
                                onChange={(e) => setWhatsappTo(e.target.value)}
                                placeholder="WhatsApp cliente (ej. 584121234567)"
                                className="bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-900"
                              />
                              {waTemplates.length > 0 ? (
                                <select
                                  value={whatsappTemplate}
                                  onChange={(e) => {
                                    const tplName = e.target.value;
                                    setWhatsappTemplate(tplName);
                                    const found = waTemplates.find((t) => t.name === tplName);
                                    if (found?.language) setWhatsappTemplateLang(found.language);
                                  }}
                                  className="bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-900"
                                >
                                  <option value="">Texto libre (ventana 24h)</option>
                                  {waTemplates.map((tpl) => (
                                    <option key={`${tpl.name}_${tpl.language}`} value={tpl.name}>
                                      Plantilla: {tpl.name} ({tpl.language})
                                    </option>
                                  ))}
                                </select>
                              ) : (
                                <input
                                  type="text"
                                  value={whatsappTemplate}
                                  onChange={(e) => setWhatsappTemplate(e.target.value)}
                                  placeholder="Plantilla aprobada (opcional, ej. hello_world)"
                                  className="bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-900"
                                />
                              )}
                              <select
                                value={whatsappTemplateLang}
                                onChange={(e) => setWhatsappTemplateLang(e.target.value)}
                                className="bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-900"
                                aria-label="Idioma de plantilla WhatsApp"
                              >
                                <option value="es">Idioma: Español (es)</option>
                                <option value="es_MX">Idioma: Español MX (es_MX)</option>
                                <option value="en_US">Idioma: Inglés (en_US)</option>
                                <option value="pt_BR">Idioma: Portugués (pt_BR)</option>
                              </select>
                            </div>
                            {whatsappTemplate.trim() && (
                              <input
                                type="text"
                                value={whatsappTemplateParams}
                                onChange={(e) => setWhatsappTemplateParams(e.target.value)}
                                placeholder="Variables de plantilla {{1}}, {{2}} separadas por coma (opcional)"
                                className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-900"
                              />
                            )}
                            <p className="text-[10px] text-slate-600">
                              Escribe el número destino con código de país sin «+». Si inicias conversación fuera de 24h, Meta requiere el nombre de una plantilla aprobada.
                            </p>
                          </div>
                        );
                      })()}

                      <div
                        className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2"
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={(e) => {
                          e.preventDefault();
                          const f = e.dataTransfer?.files?.[0];
                          if (f) handleMediaUpload(f);
                        }}
                      >
                        <div className="flex-1 min-w-0 flex flex-wrap sm:flex-nowrap items-center gap-2 bg-white border border-slate-200 rounded-xl px-3 py-2">
                          <ImageIcon className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                          <input
                            type="url"
                            value={newPostImageUrl}
                            onChange={(e) => setNewPostImageUrl(e.target.value)}
                            placeholder={
                              postMediaType === 'reel'
                                ? 'URL pública del video (.mp4) o arrastra un archivo...'
                                : 'URL pública de imagen/media o arrastra un archivo...'
                            }
                            className="flex-1 min-w-[140px] bg-transparent text-xs text-slate-900 placeholder-slate-500 focus:outline-none"
                          />
                          <label className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-[11px] font-bold text-slate-700 cursor-pointer shrink-0">
                            {uploadingMedia ? 'Subiendo...' : 'Subir archivo'}
                            <input
                              type="file"
                              accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/quicktime"
                              className="hidden"
                              disabled={uploadingMedia}
                              onChange={(e) => {
                                const f = e.target.files?.[0];
                                if (f) handleMediaUpload(f);
                                e.target.value = '';
                              }}
                            />
                          </label>
                        </div>
                        <button
                          type="submit"
                          disabled={!newPostText.trim() || selectedTargets.length === 0 || submittingPost}
                          className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium flex items-center justify-center gap-1.5 transition disabled:opacity-40 cursor-pointer"
                        >
                          <Send className="w-3.5 h-3.5" /> {submittingPost ? 'Publicando...' : `Publicar en ${selectedTargets.length} destinos`}
                        </button>
                      </div>
                    </form>

                    <Suspense fallback={<PanelFallback />}>
                      <CalendarPanel
                        pages={data?.pages || []}
                        scheduledPosts={data?.scheduledPosts || []}
                        onRefresh={loadData}
                        showToast={showToast}
                      />
                    </Suspense>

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
                              className={`px-3 py-1.5 rounded-lg text-xs font-medium btn-tactile cursor-pointer ${networkFilter === tab.id
                                  ? tab.id === 'Facebook'
                                    ? 'bg-[#1877F2] text-white'
                                    : 'bg-[#0866FF] text-white'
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
                      {(data?.posts || []).filter((p) => networkFilter === 'all' || p.platform.toLowerCase().includes(networkFilter.toLowerCase())).length === 0 && (
                        <div className="glass-panel rounded-xl p-6 text-center text-xs text-slate-500">
                          No hay publicaciones registradas para este filtro todavía.
                        </div>
                      )}
                      {(data?.posts || [])
                        .filter((p) => networkFilter === 'all' || p.platform.toLowerCase().includes(networkFilter.toLowerCase()))
                        .map((post) => (
                          <div key={post.id} className="glass-panel rounded-xl p-4 sm:p-5 space-y-3">
                            <div className="flex flex-wrap items-center justify-between text-xs gap-2">
                              <span className="font-semibold text-slate-900 min-w-0 break-words">
                                {post.pageName} · <span className="text-[#0866FF]">{post.platform}</span>
                              </span>
                              <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                                <span className="text-slate-500 font-metric text-[11px]">
                                  {post.likes} likes · {post.commentsCount} com · {post.reach.toLocaleString('en-US')} alc
                                </span>
                                {post.permalink && (
                                  <a
                                    href={post.permalink}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="text-[11px] font-bold text-[#0866FF] hover:underline"
                                  >
                                    Ver original
                                  </a>
                                )}
                                <button
                                  type="button"
                                  onClick={() => {
                                    setNewPostText(post.message || '');
                                    setNewPostImageUrl(post.imageUrl || '');
                                    selectAllTargets();
                                    window.scrollTo({ top: 0, behavior: 'smooth' });
                                    showToast(`Publicación de ${post.platform} lista para cruzar/republicar en tus canales.`);
                                  }}
                                  className="px-2.5 py-1 rounded-lg bg-[#FFE600] border-2 border-[#0B0B0F] shadow-[2px_2px_0px_#0B0B0F] hover:bg-[#FFEA2B] text-[#0B0B0F] text-[11px] font-extrabold inline-flex items-center gap-1 btn-tactile cursor-pointer"
                                  title="Cruzar o republicar en otras redes"
                                >
                                  <Repeat2 className="w-3.5 h-3.5" /> Cruzar / Republicar
                                </button>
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
                                  className="p-1.5 rounded-lg bg-slate-100 hover:bg-rose-900/60 text-rose-500 cursor-pointer"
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
                                      <div className="flex items-center gap-2 min-w-0">
                                        <input
                                          type="text"
                                          value={replyDrafts[c.id] || ''}
                                          onChange={(e) =>
                                            setReplyDrafts((prev) => ({ ...prev, [c.id]: e.target.value }))
                                          }
                                          placeholder="Escribe una respuesta..."
                                          className="flex-1 min-w-0 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-900"
                                        />
                                        <button
                                          onClick={() => handleReplyComment(c.id, { platform: post.platform, pageId: post.pageId })}
                                          className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-medium cursor-pointer shrink-0"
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
                    <div className="glass-panel rounded-xl overflow-hidden grid grid-cols-1 md:grid-cols-3 min-h-[420px] md:min-h-[480px]">
                      {/* Lista de conversaciones */}
                      <div className="border-b md:border-b-0 md:border-r border-slate-200 divide-y divide-slate-200/70 max-h-60 md:max-h-[540px] overflow-y-auto">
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
                                      className="text-[11px] px-2.5 py-1 rounded-lg glass-subtle hover:bg-white/10 text-slate-600 truncate max-w-full sm:max-w-[260px] btn-tactile cursor-pointer"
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
                                  className="flex-1 min-w-0 bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
                                />
                                <button
                                  type="submit"
                                  disabled={!dmDraft.trim()}
                                  className="px-3.5 sm:px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium flex items-center gap-1.5 disabled:opacity-40 cursor-pointer shrink-0"
                                >
                                  <Send className="w-3.5 h-3.5" /> Enviar
                                </button>
                              </form>
                            </>
                          );
                        })()}
                      </div>
                    </div>

                    <Suspense fallback={<PanelFallback />}>
                      <LeadsCrmPanel
                        leads={data?.leads || []}
                        onRefresh={loadData}
                        showToast={showToast}
                      />
                    </Suspense>
                  </div>
                )}

                {/* TAB 5: AUTOMATIZACIÓN */}
                {activeTab === 'automation' && (
                  <Suspense fallback={<PanelFallback />}>
                    <AutomationPanel data={data} onRefresh={loadData} showToast={showToast} />
                  </Suspense>
                )}
                {/* TAB 5: ESTUDIO CREATIVO IA */}
                {activeTab === 'studio' && (
                  <Suspense fallback={<PanelFallback />}>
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
                        const targetPage = (data?.pages || []).find((pg) => pg.id === pageId) || (data?.pages || [])[0];
                        if (targetPage) {
                          setSelectedTargets([{ pageId: targetPage.id, pageName: targetPage.name, platform: 'Facebook' }]);
                        }
                        setNewPostText(copy);
                        setActiveTab('organic');
                        showToast('Copy cargado en el publicador; agrega una imagen o ajusta detalles.');
                      }}
                    />
                  </Suspense>
                )}
                {/* TAB 6: CENTRO BUSINESS SUITE (Operación + Redirección Meta) */}
                {activeTab === 'suite' && (
                  <Suspense fallback={<PanelFallback />}>
                    <BusinessSuiteHub
                      data={data}
                      onNavigateTab={(tab) => setActiveTab(tab)}
                      onOpenAssistant={() => setAssistantOpen(true)}
                    />
                  </Suspense>
                )}
              </>
            )}
          </div>

        </main>
      </div>

      {/* Barra lateral derecha: Menú de cuenta por red */}
      <NetworkAccountSidebar
        user={user}
        data={data}
        selectedNetwork={sidebarNetwork}
        onNavigateTab={(tab) => setActiveTab(tab)}
        onRefresh={loadData}
        showToast={showToast}
        mobileOpen={networkSidebarOpen}
        onCloseMobile={() => setNetworkSidebarOpen(false)}
      />

      {/* Asistente flotante animado estilo Office (globo personalizable) */}
      <Suspense fallback={null}>
        <PulSayMascot
          user={user}
          metaData={data}
          geminiConfigured={configStatus.geminiConfigured}
          open={assistantOpen}
          onToggleOpen={() => setAssistantOpen((v) => !v)}
          onExecuteAction={handleExecuteGeminiAction}
        />
      </Suspense>

      {/* Navegación móvil inferior */}
      <nav
        aria-label="Navegación móvil"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t-[2.5px] border-[#0B0B0F] px-1 pt-1.5 safe-bottom flex items-center gap-0.5 overflow-x-auto no-scrollbar"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              style={isActive ? { backgroundColor: item.accent, color: item.accentText } : undefined}
              className={`relative flex-1 min-w-[44px] min-h-[44px] px-0.5 py-1 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[9px] min-[400px]:text-[10px] font-bold btn-tactile cursor-pointer ${isActive ? 'border-2 border-[#0B0B0F] shadow-[2px_2px_0px_#0B0B0F]' : 'text-slate-600'
                }`}
            >
              {item.highlight && (
                <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-[#FF2A85] border border-[#0B0B0F]" />
              )}
              <Icon className="w-4 h-4 shrink-0" />
              <span className="leading-none whitespace-nowrap">{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}

function KpiCard({ icon, accent = '#FFE600', label, value, sub, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="glass-panel pop-card-interactive rounded-2xl p-3.5 sm:p-4 space-y-1.5 text-left w-full min-w-0 cursor-pointer"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] text-slate-600 font-bold uppercase tracking-wide truncate">{label}</span>
        <span
          style={{ backgroundColor: accent }}
          className="w-7 h-7 rounded-lg border-2 border-[#0B0B0F] flex items-center justify-center shrink-0"
        >
          {icon}
        </span>
      </div>
      <div className="font-metric text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight break-words">{value}</div>
      <div className="text-[11px] font-medium text-slate-500 break-words">{sub}</div>
    </button>
  );
}

function DonutCard({ title, subtitle, data = [], colors = [], prefix = '' }) {
  const sorted = [...data].sort((a, b) => b.value - a.value).slice(0, 5);
  const total = sorted.reduce((sum, item) => sum + item.value, 0);

  return (
    <div className="glass-panel rounded-xl p-4 sm:p-5 flex flex-col min-w-0">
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
                stroke="#0B0B0F"
                strokeWidth={2}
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
                  backgroundColor: '#FFFDF5',
                  border: '2px solid #0B0B0F',
                  boxShadow: '3px 3px 0px #0B0B0F',
                  borderRadius: '10px',
                  fontSize: '12px',
                  color: '#0B0B0F',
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
