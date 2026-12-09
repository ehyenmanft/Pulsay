import React from 'react';

export default function BrandLogo({ size = 34 }) {
  return (
    <div
      style={{
        width: size,
        height: size,
        boxShadow: '3px 3px 0px #FF2A85',
      }}
      className="rounded-lg bg-[#FFE600] border-2 border-[#0B0B0F] flex items-center justify-center shrink-0 transition-transform duration-150 hover:-translate-x-0.5 hover:-translate-y-0.5"
    >
      <svg
        width={Math.round(size * 0.6)}
        height={Math.round(size * 0.6)}
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M2.5 12H6.5L9.5 5L13.5 19L16.5 9.5L18.5 12H21.5"
          stroke="#0B0B0F"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}
