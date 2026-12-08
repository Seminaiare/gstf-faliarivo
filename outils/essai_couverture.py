#!/usr/bin/env python3
"""GSTF · D0 : tableau de couverture de l’Aide (outils/couverture_aide.json).

Pour chaque onglet et chaque rubrique d’Administration, quatre savoir-faire du Préfet :
faire (la marche à suivre), donnees (la réponse par les données), documents (fabriquer le document),
reparer (les pannes courantes). Chaque case vaut « ok », « a_faire » ou « sans_objet ».

Échoue (garde-fou rouge) si :
 1. un onglet (data-tab de index.html) ou une rubrique d’Administration (bouton data-adm) manque au tableau ;
 2. une case « ok » renvoie à une fiche de l’Aide (son titre q) ou à un générateur qui n’existe plus,
    ou à une fiche réservée « perso:… » absente de outils/fiches_personnel.txt (D4 : fiches rangées dans la base) ;
 3. le nombre de cases « ok » descend sous « plancher_ok » (une case est repassée de « ok » à « a_faire ») ;
 4. (G1) un onglet ou une rubrique n’a pas sa case « faire » à « ok » (aucune fiche de l’Aide n’y mène) ;
 5. (D2) un modèle de document de l’inventaire « modeles » n’a plus son « ⚙ Générer » ;
 6. window.AIDE_COUVERTURE (aide.js, affiché dans Administration › État du site) ne dit pas les mêmes nombres.
Avertit seulement si une fiche de l’Aide mène à un onglet ou une rubrique dont la case « faire » n’est pas « ok »,
et si le nombre de « ok » dépasse le plancher (le remonter dans le même envoi).
Usage : python3 outils/essai_couverture.py [dossier du dépôt]
"""
import json, os, re, subprocess, sys

RACINE = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
CASES = ("faire", "donnees", "documents", "reparer")
ETATS = ("ok", "a_faire", "sans_objet")

LIRE = r"""
const fs=require('fs');global.window={};const s=fs.readFileSync(process.argv[1]+'/aide.js','utf8');
const i=s.indexOf('window.AIDE_DONNEES=');let j=i+'window.AIDE_DONNEES='.length,d=0,k=j,q=null;
for(;k<s.length;k++){const c=s[k];if(q){if(c==='\\'){k++;continue}if(c===q)q=null;continue}
 if(c==='"'||c==="'"||c==='`'){q=c;continue}if(c==='['||c==='{')d++;else if(c===']'||c==='}'){d--;if(d===0){k++;break}}}
const m=s.match(/window\.AIDE_COUVERTURE=(\{[^}]*\})/);
process.stdout.write(JSON.stringify({a:eval(s.slice(j,k)),c:m?eval('('+m[1]+')'):null}));
"""


def lire(nom):
    return open(os.path.join(RACINE, nom), encoding="utf-8").read()


def lignes_personnel():
    f = os.path.join(RACINE, "outils", "fiches_personnel.txt")
    if not os.path.exists(f):
        return []
    return [l.rstrip("\n").split("\t") for l in open(f, encoding="utf-8") if l.strip() and not l.startswith("#")]


def fiches_personnel():
    """Identifiants des fiches réservées rangées dans la base (aide_personnel), une par ligne : « id<TAB>fichier SQL<TAB>générateurs »."""
    return {l[0].strip() for l in lignes_personnel()}


def gens_personnel():
    """v826 : les « ⚙ Générer » des fiches réservées (3e colonne), qui ne sont plus dans aide.js."""
    return {g for l in lignes_personnel() if len(l) > 2 for g in l[2].split(",") if g}


def onglets_du_code():
    tabs = sorted(set(re.findall(r'data-tab="([a-z_0-9-]+)"', lire("index.html"))))
    adm = set()
    for f in ("index.html", "espace.js", "app.js", "m-membre.js"):  # v885 : m-membre.js, la partie des membres d’app.js
        adm |= set(re.findall(r'data-adm="([a-z_0-9-]+)" aria-pressed=', lire(f)))
    return ["tab-" + t for t in tabs] + ["adm-" + a for a in sorted(adm)]


