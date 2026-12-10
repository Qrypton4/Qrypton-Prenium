// app/api/v1/robot/logs/route.ts
// Reçoit les messages du robot (analyse du jour, ordres, sorties, filtres, erreurs)
// envoyés par OPR_RobotLog.mqh, et les range dans la table robot_logs.
// Chaque message est rattaché à la licence du client : il ne verra que les siens.

import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin as supabase } from "@/lib/supabase";

const MAX_MESSAGES_PER_REQUEST = 50;
const KEEP_DAYS = 30;
const LEVELS = ["info", "trade", "warn", "error"];

type LogRow = {
  license_id: string;
  level: string;
  category: string | null;
  title: string | null;
  message: string;
};

function clip(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  const v = value.trim();
  if (!v) return null;
  return v.length > max ? v.slice(0, max) : v;
}

export async function POST(req: NextRequest) {
  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, message: "invalid_json" }, { status: 400 });
  }

  const { license_key, account_login, messages } = body ?? {};

  if (!license_key || !account_login || !Array.isArray(messages) || messages.length === 0) {
    return NextResponse.json({ ok: false, message: "missing_fields" }, { status: 400 });
  }

  const { data: license } = await supabase
    .from("licenses")
    .select("id, mt5_account_login, status")
    .eq("license_key", license_key)
    .single();

  if (!license || license.status !== "active" || license.mt5_account_login !== account_login) {
    return NextResponse.json({ ok: false, message: "invalid_license_or_account" }, { status: 403 });
  }

  const rows: LogRow[] = [];
  for (const m of messages.slice(0, MAX_MESSAGES_PER_REQUEST) as any[]) {
    const message = clip(m?.message, 1500);
    if (!message) continue;
    const level: string = LEVELS.includes(m?.level) ? m.level : "info";
    rows.push({
      license_id: license.id as string,
      level,
      category: clip(m?.category, 30),
      title: clip(m?.title, 120),
      message,
    });
  }

  if (rows.length === 0) {
    return NextResponse.json({ ok: false, message: "no_valid_messages" }, { status: 400 });
  }

  const { error } = await supabase.from("robot_logs").insert(rows);
  if (error) {
    return NextResponse.json({ ok: false, message: "insert_failed" }, { status: 500 });
  }

  // Ménage : on garde 30 jours de messages (déclenché de temps en temps seulement)
  if (Math.random() < 0.05) {
    const cutoff = new Date(Date.now() - KEEP_DAYS * 24 * 3600 * 1000).toISOString();
    await supabase.from("robot_logs").delete().eq("license_id", license.id).lt("logged_at", cutoff);
  }

  return NextResponse.json({ ok: true, inserted: rows.length });
}
