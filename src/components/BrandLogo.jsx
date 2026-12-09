import React from 'react';

export default function BrandLogo({ size = 36 }) {
  return (
    <div
      style={{ width: size, height: size }}
      className="rounded-xl glass-panel flex items-center justify-center shrink-0 relative overflow-hidden"
    >
      <div className="absolute inset-0 bg-gradient-to-br from-[#0866FF]/20 via-[#833AB4]/15 to-[#E1306C]/20 pointer-events-none" />
      <svg
        width={Math.round(size * 0.6)}
        height={Math.round(size * 0.6)}
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="relative z-10"
      >
        <defs>
          <linearGradient id="pulsayStroke" x1="2" y1="12" x2="22" y2="12" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0866FF" />
            <stop offset="55%" stopColor="#A855F7" />
            <stop offset="100%" stopColor="#E1306C" />
          </linearGradient>
        </defs>
        <path
          d="M2.5 12H6.5L9.5 5.5L13.5 18.5L16.5 9.5L18.5 12H21.5"
          stroke="url(#pulsayStroke)"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="21.5" cy="12" r="1.5" fill="#E1306C" />
      </svg>
    </div>
  );
}
