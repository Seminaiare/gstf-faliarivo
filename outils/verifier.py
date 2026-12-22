#!/usr/bin/env python3
"""GSTF · Garde-fou : vérifie le dépôt après chaque envoi.

Contrôles (aucun accès à la base, aucune clé) :
  1. window.GSTF_V (index.html) = version.json = première entrée de nouveautes.js ;
  2. chaque empreinte de GSTF_EMP et app.js?v= correspond au fichier envoyé ;
  3. aucun fichier JavaScript du site n'a d'erreur de syntaxe (node --check) ;
  4. les fichiers sont à leur place (ex. bannieres.py dans outils/bannieres/, pas à la racine) ;
  5. (v691) aucun fichier interne dans le dépôt public : notes, bancs, résultats, copies de base, clés ;
  6. (v715) aucune NOUVELLE insertion de texte non protégée dans les pages (outils/insertions.py) :
     chaque endroit doit être protégé par esc(…), ou relu et inscrit dans outils/insertions_relues.txt ;
  7. (v717) aucun fichier ni dossier INCONNU à la racine du dépôt : chacun est soit publié
     (outils/publication/racine.txt), soit déclaré non publié (outils/publication/hors_publication.txt).

Sortie : 0 si tout va bien, 1 sinon. Le résumé est écrit en français dans le journal
et dans la page du run (GITHUB_STEP_SUMMARY).
Usage : python3 outils/verifier.py [dossier du dépôt]
"""
import hashlib, json, os, re, subprocess, sys

RACINE = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
erreurs, avertis, bons = [], [], []

# Fichiers qui n'ont rien à faire à la racine du dépôt : (nom, place correcte)
MAL_PLACES = [
    ("bannieres.py", "outils/bannieres/bannieres.py"),
    ("verifier.py", "outils/verifier.py"),
    ("essai_page.py", "outils/essai_page.py"),
    ("sauvegarde.yml", ".github/workflows/sauvegarde.yml"),
    ("garde-fou.yml", ".github/workflows/garde-fou.yml"),
    ("pages_articles.py", "outils/pages_articles.py"),
]

# v691 : fichiers INTERNES qui n'ont rien à faire dans ce dépôt PUBLIC (notes, bancs, résultats, copies, données).
# Leur place : à côté du paquet, ou dans le dépôt privé gstf-sauvegarde. Le garde-fou les refuse partout.
INTERDITS = [
    (r"(^|/)POUR_L_INGENIEUR", "note pour l'ingénieur"),
    (r"(^|/)NOTES?[_ -][^/]*$", "note interne"),
    (r"(^|/)LISEZ-MOI(_[^/]*)?\.txt$", "note de paquet (LISEZ-MOI)"),
    (r"(^|/)resultats?_[^/]*$", "résultat de banc ou d'examen"),
    (r"(^|/)banc[^/]*$", "banc d'essai"),
    (r"(^|/)serie_[^/]*$", "série d'examen"),
    (r"(^|/)exceptions_admin[^/]*$", "données du banc"),
    (r"prototype", "prototype"),
    (r"\.(sql|dump|backup|bak|chiffre|sqlite3?|db|csv|pem|key|p12|pfx|env)$", "fichier de base, de données ou de clé"),
    (r"(^|/)\.env", "fichier de secrets"),
    (r"(^|/)id_(rsa|ed25519)", "clé privée"),
]
XLSX_PERMIS = r"^Bibliotheque_inventaire_2010_rayon_[A-Z]\.xlsx$"


def emp(chemin):
    with open(chemin, "rb") as f:
        return hashlib.sha256(f.read()).hexdigest()[:10]


def lire(nom):
    with open(os.path.join(RACINE, nom), encoding="utf-8") as f:
        return f.read()


# 1. numéro de version
try:
    index = lire("index.html")
except FileNotFoundError:
    print("index.html introuvable : ce n'est pas le dépôt du site.")
    sys.exit(1)
m = re.search(r"window\.GSTF_V\s*=\s*(\d+)", index)
v_index = int(m.group(1)) if m else None
try:
    v_json = int(json.loads(lire("version.json"))["v"])
except Exception as e:
    v_json = None
    erreurs.append(f"version.json illisible ({e})")
m = re.search(r"return\s*\[\s*\{\s*v\s*:\s*(\d+)", lire("nouveautes.js")) if os.path.exists(os.path.join(RACINE, "nouveautes.js")) else None
v_nouv = int(m.group(1)) if m else None
if v_index is None:
    erreurs.append("window.GSTF_V introuvable dans index.html")
