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
        "livre": "copie d’un livre absent de la base", "ia": "texte au style d’une intelligence artificielle",
        "plan_impose": "TP honnêtes d’une classe au plan et à la bibliographie imposés par le professeur",
        "original": "TP original recopié ensuite par un camarade (signalé aussi : c’est normal, le Préfet compare les dates de dépôt)",
        "camarade_reformule": "reformulation légère du TP d’un camarade",
        "style_honnete": "style : TP de l’auteur lui-même, comparé à 40 modèles d’écriture (auteurs simulés)",
        "style_autre": "style : TP écrit par un autre que son auteur déclaré (IA ou autre personne ; auteurs simulés)", "plan_sources": "même plan et mêmes sources (rares) qu’un camarade, texte réécrit",
        "entete_commun": "TP honnêtes avec la même page de garde, les mêmes sigles et le même sommaire (v1059)",
        "copie_entete": "copie d’une source cachée derrière la page de garde commune (v1059)"}
HONNETES = {"honnete", "honnete_bible", "plan_impose", "style_honnete", "entete_commun"}
COUVERT = {"copie_50", "copie_25", "melange", "camarade", "para_legere", "camarade_reformule", "plan_sources", "style_autre", "copie_entete"}
SEUIL5 = 20  # ce que le contrôle doit déjà trouver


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
        ajoute("original", orig)  # le camarade copié dépose le premier : son TP est honnête, mais il est signalé aussi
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
    # v1006 : entre camarades
    plan = lambda H: "\n".join(f"{n}. {h}" for n, h in zip(["I", "II", "III", "IV"], H))
    bib = lambda R: "\nBibliographie\n" + "\n".join(R)
    HI = ["Le contexte du livre dans le canon", "La structure littéraire du passage", "Les thèmes théologiques majeurs", "Une actualisation pour nos paroisses"]
    RI = ["BUIS, Pierre, Le livre des Nombres, Paris, Cerf, 1975.", "DE VAUX, Roland, Les institutions de l’Ancien Testament, Paris, Cerf, 1958.",
          "WENHAM, Gordon, Numbers, Leicester, IVP, 1981.", "CAZELLES, Henri, Introduction à la Bible, Paris, Desclée, 1973."]
    for i in range(6):
        ajoute("plan_impose", f"Introduction\n{propre(9100 + e)}\n{plan(HI)}\n{propre(9200 + e)}\nConclusion\n{propre(9300 + e)}{bib(RI)}")
    for i in range(3):
        a = f"{propre(9400 + e)} {propre(9500 + e)} {propre(9600 + e)}"
        ajoute("original", a)
        m = a.split(); r = " ".join(w if j % 6 != 3 else "auss" + w for j, w in enumerate(m))
        ajoute("camarade_reformule", f"{propre(9700 + e)} {r}")
    HR = ["La vision du chandelier et des oliviers", "Le grand prêtre Josué purifié", "La reconstruction du temple promise", "Une espérance pour les communautés pauvres"]
    RR = ["RAKOTOARISOA, Jean, Les visions de Zacharie, Antananarivo, Ambozontany, 1987.", "MULLER, Hans, Prophetie und Trost, Freiburg, Herder, 1963.",
          "LEROUX, Paul, Le prophète consolateur, Lyon, Chalet, 1972.", "DUPUY, Marc, Lire les petits prophètes, Paris, Cerf, 1991."]
    HR2 = ["Jonas fuit loin de la face du Seigneur", "Le grand poisson et la prière du prophète", "La conversion inattendue de Ninive", "La colère de Jonas sous le ricin"]
    RR2 = ["ANDRIAMANALINA, Paul, Jonas et la miséricorde, Fianarantsoa, Saint-Paul, 1999.", "SCHMIDT, Karl, Das Buch Jona, Stuttgart, KBW, 1976.",
           "MARTIN, Louis, Le prophète malgré lui, Namur, Lessius, 2004.", "OKOYE, James, Mercy beyond borders, Nairobi, Paulines, 2011."]
    for H_, R_ in ((HR, RR), (HR2, RR2)):
        ajoute("original", f"Introduction\n{propre(9800 + e)}\n{plan(H_)}\n{propre(9850 + e)}{bib(R_)}")
        ajoute("plan_sources", f"Introduction\n{propre(9900 + e)}\n{plan(H_)}\n{propre(9950 + e)}{bib(R_)}")
    # v1059 : la page de garde, les sigles et le sommaire, identiques chez tous, ne comptent plus (cas réel du 20/12)
    garde = ("GRAND SEMINAIRE DE THEOLOGIE FALIARIVO-AMBANIDIA\nANNEE ACADEMIQUE 2026-2027\nTP ECRITURE SAINTE SUR LES LIVRES HISTORIQUES\n"
             "SUJET : La Terre comme grâce reçue et devoir partagé selon l’étude du livre de Josué\nPrésenté par : un séminariste de première année\n"
             "Sous la direction du Père professeur des livres historiques\nDate : Décembre 2026\n"
             "I SIGLES ET ABREVIATIONS\nBJ : Bible de Jérusalem\nCEC : Catéchisme de l’Église Catholique\nTOB : Traduction œcuménique de la Bible\n"
             "AT : Ancien Testament\nNT : Nouveau Testament\nDV : Dei Verbum, constitution dogmatique sur la Révélation divine\n"
             "SOMMAIRE\nINTRODUCTION 3\nI. LA TERRE PROMISE AUX PÈRES 4\nII. LA TERRE DONNÉE ET PARTAGÉE 7\nIII. LA TERRE ET L’ALLIANCE 10\nCONCLUSION 13\nBIBLIOGRAPHIE 14\n")
    for i in range(8):
        ajoute("entete_commun", f"{garde}INTRODUCTION\n{propre(50000 + e)}\nI. LA TERRE PROMISE AUX PÈRES\n{propre(51000 + e)}\nCONCLUSION\n{propre(52000 + e)}{bib(RI[:2])}")
    for s in src[:3]:
        ajoute("copie_entete", f"{garde}INTRODUCTION\n{propre(53000 + e)}\nI. LA TERRE PROMISE AUX PÈRES\n{part(S[s], 0.1, 0.9)}\nCONCLUSION\n{propre(54000 + e)}{bib(RI[:2])}")
    return L


