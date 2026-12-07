#!/usr/bin/env python3
"""GSTF · Garde-fou : I5, rappeler la discrétion (v858).

Le site est servi en local avec la FAUSSE base (fausse_base_essai.js) : rien n'est lu ni écrit dans la vraie.
Vérifie, sur téléphone (380 px) et sur ordinateur :
  - un bandeau « Information confidentielle » en tête des écrans Relevés de notes, Relevés des anciens,
    Historique des notes, Étudiants à suivre, Évaluation des cours, Portail Professeur et Portail Éducateurs ;
  - un seul bandeau par écran, même après plusieurs passages ; aucun pour un visiteur ;
  - le bandeau des relevés dit pour qui imprimer (un relevé s'imprime par nature) ;
  - aucune erreur JavaScript.
Usage : python3 outils/essai_confidentiel.py [dossier du dépôt]"""
import functools, http.server, os, sys, threading
from playwright.sync_api import sync_playwright

RACINE = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
FAUSSE = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "fausse_base_essai.js"), encoding="utf-8").read()
ECRANS = ["adm-releves", "adm-anciens", "adm-historique", "adm-suivi", "adm-evaluation", "panel-professeur", "panel-educateur"]


class Silence(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Silence, directory=RACINE))
PORT = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
pb = []


def essai(largeur, nom):
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_context(viewport={"width": largeur, "height": 860}, service_workers="block").new_page()
        err = []
        pg.on("pageerror", lambda e: err.append(str(e)))
        pg.add_init_script(FAUSSE)

        def route(r):
            u = r.request.url
            if "supabase" in u and u.endswith(".js"):
                return r.fulfill(status=404, body="")
            if not u.startswith(f"http://127.0.0.1:{PORT}"):
                return r.fulfill(status=204, body="")
            return r.continue_()
        pg.route("**/*", route)
        pg.goto(f"http://127.0.0.1:{PORT}/index.html", wait_until="domcontentloaded")
        pg.wait_for_timeout(3500)
        n = pg.evaluate("document.querySelectorAll('[data-conf]').length")
        if n:
            pb.append(f"[{nom}] un visiteur voit {n} bandeau(x) de confidentialité")
        pg.evaluate("() => { state.profil = {type:'enseignant',role:'prefet',id:'p1',email:'p@gstf-faliarivo.ovh',nom:'ESSAI',prenoms:'Préfet'}; }")
        pg.evaluate("ids => ids.forEach(i => { const z = document.getElementById(i); z && (z.hidden = false); })", ECRANS)
        for _ in range(2):
            pg.wait_for_timeout(1800)
            pg.evaluate("() => { const r = document.getElementById('adm-releves'); r && r.replaceChildren(...[...r.childNodes].filter(x => !(x.dataset && 'conf' in x.dataset))); }")
            pg.wait_for_timeout(1800)
        for e in ECRANS:
            c = pg.evaluate(f"(document.getElementById('{e}') || {{querySelectorAll: () => []}}).querySelectorAll(':scope > [data-conf]').length")
            if c != 1:
                pb.append(f"[{nom}] {e} : {c} bandeau(x) au lieu d'un seul")
        t = pg.evaluate("(document.querySelector('#adm-releves > [data-conf]') || {}).textContent || ''")
        if "personne concernée" not in t:
            pb.append(f"[{nom}] le bandeau des relevés ne dit pas pour qui imprimer")
        t = pg.evaluate("(document.querySelector('#adm-suivi > [data-conf]') || {}).textContent || ''")
        if "ne pas imprimer, ne pas transmettre" not in t:
            pb.append(f"[{nom}] le bandeau des étudiants à suivre n'a pas le texte attendu")
        for x in err:
            pb.append(f"[{nom}] erreur JavaScript : {x[:160]}")
        b.close()


try:
    essai(380, "telephone")
    essai(1280, "ordinateur")
finally:
    srv.shutdown()
lignes = ["## Discrétion (I5)", ""]
lignes.append("- ✅ bandeau « Information confidentielle » sur les 7 écrans de notes, de suivi et d’évaluation, un seul, rien pour un visiteur (téléphone et ordinateur)." if not pb else f"- ❌ {len(pb)} problème(s) :")
lignes += [f"  - {x}" for x in pb]
texte = "\n".join(lignes)
print(texte)
if os.environ.get("GITHUB_STEP_SUMMARY"):
    open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8").write(texte + "\n")
sys.exit(1 if pb else 0)
