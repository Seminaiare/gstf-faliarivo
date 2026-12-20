#!/usr/bin/env python3
# GSTF · Construit le dossier à publier (_site) à partir de la LISTE BLANCHE outils/publication/racine.txt.
# Rien n'est lu ni écrit dans Supabase ; aucune clé n'est utilisée.
#
# Contrôles (le moindre problème = échec, et donc rien n'est publié) :
#  1. chaque nom de la liste existe dans le dépôt ;
#  2. aucun fichier de la racine absent de la liste n'est DEMANDÉ par une page ou un programme publié
#     (sinon le site serait cassé : il faut l'ajouter à la liste) ;
#  3. aucun fichier de genre interdit dans ce qui serait publié (notes .txt, .sql, .py, .yml, .csv, .xlsx, clés…) ;
#  4. le dossier publié contient bien index.html, 404.html, version.json et le bon CNAME.
# Le résumé dit aussi ce qui est dans le dépôt mais ne serait PAS publié.
#
# Usage : python3 outils/publication/construire.py <racine du dépôt> <dossier de sortie>

import os, re, sys, shutil, hashlib

RACINE = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
SORTIE = os.path.abspath(sys.argv[2] if len(sys.argv) > 2 else "_site")
LISTE = os.path.join(RACINE, "outils", "publication", "racine.txt")
DOMAINE = "gstf-faliarivo.ovh"

# Fichiers .txt qui ont le droit d'être publiés (tous les autres .txt sont refusés)
TXT_PERMIS = {"robots.txt", "LICENSE-GPL3.txt", "README.txt", "LISEZ-MOI-GSTF.txt"}
# Genres de fichiers qui ne sont JAMAIS publiés, même s'ils sont écrits dans la liste
INTERDITS = re.compile(r"\.(py|yml|yaml|sql|dump|backup|bak|csv|tsv|xlsx|xls|ods|docx?|pdf|md|sh|env|pem|key|p12|pfx|sqlite3?|db|toml|log)$", re.I)
# Fichiers dont on cherche le texte pour savoir quels fichiers le site demande
TEXTE = re.compile(r"\.(html|js|css|json|webmanifest|xml)$", re.I)

erreurs, avertis, bons = [], [], []

if not os.path.exists(LISTE):
    print(f"❌ Liste blanche introuvable : {os.path.relpath(LISTE, RACINE)}")
    sys.exit(1)

fichiers, dossiers = [], []
for n, ligne in enumerate(open(LISTE, encoding="utf-8"), 1):
    nom = ligne.split("#", 1)[0].strip()
    if not nom:
        continue
    # v1062 : seul dossier à point admis, .well-known/ (assetlinks.json de l'application Android, norme du web)
    if "/" in nom.rstrip("/") or (nom.startswith(".") and nom != ".well-known/") or ".." in nom:
        erreurs.append(f"liste blanche, ligne {n} : « {nom} » n'est pas un nom de la racine")
        continue
    (dossiers if nom.endswith("/") else fichiers).append(nom.rstrip("/"))

# 1. chaque nom de la liste existe
for nom in fichiers:
    if not os.path.isfile(os.path.join(RACINE, nom)):
        erreurs.append(f"{nom} est dans la liste blanche mais n'existe pas dans le dépôt (renommé ou supprimé ?)")
for nom in dossiers:
    if not os.path.isdir(os.path.join(RACINE, nom)):
        erreurs.append(f"{nom}/ est dans la liste blanche mais n'existe pas dans le dépôt")

# 3. genres interdits
for nom in fichiers:
    if INTERDITS.search(nom) or (nom.lower().endswith(".txt") and nom not in TXT_PERMIS):
        erreurs.append(f"{nom} : ce genre de fichier n'est jamais publié (note, liste, données, programme interne) : le retirer de la liste blanche")

# Construction de _site
if os.path.exists(SORTIE):
    shutil.rmtree(SORTIE)
os.makedirs(SORTIE)
publies = []
for nom in fichiers:
    src = os.path.join(RACINE, nom)
    if os.path.isfile(src) and not INTERDITS.search(nom):
        shutil.copy2(src, os.path.join(SORTIE, nom))
        publies.append(nom)
for nom in dossiers:
    src = os.path.join(RACINE, nom)
    if not os.path.isdir(src):
        continue
    for d, sous, fs in os.walk(src):
        sous[:] = [x for x in sous if not x.startswith(".")]
        for f in fs:
            rel = os.path.relpath(os.path.join(d, f), RACINE).replace(os.sep, "/")
            if f.startswith(".") or INTERDITS.search(f) or f.lower().endswith(".txt"):
                erreurs.append(f"{rel} : ce genre de fichier n'est jamais publié, même dans {nom}/")
                continue
            os.makedirs(os.path.join(SORTIE, os.path.dirname(rel)), exist_ok=True)
            shutil.copy2(os.path.join(d, f), os.path.join(SORTIE, rel))
            publies.append(rel)

