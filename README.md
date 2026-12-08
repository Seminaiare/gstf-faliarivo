# Site du Grand Séminaire de Théologie Sainte-Thérèse de Faliarivo (GSTF)

Mode d’emploi pour un informaticien qui découvre le site. Il dit où est quoi, comment changer le site sans rien casser, et comment tenir l’Aide à jour. Écrit le 7 décembre 2026 (version 855). Ce fichier n’est pas publié sur le site.

Une seule règle avant tout : **le site n’est mis en ligne que par le garde-fou**. On n’envoie jamais de fichier directement sur le serveur. On envoie sur la branche `main` de ce dépôt ; le garde-fou vérifie tout ; s’il est vert, il publie ; s’il est rouge, le site en ligne reste la dernière version verte.

## 1. Les trois pièces du site

| Pièce | Rôle | Où |
|---|---|---|
| GitHub, dépôt public `Seminaiare/gstf-faliarivo` (celui-ci) | Le code du site, les essais, les robots. Publication sur GitHub Pages. | ici |
| GitHub, dépôt privé `gstf-sauvegarde` | Les fichiers SQL, la fonction « inviter », le banc privé de détresse, les sauvegardes. | demander l’accès au Père Préfet |
| Supabase (offre gratuite) | La base de données, les comptes, les fichiers, la fonction « inviter » (emails, notifications, tâches automatiques). | supabase.com, projet du Séminaire |
| OVH | Le nom de domaine `gstf-faliarivo.ovh`. Adresse de secours : `gstf-faliarivo.pages.dev` (Cloudflare Pages). | |

La protection des données est **dans la base** (sécurité par ligne et fonctions qui contrôlent les droits), jamais dans le navigateur seul. Cacher un bouton ne protège rien.

## 2. Où est quoi

- `index.html` : la page unique du site (tous les onglets). Elle ne contient aucun code JavaScript en dehors des quelques codes de démarrage autorisés par leur empreinte (règle CSP stricte, sans `unsafe-inline`).
- `app.js` : le cœur du site (connexion, onglets publics, état partagé). `espace.js` : l’Espace du Séminaire et l’Administration. `m-*.js` : les modules chargés à la demande (accueil, agenda, emploi du temps, fêtes…). Depuis la v885, `m-membre.js` reçoit tout ce qu’un visiteur n’utilise pas : il arrive juste après la connexion d’un membre, ou à la demande par un relais du même nom dans `app.js`. Un essai du garde-fou (`outils/essai_morceaux.py`) vérifie qu’un visiteur ne le télécharge jamais et que chaque relais est bien remplacé. Depuis la v888, `m-visiteur.js` reçoit ce qui ne sert qu’après le premier écran ; il arrive pour tout le monde juste après l’ouverture de la page. Ne pas remettre dans `app.js` une fonction rangée dans `m-membre.js` ou `m-visiteur.js`.
- `aide.js` : l’Aide. Les **fiches publiques** sont dans `window.AIDE_DONNEES`. Les lectures en direct (réponses par les données) sont dans `AIDE_LIVE`.
- `nouveautes.js` : une ligne par version, en mots simples, pour ceux qui utilisent le site.
- `i18n.js` : les textes de l’interface en français, italien et anglais. **Jamais de malgache sur le site** (décision du Père Préfet, 7 décembre 2026).
- `impression.js` : le code des fenêtres d’impression (aucun code dans les pages imprimées).
- `sw.js`, `offline.html`, `aujourdhui.html` : le site sans réseau et la page de secours très légère.
- `outils/` : les essais du garde-fou et les scripts. Jamais publié.
- `outils/publication/racine.txt` : la **liste blanche** des fichiers publiés. Un fichier nouveau du site doit y être ajouté dans le même envoi, sinon le garde-fou est rouge.

Les fichiers sont écrits serrés (une ligne peut faire des milliers de caractères). Pour les lire, un éditeur qui sait retourner à la ligne, ou une recherche par mot.

## 3. Faire une version, pas à pas

1. Récupérer le dépôt à jour (`git pull`).
2. Faire le changement. Une version = un sujet.
3. Si le changement ajoute ou change une fonction, faire **aussi** ce que demande la section 5 (l’Aide). Sinon le garde-fou est rouge.
4. Écrire la ligne de la version en tête de `nouveautes.js` : `{v:NUMÉRO,d:"8 décembre 2026",l:["Ce qui change, pour qui, en mots simples."]}`.
5. Donner le numéro : `python3 outils/numeroter.py NUMÉRO .` (version, empreintes des fichiers et des codes de la page).
6. Vérifier : `python3 outils/verifier.py .` doit dire « tout est en ordre ». Lancer aussi les essais qui touchent le sujet (liste dans `.github/workflows/garde-fou.yml`), par exemple `python3 outils/essai_aide.py .` dès que l’Aide change.
7. Envoyer sur `main` avec un message clair. Ouvrir l’onglet **Actions** de GitHub : le garde-fou doit être vert, puis « Mis en ligne ».
8. Recharger le site sur un téléphone et regarder le changement.

