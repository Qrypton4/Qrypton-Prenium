"use client";

// components/mon-espace/MessagesTab.tsx
// Onglet "Messages" du dashboard : affiche les messages envoyés par le robot MT5
// (analyse toutes les 15 min, ordres, sorties, filtres, erreurs).
// Contient aussi le hook useRobotMessages (rafraîchissement auto + point vert "non lu").

import { useCallback, useEffect, useRef, useState } from "react";

export type RobotMessage = {
  id: number;
  logged_at: string;
  level: string;
  category: string | null;
  title: string | null;
  message: string;
};

const POLL_MS = 30_000;

function storageKey(licenseId: string) {
  return `qrypton_messages_last_seen_${licenseId}`;
}

/**
 * À appeler dans MonEspaceClient (parent) pour que le point vert fonctionne
 * même quand on est sur un autre onglet.
 */
export function useRobotMessages(licenseId: string | null | undefined, tabOpen: boolean) {
  const [messages, setMessages] = useState<RobotMessage[]>([]);
  const [latestId, setLatestId] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState(false);
  // undefined = pas encore lu dans le navigateur, null = jamais ouvert
  const [lastSeen, setLastSeen] = useState<number | null | undefined>(undefined);
  const inFlight = useRef(false);

  // Lecture de la dernière valeur "vue" (par appareil)
  useEffect(() => {
    if (!licenseId) return;
    try {
      const raw = window.localStorage.getItem(storageKey(licenseId));
      setLastSeen(raw === null ? null : Number(raw) || 0);
    } catch {
      setLastSeen(null);
    }
  }, [licenseId]);

  const refresh = useCallback(async () => {
    if (!licenseId || inFlight.current) return;
    inFlight.current = true;
    try {
      const res = await fetch("/api/robot/messages?limit=100", { cache: "no-store" });
      if (!res.ok) throw new Error("bad_status");
      const json = await res.json();
      if (json?.ok) {
        setMessages(Array.isArray(json.messages) ? json.messages : []);
        setLatestId(Number(json.latestId) || 0);
        setError(false);
      }
    } catch {
      setError(true);
    } finally {
      setLoaded(true);
      inFlight.current = false;
    }
  }, [licenseId]);

  // Rafraîchissement automatique toutes les 30 s (uniquement si la page est visible)
  useEffect(() => {
    if (!licenseId) return;
    refresh();
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") refresh();
    }, POLL_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible") refresh();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [licenseId, refresh]);

  // Marquer comme "vu"
  useEffect(() => {
    if (!licenseId || !loaded || lastSeen === undefined) return;
    // Toute première visite sur cet appareil : on ne signale pas l'historique existant
    // Onglet ouvert : tout ce qui est affiché est considéré comme lu
    if (lastSeen === null || (tabOpen && latestId > lastSeen)) {
      setLastSeen(latestId);
      try {
        window.localStorage.setItem(storageKey(licenseId), String(latestId));
      } catch {
        /* stockage indisponible : on ignore */
      }
    }
  }, [licenseId, loaded, lastSeen, latestId, tabOpen]);

  const hasUnread = !tabOpen && typeof lastSeen === "number" && latestId > lastSeen;

  return { messages, loaded, error, hasUnread, refresh };
}

function levelStyle(level: string) {
  switch (level) {
    case "trade":
      return { dot: "bg-[#6FE3A5]", label: "Trade", text: "text-[#6FE3A5]" };
    case "warn":
      return { dot: "bg-amber-400", label: "Attention", text: "text-amber-300" };
    case "error":
      return { dot: "bg-red-400", label: "Erreur", text: "text-red-300" };
    default:
      return { dot: "bg-[#7FA1FF]", label: "Analyse", text: "text-[#7FA1FF]" };
  }
}

function formatWhen(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const day = d.toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "short",
    timeZone: "Europe/Paris",
  });
  const time = d.toLocaleTimeString("fr-FR", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Paris",
  });
  return `${day} · ${time}`;
}

export default function MessagesTab({
  messages,
  loaded,
  error,
  onRefresh,
}: {
  messages: RobotMessage[];
  loaded: boolean;
  error: boolean;
  onRefresh: () => void;
}) {
  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-semibold text-white">Messages du robot</h2>
          <p className="mt-1 text-sm text-[#9AA3B8]">
            Analyse du marché, ordres, sorties et filtres, tels que ton robot les envoie depuis MetaTrader 5.
            Mise à jour automatique toutes les 30 secondes.
          </p>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          className="shrink-0 rounded-lg border border-white/10 px-3 py-1.5 text-xs text-[#9AA3B8] hover:text-white hover:border-white/25 transition"
        >
          Actualiser
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-400/30 bg-red-400/10 px-3 py-2 text-xs text-red-200">
          Connexion impossible pour le moment. Nouvelle tentative automatique.
        </div>
      )}

      {!loaded && <div className="text-sm text-[#9AA3B8]">Chargement…</div>}

      {loaded && messages.length === 0 && !error && (
        <div className="rounded-xl border border-white/10 bg-white/[0.03] p-6 text-sm text-[#9AA3B8]">
          Aucun message pour l&apos;instant. Dès que ton robot tourne sur MetaTrader 5, ses analyses et
          décisions apparaissent ici.
        </div>
      )}

      <ul className="space-y-3">
        {messages.map((m) => {
          const s = levelStyle(m.level);
          return (
            <li key={m.id} className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2">
                  <span className={`h-2 w-2 shrink-0 rounded-full ${s.dot}`} />
                  <span className={`text-[11px] font-semibold uppercase tracking-wide ${s.text}`}>
                    {m.category || s.label}
                  </span>
                </div>
                <span className="shrink-0 text-[11px] text-[#9AA3B8]">{formatWhen(m.logged_at)}</span>
              </div>
              {m.title && <div className="mt-2 text-sm font-semibold text-white">{m.title}</div>}
              <pre className="mt-2 whitespace-pre-wrap break-words font-mono text-[12.5px] leading-relaxed text-[#C9D1E3]">
                {m.message}
              </pre>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