# v884 · premier écran rempli d’avance : le contenu de aujourdhui.json (devise et liturgie des 7 prochains jours, refait chaque
# heure par le robot) est écrit dans la page publiée (accAujData). Le petit code de l’accueil l’affiche pendant la lecture de la page,
# sans attendre le réseau ni aucun programme. C’est une donnée (type application/json), pas un code : la règle CSP ne change pas.
# Rien de tout cela ne touche le dépôt.
idx = os.path.join(SORTIE, "index.html")
auj = os.path.join(RACINE, "aujourdhui.json")
if os.path.isfile(idx):
    page = open(idx, encoding="utf-8").read()
    vide = '<script type="application/json" id="accAujData">null</script>'
    d = None
    if os.path.isfile(auj):
        try:
            import json as _json
            d = _json.loads(open(auj, encoding="utf-8").read())
        except ValueError:
            avertis.append("aujourdhui.json illisible : le premier écran se lira au réseau, comme avant")
    if vide not in page:
        erreurs.append("index.html : la place du premier écran (accAujData) est introuvable")
    elif d and isinstance(d.get("jours"), list):
        js = _json.dumps(d, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
        page = page.replace(vide, f'<script type="application/json" id="accAujData">{js}</script>')
        bons.append(f"premier écran rempli d’avance : {len(d['jours'])} jours de liturgie et la devise écrits dans la page ({len(js.encode())} octets)")
    open(idx, "w", encoding="utf-8").write(page)

# Fichiers de la racine qui ne seront pas publiés
racine = sorted(f for f in os.listdir(RACINE) if os.path.isfile(os.path.join(RACINE, f)) and not f.startswith("."))
non_publies = [f for f in racine if f not in fichiers]

# 2. un fichier non publié est-il demandé par ce qui est publié ?
textes = {}
for rel in publies:
    if TEXTE.search(rel):
        try:
            textes[rel] = open(os.path.join(SORTIE, rel), encoding="utf-8", errors="ignore").read()
        except OSError:
            pass
for f in non_publies:
    motif = re.compile(r"(?<![A-Za-z0-9_.-])" + re.escape(f) + r"(?![A-Za-z0-9_-])")
    qui = [rel for rel, t in textes.items() if motif.search(t)]
    if qui:
        erreurs.append(f"{f} est demandé par {', '.join(qui[:3])} mais absent de la liste blanche : l'ajouter à outils/publication/racine.txt (sinon le site serait cassé)")

# 2 bis (v717). un DOSSIER de la racine non publié est-il demandé par ce qui est publié ?
for d in sorted(x for x in os.listdir(RACINE) if os.path.isdir(os.path.join(RACINE, x)) and not x.startswith(".") and x not in dossiers and x != "outils"):
    motif = re.compile(r"(?<![A-Za-z0-9_.-])/?" + re.escape(d) + r"/[A-Za-z0-9_.-]")
    qui = [rel for rel, t in textes.items() if motif.search(t)]
    if qui:
        erreurs.append(f"le dossier {d}/ est demandé par {', '.join(qui[:3])} mais absent de la liste blanche : ajouter « {d}/ » à outils/publication/racine.txt")

# 4. l'essentiel est là
for nom in ("index.html", "404.html", "version.json", "CNAME"):
    if not os.path.isfile(os.path.join(SORTIE, nom)):
        erreurs.append(f"{nom} manque dans ce qui serait publié")
cname = os.path.join(SORTIE, "CNAME")
if os.path.isfile(cname) and open(cname, encoding="utf-8").read().strip() != DOMAINE:
    erreurs.append(f"CNAME ne contient pas {DOMAINE}")

# Empreinte de l'ensemble (pour comparer deux publications)
h = hashlib.sha256()
for rel in sorted(publies):
    h.update(rel.encode())
    h.update(hashlib.sha256(open(os.path.join(SORTIE, rel), "rb").read()).digest())
taille = sum(os.path.getsize(os.path.join(SORTIE, r)) for r in publies)

if not erreurs:
    bons.append(f"{len(publies)} fichiers prêts à publier ({len(fichiers)} à la racine, {len(publies) - len([p for p in publies if '/' not in p])} dans {', '.join(d + '/' for d in dossiers)}), {taille / 1048576:.1f} Mo, empreinte {h.hexdigest()[:12]}")
avertis.append(f"non publiés : outils/, .github/ et {len(non_publies)} fichier(s) de la racine" +
               (" : " + ", ".join(non_publies) if non_publies else ""))

lignes = ["## Publication du site (liste blanche)", ""]
lignes += [f"- ✅ {b}" for b in bons]
lignes += [f"- ℹ️ {a}" for a in avertis]
lignes += [f"- ❌ {e}" for e in erreurs]
lignes += ["", "**Résultat : " + ("prêt à publier.**" if not erreurs else f"{len(erreurs)} problème(s) : RIEN ne serait publié.**")]
texte = "\n".join(lignes)
print(texte)
if os.environ.get("GITHUB_STEP_SUMMARY"):
    with open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8") as f:
        f.write(texte + "\n")
sys.exit(1 if erreurs else 0)