elif v_json is not None and v_index != v_json:
    erreurs.append(f"version différente : index.html dit {v_index}, version.json dit {v_json} (un des deux fichiers n'a pas été envoyé)")
else:
    bons.append(f"version {v_index} (index.html = version.json)")
if v_nouv is not None and v_index is not None and v_nouv != v_index:
    avertis.append(f"nouveautes.js commence par la version {v_nouv}, le site est en {v_index}")

# 2. empreintes
m = re.search(r"window\.GSTF_EMP\s*=\s*(\{[^}]*\})", index)
table = json.loads(m.group(1)) if m else {}
if not table:
    erreurs.append("GSTF_EMP introuvable dans index.html")
fausses = 0
for nom, attendu in table.items():
    p = os.path.join(RACINE, nom)
    if not os.path.exists(p):
        erreurs.append(f"{nom} : annoncé dans index.html mais absent du dépôt")
        fausses += 1
    elif emp(p) != attendu:
        erreurs.append(f"{nom} : empreinte {emp(p)} au lieu de {attendu} (fichier d'un autre paquet, ou index.html pas renvoyé)")
        fausses += 1
m = re.search(r"app\.js\?v=([0-9a-f]{10})", index)
if m and os.path.exists(os.path.join(RACINE, "app.js")) and emp(os.path.join(RACINE, "app.js")) != m.group(1):
    erreurs.append(f"app.js : empreinte {emp(os.path.join(RACINE, 'app.js'))} au lieu de {m.group(1)} (app.js?v= dans index.html)")
    fausses += 1
# v778 : toute adresse « fichier?v=empreinte » de la page (site.css compris) : une empreinte fausse empêche le téléphone de garder la page hors connexion
for nomv, hv in sorted(set(re.findall(r"/([\w.-]+\.(?:js|css))\?v=([0-9a-f]{10})", index))):
    if nomv == "app.js":
        continue
    pv = os.path.join(RACINE, nomv)
    if os.path.exists(pv) and emp(pv) != hv:
        erreurs.append(f"{nomv} : empreinte {emp(pv)} au lieu de {hv} ({nomv}?v= dans index.html : le téléphone ne garderait pas la page hors connexion)")
        fausses += 1
if table and not fausses:
    bons.append(f"{len(table) + 1} empreintes justes")

# 3. syntaxe JavaScript (fichiers du site à la racine, et outils)
js = sorted(f for f in os.listdir(RACINE) if f.endswith(".js")) + \
     sorted(os.path.join("outils", f) for f in os.listdir(os.path.join(RACINE, "outils")) if f.endswith(".js")) \
     if os.path.isdir(os.path.join(RACINE, "outils")) else sorted(f for f in os.listdir(RACINE) if f.endswith(".js"))
mauvais = 0
for f in js:
    r = subprocess.run(["node", "--check", os.path.join(RACINE, f)], capture_output=True, text=True)
    if r.returncode:
        ligne = (r.stderr.strip().splitlines() or ["?"])
        detail = next((l for l in ligne if "Error" in l), ligne[-1])
        erreurs.append(f"{f} : erreur de syntaxe JavaScript ({detail.strip()[:160]})")
        mauvais += 1
if not mauvais:
    bons.append(f"{len(js)} fichiers JavaScript sans erreur de syntaxe")

# 4. fichiers à leur place
for nom, place in MAL_PLACES:
    if os.path.exists(os.path.join(RACINE, nom)):
        msg = f"{nom} est à la racine du dépôt : sa place est {place}"
        if os.path.exists(os.path.join(RACINE, place)) and emp(os.path.join(RACINE, nom)) != emp(os.path.join(RACINE, place)):
            msg += " (et la copie à la racine est différente de celle en service : vérifiez laquelle est la bonne)"
        erreurs.append(msg)

# 5. aucun fichier interne dans le dépôt public (v691)
interdits = []
for dossier, sous, fichiers in os.walk(RACINE):
    sous[:] = [x for x in sous if x not in (".git", "node_modules", "captures")]
    for nomf in fichiers:
        rel = os.path.relpath(os.path.join(dossier, nomf), RACINE).replace(os.sep, "/")
        if rel.endswith(".xlsx") and not re.match(XLSX_PERMIS, rel):
            interdits.append(f"{rel} (tableur : peut contenir des données personnelles)")
            continue
        for motif, quoi in INTERDITS:
            if re.search(motif, rel, re.I):
                interdits.append(f"{rel} ({quoi})")
                break
if interdits:
    for x in interdits:
        erreurs.append(f"fichier interne dans le dépôt PUBLIC : {x} — à supprimer (sa place : à côté du paquet ou dans le dépôt privé)")
