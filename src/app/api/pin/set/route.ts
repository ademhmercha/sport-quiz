import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  const body = await request.json();
  const pin = String(body.pin ?? "").trim();
  if (!/^\d{4,8}$/.test(pin)) {
    return NextResponse.json(
      { error: "Le PIN doit contenir entre 4 et 8 chiffres." },
      { status: 400 }
    );
  }

  const pinHash = await bcrypt.hash(pin, 10);
  const { error } = await supabase
    .from("profils")
    .upsert({ id: user.id, pin_hash: pinHash }, { onConflict: "id" });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
