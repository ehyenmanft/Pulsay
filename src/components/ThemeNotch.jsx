import React from 'react';
import { Sun, Moon, Monitor } from 'lucide-react';

const OPTIONS = [
  { id: 'light', label: 'Claro', icon: Sun },
  { id: 'dark', label: 'Oscuro', icon: Moon },
  { id: 'system', label: 'Auto', icon: Monitor },
];

export default function ThemeNotch({ value, onChange }) {
  return (
    <div
      role="group"
      aria-label="Seleccionar tema"
      className="inline-flex items-center p-0.5 rounded-full bg-[#FFFDF5] border-2 border-[#0B0B0F] shadow-[2px_2px_0px_#0B0B0F] shrink-0"
    >
      {OPTIONS.map((opt) => {
        const Icon = opt.icon;
        const active = value === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => onChange(opt.id)}
            aria-pressed={active}
            title={opt.label}
            className={`px-2 sm:px-2.5 py-1 rounded-full text-[11px] font-bold flex items-center gap-1 transition-all cursor-pointer ${
              active
                ? 'bg-[#FFE600] text-[#0B0B0F] border border-[#0B0B0F] shadow-[1.5px_1.5px_0px_#0B0B0F]'
                : 'text-slate-700 hover:text-[#0B0B0F]'
            }`}
          >
            <Icon className="w-3 h-3 shrink-0" />
            <span className="hidden sm:inline">{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
