#!/usr/bin/env python3
"""GSTF · G3 : définition de « fini » pour chaque version (v855).

Une version qui ajoute ou change une fonction n’est envoyée que si l’Aide la connaît et si on peut le prouver.
Ce contrôle bloque (garde-fou rouge) si :
 1. nouveautes.js n’a pas de ligne pour la version de version.json, ou si cette ligne est vide :
    chaque version dit ce qu’elle change, en mots simples, pour ceux qui utilisent le site ;
 2. une fiche NOUVELLE de l’Aide (absente de outils/fiches_connues.txt, la liste des fiches de la v854)
    a moins de 3 questions au banc (outils/questions_aide.json) qui l’attendent. C’est vrai pour les fiches
    publiques (aide.js) comme pour les fiches réservées (outils/fiches_personnel.txt) ;
 4. (v891) depuis la v891, une nouveauté n’a pas la référence de sa réponse (aide:[…]), ou cette réponse n’existe pas ;
 3. une fiche réservée nouvelle n’a pas de gabarit dans outils/fausse_base_essai.js (titre, rôles, mots-clés,
    sans le texte) : sans lui, le banc ne peut pas l’essayer.
Les autres parties de « fini » sont déjà contrôlées ailleurs :
 - la fiche « Faire » de chaque onglet et rubrique : outils/essai_couverture.py (G1) ;
 - les boutons cités par les fiches : outils/verifier_libelles.py (G2) ;
 - zéro faute : outils/relire_aide.py (F1).
Pas encore contrôlés (à ajouter quand ils existeront) : la leçon de « Me former » pour une fonction du secrétariat,
et les textes en italien et en anglais (F2, F3 ; jamais de malgache, décision du 7 décembre 2026).
Usage : python3 outils/essai_fini.py [dossier du dépôt]
"""
import importlib.util, json, os, re, subprocess, sys

RACINE = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
ICI = os.path.dirname(os.path.abspath(__file__))
MIN_QUESTIONS = 3



# v891 (demande « une Aide qui reste juste toute seule », phase 1) : aucune nouveauté sans sa réponse.
# Depuis la v891, chaque nouveauté porte, dans le même ordre que ses lignes, la référence de sa réponse :
#   aide:["titre exact d’une fiche publique (aide.js)", "perso:identifiant d’une fiche réservée (fiches_personnel.txt)",
#         "sans:raison (au moins 10 caractères, par exemple « correction invisible pour l’utilisateur »)"]
PREMIERE_REF = 891


def _chaines(t):
    return [json.loads('"' + x + '"') for x in re.findall(r'"((?:[^"\\]|\\.)*)"', t)]


def references_aide(nv):
    titres = set(json.loads('"' + x + '"') for x in re.findall(r'\{q:"((?:[^"\\]|\\.)*)"', lire("aide.js")))
    perso = set(l.split("\t")[0].strip() for l in lire("outils", "fiches_personnel.txt").splitlines() if l.strip() and not l.startswith("#"))
    pb = []
    for m in re.finditer(r'\{v:(\d+),d:"[^"]+",l:\[(.*?)\](?:,aide:\[(.*?)\])?\}', nv, re.S):
        v, lignes, refs = int(m.group(1)), _chaines(m.group(2)), m.group(3)
        if v < PREMIERE_REF:
            continue
        if refs is None:
            pb.append(f"nouveautes.js, version {v} : pas de références aide:[…] (une par ligne : titre d’une fiche, perso:identifiant, ou sans:raison)")
            continue
        refs = _chaines(refs)
        if len(refs) != len(lignes):
            pb.append(f"nouveautes.js, version {v} : {len(lignes)} ligne(s) mais {len(refs)} référence(s) aide")
        for i, r in enumerate(refs, 1):
            if r.startswith("sans:"):
                if len(r[5:].strip()) < 10:
                    pb.append(f"nouveautes.js, version {v}, ligne {i} : « sans » demande une raison (au moins 10 caractères)")
            elif r.startswith("perso:"):
                if r[6:] not in perso:
                    pb.append(f"nouveautes.js, version {v}, ligne {i} : la fiche réservée « {r[6:]} » n’existe pas (fiches_personnel.txt)")
            elif r not in titres:
                pb.append(f"nouveautes.js, version {v}, ligne {i} : la fiche « {r[:80]} » n’existe pas dans aide.js")
    return pb

