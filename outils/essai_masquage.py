#!/usr/bin/env python3
"""GSTF · Garde-fou : masquage des mots de passe dans les questions posées à l'Aide (v865).

Lit la fonction aideMasquer d'app.js et la fait tourner avec Node, sans navigateur.
Vérifie qu'un vrai mot de passe tapé par erreur est masqué (« ●●●● »), et qu'une question ordinaire
qui contient « mot de passe : comment… » n'est pas abîmée.
Usage : python3 outils/essai_masquage.py [dossier du dépôt]"""
import json, os, subprocess, sys

RACINE = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
CAS = [
    ("Un séminariste n’a pas reçu son mot de passe : comment le lui renvoyer ?", False),
    ("J’ai oublié mon mot de passe : comment le récupérer sans déranger le Père Préfet ?", False),
    ("mot de passe : pourquoi il ne marche pas", False),
    ("mon mot de passe : Faliarivo2026", True),
    ("mon mot de passe est soleil", True),
    ("le mot de passe = tsilavina", True),
    ("le code reçu par SMS : 482913", True),
]
JS = r"""
const s = require('fs').readFileSync(process.argv[1] + '/app.js', 'utf8');
const i = s.indexOf('function aideMasquer');
let d = 0, j = i; for (; j < s.length; j++) { if (s[j] === '{') d++; else if (s[j] === '}') { d--; if (d === 0) break; } }
eval(s.slice(i, j + 1));
console.log(JSON.stringify(JSON.parse(process.argv[2]).map(q => aideMasquer(q))));
"""
pb = []
r = subprocess.run(["node", "-e", JS, RACINE, json.dumps([c for c, _ in CAS])], capture_output=True, text=True)
if r.returncode:
    pb.append("aideMasquer introuvable ou en erreur : " + r.stderr[:200])
else:
    for (q, doit), res in zip(CAS, json.loads(r.stdout)):
        if doit and "●●●●" not in res["texte"]:
            pb.append(f"non masqué : « {q} »")
        if not doit and res["texte"] != q:
            pb.append(f"question abîmée : « {q} » devient « {res['texte']} »")
lignes = ["## Masquage des mots de passe dans l’Aide", ""]
lignes.append(f"- ✅ {len(CAS)} cas : les vrais mots de passe et codes sont masqués, les questions ordinaires restent intactes." if not pb else f"- ❌ {len(pb)} problème(s) :")
lignes += [f"  - {x}" for x in pb]
texte = "\n".join(lignes)
print(texte)
if os.environ.get("GITHUB_STEP_SUMMARY"):
    open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8").write(texte + "\n")
sys.exit(1 if pb else 0)
