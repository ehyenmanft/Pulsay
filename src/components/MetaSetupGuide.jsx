import React, { useState } from 'react';
import {
  CheckCircle2,
  Circle,
  ExternalLink,
  RefreshCw,
  BookOpen,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { api } from '../api';

export default function MetaSetupGuide({ data, onRefresh }) {
  const [expanded, setExpanded] = useState(true);

  const hasBusiness = (data?.businesses?.length || 0) > 0;
  const hasPages = (data?.pages?.length || 0) > 0;
  const hasInstagram = (data?.instagramProfiles?.length || 0) > 0;
  const hasAds = (data?.adAccounts?.length || 0) > 0;
  const hasWhatsApp = (data?.whatsappAccounts?.length || 0) > 0;
  const hasPosts = (data?.posts?.length || 0) > 0;

  const steps = [
    {
      num: 1,
      done: hasBusiness,
      title: 'Crear o abrir tu Portafolio Comercial (Business Manager)',
      officialNote:
        'Documentación Meta: Facebook Login for Business y los activos empresariales requieren un Portafolio Comercial donde seas administrador.',
      howTo: [
        'Abre Meta Business Suite y crea tu Portafolio Comercial con tu nombre y correo de negocio.',
        'Verifica tu correo electrónico empresarial si Meta te envía un enlace de confirmación.',
      ],
      linkLabel: 'Abrir Business Manager',
      linkUrl: 'https://business.facebook.com/overview',
    },
    {
      num: 2,
      done: hasPages,
      title: 'Agregar tu Página de Facebook y activar «Control Total»',
      officialNote:
        'Documentación Meta (/me/accounts): La API de Meta solo devuelve Páginas de Facebook donde el usuario tiene Control Total (Full Control) y las selecciona durante el inicio de sesión.',
      howTo: [
        'Ve a Configuración del negocio → Cuentas → Páginas y agrega o crea tu Página de Facebook.',
        'En la pestaña Personas de esa Página, selecciona tu usuario y activa el interruptor «Control total → Todo (Administrar)».',
      ],
      linkLabel: 'Configurar Páginas en Meta',
      linkUrl: 'https://business.facebook.com/settings/pages',
    },
    {
      num: 3,
      done: hasInstagram,
      title: 'Vincular Instagram Profesional (Empresa o Creador) a la Página',
      officialNote:
        'Documentación Instagram Graph API: Para leer publicaciones, estadísticas y DMs de Instagram por API, la cuenta debe ser Profesional y estar conectada a una Página de Facebook o al Portafolio.',
      howTo: [
        'En la app de Instagram: Configuración → Tipo de cuenta y herramientas → Cambiar a cuenta profesional (Empresa o Creador).',
        'En Meta Business Settings → Cuentas de Instagram, vincula tu perfil y asígnate Control Total (y conéctalo a tu Página de Facebook).',
      ],
      linkLabel: 'Configurar Instagram en Meta',
      linkUrl: 'https://business.facebook.com/settings/instagram-account-v2',
    },
    {
      num: 4,
      done: hasAds,
      title: 'Asignar tu Cuenta Publicitaria (Ads Manager)',
      officialNote:
        'Documentación Marketing API (/me/adaccounts): Necesitas rol de Administrador en la cuenta publicitaria para consultar gasto, ROAS, campañas y presupuestos.',
      howTo: [
        'Entra a Configuración del negocio → Cuentas → Cuentas publicitarias.',
        'Agrega o selecciona tu cuenta y asigna tu usuario con Control Total.',
      ],
      linkLabel: 'Configurar Cuentas Ads',
      linkUrl: 'https://business.facebook.com/settings/ad-accounts',
    },
    {
      num: 5,
      done: hasWhatsApp,
      title: 'Conectar tu número de WhatsApp Business',
      officialNote:
        'Documentación WhatsApp Cloud API: Tu cuenta de WhatsApp Business (WABA) debe estar vinculada a tu Portafolio Comercial para enviar mensajes desde PulSay.',
      howTo: [
        'Desde la barra lateral derecha (pestaña WhatsApp), pulsa «Conectar WhatsApp con Meta» y selecciona tu empresa y número.',
        'Si aún no tienes número en Business Manager, agrégalo en Cuentas de WhatsApp y vuelve a PulSay.',
      ],
      linkLabel: 'Configurar WhatsApp en Meta',
      linkUrl: 'https://business.facebook.com/settings/whatsapp-business-accounts',
    },
    {
      num: 6,
      done: hasPosts && hasPages,
      title: 'Re-autorizar en PulSay marcando todas las Páginas y Cuentas',
      officialNote:
        'Documentación OAuth 2.0: Si agregaste páginas o permisos después de iniciar sesión, debes volver a autorizar para que el nuevo token incluya esos activos.',
      howTo: [
        'Pulsa «Reconectar con permisos estándar» (o «Seleccionar páginas (Business)») aquí abajo.',
        'En la ventana de Meta, marca todas tus Páginas de Facebook, cuentas de Instagram y Cuentas publicitarias antes de continuar.',
      ],
      linkLabel: null,
      linkUrl: null,
    },
  ];

  const completedCount = steps.filter((s) => s.done).length;

  return (
    <section className="glass-panel rounded-2xl overflow-hidden bg-[#FFFDF5]">
      <div className="px-3.5 sm:px-5 py-3.5 border-b-2 border-[#0B0B0F] bg-[#00D4FF] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-2.5 min-w-0">
          <span className="w-8 h-8 rounded-lg bg-[#FFE600] border-2 border-[#0B0B0F] shadow-[2px_2px_0px_#0B0B0F] flex items-center justify-center shrink-0">
            <BookOpen className="w-4 h-4 text-[#0B0B0F]" />
          </span>
          <div className="min-w-0">
            <h3 className="font-display text-sm sm:text-base font-extrabold text-[#0B0B0F] flex flex-wrap items-center gap-2">
              <span>Guía Oficial Meta: Paso a Paso para Conectar Todo</span>
              <span className="font-metric text-[11px] px-2 py-0.5 rounded bg-white border-2 border-[#0B0B0F] shrink-0">
                {completedCount}/{steps.length} listos
              </span>
            </h3>
            <p className="text-[11px] font-bold text-[#0B0B0F]/80">
              Basada en la documentación oficial de Meta Graph API & Login for Business.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="px-3 py-1.5 rounded-lg bg-white border-2 border-[#0B0B0F] shadow-[2px_2px_0px_#0B0B0F] text-xs font-extrabold text-[#0B0B0F] flex items-center gap-1 btn-tactile cursor-pointer"
        >
          {expanded ? (
            <>
              Ocultar guía <ChevronUp className="w-3.5 h-3.5" />
            </>
          ) : (
            <>
              Ver paso a paso <ChevronDown className="w-3.5 h-3.5" />
            </>
          )}
        </button>
      </div>

      {expanded && (
        <div className="p-3.5 sm:p-5 space-y-3">
          {steps.map((st) => (
            <div
              key={st.num}
              className={`rounded-xl p-3.5 sm:p-4 border-2 border-[#0B0B0F] flex flex-col md:flex-row md:items-start justify-between gap-3 ${
                st.done ? 'bg-[#B8FF00]/25' : 'bg-white shadow-[3px_3px_0px_#0B0B0F]'
              }`}
            >
              <div className="space-y-1.5 flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  {st.done ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                  ) : (
                    <Circle className="w-4 h-4 text-[#FF2A85] shrink-0" />
                  )}
                  <span className="font-display text-xs sm:text-sm font-extrabold text-slate-900">
                    Paso {st.num}: {st.title}
                  </span>
                  <span
                    className={`text-[10px] font-extrabold px-2 py-0.5 rounded border border-[#0B0B0F] ${
                      st.done ? 'bg-[#B8FF00] text-[#0B0B0F]' : 'bg-[#FFE600] text-[#0B0B0F]'
                    }`}
                  >
                    {st.done ? 'Completado' : 'Pendiente'}
                  </span>
                </div>

                <p className="text-[11px] font-semibold text-slate-600">{st.officialNote}</p>

                <ul className="list-disc pl-5 text-xs text-slate-800 space-y-0.5">
                  {st.howTo.map((line, i) => (
                    <li key={i}>{line}</li>
                  ))}
                </ul>
              </div>

              {st.linkUrl ? (
                <a
                  href={st.linkUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-2 rounded-xl bg-[#FFFDF5] border-2 border-[#0B0B0F] shadow-[2px_2px_0px_#0B0B0F] hover:bg-[#FFE600] text-xs font-extrabold text-[#0B0B0F] inline-flex items-center gap-1.5 shrink-0 self-start btn-tactile"
                >
                  {st.linkLabel} <ExternalLink className="w-3.5 h-3.5" />
                </a>
              ) : (
                <div className="flex flex-wrap gap-2 shrink-0 self-start">
                  <button
                    type="button"
                    onClick={() => api.startMetaOAuth(true, true)}
                    className="px-3 py-2 rounded-xl pop-btn-primary text-xs btn-tactile cursor-pointer"
                  >
                    Reconectar estándar
                  </button>
                  <button
                    type="button"
                    onClick={() => api.startMetaOAuth(true, false)}
                    className="px-3 py-2 rounded-xl pop-btn-pink text-xs btn-tactile cursor-pointer"
                  >
                    Seleccionar páginas
                  </button>
                  <button
                    type="button"
                    onClick={onRefresh}
                    className="px-3 py-2 rounded-xl bg-white border-2 border-[#0B0B0F] shadow-[2px_2px_0px_#0B0B0F] hover:bg-[#00D4FF] text-xs font-extrabold text-[#0B0B0F] inline-flex items-center gap-1 btn-tactile cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> Verificar
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
