#!/usr/bin/env python3
"""GSTF · Donner son numéro à une version (v778).

Met à jour, d'un seul coup et dans le bon ordre :
  - window.GSTF_V dans index.html et version.json ;
  - toutes les empreintes de window.GSTF_EMP ;
  - toutes les adresses « fichier?v=empreinte » de index.html (app.js, site.css…).
La ligne de nouveautes.js reste à écrire à la main (le texte est celui de la version).
Ensuite : python3 outils/verifier.py .

Usage : python3 outils/numeroter.py NUMÉRO [dossier du dépôt]
"""
import hashlib, json, os, re, sys

if len(sys.argv) < 2 or not sys.argv[1].isdigit():
    print(__doc__)
    sys.exit(2)
V = int(sys.argv[1])
RACINE = os.path.abspath(sys.argv[2] if len(sys.argv) > 2 else ".")


def emp(nom):
    with open(os.path.join(RACINE, nom), "rb") as f:
        return hashlib.sha256(f.read()).hexdigest()[:10]


# v1095 : nouveautes-recentes.js = les 30 dernières nouveautés (quelques Ko), seules chargées par « Quoi de neuf ? » ;
# nouveautes.js (tout l'historique, environ 140 Ko compressés) ne se charge plus que sur « Toutes les nouveautés ».
# Fabriqué ici à chaque version, depuis nouveautes.js (qui reste la seule source à modifier).
import subprocess
_js = ("const fs=require('fs');eval(fs.readFileSync(process.argv[1],'utf8')+';globalThis.__n=nouveautesTout');"
       "const t=globalThis.__n();process.stdout.write('/* Fabriqué par outils/numeroter.py depuis nouveautes.js : ne pas modifier. */\\n'"
       "+'function nouveautesRecentes(){return '+JSON.stringify(t.slice(0,30))+'}\\nvar NOUVEAUTES_TOTAL='+t.length+';\\n')")
_r = subprocess.run(["node", "-e", _js, os.path.join(RACINE, "nouveautes.js")], capture_output=True, text=True)
if _r.returncode != 0:
    sys.exit("nouveautes-recentes.js : node a échoué : " + _r.stderr[-400:])
with open(os.path.join(RACINE, "nouveautes-recentes.js"), "w", encoding="utf-8") as f:
    f.write(_r.stdout)

chemin = os.path.join(RACINE, "index.html")
with open(chemin, encoding="utf-8") as f:
    s = f.read()

s, n = re.subn(r"window\.GSTF_V\s*=\s*\d+", f"window.GSTF_V={V}", s, count=1)
if not n:
    sys.exit("window.GSTF_V introuvable dans index.html")

m = re.search(r"window\.GSTF_EMP\s*=\s*(\{[^}]*\})", s)
if not m:
    sys.exit("window.GSTF_EMP introuvable dans index.html")
table = json.loads(m.group(1))
changees = [k for k in table if os.path.exists(os.path.join(RACINE, k)) and emp(k) != table[k]]
for k in table:
    if os.path.exists(os.path.join(RACINE, k)):
        table[k] = emp(k)
s = s[:m.start(1)] + json.dumps(table, separators=(",", ":"), ensure_ascii=False) + s[m.end(1):]


def adresse(x):
    nom = x.group(1)
    return f"/{nom}?v={emp(nom)}" if os.path.exists(os.path.join(RACINE, nom)) else x.group(0)


s = re.sub(r"/([\w.-]+\.(?:js|css))\?v=[0-9a-f]{10}", adresse, s)

# v816 : empreintes des codes écrits dans la page, pour la règle CSP sans « unsafe-inline » (calculées en dernier)
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import csp_empreintes
s = csp_empreintes.appliquer(s)
with open(chemin, "w", encoding="utf-8") as f:
    f.write(s)
with open(os.path.join(RACINE, "version.json"), "w", encoding="utf-8") as f:
    f.write(json.dumps({"v": V}))

print(f"Version {V} : index.html et version.json mis à jour ; empreintes changées : {', '.join(changees) or 'aucune'}.")
print("À faire : la ligne de nouveautes.js, puis python3 outils/verifier.py .")
