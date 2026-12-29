export const instant = false;

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AppShell from "@/components/AppShell";
import DashboardClient from "@/components/DashboardClient";

export default async function GestionPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; classe?: string }>;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const sp = await searchParams;
  const initialTab =
    sp.tab === "classes" ||
    sp.tab === "history" ||
    sp.tab === "students" ||
    sp.tab === "settings" ||
    sp.tab === "account"
      ? sp.tab
      : "history";

  const [{ data: classes }, { data: eleves }, { data: seances }, { data: reponses }, { data: profil }] =
    await Promise.all([
      supabase.from("classes").select("id, nom").order("nom"),
      supabase.from("eleves").select("id, classe_id, nom, prenom").order("nom_norm").order("prenom_norm"),
      supabase.from("seances").select("id, classe_id, date_seance").order("date_seance", { ascending: false }),
      supabase.from("reponses").select("*"),
      supabase.from("profils").select("pin_hash").eq("id", user.id).maybeSingle(),
    ]);

  return (
    <AppShell email={user.email ?? ""}>
      <DashboardClient
        key={`${initialTab}-${sp.classe ?? ""}`}
        userId={user.id}
        initialTab={initialTab}
        initialClassId={sp.classe ?? ""}
        email={user.email ?? ""}
        hasPin={Boolean(profil?.pin_hash)}
        classes={classes ?? []}
        eleves={eleves ?? []}
        seances={seances ?? []}
        reponses={reponses ?? []}
      />
    </AppShell>
  );
}
