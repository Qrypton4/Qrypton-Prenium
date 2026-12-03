"use client";

// components/tarifs/FondsPropresPricingSection.tsx
// Grille de prix Fonds propres + garde-fou : la personne doit cocher une
// confirmation ("je trade avec mes propres fonds") avant que les boutons
// "Commencer maintenant" deviennent actifs. Objectif : éviter qu'un client
// Prop Firm achète par erreur l'offre Fonds propres (tarif différent).

import { useState } from "react";
import { PlanConfig } from "@/lib/plans";
import { getPromoRule, applyPromo, PROMO_END_LABEL } from "@/lib/promo";
import { PromoDecor, PromoBadge, formatPromoEUR } from "./PromoDecor";

type PlanEntry = {
  plan: PlanConfig;
  href: string;
};

export default function FondsPropresPricingSection({
  plans,
  salesOpen,
  salesClosedMessage,
}: {
  plans: PlanEntry[]; // dans l'ordre : monthly, six_months, twelve_months
  salesOpen: boolean;
  salesClosedMessage: string;
}) {
  const [confirmed, setConfirmed] = useState(false);
  const [touched, setTouched] = useState(false);

  const [monthly, sixMonths, twelveMonths] = plans;

  function handleCtaClick(e: React.MouseEvent) {
    if (!confirmed) {
      e.preventDefault();
      setTouched(true);
    }
  }

  return (
    <div className="max-w-[720px] mx-auto">
      <label className="flex items-start gap-3 mb-6 px-1 cursor-pointer">
        <input
          type="checkbox"
          checked={confirmed}
          onChange={(e) => {
            setConfirmed(e.target.checked);
            if (e.target.checked) setTouched(false);
          }}
          className="mt-0.5"
        />
        <span className="text-[13px] text-white/85">
          Je confirme que j&apos;utilise Qrypton pour trader avec{" "}
          <strong>mes propres fonds</strong>, et non via un compte Prop Firm. Vous êtes en Prop
          Firm ?{" "}
          <a href="/tarifs/prop-firm" className="text-blue-soft hover:underline">
            Voir l&apos;offre Prop Firm →
          </a>
        </span>
      </label>

      {touched && !confirmed && (
        <p className="text-[12px] text-red-400 mb-5 px-1">
          Merci de confirmer ci-dessus avant de continuer.
        </p>
      )}

      <div className="flex flex-col gap-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <PlanCard
            plan={monthly.plan}
            href={monthly.href}
            salesOpen={salesOpen}
            salesClosedMessage={salesClosedMessage}
            confirmed={confirmed}
            onCtaClick={handleCtaClick}
          />
          <PlanCard
            plan={sixMonths.plan}
            href={sixMonths.href}
            salesOpen={salesOpen}
            salesClosedMessage={salesClosedMessage}
            confirmed={confirmed}
            onCtaClick={handleCtaClick}
          />
        </div>
        <PlanCard
          plan={twelveMonths.plan}
          href={twelveMonths.href}
          salesOpen={salesOpen}
          salesClosedMessage={salesClosedMessage}
          confirmed={confirmed}
          onCtaClick={handleCtaClick}
        />
      </div>
    </div>
  );
}

function PlanCard({
  plan,
  href,
  salesOpen,
  salesClosedMessage,
  confirmed,
  onCtaClick,
}: {
  plan: PlanConfig;
  href: string;
  salesOpen: boolean;
  salesClosedMessage: string;
  confirmed: boolean;
  onCtaClick: (e: React.MouseEvent) => void;
}) {
  const rule = getPromoRule(plan.key);
  const strong = rule !== null && plan.key === "twelve_months";
  const finalPrice = rule ? applyPromo(plan.priceEUR, rule.percent) : plan.priceEUR;

  return (
    <div
      className={`relative flex flex-col border rounded-[20px] p-8 bg-bg-2 ${
        plan.highlight
          ? "border-blue-soft bg-gradient-to-b from-blue/10 to-transparent"
          : "border-line-strong bg-gradient-to-b from-blue/5 to-transparent"
      }`}
    >
      {rule && <PromoDecor strong={strong} />}

      {plan.highlight && (
        <span className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full text-[10.5px] font-mono uppercase tracking-wide bg-blue text-white">
          Meilleur choix
        </span>
      )}

      <div className="relative text-xs text-blue-soft font-mono uppercase tracking-wide mb-3">
        {plan.label}
      </div>

      {rule && (
        <div className="relative flex items-center gap-2 mb-1.5">
          <span className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-[#FF8A92]">
            Offre de Noël
          </span>
          <span className="text-[13px] text-muted-2 line-through">{plan.priceEUR}€</span>
          <PromoBadge percent={rule.percent} strong={strong} />
        </div>
      )}

      <div className="relative flex items-baseline gap-1.5 mb-1">
        <span className="font-mono text-[38px] font-medium">
          {rule ? formatPromoEUR(finalPrice) : plan.priceEUR}€
        </span>
        <span className="text-muted text-sm">
          {plan.billingMonths === 1 ? "/ mois" : `/ ${plan.billingMonths} mois`}
        </span>
      </div>

      {!rule && plan.compareToMonthly && plan.savingsEUR && (
        <div className="text-[12.5px] text-muted mb-1">
          <span className="line-through text-muted-2">{plan.compareToMonthly}€</span>{" "}
          en paiement mensuel
        </div>
      )}

      {rule ? (
        <div className="relative mb-5">
          <div className="text-[12.5px] font-medium" style={{ color: "#FF8A92" }}>
            Offre de Noël · jusqu&apos;au {PROMO_END_LABEL}
          </div>
          <div className="font-mono text-[11px] text-muted-2 mt-1">
            Remise sur la première période, renouvellement au tarif normal
          </div>
        </div>
      ) : (
        <div
          className="text-[12.5px] font-medium mb-5"
          style={{ color: plan.savingsEUR ? "#6FE3A5" : undefined }}
        >
          {plan.savingsEUR ? `Économie de ${plan.savingsEUR}€` : "Sans engagement"}
        </div>
      )}

      <div className="flex-1" />

      {salesOpen ? (
        <a
          href={confirmed ? href : undefined}
          onClick={onCtaClick}
          aria-disabled={!confirmed}
          className={`block w-full max-w-[280px] mx-auto text-center py-3.5 rounded-[10px] font-semibold transition mt-6 ${
            confirmed
              ? "bg-white text-bg hover:bg-blue-soft cursor-pointer"
              : "bg-white/25 text-white/50 cursor-not-allowed"
          }`}
        >
          Commencer maintenant
        </a>
      ) : (
        <span
          aria-disabled="true"
          className="block w-full max-w-[280px] mx-auto text-center py-3.5 rounded-[10px] font-semibold mt-6 bg-white/25 text-white/50 cursor-not-allowed select-none"
        >
          Commencer maintenant
        </span>
      )}
      <div className="text-center text-[11px] text-muted-2 font-mono mt-3">
        {salesOpen ? "Accès immédiat après validation du paiement" : salesClosedMessage}
      </div>
    </div>
  );
}
