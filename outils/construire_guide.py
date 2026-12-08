#!/usr/bin/env python3
"""GSTF · K4 « 📘 Guide complet » : fabrique window.AIDE_GUIDE dans m-formation.js.

Une page par écran (onglet ou rubrique d'Administration), dans l'ordre de outils/couverture_aide.json (D0).
Chaque page reprend : le but, pour qui et les fichiers acceptés (outils/guide_ecrans.json) ; les fiches de
l'Aide qui disent comment faire, lire les données, produire les documents et réparer (couverture, « refs »).
Le texte des fiches n'est pas recopié : le guide le lit dans l'Aide au moment de l'ouvrir (les fiches
réservées au personnel restent dans la base, jamais dans ce fichier public).

Usage : python3 outils/construire_guide.py [dépôt]            réécrit le bloc dans m-formation.js
        python3 outils/construire_guide.py [dépôt] --verifier  ROUGE (code 1) si le bloc n'est pas à jour
"""
import json, os, sys

R = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 and not sys.argv[1].startswith("--") else ".")
VERIF = "--verifier" in sys.argv
DEB, FIN = "/* GUIDE:debut (outils/construire_guide.py, ne pas modifier à la main) */", "/* GUIDE:fin */"


def bloc():
    c = json.load(open(os.path.join(R, "outils/couverture_aide.json"), encoding="utf-8"))
    g = json.load(open(os.path.join(R, "outils/guide_ecrans.json"), encoding="utf-8"))
    gens = {m["gen"]: m["nom"] for m in c["modeles"]}
    pages, manque = [], []
    for k, v in c["entrees"].items():
        e = g["ecrans"].get(k)
        if not e or not e.get("but") or not e.get("qui"):
            manque.append(k)
            continue
        t, _, x = k.partition("-")
        refs = {}
        for cat in ("faire", "donnees", "documents", "reparer"):
            L = []
            for r in v.get("refs", {}).get(cat, []):
                if r.startswith("gen:"):
                    L.append("doc:" + gens.get(r[4:], r[4:]))
                elif r.startswith("fn:"):
                    continue
                else:
                    L.append(r)
            if L:
                refs[cat] = L
        p = {"id": k, "nom": v["nom"], "go": {"tab": "admin", "adm": x} if t == "adm" else {"tab": x},
             "but": e["but"], "qui": e["qui"], "refs": refs}
        if e.get("fichiers"):
            p["fichiers"] = e["fichiers"]
        pages.append(p)
    if manque:
        raise SystemExit("❌ Écran sans page dans outils/guide_ecrans.json (but et qui) : " + ", ".join(manque))
    js = json.dumps({"pages": pages, "lexique": g["lexique"]}, ensure_ascii=False, separators=(",", ":"))
    return f"{DEB}\nwindow.AIDE_GUIDE={js};\n{FIN}"


def main():
    p = os.path.join(R, "m-formation.js")
    s = open(p, encoding="utf-8").read()
    b = bloc()
    i, j = s.find(DEB), s.find(FIN)
    if i < 0 or j < 0:
        raise SystemExit("❌ m-formation.js : marques GUIDE:debut / GUIDE:fin introuvables")
    cur = s[i:j + len(FIN)]
    if VERIF:
        if cur != b:
            print("❌ Guide complet (K4) pas à jour : lancer python3 outils/construire_guide.py .")
            sys.exit(1)
        n = b.count('"id":"')
        print(f"✅ Guide complet (K4) à jour : {n} pages, une par écran de la couverture.")
        return
    if cur != b:
        open(p, "w", encoding="utf-8").write(s[:i] + b + s[j + len(FIN):])
        print("Guide complet réécrit dans m-formation.js.")
    else:
        print("Guide complet déjà à jour.")


main()