Pour revenir en arrière après une mauvaise version verte : `git revert` de cette version, envoyé sur `main` ; le garde-fou vérifie puis republie. Toujours avec le « oui » du Père Préfet.

Les essais du garde-fou tournent avec une **fausse base** (`outils/fausse_base_essai.js`) : ils ne lisent ni n’écrivent rien dans Supabase et n’utilisent aucune clé. Pour les lancer sur son ordinateur : Python 3, Node, et `pip install playwright` puis `python -m playwright install chromium`.

## 4. Les fichiers SQL (changer la base)

- Ils sont numérotés à la suite. **Prochain numéro libre : 278** (271 : v855 ; 272 : v856 ; 273 : v859 ; 274 : v866 ; 275 : préparé puis remplacé, jamais exécuté ; 276 : règles du 8 décembre 2026 ; 277 : v880, certificats de l’équipe). Tenir le registre des numéros dans le dossier de passation, pour ne jamais donner deux fois le même.
- Ils ne vont **jamais** dans ce dépôt public : dans le dépôt privé `gstf-sauvegarde/supabase`.
- Chacun s’essaie d’abord sur le projet d’essai, puis s’exécute d’un bloc dans Supabase › SQL Editor, et finit par une lecture de contrôle qui ne montre que des nombres.
- Une nouvelle fonction de la base n’a aucun droit par défaut : accorder `EXECUTE` explicitement, et contrôler les droits dans la fonction.
- Après des fichiers qui changent la structure, refaire l’export de la structure (sauvegarde).

## 5. Tenir l’Aide à jour (G15)

L’Aide doit connaître chaque fonction du site. C’est le garde-fou qui le vérifie, pas la mémoire du développeur.

**Une fiche publique** (pour tous, ou pour les étudiants) va dans `aide.js`, tableau `window.AIDE_DONNEES` :

```js
{q:"Titre exact de la question",r:["tous"],maj:"2026-12-08",k:"mots cles sans accents que les gens tapent",e:["Étape 1.","Étape 2."],go:{tab:"onglet",adm:"rubrique"}},
```

- `r` : `tous`, `visiteur`, `etudiant`, `prof`, `educ`, `biblio`. Jamais `admin` ici.
- `k` : les mots que les gens tapent vraiment, sans accents, avec leurs fautes courantes.
- `go` : l’écran où mène le bouton « Y aller ».
- Les noms de boutons cités doivent être exactement ceux de l’écran (contrôlé).

**Une fiche réservée au personnel** (administration, professeurs, éducateurs, bibliothécaire) ne va **jamais** dans `aide.js`, que tout visiteur télécharge :

1. son texte va dans la table `aide_personnel` (le site lit les colonnes `id`, `ord` et `fiche`, cette dernière en JSON ; modèle : le fichier SQL 271), par un fichier SQL du dépôt privé ;
2. son identifiant va dans `outils/fiches_personnel.txt` (identifiant, tabulation, nom du fichier SQL) ;
3. son gabarit (titre, rôles, mots-clés, `go`, sans le texte) va dans `AIDE_GABARITS` de `outils/fausse_base_essai.js`, pour que le banc puisse l’essayer.

**Pour chaque fiche nouvelle**, publique ou réservée :

- au moins **3 questions** au banc, dans `outils/questions_aide.json`, écrites comme les vraies (sans accents, avec des fautes) : `{"role":"a","q":"la question","attendu":["Titre exact de la fiche"]}`. Rôles : `v` visiteur, `e` étudiant, `p` professeur, `a` administration, `s` secrétariat, `d` éducateur, `b` bibliothécaire. Les questions de la secrétaire (banc « Secrétariat », C6) ont le rôle `s` ; celles qui ne trouvent pas encore la bonne réponse sont la liste de travail de l’Aide. Quand la question passe, ajouter `"ref":"juste"` : elle ne pourra plus reculer ;
- si la fiche couvre un onglet ou une rubrique, mettre à jour `outils/couverture_aide.json` (case `ok` et sa référence) et les deux nombres de `window.AIDE_COUVERTURE` dans `aide.js` ;
- si la fonction sert à la secrétaire, une leçon ou une étape dans « 🎓 Me former ».
- si l’écran est nouveau (nouvelle entrée de `outils/couverture_aide.json`), sa page du guide complet : but et « pour qui » dans `outils/guide_ecrans.json`, puis `python3 outils/construire_guide.py .` (réécrit `window.AIDE_GUIDE` dans `m-formation.js`, la formation chargée seulement pour l’administration). Le garde-fou (essai « Me former ») est rouge si le guide n’est pas à jour ou s’il manque une page.

