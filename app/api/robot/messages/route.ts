// app/api/robot/messages/route.ts
// Lue par l'onglet "Messages" du dashboard (toutes les ~30 s).
// Renvoie les derniers messages du robot pour la licence du client connecté.
// Chaque client ne voit que SA licence.

import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase-server";
import { supabaseAdmin } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ ok: false, message: "not_authenticated" }, { status: 401 });
  }

  // Même règle que la page Mon espace : on prend la licence la plus récente.
  const { data: license } = await supabaseAdmin
    .from("licenses")
    .select("id")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!license) {
    return NextResponse.json({ ok: true, messages: [], latestId: 0 });
  }

  const limitParam = Number(req.nextUrl.searchParams.get("limit") ?? 100);
  const limit = Math.min(Math.max(Number.isFinite(limitParam) ? limitParam : 100, 1), 200);

  const { data, error } = await supabaseAdmin
    .from("robot_logs")
    .select("id, logged_at, level, category, title, message")
    .eq("license_id", license.id)
    .order("id", { ascending: false })
    .limit(limit);

  if (error) {
    return NextResponse.json({ ok: false, message: "read_failed" }, { status: 500 });
  }

  const messages = data ?? [];
  const latestId = messages.length > 0 ? Number(messages[0].id) : 0;

  return NextResponse.json(
    { ok: true, messages, latestId },
    { headers: { "Cache-Control": "no-store" } }
  );
}
