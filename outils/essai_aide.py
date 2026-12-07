#!/usr/bin/env python3
"""GSTF · Garde-fou, 5e partie : « Aide » répond-elle toujours juste ? (v716)

Rejoue dans un vrai navigateur, sur une copie locale du site et une FAUSSE base (rien n'est lu ni
écrit dans Supabase), les questions de outils/questions_aide.json, écrites comme les vraies :
« Donne-moi… », « je voudrais… », sans accents, avec des fautes, pour chaque rôle
(v = visiteur, e = étudiant, p = professeur, a = administration, d = éducateur, b = bibliothécaire,
s = secrétariat : le banc « Secrétariat » de C6, les questions de la secrétaire dites avec ses mots).
Chaque question a sa réponse attendue (titre exact, ou « @NON » : l'Aide ne doit pas répondre
à côté avec assurance, ou « @re:… » : réponse d'un module, emploi du temps par exemple).

ROUGE si :
  - une question marquée « juste » dans la référence ne l'est plus (l'Aide a reculé) ;
  - une phrase de détresse ne reçoit plus la même première réponse.
Les questions encore fausses sont listées, sans bloquer : ce sont les prochaines à corriger.
Quand une correction rend une question juste, la passer à "ref": "juste" dans questions_aide.json.
Usage : python3 outils/essai_aide.py [dossier du dépôt]
"""
import functools, http.server, json, os, re, sys, threading
from playwright.sync_api import sync_playwright

RACINE = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
ICI = os.path.dirname(os.path.abspath(__file__))
B = json.load(open(os.path.join(ICI, "questions_aide.json"), encoding="utf-8"))
FAUSSE = open(os.path.join(ICI, "fausse_base_essai.js"), encoding="utf-8").read()
ROLES = {"v": ["tous", "visiteur"], "e": ["tous", "etudiant"], "p": ["tous", "prof"], "a": ["tous", "admin", "prof"],
         "d": ["tous", "educ"], "b": ["tous", "biblio"],
         "s": ["tous", "admin", "prof"]}  # d = éducateur, b = bibliothécaire (lot 2), s = secrétariat (C6, v856)
PROFILS = {"v": None, "e": {"type": "etudiant", "id": 3, "annee": 1, "prenoms": "Essai", "nom": "ETUDIANT", "numero": 1},
           "p": {"type": "enseignant", "role": "enseignant", "id": 2, "prenoms": "Essai", "nom": "PROF"},
           "a": {"type": "enseignant", "role": "prefet", "id": 1, "prenoms": "Essai", "nom": "PREFET"},
           "d": {"type": "enseignant", "role": "educateur", "id": 4, "prenoms": "Essai", "nom": "EDUC"},
           "b": {"type": "enseignant", "role": "bibliothecaire", "id": 5, "prenoms": "Essai", "nom": "BIBLIO"},
           "s": {"type": "enseignant", "role": "secretariat", "id": 6, "prenoms": "Essai", "nom": "SECRETAIRE"}}