else:
    bons.append("aucun fichier interne (note, banc, résultat, copie, clé) dans le dépôt public")

# 6. insertions de texte non protégées (v715) : voir outils/insertions.py
try:
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    sys.dont_write_bytecode = True   # pas de dossier __pycache__ dans le dépôt
    import insertions
    e6, a6, bilan6 = insertions.controler(RACINE)
    erreurs += e6
    avertis += a6
    (bons if not e6 else avertis).append(bilan6)
except Exception as e:
    erreurs.append(f"contrôle des insertions de texte impossible ({e}) : outils/insertions.py manque ou a une erreur")

# 7. racine du dépôt : rien d'inconnu (v717)
def lire_liste(nom):
    p = os.path.join(RACINE, "outils", "publication", nom)
    if not os.path.exists(p):
        return None
    return {l.split("#", 1)[0].strip() for l in open(p, encoding="utf-8") if l.split("#", 1)[0].strip()}
pub, hors = lire_liste("racine.txt"), lire_liste("hors_publication.txt")
if pub is None or hors is None:
    erreurs.append("outils/publication/racine.txt ou hors_publication.txt manque : contrôle de la racine impossible")
else:
    connus = pub | hors
    inconnus = []
    for nomr in sorted(os.listdir(RACINE)):
        if nomr in (".git",):
            continue
        cle = nomr + "/" if os.path.isdir(os.path.join(RACINE, nomr)) else nomr
        if cle not in connus:
            inconnus.append(cle)
    for x in inconnus:
        erreurs.append(f"« {x} » est à la racine du dépôt mais n'est ni publié (racine.txt) ni déclaré non publié "
                       f"(hors_publication.txt) : le retirer, ou l'ajouter à la bonne liste dans outils/publication/")
    doubles = sorted(pub & hors)
    for x in doubles:
        erreurs.append(f"« {x} » est à la fois dans racine.txt et dans hors_publication.txt : choisir")
    if not inconnus and not doubles:
        bons.append(f"racine du dépôt : {len([x for x in os.listdir(RACINE) if x != '.git'])} noms, tous connus (publiés ou déclarés non publiés)")

# 8. aucune adresse email personnelle (Gmail, Yahoo…) dans les fichiers publiés (v804) : les coordonnées vont dans la base
PERMISES = {"seminairetheo@yahoo.fr", "nom@gmail.com", "prenom.nom@gmail.com", "gstf.faliarivo@gmail.com"}
perso = set()
for f in sorted(os.listdir(RACINE)):
    if f.endswith((".js", ".html", ".json")) and os.path.isfile(os.path.join(RACINE, f)):
        for a in re.findall(r"[A-Za-z0-9._%+-]+@(?:gmail|yahoo|hotmail|outlook|live|jesuits)\.[a-z.]*[a-z]", lire(f)):
            if a.lower() not in PERMISES:
                perso.add((f, a))
for f, a in sorted(perso):
    erreurs.append(f"{f} : adresse personnelle « {a} » écrite dans un fichier public (la mettre dans la base, lisible après connexion seulement)")
if not perso:
    bons.append("aucune adresse email personnelle dans les fichiers publiés")

# 9. règle CSP sans « unsafe-inline » (v816) : chaque code écrit dans index.html a son empreinte
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import csp_empreintes
_csp = csp_empreintes.ecart(index if "index" in dir() else lire("index.html"))
erreurs.extend(_csp)
if not _csp:
    bons.append(f"règle CSP stricte : {len(csp_empreintes.empreintes(lire('index.html')))} codes de la page autorisés par leur empreinte, « unsafe-inline » absent")

# 10. (v1082) numéros des nouveautés : chacun une seule fois, dans l'ordre, sans trou au sommet.
#     Deux conversations qui préparent chacune « leur » version sous le même numéro sont ainsi arrêtées ici.
try:
    _nv = [int(x) for x in re.findall(r"\{v:(\d+),d:", lire("nouveautes.js"))]
    _dbl = sorted({x for x in _nv if _nv.count(x) > 1})
    _desordre = [f"{a} avant {b}" for a, b in zip(_nv, _nv[1:]) if a <= b]
    _trou = [f"{a} puis {b}" for a, b in zip(_nv[:10], _nv[1:11]) if a - b != 1]
    for x in _dbl:
        erreurs.append(f"nouveautes.js : la version {x} apparaît plusieurs fois (numéro pris deux fois : renuméroter la seconde)")
    for x in _desordre:
        erreurs.append(f"nouveautes.js : versions dans le désordre ({x})")
    for x in _trou:
        erreurs.append(f"nouveautes.js : trou dans les dernières versions ({x}) : une version sans sa ligne, ou un numéro sauté")
    if not (_dbl or _desordre or _trou):
        bons.append(f"nouveautes.js : {len(_nv)} versions, chacune une fois et dans l'ordre")
