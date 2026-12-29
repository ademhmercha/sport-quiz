import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { QUESTIONS } from "@/lib/questionnaire";
import { readLockToken, LOCK_COOKIE } from "@/lib/lock";

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  const lock = await readLockToken((await cookies()).get(LOCK_COOKIE)?.value);
  const body = await request.json();
  const seanceId = String(body.seance_id ?? "").trim();
  if (lock && lock.seanceId !== seanceId) {
    return NextResponse.json({ error: "Séance verrouillée différente." }, { status: 403 });
  }

  const nom = String(body.nom ?? "").trim();
  const prenom = String(body.prenom ?? "").trim();
  if (!nom || !prenom) {
    return NextResponse.json({ error: "Nom et prénom obligatoires." }, { status: 400 });
  }

  const answers = body.reponses ?? {};
  const params: unknown[] = [seanceId, nom, prenom];
  for (const q of QUESTIONS) {
    const value = String(answers[q.id] ?? "");
    if (!q.options.some((o) => o.code === value)) {
      return NextResponse.json({ error: `Réponse invalide pour ${q.id}.` }, { status: 400 });
    }
    params.push(value);
  }
  const detail = answers.q6_detail == null ? null : String(answers.q6_detail).trim().slice(0, 1000);
  params.push(detail);

  const { data, error } = await supabase.rpc("enregistrer_reponse", {
    p_seance_id: params[0],
    p_nom: params[1],
    p_prenom: params[2],
    p_q1: params[3],
    p_q2: params[4],
    p_q3: params[5],
    p_q4: params[6],
    p_q5: params[7],
    p_q6: params[8],
    p_q6_detail: params[9],
  });

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true, data });
}
