"use client";

// components/PromoBanner.tsx
// Offre de fin d'année : bandeau défilant au-dessus du header + neige très
// légère qui tombe du bandeau sur le bouton menu, le logo et l'icône profil.
// Tout est piloté par lib/promo.ts (dates, activation). Hors fenêtre de promo
// les deux composants ne rendent rien. 100 % CSS/SVG, aucun clic capté
// (pointer-events: none), aucune image, logo non modifié.

import { useEffect, useState } from "react";
import type { CSSProperties } from "react";
import { isPromoActive } from "@/lib/promo";

const BANNER_TEXT =
  "🎁 OFFRE DE FIN D'ANNÉE QRYPTON — JUSQU'À -30 % ✦ -20 % SUR 6 MOIS ✦ -30 % SUR 12 MOIS ✦ TOUS LES MODULES QRYPTON ✦ OFFRE JUSQU'AU 3 JANVIER 2027 ❄️";
const BANNER_TEXT_SHORT = "🎁 OFFRE DE FIN D'ANNÉE — JUSQU'À -30 % · JUSQU'AU 3 JANVIER 2027 ❄️";

// Se re-vérifie chaque minute : si l'onglet reste ouvert au passage du
// 3 janvier 23:59:59, le bandeau et la neige disparaissent seuls.
function usePromoActive(): boolean {
  const [active, setActive] = useState<boolean>(() => isPromoActive());
  useEffect(() => {
    setActive(isPromoActive());
    const id = setInterval(() => setActive(isPromoActive()), 60_000);
    return () => clearInterval(id);
  }, []);
  return active;
}

const BANNER_CSS = `
.xmas-bar{position:relative;height:28px;overflow:hidden;display:flex;align-items:center;background:linear-gradient(90deg,#3b0f18,#5c1522 50%,#3b0f18);border-bottom:1px solid rgba(229,72,77,.35);color:#FFD9DC;font-family:'IBM Plex Mono',ui-monospace,monospace;font-size:10.5px;font-weight:500;letter-spacing:.12em;white-space:nowrap;user-select:none}
.xmas-track{display:flex;width:max-content;animation:xmas-scroll 80s linear infinite;will-change:transform}
.xmas-group{display:flex;flex-shrink:0}
.xmas-item{padding-right:3rem}
.xmas-static{display:none;width:100%;text-align:center;overflow:hidden;text-overflow:ellipsis;padding:0 12px}
@keyframes xmas-scroll{from{transform:translateX(0)}to{transform:translateX(-50%)}}
@media (hover:hover){.xmas-bar:hover .xmas-track{animation-play-state:paused}}
@media (prefers-reduced-motion:reduce){.xmas-track{display:none}.xmas-static{display:block}}
`;

