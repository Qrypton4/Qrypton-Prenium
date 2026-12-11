// app/api/cron/purge-robot-logs/route.ts
// Supprime tous les messages du robot (table robot_logs) chaque soir.
// Appelée automatiquement par Vercel Cron (voir vercel.json).
// Protégée : Vercel envoie "Authorization: Bearer <CRON_SECRET>".

import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const expected = process.env.CRON_SECRET;
  const auth = req.headers.get("authorization");

  if (!expected || auth !== `Bearer ${expected}`) {
    return NextResponse.json({ ok: false, message: "unauthorized" }, { status: 401 });
  }

  // Supprime tout ce qui a été enregistré avant maintenant
  const { error } = await supabaseAdmin
    .from("robot_logs")
    .delete()
    .lt("logged_at", new Date().toISOString());

  if (error) {
    return NextResponse.json({ ok: false, message: "delete_failed" }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
