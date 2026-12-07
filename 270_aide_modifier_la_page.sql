-- 270 (7 décembre 2026, va avec le site v839) : Aide, deux réponses réservées mises à jour.
-- Depuis la v839, les boutons d’administration de la page d’accueil (dont « 📡 Annoncer un direct » et
-- « Voir comme un visiteur ») n’apparaissent qu’après « ✏️ Modifier la page », dans le cadre « Bonjour ».
-- Ce fichier ne change que le texte de ces deux réponses (aide_personnel). Rien d’autre.
-- À essayer d’abord sur le projet d’essai. D’un bloc : si une réponse manque, rien ne change. On peut le relancer.
begin;
do $$
declare v_n int;
begin
  update aide_personnel
     set fiche = fiche || jsonb_build_object('maj', '2026-12-07', 'e', jsonb_build_array(
           'Page d’accueil, connecté comme administrateur : d’abord « ✏️ Modifier la page » (dans le cadre « Bonjour »), puis, dans le cadre « Messe ou célébration en direct », « 📡 Annoncer un direct ». Les visiteurs ne voient jamais ce bouton.',
           'Titre, début (heure de Madagascar), durée en heures, lien de la vidéo (YouTube : le lien de partage du direct programmé, ou Facebook ; il peut s’ajouter plus tard) et description si besoin.',
           'Cochez pour l’ajouter aussi à l’Agenda, avec le rappel la veille sur les téléphones, puis « Enregistrer ce direct ».',
           'Le site affiche un compte à rebours sur l’Accueil, puis, à l’heure dite, le bouton « Lecture : regarder le direct » (la vidéo ne se charge qu’au toucher), puis garde le direct dans les directs précédents.'))
   where id = 'f_annoncer_un_direct_ordination_fete_rentree';
  get diagnostics v_n = row_count;
  if v_n <> 1 then raise exception 'Arrêt : réponse « Annoncer un direct » trouvée % fois au lieu d’une. Rien n’a changé.', v_n; end if;

  update aide_personnel
     set fiche = fiche || jsonb_build_object('maj', '2026-12-07', 'e', jsonb_build_array(
           'Connecté comme administrateur, page d’accueil, cadre « Bonjour » : d’abord « ✏️ Modifier la page », puis « Voir comme un visiteur ».',
           'Le site s’ouvre dans un nouvel onglet, sans connexion : la page telle que la voit un visiteur.'))
   where id = 'f_voir_le_site_comme_un_visiteur';
  get diagnostics v_n = row_count;
  if v_n <> 1 then raise exception 'Arrêt : réponse « Voir le site comme un visiteur » trouvée % fois au lieu d’une. Rien n’a changé.', v_n; end if;
end $$;
commit;

-- Lecture de contrôle (oui/non seulement). Attendu : true | true
select (select fiche->'e'->>0 like '%Modifier la page%' from aide_personnel where id = 'f_annoncer_un_direct_ordination_fete_rentree') as direct_a_jour,
       (select fiche->'e'->>0 like '%Modifier la page%' from aide_personnel where id = 'f_voir_le_site_comme_un_visiteur') as visiteur_a_jour;
