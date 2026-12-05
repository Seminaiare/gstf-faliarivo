#!/usr/bin/env python3
"""GSTF · Garde-fou : les calculs du rapport OSPA sont-ils justes ?

Prend dans espace.js le bloc de calcul du rapport OSPA (entre « ospa-calcul début » et « ospa-calcul fin »),
le fait tourner avec Node sur un rapport d'EXEMPLE (données inventées, aucun vrai chiffre) et vérifie :
totaux en ariary et en dollars, arrondi au centime à l'affichage seulement, numérotation des rubriques,
rubriques fermées ou nouvelles, équilibre, continuité, dépassement de plus de 10 %.
Aucun accès à la base, aucune clé.
Usage : python3 outils/essai_ospa.py [dossier du dépôt]"""
import json, os, re, subprocess, sys

RACINE = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
src = open(os.path.join(RACINE, "espace.js"), encoding="utf-8").read()
m = re.search(r"/\* ospa-calcul début.*?\*/(.*?)/\* ospa-calcul fin \*/", src, re.S)
if not m:
    print("## Rapport OSPA\n\n- ❌ bloc « ospa-calcul » introuvable dans espace.js")
    sys.exit(1)

ESSAI = r"""
const R=(code,sens,ordre,d,f)=>({code,nom:code,sens,ordre,annee_debut:d,annee_fin:f||null});
const rub=[R("rec_a","recette",10,"2080-2081"),R("rec_b","recette",20,"2080-2081"),R("rec_c","recette",30,"2080-2081"),
  R("dep_a","depense",10,"2080-2081"),R("dep_ferme","depense",20,"2080-2081","2090-2091"),R("dep_neuve","depense",21,"2091-2092"),
  R("dep_b","depense",30,"2080-2081"),R("dep_vieille","depense",5,"2080-2081","2085-2086")];
const out={};
// 1. rapport 2090-2091 : taux à décimales, montants qui ne tombent pas juste en dollars
out.c=ospaCalcul({annee:"2090-2091",suiv:"2091-2092",taux:3,tauxSuiv:4412.35,rubriques:rub,
  lignes:{rec_a:{prevu:"100",reel_saisi:"110"},rec_b:{prevu:"100"},rec_c:{prevu:"100.01"},
          dep_a:{prevu:"150",reel_saisi:"166"},dep_ferme:{prevu:"150.01",reel_saisi:"150"},dep_b:{prevu:null,reel_saisi:"7"}},
  lignesSuiv:{rec_a:{prevu:"1000000"},dep_a:{prevu:"600000"},dep_ferme:{prevu:"5"},dep_neuve:{prevu:"300000"}}});
// 2. équilibre parfait, pas d'année suivante
out.e=ospaCalcul({annee:"2090-2091",suiv:null,taux:4400,tauxSuiv:null,rubriques:rub,lignes:{rec_a:{prevu:826780000},dep_a:{prevu:826780000}},lignesSuiv:{}});
// 2b. centimes qui ne tombent pas juste en virgule flottante (0,29 × 100 = 28,999…)
out.r=ospaCalcul({annee:"2090-2091",suiv:null,taux:1,rubriques:rub,lignes:{rec_a:{prevu:"0.29"},rec_b:{prevu:"0.57"}},lignesSuiv:{}});
// 3. continuité
out.k=ospaContinuite({dep_a:"600000",dep_b:"10"},{dep_a:600000,dep_b:"11",rec_a:"0"});
out.s=ospaAnneeSuivante("2025-2026");
out.f=[ospaFmtUsd(1/3),ospaFmtUsd(2/3),ospaFmtUsd(0.005),ospaFmtAr(1234567800),ospaFmtAr(1001)];
console.log(JSON.stringify(out));
"""
r = subprocess.run(["node", "-e", m.group(1) + ESSAI], capture_output=True, text=True)
ok, ko = [], []
def verifie(cond, quoi):
    (ok if cond else ko).append(quoi)

