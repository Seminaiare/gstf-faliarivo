#!/usr/bin/env python3
"""GSTF · Garde-fou : fiabilité du contrôle du plagiat, MESURÉE sur un banc de cas connus d’avance (v1004).
outils/plagiat_banc.json : textes écrits pour l’essai (aucun ouvrage copié) ; Bible : Crampon 1923 (domaine public).
Les empreintes sont prises par le code du site lui-même (plagEmpreinte, dans le navigateur) ; le pourcentage est calculé
comme le serveur (SQL 309 et 312, plagiat_tp_auto ; versets bibliques déclarés « textes communs ») : chaque TP est comparé à la base, sans les autres travaux du même étudiant,
puis versé dans la base, dans l’ordre des dépôts. « Signalé » = score (max(pourcentage, reformulé × 0,6)) au seuil de vigilance.
Le résultat est comparé à outils/plagiat_banc_ref.json : ROUGE si une sorte de copie est moins trouvée qu’avant,
ou s’il y a plus de fausses alertes sur des TP honnêtes. Quand une version fait mieux, on remonte la référence (elle ne descend jamais).
Usage : python3 outils/essai_plagiat_banc.py [dossier du dépôt] [--maj-ref]"""
import functools, http.server, json, os, random, re, sys, threading
from playwright.sync_api import sync_playwright
RACINE = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 and not sys.argv[1].startswith("--") else ".")
ICI = os.path.dirname(os.path.abspath(__file__))
C = json.load(open(os.path.join(ICI, "plagiat_banc.json"), encoding="utf-8"))
REF = os.path.join(ICI, "plagiat_banc_ref.json")
VIGILANCE, PLAG_N = 15, 7
NOMS = {"honnete": "TP honnêtes (Bible citée entre guillemets, avec la référence)", "honnete_bible": "TP honnêtes qui recopient un verset sans guillemets",
        "copie_50": "copie d’une source de la base (la moitié du TP)", "copie_25": "copie d’une source (un quart du TP)",
        "melange": "mélange de trois sources", "camarade": "copie d’un camarade", "para_legere": "paraphrase légère d’une source",
        "para_profonde": "reformulation profonde, phrase par phrase", "traduction": "traduction d’un texte anglais de la base",
        "livre": "copie d’un livre absent de la base", "ia": "texte au style d’une intelligence artificielle"}
HONNETES = {"honnete", "honnete_bible"}
COUVERT = {"copie_50", "copie_25", "melange", "camarade", "para_legere"}  # ce que le contrôle doit déjà trouver


def mots(t):
    return t.split()


def part(t, debut, fin):
    m = mots(t); return " ".join(m[int(len(m) * debut):int(len(m) * fin)])


def legere(t, r):
    """paraphrase légère : un mot sur cinq changé (synonyme simple), quelques mots voisins inversés"""
    S = {"le": "ce", "la": "cette", "les": "ces", "et": "ainsi que", "mais": "pourtant", "dans": "au sein de", "car": "puisque",
         "très": "fort", "aussi": "également", "montre": "manifeste", "porte": "contient", "reste": "demeure", "comme": "tel"}
    m = mots(t)
    for i in range(2, len(m), 5):
        w = m[i].lower()
        m[i] = S.get(w, m[i] + ("s" if not m[i].endswith("s") else ""))
    for i in range(7, len(m) - 1, 13):
        m[i], m[i + 1] = m[i + 1], m[i]
    return " ".join(m)


SYL = ["ra", "ko", "to", "an", "dri", "ma", "na", "so", "li", "va", "ha", "ri", "zo", "fe", "mi", "ta", "lo", "be", "ni", "ka", "du", "pe", "gu", "vo", "si"]
PETITS = ["le", "la", "les", "de", "des", "et", "dans", "pour", "avec", "qui", "que", "sur", "un", "une", "au", "du", "en", "par"]


def propre(graine, n=110):
    """texte personnel d’un étudiant : des mots inventés (graine fixe) mêlés aux petits mots du français ; deux étudiants n’ont
    jamais les mêmes suites de mots. Le contrôle ne lit que des suites de mots : la mesure reste juste."""
    r = random.Random(graine)
    m = []
    while len(m) < n:
        m.append(r.choice(PETITS) if r.random() < .35 else "".join(r.choice(SYL) for _ in range(r.randint(2, 4))))
        if r.random() < .08:
            m[-1] += "."
    return " ".join(m)


