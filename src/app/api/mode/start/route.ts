import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { createClient } from "@/lib/supabase/server";
import { createLockToken, LOCK_COOKIE } from "@/lib/lock";

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  const body = await request.json();
  const pin = String(body.pin ?? "").trim();
  const seanceId = String(body.seance_id ?? "").trim();

  const { data: profil } = await supabase
    .from("profils")
    .select("pin_hash")
    .eq("id", user.id)
    .maybeSingle();
  if (!profil?.pin_hash) {
    return NextResponse.json({ error: "Définis d'abord un code PIN." }, { status: 400 });
  }
  if (!(await bcrypt.compare(pin, profil.pin_hash))) {
    return NextResponse.json({ error: "Code PIN incorrect." }, { status: 403 });
  }

  const { data: seance } = await supabase
    .from("seances")
    .select("id")
    .eq("id", seanceId)
    .maybeSingle();
  if (!seance) return NextResponse.json({ error: "Séance introuvable." }, { status: 404 });

  const token = await createLockToken(seanceId, user.id);
  const response = NextResponse.json({ ok: true });
  response.cookies.set(LOCK_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 12,
  });
  return response;
}