except Exception as e:
    erreurs.append(f"contrôle des numéros de nouveautes.js impossible ({e})")

# 12. (v1098) nouveautes-recentes.js (lu par « Quoi de neuf ? ») = exactement le début de nouveautes.js :
#     sinon quelqu’un a modifié nouveautes.js sans relancer outils/numeroter.py, et la liste affichée serait périmée.
try:
    import subprocess as _sp12
    _js12 = ("const fs=require('fs');const c=fs.readFileSync(process.argv[1],'utf8'),r=fs.readFileSync(process.argv[2],'utf8');"
             "eval(c+';globalThis.T=nouveautesTout');eval(r+';globalThis.R=nouveautesRecentes;globalThis.N=NOUVEAUTES_TOTAL');"
             "const t=T(),x=R();process.stdout.write(JSON.stringify(t.slice(0,x.length))===JSON.stringify(x)&&N===t.length&&x.length>=Math.min(30,t.length)?'ok':'diff')")
    _r12 = _sp12.run(["node", "-e", _js12, os.path.join(RACINE, "nouveautes.js"), os.path.join(RACINE, "nouveautes-recentes.js")], capture_output=True, text=True)
    if _r12.stdout == "ok":
        bons.append("nouveautes-recentes.js : identique au début de nouveautes.js")
    else:
        erreurs.append("nouveautes-recentes.js ne correspond plus à nouveautes.js : relancer python3 outils/numeroter.py <version> . " + _r12.stderr[-200:])
except Exception as e:
    erreurs.append(f"contrôle de nouveautes-recentes.js impossible ({e})")

# 11. (v1082) pas de chiffre de consommation non mesuré : un débit ou une consommation (« 0,15 Mo par minute »,
#     « 40 % de données en moins ») donné aux utilisateurs doit porter le mot « mesuré » tout près (même phrase).
#     Contrôlé dans l'Aide, la messagerie et les nouveautés à partir de la v1082 (les anciennes restent l'histoire).
_CONSO = re.compile(r"\d+(?:[,.]\d+)?\s*(?:Mo|Ko|Go|kbit/s|Mbit/s)\s*(?:par|/)\s*(?:minute|min\b|heure|jour|mois)"
                    r"|\d+\s*%\s*(?:de\s+)?(?:moins|données en moins|plus léger)", re.I)
def _conso_non_mesuree(texte):
    out = []
    for m in _CONSO.finditer(texte):
        a, b = max(0, m.start() - 160), m.end() + 160
        if not re.search(r"mesur", texte[a:b], re.I):
            out.append(texte[max(0, m.start() - 40):m.end() + 20].replace("\n", " "))
    return out
_nc = []
for _f in ("aide.js", "m-messagerie.js"):
    if os.path.exists(os.path.join(RACINE, _f)):
        _nc += [(_f, x) for x in _conso_non_mesuree(re.sub(r"/\*.*?\*/", " ", lire(_f), flags=re.S))]   # les commentaires du code ne sont pas montrés
for _m in re.finditer(r"\{v:(\d+),d:.*?\]\s*,\s*aide:", lire("nouveautes.js")):
    if int(_m.group(1)) >= 1082:
        _nc += [(f"nouveautes.js v{_m.group(1)}", x) for x in _conso_non_mesuree(_m.group(0))]
for f, x in _nc:
    erreurs.append(f"{f} : chiffre de consommation sans « mesuré » (… {x} …) : le retirer, ou le mesurer et l'écrire « mesuré le … »")
if not _nc:
    bons.append("aucun chiffre de consommation non mesuré (Aide, messagerie, nouveautés)")

# résumé
lignes = ["## Garde-fou GSTF", ""]
lignes += [f"- ✅ {b}" for b in bons]
lignes += [f"- ⚠️ {a}" for a in avertis]
lignes += [f"- ❌ {e}" for e in erreurs]
lignes += ["", "**Résultat : " + ("tout est en ordre.**" if not erreurs else f"{len(erreurs)} problème(s) à corriger.**")]
texte = "\n".join(lignes)
print(texte)
if os.environ.get("GITHUB_STEP_SUMMARY"):
    with open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8") as f:
        f.write(texte + "\n")
sys.exit(1 if erreurs else 0)