def cas():
    """Les TP du banc, dans l’ordre des dépôts. Chaque TP : (sorte, étudiant, texte, attendu)."""
    S, B = C["sources"], C["bible"]
    L, e = [], 100
    P = None
    def ajoute(sorte, texte):
        nonlocal e; e += 1; L.append({"sorte": sorte, "etudiant": e, "texte": texte})
    refs = [("nb6", "Nb 6,24-26"), ("rt1", "Rt 1,16-17"), ("gn12", "Gn 12,2-3"), ("tb12", "Tb 12,8-9")]
    for i in range(8):
        k, rf = refs[i % 4]
        ajoute("honnete", f"{propre(1 * 1000 + e)} Le texte dit : « {B[k]} » ({rf}). {propre(2 * 1000 + e)}")
    for i in range(6):
        k = refs[i % 2][0]
        ajoute("honnete_bible", f"{propre(3 * 1000 + e)} {B[k]} {propre(4 * 1000 + e)}")
    src = ["s_nombres", "s_ruth", "s_tobie", "s_genese", "s_judith_tp2025"]
    for i, s in enumerate(src):
        ajoute("copie_50", f"{propre(5 * 1000 + e)} {part(S[s], 0.1, 0.9)} {propre(6 * 1000 + e)}")
    for i, s in enumerate(src):
        ajoute("copie_25", f"{propre(7 * 1000 + e)} {propre(8 * 1000 + e)} {part(S[s], 0.3, 0.75)} {propre(9 * 1000 + e)}")
    for i in range(3):
        a, b, c = src[i], src[i + 1], src[i + 2]
        ajoute("melange", f"{propre(10 * 1000 + e)} {part(S[a], 0, .35)} {part(S[b], .3, .65)} {part(S[c], .6, 1)} {propre(11 * 1000 + e)}")
    for i in range(4):
        orig = f"{propre(12 * 1000 + e)} {propre(13 * 1000 + e)} {propre(14 * 1000 + e)}"
        ajoute("honnete", orig)  # le camarade copié dépose le premier : son TP est honnête
        ajoute("camarade", f"{propre(15 * 1000 + e)} {part(orig, 0.2, 0.8)}")
    for i, s in enumerate(src):
        ajoute("para_legere", f"{propre(16 * 1000 + e)} {legere(part(S[s], 0, 0.8), i)}")
    for s, t in C["profondes"].items():
        ajoute("para_profonde", f"{propre(17 * 1000 + e)} {t}")
    ajoute("traduction", f"{propre(18 * 1000 + e)} {C['traduction']} {propre(19 * 1000 + e)}")
    ajoute("traduction", f"{C['traduction']} {propre(20 * 1000 + e)}")
    ajoute("livre", f"{propre(21 * 1000 + e)} {part(S['s_livre_absent'], 0, 0.9)}")
    ajoute("livre", f"{part(S['s_livre_absent'], 0.2, 1)} {propre(22 * 1000 + e)}")
    for t in C["ia"]:
        ajoute("ia", t)
    return L


def mesurer(E):
    """Calcul du serveur (SQL 309) : base = sources versées + TP déjà déposés ; jamais les travaux du même étudiant."""
    base = [{"etudiant": None, **E["src"][k]} for k in E["src"]]
    # v1005 (SQL 312) : les versets du banc sont déclarés « textes communs », comme le Préfet le fera pour les TP d’exégèse
    CO = set(x for c in E.get("commun", []) for x in c["hashes"]); CO2 = set(x for c in E.get("commun", []) for x in c["hashes2"])
    R = []
    for t in E["tp"]:
        h, h2, nb = t["hashes"], t["hashes2"], t["nb"]
        H, best2 = set(), 0
        hs, h2s = set(h), set(h2)
        for b in base:
            if b["etudiant"] is not None and b["etudiant"] == t["etudiant"]:
                continue
            c = (hs & set(b["hashes"])) - CO; c2 = len((h2s & set(b["hashes2"])) - CO2)
            if len(c) >= 3 or c2 >= 6:
                H |= c; best2 = max(best2, c2)
        nbm = max(nb, len(h) + 6)
        cov = set()
        for i, x in enumerate(h):
            if x in H:
                cov.update(p for p in range(i, i + PLAG_N) if p < nbm)
        pct = min(100, round(len(cov) * 100 / nbm))
        pct2 = min(100, round(best2 * 100 / len(h2))) if h2 else 0
        score = max(pct, pct2 * 0.6)
        R.append({"sorte": t["sorte"], "pct": pct, "pct2": pct2, "signale": score >= VIGILANCE})
        base.append({"etudiant": t["etudiant"], "hashes": h, "hashes2": h2})
    return R


