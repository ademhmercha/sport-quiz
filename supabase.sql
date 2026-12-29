-- Script SQL - Saut en longueur (à exécuter dans Supabase > SQL Editor)
-- Crée les tables et les règles de sécurité (RLS).

create extension if not exists pgcrypto;

-- Profils (PIN du prof, hashé)
create table if not exists public.profils (
  id uuid primary key references auth.users(id) on delete cascade,
  pin_hash text,
  created_at timestamptz not null default now()
);

-- Classes
create table if not exists public.classes (
  id uuid primary key default gen_random_uuid(),
  prof_id uuid not null references auth.users(id) on delete cascade,
  nom text not null,
  created_at timestamptz not null default now()
);

-- Élèves (une seule entrée par élève et par classe, nom normalisé)
create table if not exists public.eleves (
  id uuid primary key default gen_random_uuid(),
  prof_id uuid not null references auth.users(id) on delete cascade,
  classe_id uuid not null references public.classes(id) on delete cascade,
  nom text not null,
  prenom text not null,
  nom_norm text not null,
  prenom_norm text not null,
  created_at timestamptz not null default now(),
  constraint eleves_unique_par_classe unique (classe_id, nom_norm, prenom_norm)
);

-- Séances
create table if not exists public.seances (
  id uuid primary key default gen_random_uuid(),
  prof_id uuid not null references auth.users(id) on delete cascade,
  classe_id uuid not null references public.classes(id) on delete cascade,
  date_seance date not null,
  created_at timestamptz not null default now()
);

-- Réponses (une seule par élève et par séance)
create table if not exists public.reponses (
  id uuid primary key default gen_random_uuid(),
  prof_id uuid not null references auth.users(id) on delete cascade,
  seance_id uuid not null references public.seances(id) on delete cascade,
  eleve_id uuid not null references public.eleves(id) on delete cascade,
  q1_corps text not null,
  q2_tronc text not null,
  q3_jambe text not null,
  q4_vitesse text not null,
  q5_equilibre text not null,
  q6_difficulte text not null,
  q6_detail text,
  created_at timestamptz not null default now(),
  constraint reponses_unique_par_eleve_seance unique (seance_id, eleve_id)
);

create index if not exists idx_classes_prof on public.classes(prof_id);
create index if not exists idx_eleves_classe on public.eleves(classe_id);
create index if not exists idx_eleves_prof on public.eleves(prof_id);
create index if not exists idx_seances_classe on public.seances(classe_id);
create index if not exists idx_seances_prof on public.seances(prof_id);
create index if not exists idx_reponses_seance on public.reponses(seance_id);
create index if not exists idx_reponses_eleve on public.reponses(eleve_id);
create index if not exists idx_reponses_prof on public.reponses(prof_id);

-- Activer RLS
alter table public.profils enable row level security;
alter table public.classes enable row level security;
alter table public.eleves enable row level security;
alter table public.seances enable row level security;
alter table public.reponses enable row level security;

-- Politiques : chaque prof n'accède qu'à ses données
drop policy if exists "profils_select_own" on public.profils;
create policy "profils_select_own" on public.profils for select using (id = auth.uid());
drop policy if exists "profils_insert_own" on public.profils;
create policy "profils_insert_own" on public.profils for insert with check (id = auth.uid());
drop policy if exists "profils_update_own" on public.profils;
create policy "profils_update_own" on public.profils for update using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "classes_all_own" on public.classes;
create policy "classes_all_own" on public.classes for all
  using (prof_id = auth.uid()) with check (prof_id = auth.uid());

drop policy if exists "eleves_all_own" on public.eleves;
create policy "eleves_all_own" on public.eleves for all
  using (prof_id = auth.uid()) with check (prof_id = auth.uid());

drop policy if exists "seances_all_own" on public.seances;
create policy "seances_all_own" on public.seances for all
  using (prof_id = auth.uid()) with check (prof_id = auth.uid());

drop policy if exists "reponses_all_own" on public.reponses;
create policy "reponses_all_own" on public.reponses for all
  using (prof_id = auth.uid()) with check (prof_id = auth.uid());

-- Créer automatiquement le profil à l'inscription
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profils (id) values (new.id) on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Normalisation des noms (ignore majuscules, accents/diacritiques, espaces en trop)
create or replace function public.normaliser_nom(v text)
returns text
language sql
immutable
as $$
  select btrim(regexp_replace(
    regexp_replace(
      lower(translate(coalesce(v, ''),
        'ÀÁÂÃÄÅàáâãäåÈÉÊËèéêëÌÍÎÏìíîïÒÓÔÕÖòóôõöÙÚÛÜùúûüÇçŸÿ',
        'AAAAAAaaaaaaEEEEeeeeIIIIiiiiOOOOOoooooUUUUuuuuCcYy')),
      '[' || chr(1600) || chr(1611) || '-' || chr(1631) || chr(1648) || ']', '', 'g'),
    '\s+', ' ', 'g'));