def mesurer(E):
    """Calcul du serveur (SQL 309) : base = sources versées + TP déjà déposés ; jamais les travaux du même étudiant."""
    base = [{"etudiant": None, **E["src"][k]} for k in E["src"]]
    # v1005 (SQL 312) : les versets du banc sont déclarés « textes communs », comme le Préfet le fera pour les TP d’exégèse
    CO = set(x for c in E.get("commun", []) for x in c["hashes"]); CO2 = set(x for c in E.get("commun", []) for x in c["hashes2"])
    R = []
    for t in E["tp"]:
        h, h2, nb = t["hashes"], t["hashes2"], t["nb"]
        ST, ST2 = set(t["st"]["hashes"]), set(t["st"]["hashes2"])  # v1006 : titres, sommaire, bibliographie du TP
        H, best2 = set(), 0
        hs, h2s = set(h), set(h2)
        for b in base:
            if b["etudiant"] is not None and b["etudiant"] == t["etudiant"]:
                continue
            c = (hs & set(b["hashes"])) - CO - ST; c2 = len((h2s & set(b["hashes2"])) - CO2 - ST2)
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
    camarades(E["tp"], R)
    return R


def camarades(TP, R):
    """v1006 : calcul du SQL 313 (plagiat_tp_camarade_calc) : suites de 5 mots, plan, sources ; le fréquent ne compte pas"""
    seuil = 4  # « fréquent » : chez au moins 4 étudiants (comme le SQL 313)
    def freq(cle):
        c = {}
        for t in TP:
            for x in set(t[cle]):
                c.setdefault(x, set()).add(t["etudiant"])
        return c
    f5, fp, fr = freq("h5"), freq("plan"), freq("refs")
    frequent5 = {h for h, e in f5.items() if len(e) >= 4}
    pfreq = {x for x, e in fp.items() if len(e) >= seuil}; rfreq = {x for x, e in fr.items() if len(e) >= seuil}
    for t, r in zip(TP, R):
        mp, mr = set(t["plan"]) - pfreq, set(t["refs"]) - rfreq
        best = (0, 0, 0)
        for o in TP:
            if o is t or o["etudiant"] == t["etudiant"]:
                continue
            c = (set(t["h5"]) & set(o["h5"])) - frequent5
            nbm = max(t["nb"], len(t["h5"]) + 4); cov = set()
            for i, x in enumerate(t["h5"]):
                if x in c:
                    cov.update(p for p in range(i, i + 5) if p < nbm)
            p5 = min(100, round(len(cov) * 100 / nbm))
            op, orf = set(o["plan"]) - pfreq, set(o["refs"]) - rfreq
            ps = len(mp & op) / len(mp | op) if len(mp) >= 3 and (mp | op) else 0
            rs = len(mr & orf) / len(mr | orf) if len(mr) >= 3 and (mr | orf) else 0
            best = max(best, (p5, ps, rs))
        r["pct5"], r["plan_sim"], r["refs_sim"] = best
        if best[0] >= SEUIL5 or (best[1] >= .7 and best[2] >= .7):
            r["signale"] = True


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
            pg.wait_for_function("typeof plagEmpreinte === 'function' && typeof chargerEspace === 'function'", timeout=20000)
            pg.evaluate("() => chargerEspace()")
            pg.wait_for_function("typeof plagEmpreinte5 === 'function' && typeof plagEmpreinteStructure === 'function'", timeout=20000)
            E = pg.evaluate("""([src, tp, bible]) => { const f = (t) => { const e = plagEmpreinte(t), c = typeof plagEmpreinte5 === 'function';
              return {hashes: e.hashes, hashes2: e.hashes2, nb: e.mots.length, h5: c ? plagEmpreinte5(t) : [], plan: c ? plagPlan(t) : [], refs: c ? plagRefsCles(t) : [], st: c ? plagEmpreinteStructure(t) : {hashes: [], hashes2: []}} };
              return {src: Object.fromEntries(Object.entries(src).map(([k, t]) => [k, f(t)])), tp: tp.map((x) => ({...x, ...f(x.texte)})),
                      commun: Object.values(bible).map(f)} }""",
                            [{k: v for k, v in C["sources"].items() if k != "s_livre_absent"}, L, C["bible"]])
            E["style"] = pg.evaluate("""() => { const SYL=["ra","ko","to","an","dri","ma","na","so","li","va","ha","ri","zo","fe","mi","ta","lo","be","ni","ka"]; function auteur(g){let x=g*7919;const r=()=>{x=(x*1103515245+12345)&0x7fffffff;return x/0x7fffffff};const fav=Array.from({length:6},()=>["donc","ainsi","car","en effet","cependant","également","alors","aussi","toutefois","or","enfin","de plus"][Math.floor(r()*12)]);   return{lph:8+Math.floor(r()*18),virg:r()*0.25,pv:r()*0.08,acc:r()<0.5,fav,deux:r()*0.06}} function ecrire(a,n,g){let x=g*104729+1;const r=()=>{x=(x*1103515245+12345)&0x7fffffff;return x/0x7fffffff};const out=[];let w=0;   while(w<n){const L=Math.max(4,Math.round(a.lph+(r()-.5)*6)),ph=[];if(r()<.35)ph.push(a.fav[Math.floor(r()*a.fav.length)]);     for(let i=0;i<L;i++){const p=r();let m=p<.3?["le","la","les","de","des","et","que","qui","dans","pour","un","une"][Math.floor(r()*12)]:SYL.slice(0,2+Math.floor(r()*3)).map(()=>SYL[Math.floor(r()*SYL.length)]).join("")+(a.acc&&r()<.15?"é":"");       ph.push(m+(r()<a.virg?",":r()<a.pv?";":r()<a.deux?" :":""))}     w+=ph.length;out.push(ph.join(" ")+".")}return out.join(" ")}  const N=40,A=Array.from({length:N},(_,i)=>auteur(i+1)),mod=A.map((a,i)=>styleProfil(ecrire(a,450,i+1)));let fa=0,de=0;
  for(let i=0;i<N;i++){const autres=mod.filter((_,j)=>j!==i),lim=Math.max(3,Math.ceil(N*.15)),r=styleRang(styleProfil(ecrire(A[i],1800,1000+i)),mod[i],autres);r.rang>lim&&fa++;
    for(const [d,g] of [[7,2000],[13,3000]]){const x=styleRang(styleProfil(ecrire(A[(i+d)%N],1800,g+i)),mod[i],autres);x.rang>lim&&de++}}return {fa, de, n: N} }""") if pg.evaluate("typeof styleProfil === 'function'") else None
            b.close()
            return E
    finally:
        srv.shutdown()


