-- GSTF · SQL 293 · v925 : signes de décrochage (accord du Père Préfet, 9 décembre 2026 : l'alerte va au Père Préfet seul)
-- À ranger dans gstf-sauvegarde/supabase. Projet d'essai d'abord, puis production.
-- Seuls des SEUILS sont comptés, sur les 30 derniers jours :
--   - absences non excusées (presences.statut = 'A') ;
--   - devoirs dont la date limite est passée et qui ne sont pas remis.
-- Rien sur la vie spirituelle, rien sur les entretiens, rien sur les notes.
-- Seuils par défaut : 3 absences, 2 devoirs non remis. Le Père Préfet peut les changer dans reglages, clé « decrochage_seuils »,
-- par exemple {"absences": 4, "devoirs": 2, "jours": 30}.
-- decrochage_liste()       : le Père Préfet seul (est_prefet()) ou la fonction inviter (service_role) ; les étudiants qui passent un seuil.
-- decrochage_mes_signaux() : l'étudiant connecté voit exactement ce qui est transmis à son sujet.
-- Aucun droit pour les visiteurs (règle du 287). On peut relancer ce fichier sans risque.

create or replace function public.decrochage_seuils()
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('absences', 3, 'devoirs', 2, 'jours', 30)
         || coalesce((select valeur from public.reglages where cle = 'decrochage_seuils'), '{}'::jsonb);
$$;

create or replace function public.decrochage_compter(p_etudiant bigint default null)
returns table (etudiant_id bigint, absences int, devoirs int)
language sql stable security definer set search_path = public as $$
  with s as (select public.decrochage_seuils() v),
  d as (select (current_date - ((select (v->>'jours')::int from s)))::date as depuis),
  et as (select e.id, e.annee from public.etudiants e where e.actif is distinct from false and (p_etudiant is null or e.id = p_etudiant))
  select et.id::bigint,
    (select count(*)::int from public.presences p where p.etudiant_id = et.id and p.statut = 'A'
        and p.date_seance >= (select depuis from d) and p.date_seance <= current_date),
    (select count(*)::int from public.devoirs dv join public.cours c on c.id = dv.cours_id
        where dv.date_limite >= (select depuis from d) and dv.date_limite < now()
          and (dv.etudiant_id = et.id or (dv.etudiant_id is null and c.annee::int = et.annee::int))
          and not exists (select 1 from public.remises r where r.devoir_id = dv.id and r.etudiant_id = et.id))
  from et;
$$;

create or replace function public.decrochage_liste()
returns table (etudiant_id bigint, nom text, prenoms text, annee int, absences int, devoirs int, signaux text[])
language plpgsql stable security definer set search_path = public as $$
declare v jsonb := public.decrochage_seuils();
begin
  if not (coalesce(auth.role(), '') = 'service_role' or public.est_prefet()) then
    raise exception 'Réservé au Père Préfet';
  end if;
  return query
  select c.etudiant_id, e.nom::text, e.prenoms::text, e.annee::int, c.absences, c.devoirs,
         array_remove(array[
           case when c.absences >= (v->>'absences')::int then c.absences || ' absence(s) non excusée(s)' end,
           case when c.devoirs  >= (v->>'devoirs')::int  then c.devoirs  || ' devoir(s) non remis' end], null)
  from public.decrochage_compter(null) c join public.etudiants e on e.id = c.etudiant_id
  where c.absences >= (v->>'absences')::int or c.devoirs >= (v->>'devoirs')::int
  order by e.annee, e.nom;
end $$;

create or replace function public.decrochage_mes_signaux()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v jsonb := public.decrochage_seuils(); i bigint := public.mon_etudiant_id(); a int; d int;
begin
  if i is null then return null; end if;
  select c.absences, c.devoirs into a, d from public.decrochage_compter(i) c;
  return jsonb_build_object('absences', coalesce(a, 0), 'devoirs', coalesce(d, 0), 'seuils', v,
    'transmis', coalesce(a, 0) >= (v->>'absences')::int or coalesce(d, 0) >= (v->>'devoirs')::int);
end $$;

revoke all on function public.decrochage_seuils() from public, anon;
revoke all on function public.decrochage_compter(bigint) from public, anon, authenticated;
revoke all on function public.decrochage_liste() from public, anon;
revoke all on function public.decrochage_mes_signaux() from public, anon;
grant execute on function public.decrochage_seuils() to authenticated, service_role;
grant execute on function public.decrochage_compter(bigint) to service_role;
grant execute on function public.decrochage_liste() to authenticated, service_role;
grant execute on function public.decrochage_mes_signaux() to authenticated, service_role;

-- Contrôle, une seule ligne. Résultat attendu :  false | false | true | {"jours": 30, "devoirs": 2, "absences": 3}
--   le visiteur appelle la liste | un compte connecté appelle le compteur | la liste existe | seuils
select
  has_function_privilege('anon', 'public.decrochage_liste()', 'execute')                 as visiteur_liste,
  has_function_privilege('authenticated', 'public.decrochage_compter(bigint)', 'execute') as connecte_compteur,
  to_regprocedure('public.decrochage_liste()') is not null                                 as liste_existe,
  public.decrochage_seuils()                                                               as seuils;