def principal():
    erreurs, avis = [], []
    T = json.load(open(os.path.join(RACINE, "outils", "couverture_aide.json"), encoding="utf-8"))
    E = T["entrees"]
    D = json.loads(subprocess.run(["node", "-e", LIRE, RACINE], capture_output=True, text=True, check=True).stdout)
    fiches = {a["q"] for a in D["a"]}
    gens = {g[0] for a in D["a"] for g in (a.get("genDoc") or [])}
    perso = fiches_personnel()
    gens |= gens_personnel()

    code = onglets_du_code()
    for ident in code:
        if ident not in E:
            erreurs.append(f"{ident} (dans le code) manque au tableau de couverture : l’ajouter à outils/couverture_aide.json")
    for ident in E:
        if ident not in code:
            erreurs.append(f"{ident} est au tableau mais n’existe plus dans le code : le retirer (et baisser plancher_ok)")

    ok = total = 0
    for ident, e in E.items():
        for c in CASES:
            v = e.get(c)
            if v not in ETATS:
                erreurs.append(f"{ident}.{c} = {v!r} : attendu ok, a_faire ou sans_objet")
                continue
            if v == "sans_objet":
                continue
            total += 1
            if v == "ok":
                ok += 1
                refs = (e.get("refs") or {}).get(c) or []
                if not refs:
                    erreurs.append(f"{ident}.{c} est « ok » sans fiche ni générateur (refs.{c})")
                for r in refs:
                    if r.startswith("gen:"):
                        if r[4:] not in gens:
                            erreurs.append(f"{ident}.{c} : le générateur « {r[4:]} » n’existe plus dans l’Aide")
                    elif r.startswith("fn:"):
                        pass  # fonction de la base (D1) : vérifiée par l’essai des droits, pas ici
                    elif r.startswith("perso:"):
                        # D4 : fiche réservée rangée dans la base (aide_personnel), pas dans aide.js.
                        # Son identifiant doit être à outils/fiches_personnel.txt ; son texte reste hors du dépôt public.
                        if r[6:] not in perso:
                            erreurs.append(f"{ident}.{c} : la fiche réservée « {r[6:]} » manque à outils/fiches_personnel.txt")
                    elif r not in fiches:
                        erreurs.append(f"{ident}.{c} : la fiche « {r[:70]} » n’existe plus dans l’Aide")

    for ident, e in E.items():
        if e.get("faire") != "ok":
            erreurs.append(f"G1 : {ident} ({e.get('nom', '')}) n’a pas de fiche « faire » dans l’Aide : écrire la fiche (go vers cet onglet ou cette rubrique)")

    for m in T.get("modeles", []):
        if m.get("gen") not in gens:
            erreurs.append(f"D2 : le modèle « {m.get('nom')} » n’a plus de « ⚙ Générer » ({m.get('gen')}) dans l’Aide")

    plancher = int(T.get("plancher_ok", 0))
    if ok < plancher:
        erreurs.append(f"{ok} cases « ok » au lieu d’au moins {plancher} : une case est repassée de « ok » à « a_faire » (recul interdit)")
    elif ok > plancher:
        avis.append(f"{ok} cases « ok » : remonter plancher_ok de {plancher} à {ok} dans le même envoi")

    c = D["c"]
    if not c or c.get("ok") != ok or c.get("total") != total:
        erreurs.append(f"window.AIDE_COUVERTURE dans aide.js doit dire {{ok:{ok},total:{total}}} (trouvé : {c})")

    for a in D["a"]:
        g = a.get("go") or {}
        ident = ("adm-" + g["adm"]) if g.get("adm") else ("tab-" + g["tab"]) if g.get("tab") else None
        if ident in E and E[ident].get("faire") != "ok":
            avis.append(f"« {a['q'][:60]} » mène à {ident}, dont la case « faire » n’est pas « ok »")
    return ok, total, len(code), erreurs, avis


if __name__ == "__main__":
    ok, total, n, erreurs, avis = principal()
    lignes = ["## Couverture de l’Aide (D0)", ""]
    nm = len(json.load(open(os.path.join(RACINE, "outils", "couverture_aide.json"), encoding="utf-8")).get("modeles", []))
    lignes.append(f"- {'❌' if erreurs else '✅'} {n} onglets et rubriques ; {ok} / {total} cases couvertes ({round(100 * ok / max(total, 1))} %) ; {nm} modèles de documents, chacun avec son « ⚙ Générer ».")
    lignes += [f"  - ❌ {x}" for x in erreurs] + [f"  - ⚠️ {x}" for x in avis[:30]]
    texte = "\n".join(lignes)
    print(texte)
    if os.environ.get("GITHUB_STEP_SUMMARY"):
        open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8").write(texte + "\n")
    sys.exit(1 if erreurs else 0)
