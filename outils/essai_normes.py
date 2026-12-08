#!/usr/bin/env python3
"""GSTF · Garde-fou, 4e partie : les normes de la Méthodologie disent-elles partout la même chose ?
Lit normes-gstf.json : pour chaque norme, chaque fichier indiqué doit contenir le texte indiqué.
Usage : python3 outils/garde_fou/essai_normes.py [dossier du dépôt]"""
import json, os, sys
RACINE = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
N = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "normes-gstf.json"), encoding="utf-8"))
ecarts, vus = [], 0
for n in N["normes"]:
    for fic, attendu in n["ou"].items():
        f = fic.split("#")[0]; p = os.path.join(RACINE, f); vus += 1
        if not os.path.exists(p): ecarts.append(f"{n['norme']} — {f} : fichier absent"); continue
        texte_f = open(p, encoding="utf-8").read()
        if f == "app.js" and os.path.exists(os.path.join(RACINE, "m-membre.js")):  # v885 : app.js coupé en deux
            texte_f += open(os.path.join(RACINE, "m-membre.js"), encoding="utf-8").read()
        if attendu not in texte_f: ecarts.append(f"{n['norme']} — {f} ne dit plus : {attendu}")
texte = "## Normes de la Méthodologie\n\n" + ("\n".join(f"- ❌ {e}" for e in ecarts) if ecarts else f"- ✅ {len(N['normes'])} normes, {vus} endroits : tout le site dit la même chose.")
print(texte)
if os.environ.get("GITHUB_STEP_SUMMARY"): open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8").write(texte + "\n")
sys.exit(1 if ecarts else 0)
