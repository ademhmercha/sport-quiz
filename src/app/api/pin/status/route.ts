import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  const { data } = await supabase
    .from("profils")
    .select("pin_hash")
    .eq("id", user.id)
    .maybeSingle();

  return NextResponse.json({ hasPin: Boolean(data?.pin_hash) });
}