if r.returncode:
    ko.append("le calcul plante : " + (r.stderr.strip().splitlines() or ["?"])[-1][:200])
else:
    o = json.loads(r.stdout)
    c, e = o["c"], o["e"]
    rec, dep = c["recettes"], c["depenses"]
    verifie([l["code"] for l in rec["lignes"]] == ["rec_a", "rec_b", "rec_c"] and [l["n"] for l in rec["lignes"]] == [1, 2, 3], "recettes : rubriques et numéros")
    verifie([l["code"] for l in dep["lignes"]] == ["dep_a", "dep_ferme", "dep_neuve", "dep_b"], "dépenses : rubrique fermée avant l'année absente, rubrique de N+1 ajoutée à sa place")
    verifie([l["n"] for l in dep["lignes"]] == [1, 2, 3, 4], "dépenses : numéros sans trou")
    verifie(rec["tot"]["prevu"] == 30001 and rec["tot"]["reel"] == 11000 and rec["tot"]["n1"] == 100000000, "total des recettes en ariary (centimes exacts)")
    verifie(dep["tot"]["prevu"] == 30001 and dep["tot"]["reel"] == 32300, "total des dépenses en ariary")
    # dollars calculés sur le total NON arrondi : 300,01 / 3 = 100,00333… (et non la somme des arrondis 33,33 + 33,33 + 33,34)
    verifie(abs(rec["tot"]["usd"]["prevu"] - 300.01 / 3) < 1e-9, "dollars = total en ariary ÷ taux, sans arrondi")
    verifie(abs(dep["tot"]["usd"]["n1"] - 900000 / 4412.35) < 1e-9, "dollars de N+1 au taux de N+1 (à décimales)")
    verifie(dep["lignes"][1]["n1"] is None, "rubrique fermée : pas de montant dans la colonne N+1")
    verifie(dep["tot"]["n1"] == 90000000, "colonne N+1 : seules les rubriques en usage en N+1 comptent")
    verifie(dep["lignes"][0]["ecart"] == 1600 and dep["lignes"][0]["depassement"] is True, "écart et dépassement de plus de 10 %")
    verifie(dep["lignes"][1]["depassement"] is False and dep["lignes"][3]["ecart"] is None, "pas d'écart sans prévu")
    eq = [a for a in c["avertissements"] if isinstance(a, dict) and a.get("cle") == "equilibre"]
    verifie(len(eq) == 1 and eq[0]["annee"] == "2091-2092", "équilibre : un avertissement pour N+1 seulement (N est juste)")
    verifie(not [a for a in e["avertissements"] if isinstance(a, dict)], "équilibre parfait : aucun avertissement")
    verifie(abs(e["recettes"]["tot"]["usd"]["prevu"] - 826780000 / 4400) < 1e-6, "conversion d'un grand montant")
    verifie([x["code"] for x in o["k"]] == ["dep_b"], "continuité : seul l'écart réel est signalé")
    verifie(o["r"]["recettes"]["tot"]["prevu"] == 86, "centimes exacts (0,29 + 0,57 = 0,86)")
    verifie(o["s"] == "2026-2027", "année suivante")
    f = [x.replace(" ", " ").replace(" ", " ") for x in o["f"]]
    verifie(f[:2] == ["0,33", "0,67"] and f[3] == "12 345 678" and f[4] == "10,01", "arrondi au centime à l'affichage : " + " / ".join(f))

texte = "## Rapport OSPA (calculs)\n\n" + ("\n".join(f"- ❌ {x}" for x in ko) if ko else f"- ✅ {len(ok)} contrôles justes (données inventées) : totaux, dollars, arrondis, équilibre, continuité.")
print(texte)
if os.environ.get("GITHUB_STEP_SUMMARY"):
    open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8").write(texte + "\n")
sys.exit(1 if ko else 0)