$$;

-- Enregistrement atomique d'une réponse (crée ou retrouve l'élève, 1 réponse / élève / séance)
create or replace function public.enregistrer_reponse(
  p_seance_id uuid,
  p_nom text,
  p_prenom text,
  p_q1 text,
  p_q2 text,
  p_q3 text,
  p_q4 text,
  p_q5 text,
  p_q6 text,
  p_q6_detail text default null
)
returns jsonb
language plpgsql
security definer set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_classe uuid;
  v_nom text := btrim(coalesce(p_nom, ''));
  v_prenom text := btrim(coalesce(p_prenom, ''));
  v_eleve_id uuid;
  v_reponse_id uuid;
begin
  if v_uid is null then
    raise exception 'Non authentifié';
  end if;

  select classe_id into v_classe from public.seances
    where id = p_seance_id and prof_id = v_uid;
  if v_classe is null then
    raise exception 'Séance introuvable';
  end if;
  if v_nom = '' or v_prenom = '' then
    raise exception 'Nom et prénom obligatoires';
  end if;

  insert into public.eleves (prof_id, classe_id, nom, prenom, nom_norm, prenom_norm)
  values (v_uid, v_classe, v_nom, v_prenom, public.normaliser_nom(v_nom), public.normaliser_nom(v_prenom))
  on conflict (classe_id, nom_norm, prenom_norm) do nothing;

  select id into v_eleve_id from public.eleves
    where classe_id = v_classe
      and nom_norm = public.normaliser_nom(v_nom)
      and prenom_norm = public.normaliser_nom(v_prenom);

  insert into public.reponses (
    prof_id, seance_id, eleve_id,
    q1_corps, q2_tronc, q3_jambe, q4_vitesse, q5_equilibre, q6_difficulte, q6_detail
  )
  values (v_uid, p_seance_id, v_eleve_id, p_q1, p_q2, p_q3, p_q4, p_q5, p_q6, nullif(btrim(coalesce(p_q6_detail, '')), ''))
  on conflict (seance_id, eleve_id)
  do update set
    q1_corps = excluded.q1_corps,
    q2_tronc = excluded.q2_tronc,
    q3_jambe = excluded.q3_jambe,
    q4_vitesse = excluded.q4_vitesse,
    q5_equilibre = excluded.q5_equilibre,
    q6_difficulte = excluded.q6_difficulte,
    q6_detail = excluded.q6_detail,
    created_at = now()
  returning id into v_reponse_id;

  return jsonb_build_object('eleve_id', v_eleve_id, 'reponse_id', v_reponse_id);
end;
$$;

-- Fusion de deux doublons : déplace les réponses vers la cible puis supprime la source
create or replace function public.fusionner_eleves(p_source_id uuid, p_cible_id uuid)
returns void
language plpgsql
security definer set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_classe_source uuid;
  v_classe_cible uuid;
begin
  if v_uid is null then
    raise exception 'Non authentifié';
  end if;

  select classe_id into v_classe_source from public.eleves where id = p_source_id and prof_id = v_uid;
  select classe_id into v_classe_cible from public.eleves where id = p_cible_id and prof_id = v_uid;
  if v_classe_source is null or v_classe_cible is null or v_classe_source <> v_classe_cible then
    raise exception 'Fusion impossible';
  end if;

  update public.reponses set eleve_id = p_cible_id
    where eleve_id = p_source_id and prof_id = v_uid
    and not exists (
      select 1 from public.reponses r2
      where r2.seance_id = public.reponses.seance_id and r2.eleve_id = p_cible_id
    );

  delete from public.reponses where eleve_id = p_source_id and prof_id = v_uid;
  delete from public.eleves where id = p_source_id and prof_id = v_uid;
end;
$$;

revoke all on function public.enregistrer_reponse(uuid, text, text, text, text, text, text, text, text, text) from public;
grant execute on function public.enregistrer_reponse(uuid, text, text, text, text, text, text, text, text, text) to authenticated;
revoke all on function public.fusionner_eleves(uuid, uuid) from public;
grant execute on function public.fusionner_eleves(uuid, uuid) to authenticated;

-- Si des comptes prof existaient déjà avant ce script :
insert into public.profils (id)
select id from auth.users
on conflict (id) do nothing;
