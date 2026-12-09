import React from 'react';

export default function BrandLogo({ size = 34 }) {
  return (
    <div
      style={{ width: size, height: size }}
      className="rounded-lg bg-[#0866FF] flex items-center justify-center shrink-0 shadow-xs"
    >
      <svg
        width={Math.round(size * 0.58)}
        height={Math.round(size * 0.58)}
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M2.5 12H6.5L9.5 5L13.5 19L16.5 9.5L18.5 12H21.5"
          stroke="#FFFFFF"
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}
