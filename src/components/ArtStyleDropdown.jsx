import React, { useEffect, useRef, useState } from 'react';
import { Palette, ChevronDown, Check } from 'lucide-react';
import { ART_MOVEMENTS, ART_STYLES } from '../artStyles';

export default function ArtStyleDropdown({ value = 'warhol', onChange }) {
  const [open, setOpen] = useState(false);
  const [menuStyle, setMenuStyle] = useState({});
  const containerRef = useRef(null);

  const current = ART_STYLES.find((s) => s.id === value) || ART_STYLES.find((s) => s.id === 'warhol');

  const updateMenuPosition = () => {
    if (!containerRef.current || typeof window === 'undefined') return;
    const rect = containerRef.current.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const top = Math.min(rect.bottom + 8, vh - 180);
    if (vw < 640) {
      setMenuStyle({
        position: 'fixed',
        top,
        left: 12,
        right: 12,
        maxHeight: Math.max(200, vh - top - 16),
      });
    } else {
      const menuW = 320;
      const left = Math.max(12, Math.min(rect.right - menuW, vw - menuW - 12));
      setMenuStyle({
        position: 'fixed',
        top,
        left,
        width: menuW,
        maxHeight: Math.max(220, vh - top - 16),
      });
    }
  };

  useEffect(() => {
    if (!open) return;
    updateMenuPosition();
    window.addEventListener('resize', updateMenuPosition);
    window.addEventListener('scroll', updateMenuPosition, true);
    return () => {
      window.removeEventListener('resize', updateMenuPosition);
      window.removeEventListener('scroll', updateMenuPosition, true);
    };
  }, [open]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="listbox"
        title={`Estilo actual: ${current.fullName} (${current.movement})`}
        className="px-2 sm:px-2.5 py-1 rounded-full bg-white border-2 border-[#0B0B0F] shadow-[2px_2px_0px_#0B0B0F] hover:bg-[#FFF8D6] text-[11px] font-extrabold text-slate-900 inline-flex items-center gap-1 sm:gap-1.5 btn-tactile cursor-pointer shrink-0"
      >
        <Palette className="w-3.5 h-3.5 shrink-0" />
        <span className="hidden sm:inline text-slate-500 font-bold">Estilo:</span>
        <span className="hidden min-[380px]:inline truncate max-w-[90px] sm:max-w-none">{current.surname}</span>
        <span
          className="min-[380px]:hidden w-2.5 h-2.5 rounded-full border border-[#0B0B0F] shrink-0"
          style={{ backgroundColor: current.light.a1 }}
          aria-hidden="true"
        />
        <span className="hidden md:inline-flex items-center gap-0.5 ml-0.5">
          <span className="w-2 h-2 rounded-full border border-[#0B0B0F]" style={{ backgroundColor: current.light.a1 }} />
          <span className="w-2 h-2 rounded-full border border-[#0B0B0F]" style={{ backgroundColor: current.light.a2 }} />
          <span className="w-2 h-2 rounded-full border border-[#0B0B0F]" style={{ backgroundColor: current.light.a3 }} />
        </span>
        <ChevronDown className={`w-3 h-3 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label="Seleccionar estilo artístico"
          style={menuStyle}
          className="overflow-y-auto glass-dock rounded-2xl p-2.5 z-50 space-y-3"
        >
          <div className="px-2 py-1 border-b border-slate-200 flex items-center justify-between">
            <span className="font-display text-xs font-extrabold text-slate-900">
              Estilo Artístico (Siglo XX)
            </span>
            <span className="text-[10px] font-bold text-slate-500">Claro & Oscuro</span>
          </div>

          {ART_MOVEMENTS.map((groupName) => {
            const items = ART_STYLES.filter((s) => s.group === groupName);
            return (
              <div key={groupName} className="space-y-1">
                <div className="px-2 text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                  {groupName}
                </div>
                <div className="grid grid-cols-1 gap-1">
                  {items.map((st) => {
                    const active = st.id === current.id;
                    return (
                      <button
                        key={st.id}
                        type="button"
                        role="option"
                        aria-selected={active}
                        onClick={() => {
                          onChange(st.id);
                          setOpen(false);
                        }}
                        className={`w-full px-2.5 py-1.5 rounded-xl text-left flex items-center justify-between gap-2 border-2 transition-all cursor-pointer ${
                          active
                            ? 'bg-[#FFE600] text-[#0B0B0F] border-[#0B0B0F] shadow-[2px_2px_0px_#0B0B0F]'
                            : 'bg-transparent border-transparent hover:bg-[#FFF8D6] hover:border-[#0B0B0F] text-slate-900'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-extrabold flex items-center gap-1.5">
                            <span>{st.surname}</span>
                            {active && <Check className="w-3 h-3 shrink-0" />}
                          </div>
                          <div className="text-[10px] font-medium text-slate-600 truncate">
                            {st.fullName} · {st.movement}
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <span className="w-3 h-3 rounded-full border border-[#0B0B0F]" style={{ backgroundColor: st.light.a1 }} />
                          <span className="w-3 h-3 rounded-full border border-[#0B0B0F]" style={{ backgroundColor: st.light.a2 }} />
                          <span className="w-3 h-3 rounded-full border border-[#0B0B0F]" style={{ backgroundColor: st.light.a3 }} />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
