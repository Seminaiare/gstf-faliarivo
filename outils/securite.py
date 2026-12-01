#!/usr/bin/env python3
"""GSTF · Contrôle de sécurité hebdomadaire : que voit un VISITEUR ANONYME dans la base ?

Le robot se présente avec la clé PUBLIQUE (celle que tout navigateur reçoit déjà) et,
pour chaque table exposée, demande UNE ligne (lecture seule). Il n'affiche jamais le contenu :
seulement « lisible » ou « fermée ».
- Les tables lisibles qui figurent dans tables_publiques.txt sont normales (articles, agenda public…).
- Une table lisible qui n'y figure PAS déclenche l'alerte : c'est peut-être une table ouverte par erreur
  (notes, téléphones, mémoires…). Le Préfet décide : la fermer (SQL) ou l'ajouter à la liste.
Variables : SUPABASE_URL, SUPABASE_CLE_PUBLIQUE.
"""
import json, os, sys, urllib.error, urllib.request

URL = os.environ.get("SUPABASE_URL", "").rstrip("/")
CLE = os.environ.get("SUPABASE_CLE_PUBLIQUE", "")
ICI = os.path.dirname(os.path.abspath(__file__))
LISTE = os.path.join(ICI, "tables_publiques.txt")
if not URL or not CLE:
    print("SUPABASE_URL ou SUPABASE_CLE_PUBLIQUE manquant."); sys.exit(1)
H = {"apikey": CLE, "Authorization": "Bearer " + CLE, "Accept": "application/json"}


def get(chemin):
    req = urllib.request.Request(URL + chemin, headers=H)
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return r.status, r.read()
    except urllib.error.HTTPError as e:
        return e.code, e.read()
    except Exception as e:
        return 0, str(e).encode()


st, corps = get("/rest/v1/")
tables = []
if st == 200:
    try:
        spec = json.loads(corps)
        tables = sorted({p.strip("/") for p in spec.get("paths", {}) if p.count("/") == 1 and not p.startswith("/rpc") and p != "/"})
    except Exception:
        pass
if not tables:
    # la liste automatique est refusée : on se rabat sur les tables connues du site
    tables = [l.split("#")[0].strip() for l in open(os.path.join(ICI, "tables_a_verifier.txt"), encoding="utf-8") if l.split("#")[0].strip()]
    print(f"(liste des tables non publiée par Supabase : {len(tables)} tables connues vérifiées)")

publiques = set()
if os.path.exists(LISTE):
    publiques = {l.split("#")[0].strip() for l in open(LISTE, encoding="utf-8") if l.split("#")[0].strip()}

lisibles, fermees, alertes, pannes = [], [], [], 0
for t in tables:
    s, c = get(f"/rest/v1/{t}?select=*&limit=1")
    if s == 0 or s >= 500 or b"api key" in c.lower():
        pannes += 1
    ouverte = s == 200 and c.strip() not in (b"[]", b"")
    (lisibles if ouverte else fermees).append(t)
    if ouverte and t not in publiques:
        alertes.append(t)

if pannes > len(tables) // 2:
    print(f"❌ Contrôle impossible : la base ne répond pas ou refuse la clé ({pannes} réponses en échec sur {len(tables)}). Vérifiez le secret SUPABASE_CLE_PUBLIQUE.")
    sys.exit(1)
lignes = ["## Contrôle de sécurité : ce que voit un visiteur anonyme", "",
          f"{len(tables)} tables vérifiées · {len(lisibles)} lisibles · {len(fermees)} fermées ou vides", ""]
if not os.path.exists(LISTE):
    lignes += ["⚠️ Premier passage : le fichier `outils/garde_fou/tables_publiques.txt` n'existe pas encore.",
               "Voici les tables lisibles sans connexion. **Vérifiez une par une** qu'elles doivent bien être publiques,",
               "puis recopiez celles qui le doivent dans ce fichier (une par ligne).", ""]
    lignes += [f"- {t}" for t in lisibles]
    alertes = []
elif alertes:
    lignes += ["❌ **Tables lisibles sans connexion, qui ne sont pas dans la liste des tables publiques :**"]
    lignes += [f"- `{t}`" for t in alertes]
    lignes += ["", "Si elles contiennent des données personnelles (noms, téléphones, notes, mémoires), il faut les fermer.",
               "Sinon, ajoutez-les à `tables_publiques.txt`."]
else:
    lignes += ["✅ Seules les tables prévues sont lisibles sans connexion."]
texte = "\n".join(lignes)
print(texte)
if os.environ.get("GITHUB_STEP_SUMMARY"):
    with open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8") as f:
        f.write(texte + "\n")
sys.exit(1 if alertes else 0)
