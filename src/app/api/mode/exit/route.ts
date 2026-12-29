import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { createClient } from "@/lib/supabase/server";
import { LOCK_COOKIE } from "@/lib/lock";

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  const body = await request.json();
  const pin = String(body.pin ?? "").trim();

  const { data: profil } = await supabase
    .from("profils")
    .select("pin_hash")
    .eq("id", user.id)
    .maybeSingle();
  if (!profil?.pin_hash || !(await bcrypt.compare(pin, profil.pin_hash))) {
    return NextResponse.json({ error: "Code PIN incorrect." }, { status: 403 });
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set(LOCK_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}