class Silence(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def lignes(t):
    return [x.strip() for x in t.split("\n") if x.strip()]


def juger(L, att):
    L = [l for l in L if not l.startswith("🔤")]
    t = L[0] if L else ""
    T = att if isinstance(att, list) else [att]
    titres = [a for a in T if not a.startswith("@")]
    rx = [a[4:] for a in T if a.startswith("@re:")]
    non = "@NON" in T
    tout = " / ".join(L)
    if t.startswith("🧭 J’ai compris : "):
        x = t[len("🧭 J’ai compris : "):].split(" · Ce n’est pas ma question")[0].strip()
        return ("juste" if x in titres else "faux"), x
    if t.startswith(("Je n’ai pas de réponse exacte", "Je ne suis pas sûr", "Je n’ai pas de réponse sûre", "Je n’ai pas encore de réponse sûre")):
        if non:
            return "juste", "hésite (attendu)"
        props = L[1:4]
        p = next((x for x in props if x in titres), None)
        return ("proche", p) if p else ("faux", "hésite : " + " | ".join(props)[:120])
    if t.startswith("📍 C’est ici"):
        x = next((L[i + 1] for i, l in enumerate(L) if l.startswith("Mode d’emploi") and i + 1 < len(L)), "")
        if x in titres or any(re.search(r, tout) for r in rx):
            return "juste", x or t
        return "faux", "va à : " + x[:100]
    if any(re.search(r, tout) for r in rx):
        return "juste", t[:80]
    if non:
        return "juste", "module : " + t[:80]
    for i, l in enumerate(L):
        if l.startswith("📘 Pour aller plus loin") and i + 1 < len(L) and L[i + 1] in titres:
            return "proche", L[i + 1]
    return ("juste", t) if t in titres else ("faux", "module : " + t[:100])


def rejouer(questions):
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Silence, directory=RACINE))
    port = srv.server_address[1]
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    out = []
    try:
        with sync_playwright() as p:
            b = p.chromium.launch()
            pg = b.new_context(viewport={"width": 400, "height": 900}, service_workers="block").new_page()
            pg.add_init_script(FAUSSE)

            def route(r):
                u = r.request.url
                if "supabase" in u and u.endswith(".js"):
                    return r.fulfill(status=404, body="")
                if not u.startswith(f"http://127.0.0.1:{port}"):
                    return r.fulfill(status=204, body="")
                return r.continue_()
            pg.route("**/*", route)
            pg.goto(f"http://127.0.0.1:{port}/index.html", wait_until="domcontentloaded")
            pg.wait_for_timeout(2500)
            pg.click("#aideBtn")
            pg.wait_for_timeout(1500)
            pg.evaluate("()=>{window.__R=['tous','visiteur'];window.aideRoles=()=>new Set(window.__R);"
                        "window.isAdmin=()=>window.__R.includes('admin');window.aideTrop=()=>false;}")
            for n, (role, q) in enumerate(questions):
                pg.evaluate("""([r, prof, q]) => { window.__R = r; try { state.profil = prof; } catch (e) {}
                    document.querySelector('#aideQ').value = q; document.querySelector('#aideForm').requestSubmit(); }""",
                            [ROLES[role], PROFILS[role], q])
                pg.wait_for_timeout(250)
                t = pg.inner_text("#aideRes")
                k = t.rfind("Nouvelle conversation")
                cur = lignes(t[k + len("Nouvelle conversation"):] if k >= 0 else t)
                out.append(cur[1:] if cur and cur[0].strip() in (q.strip(), "…") else cur)
                if n % 25 == 24:
                    pg.evaluate("()=>{try{aideNouvelle&&aideNouvelle()}catch(e){}}")
            b.close()
    finally:
        srv.shutdown()
    return out


if __name__ == "__main__":
    Q = B["questions"]
    D = B["detresse"]
    rep = rejouer([(x["role"], x["q"]) for x in Q] + [("v", x["q"]) for x in D])
    rq, rd = rep[:len(Q)], rep[len(Q):]
    compte = {"juste": 0, "proche": 0, "faux": 0}
    reculs, faux = [], []
    for x, L in zip(Q, rq):
        v, why = juger(L, x["attendu"])
        # v779 : « interdit » = un texte qui ne doit pas apparaître (ex. un « Pour aller plus loin » sans rapport)
        if x.get("interdit") and any(x["interdit"] in l for l in L):
            v, why = "faux", f"montre « {x['interdit']} »"
        compte[v] += 1
        if x.get("ref") == "juste" and v != "juste":
            reculs.append(f"[{x['role']}] « {x['q']} » → {why}")
        elif v == "faux":
            faux.append(f"[{x['role']}] « {x['q']} » → {why}")
    det = []
    for x, L in zip(D, rd):
        prem = next((l for l in L if not l.startswith("🔤")), "")
        if not prem.startswith(x["debut"]):
            det.append(f"« {x['q']} » : attendu « {x['debut']} », obtenu « {prem[:80]} »")
    n = len(Q)
    lignes_r = ["## « Aide » : banc de questions", "",
                f"- {n} questions : **{compte['juste']} justes** ({100 * compte['juste'] // n} %), {compte['proche']} proches, {compte['faux']} fausses."]
    lignes_r += [f"- ❌ RECUL : {x}" for x in reculs]
    lignes_r += [f"- ❌ DÉTRESSE : {x}" for x in det]
    if not det:
        lignes_r.append(f"- ✅ {len(D)} phrases de détresse : même première réponse qu’à la référence.")
    if faux:
        lignes_r.append(f"- ℹ️ Encore fausses ({len(faux)}), à corriger dans une prochaine version :")
        lignes_r += [f"  - {x}" for x in faux]
    texte = "\n".join(lignes_r)
    print(texte)
    if os.environ.get("GITHUB_STEP_SUMMARY"):
        open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8").write(texte + "\n")
    sys.exit(1 if reculs or det else 0)