def lire(*chemin):
    return open(os.path.join(RACINE, *chemin), encoding="utf-8").read()


def couverture():
    spec = importlib.util.spec_from_file_location("essai_couverture", os.path.join(ICI, "essai_couverture.py"))
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


def principal():
    erreurs, avis = [], []

    # 1. La ligne de nouveautes.js pour la version en ligne
    v = json.loads(lire("version.json")).get("v")
    nv = lire("nouveautes.js")
    m = re.search(r"\{v:" + str(v) + r',d:"[^"]+",l:\[(.*?)\](?:,aide:\[(.*?)\])?\}', nv, re.S)
    if not m:
        erreurs.append(f"nouveautes.js n’a pas de ligne pour la version {v} : écrire ce que la version change")
    elif not re.search(r'"[^"]{20,}"', m.group(1)):
        erreurs.append(f"la ligne de nouveautes.js pour la version {v} est vide ou trop courte")
    erreurs += references_aide(nv)
    # le contrôle se contrôle lui-même : une nouveauté sans référence, ou vers une fiche absente, doit être refusée
    if not references_aide('{v:99999,d:"x",l:["une nouveauté d’essai assez longue"]}') or \
       not references_aide('{v:99999,d:"x",l:["une nouveauté d’essai assez longue"],aide:["Fiche qui n’existe pas"]}') or \
       not references_aide('{v:99999,d:"x",l:["une nouveauté d’essai assez longue"],aide:["perso:fiche_absente"]}'):
        erreurs.append("le contrôle des références aide de nouveautes.js ne refuse plus une nouveauté sans réponse")

    # 2 et 3. Les fiches nouvelles et leurs questions au banc
    connues = {"q": set(), "perso": set()}
    for l in lire("outils", "fiches_connues.txt").splitlines():
        if l.strip() and not l.startswith("#") and "\t" in l:
            genre, nom = l.split("\t", 1)
            connues.setdefault(genre, set()).add(nom.strip())

    c = couverture()
    c.RACINE = RACINE
    D = json.loads(subprocess.run(["node", "-e", c.LIRE, RACINE], capture_output=True, text=True, check=True).stdout)
    publiques = {a["q"] for a in D["a"]}
    perso = sorted(c.fiches_personnel())

    gab = {}
    for g in re.findall(r'\{"id":"([^"]+)","ord":-?\d+,"r":\[[^\]]*\],"fiche":\{"q":"((?:[^"\\]|\\.)*)"', lire("outils", "fausse_base_essai.js")):
        gab[g[0]] = json.loads('"' + g[1] + '"')

    banc = json.loads(lire("outils", "questions_aide.json"))["questions"]
    compte = {}
    for x in banc:
        att = x.get("attendu")
        for t in (att if isinstance(att, list) else [att]):
            if isinstance(t, str) and not t.startswith("@"):
                compte[t] = compte.get(t, 0) + 1

    nouvelles = []
    for q in sorted(publiques - connues["q"]):
        nouvelles.append(("aide.js", q, q))
    for i in perso:
        if i not in connues["perso"]:
            if i not in gab:
                erreurs.append(f"fiche réservée nouvelle « {i} » sans gabarit dans outils/fausse_base_essai.js : le banc ne peut pas l’essayer")
                continue
            nouvelles.append(("réservée", i, gab[i]))
    for genre, nom, titre in nouvelles:
        n = compte.get(titre, 0)
        if n < MIN_QUESTIONS:
            erreurs.append(f"fiche nouvelle ({genre}) « {titre[:70]} » : {n} question(s) au banc, il en faut au moins {MIN_QUESTIONS} (outils/questions_aide.json)")
    return v, nouvelles, erreurs, avis


if __name__ == "__main__":
    v, nouvelles, erreurs, avis = principal()
    lignes = ["## Définition de « fini » (G3)", ""]
    lignes.append(f"- {'❌' if erreurs else '✅'} version {v} : ligne de nouveautés présente ; {len(nouvelles)} fiche(s) nouvelle(s) depuis la v854, chacune avec au moins {MIN_QUESTIONS} questions au banc.")
    lignes += [f"  - ❌ {x}" for x in erreurs] + [f"  - ⚠️ {x}" for x in avis]
    texte = "\n".join(lignes)
    print(texte)
    if os.environ.get("GITHUB_STEP_SUMMARY"):
        open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8").write(texte + "\n")
    sys.exit(1 if erreurs else 0)
