/* GSTF · restauration.js (v713)
   Les deux fonctions qui lisent une sauvegarde du site (fichier .json du Drive ou reçu par email) et fabriquent
   le fichier de restauration (SQL). Une seule version, partagée par :
   – Administration › Sauvegarde (bouton « Préparer le fichier de restauration (SQL) ») ;
   – la page restauration.html, qui marche sans connexion et sans la base (si la base est perdue).
   Rien ici n'interroge la base ni le compte connecté ; aucun appel réseau. */
function svLire(e){let t;try{t=JSON.parse(e)}catch{return{ok:!1,erreur:"Le fichier n’est pas lisible : il est abîmé ou incomplet (téléchargement interrompu ?)."}}return!t||typeof t!="object"||!t.tables||typeof t.tables!="object"?{ok:!1,erreur:"Ce fichier n’est pas une sauvegarde du site (il n’a pas de tables)."}:t.site&&t.site!=="gstf-faliarivo"?{ok:!1,erreur:"Ce fichier vient d’un autre site."}:{ok:!0,sv:t}}
function svSqlRestauration(e,t=8e5){/* v755 : t = taille d’une partie en OCTETS ; le SQL Editor de Supabase refuse au-delà d’environ 1 Mo */const TE=new TextEncoder(),B=x=>TE.encode(x).length,s=Object.fromEntries((e.inventaire||[]).map(u=>[u.t,u.niveau])),n=Object.keys(e.tables).filter(u=>/^[a-z_][a-z0-9_]{0,62}$/.test(u)&&Array.isArray(e.tables[u])&&e.tables[u].length).sort((u,p)=>(s[u]??50)-(s[p]??50)||u.localeCompare(p)),a=[];for(const u of n){let p=[],m=2;for(const f of e.tables[u]){const b=JSON.stringify(f);p.length&&m+B(b)>t*.9&&(a.push([u,"["+p.join(",")+"]"]),p=[],m=2),p.push(b),m+=B(b)+1}p.length&&a.push([u,"["+p.join(",")+"]"])}const r=[];let i=[],l=0;for(const u of a)i.length&&l+B(u[1])>t&&(r.push(i),i=[],l=0),i.push(u),l+=B(u[1]);i.length&&r.push(i);let o="gstf";for(;a.some(([,u])=>u.includes("$"+o+"$"));)o="gstf"+Math.random().toString(36).slice(2,8);const c=e.date?String(e.date).slice(0,10):"?";let d=0;return r.map((u,p)=>`-- GSTF · restauration de la sauvegarde du ${c} · partie ${p+1} sur ${r.length}
-- À exécuter dans Supabase › SQL Editor, les parties dans l'ordre (1, 2, 3…), de préférence dans un projet d'essai.
-- Le site doit déjà avoir ses tables : tous les fichiers SQL du kit de restauration, dans l'ordre, jusqu'au dernier. Ce fichier n'efface et ne modifie rien :
-- il ajoute seulement les lignes qui manquent. On peut le relancer sans danger.
-- Les comptes de connexion (mots de passe), les photos et les PDF ne sont pas dans la sauvegarde.
create temp table if not exists _gstf_r (ordre int primary key, t text not null, d json not null, fait boolean not null default false, ajoutees bigint, erreur text);
truncate _gstf_r;
${u.map(([m,f])=>`insert into _gstf_r (ordre, t, d) values (${d++}, '${m}', $${o}$${f}$${o}$);`).join(`
`)}
do $gstf_r$
declare r record; essai int; n bigint; c record; cols text;
begin
  for essai in 1..8 loop
    for r in select ordre, t, d from _gstf_r where not fait order by ordre loop
      if to_regclass(format('public.%I', r.t)) is null then
        update _gstf_r set fait = true, erreur = 'table absente du site : ignorée' where ordre = r.ordre; continue;
      end if;
      begin
        -- v1056 : les colonnes calculées (generated always as … stored, ex. edt_seances.jour) ne se recopient pas : PostgreSQL les recalcule (essai du 16 décembre 2026)
        select string_agg(format('%I', a.attname), ', ' order by a.attnum) into cols from pg_attribute a
          where a.attrelid = format('public.%I', r.t)::regclass and a.attnum > 0 and not a.attisdropped and a.attgenerated = '';
        execute format('alter table public.%I disable trigger user', r.t);
        if exists (select 1 from pg_index i where i.indrelid = format('public.%I', r.t)::regclass and (i.indisprimary or i.indisunique)) then
          execute format('insert into public.%I (%s) overriding system value select %s from json_populate_recordset(null::public.%I, $1) on conflict do nothing', r.t, cols, cols, r.t) using r.d;
        else   -- v528 : table sans clé : seulement les lignes qui n'y sont pas déjà (on peut relancer sans doublon)
          execute format('insert into public.%I (%s) overriding system value select %s from json_populate_recordset(null::public.%I, $1) x where not exists (select 1 from public.%I y where to_jsonb(y) = to_jsonb(x))', r.t, cols, cols, r.t, r.t) using r.d;
        end if;
        get diagnostics n = row_count;
        execute format('alter table public.%I enable trigger user', r.t);
        update _gstf_r set fait = true, ajoutees = n, erreur = null where ordre = r.ordre;
      exception
        when foreign_key_violation then update _gstf_r set erreur = sqlerrm where ordre = r.ordre;   -- réessayée au tour suivant
        when others then update _gstf_r set fait = true, erreur = sqlerrm where ordre = r.ordre;
      end;
    end loop;
    exit when not exists (select 1 from _gstf_r where not fait);
  end loop;
  -- les numéros automatiques repartent après le plus grand numéro restauré
  for c in select distinct k.table_name, k.column_name from information_schema.columns k join _gstf_r g on g.t = k.table_name
           where k.table_schema = 'public' and g.ajoutees > 0 and (k.is_identity = 'YES' or k.column_default like 'nextval(%') loop
    begin
      execute format('select setval(pg_get_serial_sequence(%L, %L), greatest((select coalesce(max(%I), 0) from public.%I), 1))', 'public.' || quote_ident(c.table_name), c.column_name, c.column_name, c.table_name);
    exception when others then null;
    end;
  end loop;
end $gstf_r$;
${p===r.length-1&&Array.isArray(e.tables.releves_figes)?`select "table", lignes_ajoutees, resultat from (
select t as "table", sum(coalesce(ajoutees, 0)) as lignes_ajoutees, coalesce(max(erreur), case when bool_and(fait) then 'ok' else 'non restaurée' end) as resultat, min(ordre) as o
  from _gstf_r group by t
union all   -- v311 : essai de restauration : chaque relevé figé ou remis est-il intact (même empreinte qu'au jour où il a été gardé) ?
select 'CONTRÔLE : relevés figés et remis intacts', count(*) filter (where ok), case when count(*) filter (where not ok) = 0 then 'ok : ' || count(*) || ' relevé(s), empreintes justes' else 'ABÎMÉ(S) : ' || count(*) filter (where not ok) end, -1
  from (select encode(sha256(convert_to(document, 'UTF8')), 'hex') = empreinte as ok from public.releves_figes
        union all select encode(sha256(convert_to(document, 'UTF8')), 'hex') = empreinte from public.releves_remis where document is not null) z) x order by o;`:`select t as "table", sum(coalesce(ajoutees, 0)) as lignes_ajoutees, coalesce(max(erreur), case when bool_and(fait) then 'ok' else 'non restaurée' end) as resultat
  from _gstf_r group by t order by min(ordre);`}
`)}
