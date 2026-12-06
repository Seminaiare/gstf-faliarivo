#!/usr/bin/env python3
"""GSTF · Garde-fou : fenêtres d’impression sans code écrit dans la page (v814, sécurité du navigateur, étape 4).

Ouvre, avec la fausse base, les fenêtres des actes, de l’invitation, du dépliant et de la couverture : aucune balise <script>
sans adresse (hors données JSON), aucun attribut onclick/onchange/onerror/onload, impression.js chargé et actif
(« Enregistrer en Word », changement de format et noir et blanc de l’invitation, marge de la couverture). Aucune erreur JavaScript.
Usage : python3 outils/essai_impression.py [dossier du dépôt]"""
import functools, http.server, os, sys, threading
from playwright.sync_api import sync_playwright

RACINE = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
FAUSSE = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "fausse_base_essai.js"), encoding="utf-8").read()


class Silence(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Silence, directory=RACINE))
PORT = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
ACTE = {"theme": "Essai", "contributions": [{"titre": "Une contribution", "auteurs": [{"nom": "P. ESSAI"}], "resume": "Résumé.", "questions": "Q ?"}], "couv": {}, "date": "2027-01-10", "lieu": "Faliarivo"}
FEN = [("actes", "()=>acteFenetre('Essai','<p>Bonjour</p>')", "typeof window.gstfWord==='function'"),
       ("invitation", "a=>{const w=window.open('','_blank');fabriquerInvitation(a,w)}", "typeof window.FORMAT==='function'"),
       ("dépliant", "a=>{const w=window.open('','_blank');fabriquerDepliant(a,w,3)}", "!!document.querySelector('[data-imp=depliant]')"),
       ("couverture", "a=>{const w=window.open('','_blank');fabriquerCouverture26(a,w)}", "!!document.body.style.paddingTop")]
pb = []
with sync_playwright() as p:
    b = p.chromium.launch()
    c = b.new_context(service_workers="block")
    pg = c.new_page()
    pg.add_init_script(FAUSSE)
    pg.goto(f"http://127.0.0.1:{PORT}/index.html")
    pg.wait_for_timeout(3000)
    pg.evaluate("()=>{state.profil={type:'enseignant',role:'prefet',id:1,email:'p@exemple.invalid',nom:'ESSAI'}}")
    pg.evaluate("()=>chargerEspace()")
    pg.wait_for_timeout(2000)
    for nom, js, actif in FEN:
        try:
            with c.expect_page(timeout=15000) as pi:
                pg.evaluate(js, ACTE)
            w = pi.value
            err = []
            w.on("pageerror", lambda e: err.append(str(e)))
            w.wait_for_timeout(5000)
            r = w.evaluate("()=>({inline:[...document.querySelectorAll('script:not([src])')].filter(s=>s.type!=='application/json').length,attr:document.querySelectorAll('[onclick],[onchange],[onerror],[onload]').length,imp:[...document.querySelectorAll('script[src]')].some(s=>/\\/impression\\.js/.test(s.src)),actif:(" + actif + ")})")
            if r["inline"]:
                pb.append(f"{nom} : {r['inline']} code(s) écrit(s) dans la page")
            if r["attr"]:
                pb.append(f"{nom} : {r['attr']} attribut(s) onclick/onchange/onerror/onload")
            if not r["imp"] or not r["actif"]:
                pb.append(f"{nom} : impression.js n’est pas chargé ou ne s’est pas exécuté")
            if nom == "invitation" and r["actif"]:
                w.select_option("#fmt", "a3")
                w.click("#nb")
                if "420mm" not in w.evaluate("document.getElementById('pg').textContent") or not w.evaluate("document.body.classList.contains('nb')"):
                    pb.append("invitation : le format A3 ou le noir et blanc ne réagit plus")
            for e in err:
                pb.append(f"{nom} : erreur JavaScript : {e[:140]}")
        except Exception as ex:
            pb.append(f"{nom} : la fenêtre ne s’ouvre pas ({str(ex)[:120]})")
    b.close()
print("## Fenêtres d’impression sans code dans la page (v814)\n")
if pb:
    for x in pb:
        print("- ❌ " + x)
    sys.exit(1)
print("- ✅ actes, invitation, dépliant et couverture : aucun code dans la page, impression.js actif.")
