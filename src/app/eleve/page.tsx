import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { readLockToken, LOCK_COOKIE } from "@/lib/lock";
import EleveClient from "@/components/EleveClient";

export const instant = false;

export default async function ElevePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const lock = await readLockToken((await cookies()).get(LOCK_COOKIE)?.value);
  if (!lock || lock.userId !== user.id) redirect("/dashboard");

  const { data: seance } = await supabase
    .from("seances")
    .select("id, classe_id, date_seance")
    .eq("id", lock.seanceId)
    .maybeSingle();
  if (!seance) redirect("/dashboard");

  const [{ data: classe }, { data: eleves }, { data: reponses }] = await Promise.all([
    supabase.from("classes").select("nom").eq("id", seance.classe_id).maybeSingle(),
    supabase
      .from("eleves")
      .select("id, nom, prenom")
      .eq("classe_id", seance.classe_id)
      .order("nom_norm")
      .order("prenom_norm"),
    supabase.from("reponses").select("eleve_id").eq("seance_id", seance.id),
  ]);

  return (
    <EleveClient
      seanceId={seance.id}
      dateSeance={seance.date_seance}
      classeNom={classe?.nom ?? ""}
      eleves={eleves ?? []}
      answeredIds={(reponses ?? []).map((r) => r.eleve_id)}
    />
  );
}
