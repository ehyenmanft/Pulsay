import React from 'react';

const BRAND_WORD_RE = /(?<!\.)\b(Meta|Facebook)\b(?!\.)/g;

export function BrandWord({ word }) {
  if (word === 'Facebook') {
    return <span className="pop-mark-facebook">{word}</span>;
  }
  return <span className="pop-mark-meta">{word}</span>;
}

export default function BrandText({ text }) {
  if (typeof text !== 'string' || !text) return text ?? null;

  const parts = text.split(BRAND_WORD_RE);
  if (parts.length === 1) return text;

  return parts.map((part, idx) => {
    if (part === 'Meta') {
      return (
        <span key={idx} className="pop-mark-meta">
          Meta
        </span>
      );
    }
    if (part === 'Facebook') {
      return (
        <span key={idx} className="pop-mark-facebook">
          Facebook
        </span>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}