def main():
    L = cas(); E = empreintes(L); R = mesurer(E)
    par = {}
    for r in R:
        d = par.setdefault(r["sorte"], {"n": 0, "signales": 0, "pcts": []}); d["n"] += 1; d["signales"] += r["signale"]; d["pcts"].append(r["pct"])
    if E.get("style"):
        st = E["style"]
        par["style_honnete"] = {"n": st["n"], "signales": st["fa"], "pcts": []}
        par["style_autre"] = {"n": 2 * st["n"], "signales": st["de"], "pcts": []}
    ref = json.load(open(REF, encoding="utf-8")) if os.path.exists(REF) else {}
    pb, lignes = [], []
    for s, nom in NOMS.items():
        d = par.get(s, {"n": 0, "signales": 0, "pcts": []})
        if s == "original":
            txt = f"{nom} : **signalés {d['signales']} sur {d['n']}**"
        elif s in HONNETES:
            txt = f"{nom} : **{d['signales']} fausse(s) alerte(s) sur {d['n']}**"
            if s in ref and d["signales"] > ref[s]:
                pb.append(f"{nom} : {d['signales']} fausses alertes (référence {ref[s]})")
        else:
            etat = "" if s in COUVERT else " _(pas encore couvert : à venir)_"
            txt = f"{nom} : **trouvés {d['signales']} sur {d['n']}**{etat}"
            if s in ref and d["signales"] < ref[s]:
                pb.append(f"{nom} : trouvés {d['signales']} sur {d['n']} (référence {ref[s]})")
        lignes.append(f"- {txt} · pourcentages {', '.join(str(x) for x in d['pcts'])}")
    tot_c = sum(par[s]["signales"] for s in par if s not in HONNETES | {"original"}); n_c = sum(par[s]["n"] for s in par if s not in HONNETES | {"original"})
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
