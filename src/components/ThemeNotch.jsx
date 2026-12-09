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
      className="inline-flex items-center p-0.5 rounded-full bg-slate-100 border border-slate-200"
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
            className={`px-2.5 py-1 rounded-full text-[11px] font-medium flex items-center gap-1 btn-tactile cursor-pointer ${
              active
                ? 'bg-[#0866FF] text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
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
