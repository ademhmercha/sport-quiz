export const instant = false;

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AppShell from "@/components/AppShell";
import StartClient from "@/components/StartClient";

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [{ data: classes }, { data: profil }] = await Promise.all([
    supabase.from("classes").select("id, nom").order("nom"),
    supabase.from("profils").select("pin_hash").eq("id", user.id).maybeSingle(),
  ]);

  return (
    <AppShell email={user.email ?? ""}>
      <StartClient userId={user.id} hasPin={Boolean(profil?.pin_hash)} classes={classes ?? []} />
    </AppShell>
  );
}
