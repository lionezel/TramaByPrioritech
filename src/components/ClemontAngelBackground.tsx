'use client';

import React from 'react';

/**
 * Light-mode Clemont.co-inspired background:
 * Warm Alabaster / Ivory / Marble canvas (#FAF8F5) with subtle Renaissance & Baroque
 * fine-line angel, cherub, and celestial halo engravings in soft sepia/stone (#7A6A53).
 */
export function ClemontAngelBackground() {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden select-none print:hidden bg-[#FAF8F5]"
    >
      {/* Subtle warm marble / parchment radial light wash */}
      <div
        className="absolute -top-32 left-1/2 -translate-x-1/2 w-[1100px] h-[550px] rounded-full opacity-60 blur-3xl"
        style={{
          background:
            'radial-gradient(circle, rgba(235,225,208,0.85) 0%, rgba(246,242,234,0.4) 55%, transparent 80%)',
        }}
      />
      <div
        className="absolute bottom-[-180px] right-[-120px] w-[750px] h-[750px] rounded-full opacity-50 blur-3xl"
        style={{
          background:
            'radial-gradient(circle, rgba(230,219,200,0.75) 0%, transparent 70%)',
        }}
      />
      <div
        className="absolute top-1/3 -left-32 w-[600px] h-[600px] rounded-full opacity-45 blur-3xl"
        style={{
          background:
            'radial-gradient(circle, rgba(233,223,205,0.7) 0%, transparent 70%)',
        }}
      />

      {/* Sacred Geometry & Celestial Halo (Center Background Watermark) */}
      <svg
        viewBox="0 0 1200 1200"
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[1150px] h-[1150px] text-[#7A6A53]/[0.075]"
        fill="none"
      >
        <circle cx="600" cy="600" r="520" stroke="currentColor" strokeWidth="1" strokeDasharray="6 10" />
        <circle cx="600" cy="600" r="460" stroke="currentColor" strokeWidth="0.8" />
        <circle cx="600" cy="600" r="340" stroke="currentColor" strokeWidth="0.8" strokeDasharray="3 8" />
        <circle cx="600" cy="600" r="220" stroke="currentColor" strokeWidth="0.6" />

        <line x1="600" y1="40" x2="600" y2="1160" stroke="currentColor" strokeWidth="0.6" />
        <line x1="40" y1="600" x2="1160" y2="600" stroke="currentColor" strokeWidth="0.6" />
        <line x1="204" y1="204" x2="996" y2="996" stroke="currentColor" strokeWidth="0.5" strokeDasharray="4 12" />
        <line x1="996" y1="204" x2="204" y2="996" stroke="currentColor" strokeWidth="0.5" strokeDasharray="4 12" />

        <polygon
          points="600,80 1120,600 600,1120 80,600"
          stroke="currentColor"
          strokeWidth="0.75"
        />
      </svg>

      {/* Left Classical Renaissance Angel & Spread Wings Engraving */}
      <svg
        viewBox="0 0 600 800"
        className="absolute -left-16 top-14 w-[520px] h-[700px] text-[#6E5D46]/[0.085]"
        fill="none"
      >
        {/* Halo with rays */}
        <circle cx="300" cy="170" r="58" stroke="currentColor" strokeWidth="1.2" />
        <circle cx="300" cy="170" r="46" stroke="currentColor" strokeWidth="0.8" strokeDasharray="3 5" />
        <path
          d="M300 92 L300 72 M355 115 L370 100 M245 115 L230 100 M378 170 L398 170 M222 170 L202 170"
          stroke="currentColor"
          strokeWidth="1.1"
        />

        {/* Majestic Left Wing (Multi-layered Baroque Feathers) */}
        <path
          d="M265 230 C190 155, 75 110, 15 95 C45 160, 85 215, 150 245 C75 225, 35 205, 10 185 C45 245, 95 285, 175 305 C105 295, 55 280, 25 265 C65 320, 125 355, 200 365 C140 365, 95 360, 60 350 C105 395, 165 420, 235 420 C190 435, 145 445, 110 445 C160 475, 220 480, 265 460"
          stroke="currentColor"
          strokeWidth="1.35"
          strokeLinecap="round"
        />
        <path
          d="M250 250 C185 190, 110 150, 50 135 M245 275 C180 235, 115 205, 55 195 M245 305 C185 280, 125 265, 70 255 M248 335 C195 325, 145 315, 95 310 M255 370 C210 370, 165 370, 120 368"
          stroke="currentColor"
          strokeWidth="0.85"
          strokeDasharray="2 4"
        />

        {/* Majestic Right Wing */}
        <path
          d="M335 230 C410 155, 525 110, 585 95 C555 160, 515 215, 450 245 C525 225, 565 205, 590 185 C555 245, 505 285, 425 305 C495 295, 545 280, 575 265 C535 320, 475 355, 400 365 C460 365, 505 360, 540 350 C495 395, 435 420, 365 420 C410 435, 455 445, 490 445 C440 475, 380 480, 335 460"
          stroke="currentColor"
          strokeWidth="1.35"
          strokeLinecap="round"
        />
        <path
          d="M350 250 C415 190, 490 150, 550 135 M355 275 C420 235, 485 205, 545 195 M355 305 C415 280, 475 265, 530 255 M352 335 C405 325, 455 315, 505 310 M345 370 C390 370, 435 370, 480 368"
          stroke="currentColor"
          strokeWidth="0.85"
          strokeDasharray="2 4"
        />

        {/* Classical Angelic Silhouette & Flowing Robe Drapery */}
        <ellipse cx="300" cy="172" rx="22" ry="27" stroke="currentColor" strokeWidth="1.2" />
        <path
          d="M272 225 C285 212, 315 212, 328 225 L348 355 C365 465, 385 575, 405 680 L195 680 C215 575, 235 465, 252 355 Z"
          stroke="currentColor"
          strokeWidth="1.15"
        />
        <path
          d="M285 235 C275 340, 255 480, 230 680 M315 235 C325 340, 345 480, 370 680 M300 265 L300 680"
          stroke="currentColor"
          strokeWidth="0.8"
        />
        {/* 4-Point Celestial Star at Heart */}
        <path
          d="M300 235 L305 255 L325 260 L305 265 L300 285 L295 265 L275 260 L295 255 Z"
          stroke="currentColor"
          strokeWidth="1.1"
        />
      </svg>

      {/* Right Classical Cherub / Angelic Wing Emblem */}
      <svg
        viewBox="0 0 600 800"
        className="absolute -right-20 bottom-0 w-[540px] h-[720px] text-[#6E5D46]/[0.08] scale-x-[-1]"
        fill="none"
      >
        <circle cx="300" cy="170" r="64" stroke="currentColor" strokeWidth="1" />
        <circle cx="300" cy="170" r="50" stroke="currentColor" strokeWidth="0.75" strokeDasharray="4 6" />
        <path
          d="M265 230 C190 155, 75 110, 15 95 C45 160, 85 215, 150 245 C75 225, 35 205, 10 185 C45 245, 95 285, 175 305 C105 295, 55 280, 25 265 C65 320, 125 355, 200 365 C140 365, 95 360, 60 350 C105 395, 165 420, 235 420"
          stroke="currentColor"
          strokeWidth="1.25"
          strokeLinecap="round"
        />
        <path
          d="M335 230 C410 155, 525 110, 585 95 C555 160, 515 215, 450 245 C525 225, 565 205, 590 185 C555 245, 505 285, 425 305 C495 295, 545 280, 575 265 C535 320, 475 355, 400 365 C460 365, 505 360, 540 350 C495 395, 435 420, 365 420"
          stroke="currentColor"
          strokeWidth="1.25"
          strokeLinecap="round"
        />
        <ellipse cx="300" cy="172" rx="22" ry="27" stroke="currentColor" strokeWidth="1.15" />
        <path
          d="M272 225 C285 212, 315 212, 328 225 L348 355 C365 465, 385 575, 405 680 L195 680 C215 575, 235 465, 252 355 Z"
          stroke="currentColor"
          strokeWidth="1.05"
        />
      </svg>

      {/* Top Centered Subtle Winged Crest Watermark */}
      <svg
        viewBox="0 0 500 120"
        className="absolute top-20 left-1/2 -translate-x-1/2 w-[480px] h-[115px] text-[#7A6A53]/[0.09]"
        fill="none"
      >
        <path
          d="M250 30 L255 50 L275 55 L255 60 L250 80 L245 60 L225 55 L245 50 Z"
          stroke="currentColor"
          strokeWidth="1.3"
        />
        <circle cx="250" cy="55" r="28" stroke="currentColor" strokeWidth="1" />
        <path
          d="M215 55 C175 30, 105 20, 30 25 C75 45, 130 55, 195 60 C135 65, 85 75, 45 90 C105 85, 165 75, 215 65"
          stroke="currentColor"
          strokeWidth="1.2"
        />
        <path
          d="M285 55 C325 30, 395 20, 470 25 C425 45, 370 55, 305 60 C365 65, 415 75, 455 90 C395 85, 335 75, 285 65"
          stroke="currentColor"
          strokeWidth="1.2"
        />
      </svg>
    </div>
  );
}

/**
 * Small inline Clemont-style Winged Emblem for headers and cards.
 */
export function ClemontWingCrest({ className = 'w-28 h-7 text-[#8C734B]' }: { className?: string }) {
  return (
    <svg viewBox="0 0 240 50" fill="none" className={className}>
      <path
        d="M120 8 L123 21 L136 24 L123 27 L120 40 L117 27 L104 24 L117 21 Z"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <circle cx="120" cy="24" r="14" stroke="currentColor" strokeWidth="1.1" strokeDasharray="2 3" />
      <path
        d="M100 22 C75 10, 35 6, 4 10 C28 20, 60 25, 94 26 C62 29, 34 34, 14 42 C46 39, 76 33, 100 28"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
      <path
        d="M140 22 C165 10, 205 6, 236 10 C212 20, 180 25, 146 26 C178 29, 206 34, 226 42 C194 39, 164 33, 140 28"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
    </svg>
  );
}
