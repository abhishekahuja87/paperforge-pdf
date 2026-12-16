import React from 'react';

const rows = [0, 1, 2, 3, 4];

/** Drawing beside the home headline: the things the tools make (a PDF page, a sheet, a photo, a calculator and a QR code). Decoration only. */
export const HeroArt: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg viewBox="0 0 540 350" className={className} aria-hidden="true" focusable="false">
    {/* Spreadsheet, at the back */}
    <g transform="rotate(-7 130 150)">
      <rect x="24" y="52" width="226" height="182" rx="10" fill="#5f1d0a" opacity=".45" transform="translate(7 9)" />
      <rect x="24" y="52" width="226" height="182" rx="10" fill="#fff" />
      <path d="M24 62a10 10 0 0 1 10-10h206a10 10 0 0 1 10 10v24H24z" fill="#15803d" />
      <rect x="38" y="64" width="64" height="9" rx="4.5" fill="#fff" />
      {rows.map((r) => <path key={r} d={`M24 ${112 + r * 25}h226`} stroke="#e7e5e4" strokeWidth="1.5" />)}
      <path d="M98 86v148M162 86v148" stroke="#e7e5e4" strokeWidth="1.5" />
      {rows.map((r) => <g key={r}><rect x="36" y={95 + r * 25} width={[46, 34, 50, 40, 44][r]} height="7" rx="3.5" fill="#a8a29e" /><rect x="110" y={95 + r * 25} width="36" height="7" rx="3.5" fill="#d6d3d1" /><rect x="174" y={95 + r * 25} width={[30, 62, 46, 22, 54][r]} height="8" rx="2" fill="#4ade80" /></g>)}
    </g>
    {/* Photo */}
    <g transform="rotate(8 430 100)">
      <rect x="344" y="24" width="166" height="140" rx="8" fill="#5f1d0a" opacity=".45" transform="translate(6 9)" />
      <rect x="344" y="24" width="166" height="140" rx="8" fill="#fff" />
      <rect x="354" y="34" width="146" height="104" rx="3" fill="#7dd3fc" />
      <circle cx="468" cy="60" r="12" fill="#fef3c7" />
      <path d="M354 116l38-40 30 30 20-18 58 46a3 3 0 0 1-3 4H357a3 3 0 0 1-3-3z" fill="#0e7490" />
      <path d="M354 124c36-18 92-14 146 0v11a3 3 0 0 1-3 3H357a3 3 0 0 1-3-3z" fill="#155e75" />
    </g>
    {/* PDF page, in front */}
    <g transform="rotate(2 275 190)">
      <path d="M188 60h128l42 42v212a10 10 0 0 1-10 10H188a10 10 0 0 1-10-10V70a10 10 0 0 1 10-10z" fill="#5f1d0a" opacity=".5" transform="translate(8 11)" />
      <path d="M188 60h128l42 42v212a10 10 0 0 1-10 10H188a10 10 0 0 1-10-10V70a10 10 0 0 1 10-10z" fill="#fff" />
      <path d="M316 60l42 42h-34a8 8 0 0 1-8-8z" fill="#d6d3d1" />
      <rect x="198" y="82" width="54" height="24" rx="5" fill="#b91c1c" />
      <text x="225" y="99" textAnchor="middle" fontSize="14" fontWeight="700" fill="#fff" fontFamily="system-ui, sans-serif">PDF</text>
      <rect x="198" y="124" width="112" height="11" rx="5.5" fill="#44403c" />
      {[0, 1, 2, 3].map((r) => <rect key={r} x="198" y={148 + r * 16} width={[140, 132, 138, 92][r]} height="7" rx="3.5" fill="#d6d3d1" />)}
      <path d="M200 284c14-30 22-32 20-8s10 12 18-4 12-8 12 2 12 4 22-4" fill="none" stroke="#1d4ed8" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M198 298h92" stroke="#a8a29e" strokeWidth="1.5" />
      <circle cx="326" cy="276" r="18" fill="#15803d" /><path d="M317.500 276.500l6 6 11-12" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
    </g>
    {/* Calculator */}
    <g transform="rotate(-5 440 250)">
      <rect x="386" y="176" width="112" height="152" rx="13" fill="#5f1d0a" opacity=".5" transform="translate(6 9)" />
      <rect x="386" y="176" width="112" height="152" rx="13" fill="#292524" />
      <rect x="398" y="189" width="88" height="32" rx="5" fill="#d9f99d" />
      <text x="479" y="212" textAnchor="end" fontSize="19" fontWeight="600" fill="#1c1917" fontFamily="system-ui, sans-serif">25,000</text>
      {[0, 1, 2].map((r) => [0, 1, 2, 3].map((c) => <rect key={`${r}${c}`} x={398 + c * 23} y={232 + r * 29} width="19" height="22" rx="4.500" fill={c === 3 ? '#ea580c' : '#78716c'} />))}
    </g>
    {/* QR code */}
    <g transform="rotate(6 100 280)">
      <rect x="62" y="236" width="88" height="88" rx="9" fill="#5f1d0a" opacity=".5" transform="translate(5 8)" />
      <rect x="62" y="236" width="88" height="88" rx="9" fill="#fff" />
      {[[72, 246], [118, 246], [72, 292]].map(([x, y]) => <g key={`${x}${y}`} fill="none" stroke="#1c1917"><rect x={x + 2} y={y + 2} width="18" height="18" strokeWidth="4" /><rect x={x + 8} y={y + 8} width="6" height="6" fill="#1c1917" stroke="none" /></g>)}
      <path d="M100 248h8v8h-8zM102 264h10v8h-10zM74 276h8v8h-8zM90 274h8v10h-8zM118 276h8v8h-8zM132 274h8v10h-8zM102 284h10v8h-10zM118 292h8v8h-8zM130 300h10v14h-10zM102 302h8v12h-8zM116 308h8v6h-8z" fill="#1c1917" />
    </g>
  </svg>
);
