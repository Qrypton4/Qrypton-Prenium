"use client";

// components/tarifs/PromoDecor.tsx
// Décorations de l'offre de Noël (SVG uniquement, aucune image externe) :
// cadeau rouge avec éclats de lumière en haut à droite + quelques flocons,
// et badge de remise. Affichés uniquement quand lib/promo.ts dit que l'offre
// est active. Calque non cliquable, découpé aux coins arrondis de la carte :
// aucune incidence sur la hauteur ni sur le contenu de la carte.

import { useId } from "react";

export function PromoDecor({ strong = false }: { strong?: boolean }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const glowId = `xmasglow${uid}`;
  const size = strong ? 108 : 96;

  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 overflow-hidden pointer-events-none"
      style={{ borderRadius: "inherit" }}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 96 96"
        style={{
          position: "absolute",
          top: strong ? -6 : -2,
          right: strong ? -4 : 0,
        }}
      >
        <defs>
          <radialGradient
            id={glowId}
            cx="62"
            cy="34"
            r={strong ? 36 : 34}
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0" stopColor="#E5484D" stopOpacity={strong ? 0.5 : 0.42} />
            <stop offset="1" stopColor="#E5484D" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="62" cy="34" r={strong ? 36 : 34} fill={`url(#${glowId})`} />

        <g stroke="#FF8A92" strokeWidth="1.2" strokeLinecap="round" opacity={strong ? 0.6 : 0.5}>
          <line x1="62" y1="6" x2="62" y2="11" />
          <line x1="82" y1="14" x2="78.5" y2="17.5" />
          <line x1="90" y1="34" x2="85" y2="34" />
          <line x1="42" y1="14" x2="45.5" y2="17.5" />
          <line x1="34" y1="34" x2="39" y2="34" />
        </g>

        <rect x="51" y="31" width="22" height="17" rx="2" fill="#D92D3F" />
        <rect x="48" y="25" width="28" height="8" rx="2" fill="#EE4457" />
        <rect x="60" y="25" width="4" height="23" fill="#F4F6FB" />
        <path d="M62 25 C53 13 46 22 62 25 Z" fill="#F4F6FB" />
        <path d="M62 25 C71 13 78 22 62 25 Z" fill="#F4F6FB" />

        <g stroke="#DCE6FF" strokeWidth="1" strokeLinecap="round" opacity="0.75">
          <path d="M50 61v6M47 64h6M47.4 61.4l5.2 5.2M52.6 61.4l-5.2 5.2" />
          <path d="M76 66v5M73.5 68.5h5M74 66.5l4 4M78 66.5l-4 4" />
          <path d="M62 78v4M60 80h4" />
        </g>
        <g fill="#DCE6FF" opacity="0.6">
          <circle cx="86" cy="56" r="1.2" />
          <circle cx="40" cy="76" r="1.1" />
          <circle cx="70" cy="86" r="1" />
          <circle cx="57" cy="70" r="0.9" />
        </g>
      </svg>
    </div>
  );
}

export function PromoBadge({
  percent,
  strong = false,
}: {
  percent: number;
  strong?: boolean;
}) {
  return strong ? (
    <span
      className="font-mono text-[12.5px] font-semibold text-white bg-[#E5484D] rounded-full px-2.5 py-[3px] shadow-[0_4px_14px_-4px_rgba(229,72,77,0.7)]"
    >
      -{percent} %
    </span>
  ) : (
    <span
      className="font-mono text-[11px] font-semibold text-[#FFA3AA] rounded-full px-2 py-[2px] border"
      style={{
        background: "rgba(229,72,77,0.16)",
        borderColor: "rgba(229,72,77,0.55)",
      }}
    >
      -{percent} %
    </span>
  );
}

export function formatPromoEUR(n: number): string {
  return n.toLocaleString("fr-FR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}