**La mémoire du poste (H3)** : les réponses du Père Préfet sont dans la table `memoire_poste` (fichier SQL 272), fermée sauf par ses fonctions `memoire_*`. Un brouillon n’est lu que par le Père Préfet ; une réponse validée devient une réponse de l’Aide pour l’administration (`memoireFichesMettre` dans `aide.js`). Les questions proposées sont dans `MEMOIRE_QUESTIONS`. Essai : `outils/essai_memoire.py`.

**La passation (H6, J1)** : la liste des comptes à transmettre est dans `acces_comptes` et la date de l’enveloppe scellée dans `acces_enveloppe` (fichier SQL 273), lues par le Père Préfet et le Père Recteur par `acces_lire`. Aucun mot de passe : le site refuse un texte qui y ressemble (`ACCES_SECRET` dans `aide.js`). Le dossier du mois est fabriqué par `dossierMois()`. Essai : `outils/essai_passation.py`.

**Une réponse par les données** (« qui… », « combien… ») : une fonction dans `AIDE_LIVE` (voir `d_absences` ou `d_edu_absences` dans `aide.js`) qui lit une fonction de la base préparée (`sb.rpc`) ou une table protégée par la sécurité par ligne. Jamais une requête construite à partir du texte de la question.

Les contrôles qui bloquent une version :

| Contrôle | Script |
|---|---|
| chaque onglet et rubrique a sa fiche « Faire », aucune case ne recule | `outils/essai_couverture.py` (D0, G1) |
| une ligne de `nouveautes.js` pour la version ; 3 questions au banc pour chaque fiche nouvelle | `outils/essai_fini.py` (G3) |
| les questions « justes » le restent ; les phrases de détresse gardent leur réponse | `outils/essai_aide.py` |
| zéro faute dans l’Aide | `outils/relire_aide.py` (F1) |
| un bouton cité qui n’existe plus | `outils/verifier_libelles.py` (G2) |

Le **banc privé de détresse** (100 phrases et 25 fausses alertes) est dans le dépôt privé. Il doit passer (100/100 et 24/25) avant tout envoi qui touche la reconnaissance de la détresse dans l’Aide.

## 6. Les robots (onglet Actions)

| Robot | Quand | Ce qu’il fait |
|---|---|---|
| Garde-fou | à chaque envoi | vérifie, puis publie si tout est vert |
| Surveillance du site | toutes les 15 minutes | site, base, certificat ; email en cas d’échec |
| Réveil de la base | chaque jour | empêche la mise en pause de l’offre gratuite de Supabase |
| Pages des articles | chaque heure | pages publiques des articles, homélies, actualités ; page légère du jour |
| Sécurité | chaque lundi | ce qu’un visiteur anonyme peut lire dans la base |
| Bannières Facebook et YouTube | à chaque version et 4 fois par jour | garde la couverture Facebook et la bannière YouTube identiques à l’en-tête du site |

## 7. En cas de panne

Dans l’Aide, « Signaler une panne du site » prépare le message pour l’informaticien (version, écran, appareil, envois refusés, sans aucune saisie). Le guide « Si le site est en panne » (dossier de passation, et dans l’Aide pour l’administration) donne les adresses de secours, le message à envoyer et qui prévenir. La base perdue se restaure par `restauration.html` avec une sauvegarde du Drive. Les codes de secours des comptes sont sur papier, jamais dans le site, un email ou le Drive.

## 8. Licences

Le correcteur Grammalecte (dossier `grammalecte/`) est sous licence GNU GPL 3 : voir `README.txt`, `LISEZ-MOI-GSTF.txt` et `LICENSE-GPL3.txt`.

**Nouveautés et Aide (depuis la v891).** Chaque entrée de `nouveautes.js` porte, après ses lignes `l:[…]`, une référence par ligne : `aide:["titre exact d’une fiche d’aide.js" | "perso:identifiant" (fiches_personnel.txt) | "sans:raison"]`. `outils/essai_fini.py` refuse une nouveauté sans référence, ou vers une réponse absente.