class Silence(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def empreintes(L):
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Silence, directory=RACINE))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    try:
        with sync_playwright() as p:
            b = p.chromium.launch(); pg = b.new_page()
            pg.route("**/*", lambda r: r.continue_() if r.request.url.startswith(f"http://127.0.0.1:{srv.server_address[1]}") else r.fulfill(status=204, body=""))
            pg.goto(f"http://127.0.0.1:{srv.server_address[1]}/index.html", wait_until="domcontentloaded")
            pg.wait_for_function("typeof plagEmpreinte === 'function'", timeout=20000)
            E = pg.evaluate("""([src, tp, bible]) => { const f = (t) => { const e = plagEmpreinte(t); return {hashes: e.hashes, hashes2: e.hashes2, nb: e.mots.length} };
              return {src: Object.fromEntries(Object.entries(src).map(([k, t]) => [k, f(t)])), tp: tp.map((x) => ({...x, ...f(x.texte)})),
                      commun: Object.values(bible).map(f)} }""",
                            [{k: v for k, v in C["sources"].items() if k != "s_livre_absent"}, L, C["bible"]])
            b.close()
            return E
    finally:
        srv.shutdown()


def main():
    L = cas(); E = empreintes(L); R = mesurer(E)
    par = {}
    for r in R:
        d = par.setdefault(r["sorte"], {"n": 0, "signales": 0, "pcts": []}); d["n"] += 1; d["signales"] += r["signale"]; d["pcts"].append(r["pct"])
    ref = json.load(open(REF, encoding="utf-8")) if os.path.exists(REF) else {}
    pb, lignes = [], []
    for s, nom in NOMS.items():
        d = par.get(s, {"n": 0, "signales": 0, "pcts": []})
        if s in HONNETES:
            txt = f"{nom} : **{d['signales']} fausse(s) alerte(s) sur {d['n']}**"
            if s in ref and d["signales"] > ref[s]:
                pb.append(f"{nom} : {d['signales']} fausses alertes (référence {ref[s]})")
        else:
            etat = "" if s in COUVERT else " _(pas encore couvert : à venir)_"
            txt = f"{nom} : **trouvés {d['signales']} sur {d['n']}**{etat}"
            if s in ref and d["signales"] < ref[s]:
                pb.append(f"{nom} : trouvés {d['signales']} sur {d['n']} (référence {ref[s]})")
        lignes.append(f"- {txt} · pourcentages {', '.join(str(x) for x in d['pcts'])}")
    tot_c = sum(par[s]["signales"] for s in par if s not in HONNETES); n_c = sum(par[s]["n"] for s in par if s not in HONNETES)
    tot_h = sum(par[s]["signales"] for s in par if s in HONNETES); n_h = sum(par[s]["n"] for s in par if s in HONNETES)
    if "--maj-ref" in sys.argv:
        nouv = {s: (min if s in HONNETES else max)(ref.get(s, par[s]["signales"]), par[s]["signales"]) for s in par}
        json.dump(nouv, open(REF, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    out = ["## Fiabilité du contrôle du plagiat (banc de cas connus)", "",
           f"- ❌ {len(pb)} recul(s) :" if pb else "- ✅ aucun recul par rapport à la référence", *[f"  - {x}" for x in pb], "",
           f"**Copies trouvées : {tot_c} sur {n_c}** · **fausses alertes : {tot_h} sur {n_h} TP honnêtes** (seuil {VIGILANCE} %)", "", *lignes]
    texte = "\n".join(out)
    print(texte)
    if os.environ.get("GITHUB_STEP_SUMMARY"):
        open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8").write(texte + "\n")
    sys.exit(1 if pb else 0)


main()
