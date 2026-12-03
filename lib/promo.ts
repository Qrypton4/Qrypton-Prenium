// lib/promo.ts
// Offre de Noël / fin d'année 2026 — SEUL endroit à modifier pour changer
// les dates ou les pourcentages. Pour couper l'offre à la main : mettre
// PROMO_ENABLED à false.
//
// Fenêtre : du 3 décembre 2026 00:00 au 3 janvier 2027 23:59:59 (heure de Paris,
// UTC+01:00 sur toute la période). Au-delà, tout disparaît automatiquement :
// bannière, décorations, prix remisés ET remise appliquée au paiement.

export const PROMO_ENABLED = true;

export const PROMO_START = "2026-12-03T00:00:00+01:00";
export const PROMO_END = "2027-01-03T23:59:59+01:00";
export const PROMO_END_LABEL = "3 janvier";

export type PromoDurationKey = "six_months" | "twelve_months";

export const PROMO_RULES: Record<
  PromoDurationKey,
  { percent: number; couponId: string }
> = {
  six_months: { percent: 20, couponId: "NOEL2026_6M" },
  twelve_months: { percent: 30, couponId: "NOEL2026_12M" },
};

export function isPromoActive(now: Date = new Date()): boolean {
  if (!PROMO_ENABLED) return false;
  const t = now.getTime();
  return t >= new Date(PROMO_START).getTime() && t <= new Date(PROMO_END).getTime();
}

// Renvoie la règle de remise pour une clé de plan, ou null si pas de promo.
// Fonctionne pour les clés Fonds propres ("six_months", "twelve_months")
// et Prop Firm ("10k_six_months", "40k_twelve_months", etc.).
// Les formules mensuelles ne sont jamais concernées.
export function getPromoRule(
  planKey: string,
  now: Date = new Date()
): { percent: number; couponId: string } | null {
  if (!isPromoActive(now)) return null;
  if (planKey.endsWith("twelve_months")) return PROMO_RULES.twelve_months;
  if (planKey.endsWith("six_months")) return PROMO_RULES.six_months;
  return null;
}

// Prix remisé arrondi au centime (ex. 199 -> 159.20).
export function applyPromo(priceEUR: number, percent: number): number {
  return Math.round(priceEUR * (100 - percent)) / 100;
}