export function PromoBanner() {
  const active = usePromoActive();
  if (!active) return null;

  const group = (hidden: boolean) => (
    <div className="xmas-group" aria-hidden={hidden || undefined}>
      {[0, 1, 2].map((i) => (
        <span key={i} className="xmas-item">
          {BANNER_TEXT}
        </span>
      ))}
    </div>
  );

  return (
    <div className="xmas-bar" role="note" aria-label={BANNER_TEXT_SHORT}>
      <style>{BANNER_CSS}</style>
      <div className="xmas-track">
        {group(false)}
        {group(true)}
      </div>
      <div className="xmas-static" aria-hidden="true">
        {BANNER_TEXT_SHORT}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Neige : flocons minuscules et translucides. Certains « atterrissent » sur le
// bord supérieur du bouton menu, du logo et de l'icône profil (là où se
// trouve aussi un petit liseré de neige fixe), les autres traversent le header.
// ---------------------------------------------------------------------------

type Flake = {
  side: "l" | "c" | "r" | "x";
  off: number; // px (l, c, r) ou % (x)
  size: number;
  dur: number;
  delay: number;
  dx: number;
  fall: number; // distance de chute en px
};

const LAND = 42; // bord supérieur des icônes : 28px bandeau + 16px de marge − 2px
const THROUGH = 96;

const FLAKES: Flake[] = [
  { side: "l", off: 6, size: 2.5, dur: 9, delay: -1, dx: 2, fall: LAND },
  { side: "l", off: 17, size: 2, dur: 11, delay: -6, dx: -2, fall: LAND },
  { side: "l", off: 28, size: 2.5, dur: 8, delay: -4, dx: 1, fall: LAND },
  { side: "c", off: -34, size: 2, dur: 10, delay: -2, dx: 2, fall: LAND },
  { side: "c", off: -10, size: 2.5, dur: 12, delay: -8, dx: -1, fall: LAND },
  { side: "c", off: 14, size: 2, dur: 9, delay: -5, dx: 2, fall: LAND },
  { side: "c", off: 36, size: 2.5, dur: 11, delay: -3, dx: -2, fall: LAND },
  { side: "r", off: 6, size: 2, dur: 10, delay: -7, dx: 1, fall: LAND },
  { side: "r", off: 18, size: 2.5, dur: 8, delay: -2, dx: -2, fall: LAND },
  { side: "r", off: 29, size: 2, dur: 12, delay: -9, dx: 2, fall: LAND },
  { side: "x", off: 14, size: 2, dur: 12, delay: -3, dx: 6, fall: THROUGH },
  { side: "x", off: 29, size: 2.5, dur: 10, delay: -7, dx: -5, fall: THROUGH },
  { side: "x", off: 43, size: 2, dur: 13, delay: -1, dx: 5, fall: THROUGH },
  { side: "x", off: 60, size: 2.5, dur: 11, delay: -9, dx: -6, fall: THROUGH },
  { side: "x", off: 74, size: 2, dur: 12, delay: -5, dx: 4, fall: THROUGH },
  { side: "x", off: 91, size: 2.5, dur: 10, delay: -2, dx: -4, fall: THROUGH },
];

const SNOW_CSS = `
.xmas-snow{--xp:1.5rem;position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:5}
@media (min-width:768px){.xmas-snow{--xp:3rem}}
.xmas-flake{position:absolute;top:0;border-radius:50%;background:#fff;opacity:0;animation:xmas-fall linear infinite;will-change:transform,opacity}
@keyframes xmas-fall{
  0%{transform:translate3d(0,0,0);opacity:0}
  12%{opacity:.5}
  70%{transform:translate3d(var(--dx),var(--fall),0);opacity:.5}
  100%{transform:translate3d(var(--dx),var(--fall),0);opacity:0}
}
.xmas-cap{position:absolute;top:-2px;left:50%;transform:translateX(-50%);height:3px;border-radius:3px;background:rgba(255,255,255,.75)}
.xmas-dot{position:absolute;top:-4px;width:2px;height:2px;border-radius:50%;background:rgba(255,255,255,.6)}
@media (prefers-reduced-motion:reduce){.xmas-flake{display:none}}
`;

function flakeStyle(f: Flake): CSSProperties {
  const pos: CSSProperties =
    f.side === "l"
      ? { left: `calc(var(--xp) + ${f.off}px)` }
      : f.side === "r"
      ? { right: `calc(var(--xp) + ${f.off}px)` }
      : f.side === "c"
      ? { left: `calc(50% + ${f.off}px)` }
      : { left: `${f.off}%` };
  return {
    ...pos,
    width: f.size,
    height: f.size,
    animationDuration: `${f.dur}s`,
    animationDelay: `${f.delay}s`,
    ["--dx" as string]: `${f.dx}px`,
    ["--fall" as string]: `${f.fall}px`,
  } as CSSProperties;
}

export function PromoSnow() {
  const active = usePromoActive();
  if (!active) return null;

  return (
    <div className="xmas-snow" aria-hidden="true">
      <style>{SNOW_CSS}</style>

      {FLAKES.map((f, i) => (
        <span key={i} className="xmas-flake" style={flakeStyle(f)} />
      ))}

      {/* Calque miroir du header (mêmes marges, même grille) : sert uniquement
          à poser le liseré de neige sur le bord haut de chaque élément. */}
      <div
        className="grid grid-cols-3 items-center px-6 md:px-12 py-4 border-b border-transparent"
        style={{ position: "absolute", left: 0, right: 0, top: 28, bottom: 0 }}
      >
        <div className="relative justify-self-start w-9 h-9">
          <span className="xmas-cap" style={{ width: 24 }} />
          <span className="xmas-dot" style={{ left: 3 }} />
          <span className="xmas-dot" style={{ right: 4 }} />
        </div>
        <div className="relative justify-self-center" style={{ width: 104, height: 26 }}>
          <span className="xmas-cap" style={{ width: 30, left: "26%" }} />
          <span className="xmas-cap" style={{ width: 16, left: "76%", opacity: 0.8 }} />
          <span className="xmas-dot" style={{ left: "52%" }} />
        </div>
        <div className="relative justify-self-end w-9 h-9">
          <span className="xmas-cap" style={{ width: 14 }} />
          <span className="xmas-dot" style={{ left: 9 }} />
          <span className="xmas-dot" style={{ right: 9 }} />
        </div>
      </div>
    </div>
  );
}
