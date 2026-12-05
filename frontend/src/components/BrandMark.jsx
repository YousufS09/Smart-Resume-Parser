import React from 'react';

// Document with a highlighter stroke: the brand mark
const BrandMark = () => (
  <svg className="brand-mark" viewBox="0 0 32 32" aria-hidden="true">
    <rect x="6" y="3" width="20" height="26" rx="3" className="brand-mark-page" />
    <rect x="9" y="11" width="14" height="5" rx="1" className="brand-mark-highlight" />
    <path d="M10 13.5h12M10 20h12M10 24h8" className="brand-mark-lines" />
  </svg>
);

export default BrandMark;
