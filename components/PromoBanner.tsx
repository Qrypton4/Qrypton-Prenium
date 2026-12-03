"use client";

// components/PromoBanner.tsx
// Offre de fin d'année : bandeau défilant au-dessus du header + neige légère
// qui tombe du bandeau à travers le header.
// Tout est piloté par lib/promo.ts (dates, activation). Hors fenêtre de promo
// les deux composants ne rendent rien. 100 % CSS, aucun clic capté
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
// Neige : flocons doux et translucides qui tombent du bandeau à travers le
// header. Positions générées de façon déterministe (pas de Math.random : le
// rendu serveur et le rendu navigateur sont identiques). Calque non cliquable.
// Pour plus ou moins de neige : changer FLAKE_COUNT.
// ---------------------------------------------------------------------------

type Flake = {
  left: number; // % de la largeur
  size: number; // px
  dur: number; // s
  delay: number; // s (négatif = déjà en cours au chargement)
  dx: number; // dérive horizontale en px
  fall: number; // distance de chute en px
  peak: number; // opacité maximale
};

const FLAKE_COUNT = 44;

function buildFlakes(): Flake[] {
  let seed = 20261203;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  return Array.from({ length: FLAKE_COUNT }, (_, i) => ({
    left: ((i + rnd() * 0.8) / FLAKE_COUNT) * 100,
    size: 2 + rnd() * 2.2,
    dur: 6 + rnd() * 7,
    delay: -rnd() * 13,
    dx: (rnd() - 0.5) * 22,
    fall: 70 + rnd() * 34,
    peak: 0.45 + rnd() * 0.35,
  }));
}

const FLAKES: Flake[] = buildFlakes();

const SNOW_CSS = `
.xmas-snow{position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:5}
.xmas-flake{position:absolute;top:-4px;border-radius:50%;background:#fff;box-shadow:0 0 3px rgba(255,255,255,.55);opacity:0;animation:xmas-fall linear infinite;will-change:transform,opacity}
@keyframes xmas-fall{
  0%{transform:translate3d(0,0,0);opacity:0}
  10%{opacity:var(--peak)}
  75%{opacity:var(--peak)}
  100%{transform:translate3d(var(--dx),var(--fall),0);opacity:0}
}
@media (prefers-reduced-motion:reduce){.xmas-flake{display:none}}
`;

function flakeStyle(f: Flake): CSSProperties {
  return {
    left: `${f.left.toFixed(2)}%`,
    width: f.size,
    height: f.size,
    animationDuration: `${f.dur.toFixed(2)}s`,
    animationDelay: `${f.delay.toFixed(2)}s`,
    ["--dx" as string]: `${f.dx.toFixed(1)}px`,
    ["--fall" as string]: `${f.fall.toFixed(0)}px`,
    ["--peak" as string]: f.peak.toFixed(2),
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
    </div>
  );
}
