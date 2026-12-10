import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ShieldCheck, X } from 'lucide-react';

const PERMISSION_LABELS = {
  public_profile: 'Perfil público',
  email: 'Correo electrónico',
  read_insights: 'Ver estadísticas',
  publish_video: 'Publicar videos',
  catalog_management: 'Gestionar catálogos',
  private_computation_access: 'Cómputo privado',
  threads_business_basic: 'Perfil Threads',
  threads_basic: 'Perfil Threads',
  threads_content_publish: 'Publicar en Threads',
  threads_manage_insights: 'Estadísticas Threads',
  threads_manage_replies: 'Respuestas Threads',
  threads_read_replies: 'Leer respuestas Threads',
  agentic_checkout_account_linking: 'Vincular checkout',
  live_shopping_manage_video: 'Videos Live Shopping',
  pages_manage_cta: 'Botones CTA',
  pages_manage_instant_articles: 'Artículos instantáneos',
  pages_show_list: 'Listar páginas',
  read_page_mailboxes: 'Bandeja de páginas',
  ads_management: 'Gestionar anuncios',
  ads_read: 'Leer anuncios',
  business_management: 'Portafolio comercial',
  pages_messaging: 'Mensajes de páginas',
  pages_messaging_phone_number: 'Teléfono en mensajes',
  instagram_basic: 'Perfil Instagram',
  instagram_manage_comments: 'Comentarios IG',
  instagram_manage_insights: 'Estadísticas IG',
  instagram_content_publish: 'Publicar en IG',
  leads_retrieval: 'Captar leads',
  whatsapp_business_management: 'Cuentas WhatsApp',
  instagram_manage_messages: 'Mensajes IG',
  attribution_read: 'Leer atribución',
  page_events: 'Eventos de página',
  pages_read_engagement: 'Interacción páginas',
  pages_manage_metadata: 'Configurar páginas',
  pages_read_user_content: 'Contenido de fans',
  pages_manage_ads: 'Anuncios de páginas',
  pages_manage_posts: 'Publicar en páginas',
  pages_manage_engagement: 'Gestionar interacción',
  whatsapp_business_messaging: 'Mensajes WhatsApp',
  whatsapp_business_manage_events: 'Eventos WhatsApp',
  instagram_shopping_tag_products: 'Etiquetar productos IG',
  instagram_branded_content_brand: 'Contenido marca IG',
  instagram_branded_content_creator: 'Creador marca IG',
  instagram_branded_content_ads_brand: 'Anuncios marca IG',
  instagram_manage_events: 'Eventos IG',
  instagram_manage_upcoming_events: 'Próximos eventos IG',
  manage_app_solution: 'Soluciones de app',
  pages_utility_messaging: 'Mensajes utilitarios',
  instagram_manage_contents: 'Contenido IG',
  instagram_creator_marketplace_discovery: 'Creadores IG',
  publish_pages: 'Publicar en páginas',
};

export function formatPermissionLabel(code) {
  const key = String(code || '').trim().toLowerCase();
  if (!key) return '';
  if (PERMISSION_LABELS[key]) return PERMISSION_LABELS[key];
  const words = key.replace(/_/g, ' ').trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

export default function ActivePermissionsField({
  permissions = [],
  emptyText = 'Perfil público (solo lectura)',
  className = 'font-medium text-slate-700',
}) {
  const [open, setOpen] = useState(false);
  const [isOverflowing, setIsOverflowing] = useState(false);
  const textRef = useRef(null);

  const items = useMemo(() => {
    const seen = new Set();
    return (Array.isArray(permissions) ? permissions : [])
      .map((raw) => String(raw || '').trim())
      .filter(Boolean)
      .map((code) => ({
        code,
        label: formatPermissionLabel(code),
      }))
      .filter((item) => {
        if (seen.has(item.code)) return false;
        seen.add(item.code);
        return true;
      });
  }, [permissions]);

  const joinedLabels = useMemo(
    () => (items.length > 0 ? items.map((i) => i.label).join(', ') : emptyText),
    [items, emptyText]
  );

  useEffect(() => {
    const el = textRef.current;
    if (!el) return undefined;

    const checkOverflow = () => {
      setIsOverflowing(items.length > 0 && el.scrollWidth > el.clientWidth + 1);
    };

    checkOverflow();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(checkOverflow);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', checkOverflow);
    return () => window.removeEventListener('resize', checkOverflow);
  }, [joinedLabels, items.length]);

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  return (
    <>
      <div className={`flex items-baseline min-w-0 max-w-full ${className}`}>
        <span
          ref={textRef}
          className={isOverflowing ? 'min-w-0 overflow-hidden whitespace-nowrap' : 'min-w-0 truncate'}
        >
          {joinedLabels}
        </span>
        {isOverflowing && (
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="shrink-0 whitespace-nowrap font-bold text-[#7C3AED] hover:text-[#FF2A85] underline decoration-dotted underline-offset-2 transition-colors ml-0.5 cursor-pointer"
          >
            .... ver más
          </button>
        )}
      </div>

      {open && (
        <div
          className="fixed inset-0 z-50 bg-[#0B0B0F]/60 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-lg max-h-[80vh] flex flex-col rounded-2xl bg-[#FFFDF5] border-2 border-[#0B0B0F] shadow-[6px_6px_0px_#0B0B0F] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 bg-[#FFE838] border-b-2 border-[#0B0B0F] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <ShieldCheck className="w-4 h-4 text-[#0B0B0F] shrink-0" />
                <h3 className="text-sm font-black text-[#0B0B0F] truncate">
                  Permisos activos ({items.length})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1 rounded-lg bg-white border-2 border-[#0B0B0F] text-[#0B0B0F] hover:bg-[#FF2A85] hover:text-white transition-colors"
                aria-label="Cerrar permisos"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto flex flex-wrap gap-2">
              {items.map((item) => (
                <span
                  key={item.code}
                  className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-bold bg-white text-slate-900 border-2 border-[#0B0B0F] shadow-[2px_2px_0px_#0B0B0F]"
                >
                  {item.label}
                </span>
              ))}
            </div>

            <div className="px-4 py-2.5 bg-white border-t-2 border-[#0B0B0F] flex justify-end">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="px-3.5 py-1.5 rounded-xl text-xs font-extrabold bg-[#0B0B0F] text-white hover:bg-[#FF2A85] transition-colors"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
