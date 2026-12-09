#!/usr/bin/env python3
"""GSTF · Index de la recherche du menu de l’Administration (v928).

La recherche du menu (« Chercher une page… ») comprend aussi une question écrite avec ses mots, par exemple
« comment programmer un cours de rattrapage ». Pour cela, chaque page de l’Administration reçoit une liste de mots
pondérés, rangée dans m-membre.js (table ADM_MOTS) :
  - les mots du nom de la page (poids 4) ;
  - les mots courants qui y mènent (ADM_SYN d’app.js et MOTS_COURANTS ci-dessous, poids 3) ;
  - les mots du titre (1,5) et les mots-clés (1) de chaque fiche de l’Aide qui ouvre cette page (go: adm),
    publiques (aide.js) et réservées (gabarits de outils/fausse_base_essai.js, sans le texte des réponses).
Relancer après l’ajout d’une fiche ou d’une page : python3 outils/menu_mots.py [dépôt]
Contrôle seul (le garde-fou) : python3 outils/menu_mots.py [dépôt] --verifier → 1 si l’index n’est plus à jour.
"""
import json, os, re, sys, unicodedata, collections

RACINE = os.path.abspath(next((a for a in sys.argv[1:] if not a.startswith("--")), "."))
VERIF = "--verifier" in sys.argv
lire = lambda *p: open(os.path.join(RACINE, *p), encoding="utf-8").read()

# Mots courants ajoutés à la main (ce que disent la secrétaire et le Préfet, pas le nom de la page).
MOTS_COURANTS = {
    "edt": "absent absence professeur prof venir rattrapage remplacer deplacer seance annuler salle prevenir classe lundi mardi mercredi jeudi vendredi samedi",
    "master2": "soutenance jury memoire memoires soutenus master",
    "lettres": "attestation certificat lettre cachet courrier convocation recommandation",
    "releves": "bulletin releve notes moyenne proclamation numero numeroter",
    "etudiants": "presence presences fiche emargement liste classe appel",
    "cartes": "carte badge photo",
    "signature": "cachet tampon signature",
    "demandes": "inscription candidat dossier piece pieces manque manquante",
    "annee": "cours semestre matiere volume horaire passage",
    "fetes": "voeux noel enveloppe invitation",
    "messages": "contact message formulaire",
}
VIDES = ("le la les l un une des du de d a au aux et ou en dans sur pour par avec sans ce cet cette ces qui que quoi quel quelle "
         "quels quelles comment est sont je j me m mon ma mes ton ta tes son sa ses nos vos leur leurs il elle on nous vous ils "
         "elles y ne pas plus faire fait peut peux veux voudrais dois doit faut quand combien pourquoi tout tous toute toutes "
         "chaque si se s c qu n t etre avoir ai as ont deja encore aussi bien tres alors donc mais puis lui ca cela")
SUFFIXES = r"(ements|ement|ations|ation|euses|euse|ions|ion|ees|ee|es|er|ez|e|s|x)$"


def norm(t):  # comme admNorm d’app.js
    t = unicodedata.normalize("NFD", str(t or "")).lower()
    t = "".join(c for c in t if unicodedata.category(c) != "Mn")
    return re.sub(r"[^a-z0-9]+", " ", t).strip()


def rac(w):  # comme admRac de m-membre.js
    return re.sub(SUFFIXES, "", w, count=1) if len(w) > 4 else w


VIDE = set(VIDES.split())


def mots(t):
    return [rac(w) for w in norm(t).split() if len(w) > 1 and w not in VIDE]


def index():
    idx = lire("index.html")
    pages = [(a, re.sub(r"<[^>]*>", "", l).strip()) for a, l in re.findall(r'<button type="button" data-adm="([a-z0-9_-]+)"[^>]*>(.*?)</button>', idx)]
    app = lire("app.js")
    syn = json.loads(re.sub(r"(\w+):\"", r'"\1":"', re.search(r"const ADM_SYN=(\{.*?\});", app).group(1)))
    fiches = []
    a = lire("aide.js")
    for m in re.finditer(r'\{q:"((?:[^"\\]|\\.)*)",r:\[[^\]]*\]', a):
        seg = a[m.end():m.end() + 8000]
        e = seg.find('{q:"')
        seg = seg[:e if e > 0 else len(seg)]
        k = re.search(r'\bk:"((?:[^"\\]|\\.)*)"', seg)
        go = re.search(r'go:\{tab:"admin"(?:,\w+:"[^"]*")*?,adm:"([a-z0-9_-]+)"', seg)
        if go:
            fiches.append((go.group(1), json.loads('"' + m.group(1) + '"'), json.loads('"' + k.group(1) + '"') if k else ""))
    fb = lire("outils", "fausse_base_essai.js")
    for x in json.loads(re.search(r"const AIDE_GABARITS=(\[.*?\]);\n", fb, re.S).group(1)):
        f, go = x["fiche"], x["fiche"].get("go") or {}
        if go.get("tab") == "admin" and go.get("adm"):
            fiches.append((go["adm"], f["q"], f.get("k", "")))
    d = collections.OrderedDict((p, collections.Counter()) for p, _ in pages)
    for p, l in pages:
        for w in mots(l):
            d[p][w] += 4
    for p in d:
        for w in mots(syn.get(p, "") + " " + MOTS_COURANTS.get(p, "")):
            d[p][w] += 3
    for p, q, k in fiches:
        if p in d:
            for w in mots(q):
                d[p][w] += 1.5
            for w in mots(k):
                d[p][w] += 1
    corps = ",".join(f'{p}:"' + " ".join(f"{w}:{round(n, 1):g}" for w, n in sorted(c.items())) + '"' for p, c in d.items())
    return "/*-*/const ADM_MOTS={" + corps + '},ADM_VIDES=new Set("' + VIDES + '".split(" "));\n', len(pages), len(fiches)


if __name__ == "__main__":
    ligne, np, nf = index()
    chemin = os.path.join(RACINE, "m-membre.js")
    s = open(chemin, encoding="utf-8").read()
    m = re.search(r"/\*-\*/const ADM_MOTS=\{.*?\n", s)
    neuf = s.replace(m.group(0), ligne) if m else s.rstrip("\n") + "\n" + ligne
    if VERIF:
        if neuf != s:
            print("❌ l’index du menu (ADM_MOTS, m-membre.js) n’est plus à jour : lancer python3 outils/menu_mots.py .")
            sys.exit(1)
        print(f"✅ index du menu à jour ({np} pages, {nf} fiches de l’Aide)")
        sys.exit(0)
    open(chemin, "w", encoding="utf-8").write(neuf)
    print(f"Index du menu écrit dans m-membre.js : {np} pages, {nf} fiches de l’Aide, {len(ligne)//1024} Ko.")
