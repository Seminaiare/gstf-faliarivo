#!/usr/bin/env python3
"""GSTF · v1061 : « Mes notes » (Portail Étudiant) montre aussi les TP de la classe (symposium, compte rendu, TP de matière).
Fausse base (noms inventés). On vérifie : une ligne par travail de la classe sous « Travaux pratiques », avec la matière ;
avant la proclamation de fin d’année (notes_proclamees = faux) aucune note n’est montrée ; après, la note apparaît.
Usage : python3 outils/essai_notes_tp_etudiant.py [dossier du dépôt]"""
import functools, http.server, os, sys, threading
from playwright.sync_api import sync_playwright

RACINE = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
FAUSSE = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "fausse_base_essai.js"), encoding="utf-8").read()
pb, vus = [], []


class Silence(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Silence, directory=RACINE))
PORT = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()

PREPARER = """async (vis) => { await chargerEspace(); await chargerMorceau('portail');
  const e = {type: 'etudiant', id: 3, annee: 1, prenoms: 'Essai', nom: 'ETUDIANT', numero: 1, email: 'e@x', origine: 'Essai'};
  state.profil = e; TPD.reg = null; TPD.parEtu = {};
  window.__DB.travaux_tp = [{id: 71, etudiant_id: 3, annee: 1, annee_academique: ANNEE, case_tp: 'symposium', note: 15.5, etat: 'valide', directeur: 'P. ESSAI Directeur'},
    {id: 72, etudiant_id: 3, annee: 1, annee_academique: ANNEE, case_tp: 'matiere', numero: 1, matiere_nom: 'Matière essai', note: 8, etat: 'valide'}];
  window.__RPC = Object.assign(window.__RPC || {}, {notes_proclamees: vis});
  if (!document.getElementById('gradesBody')) { const t = document.createElement('tbody'); t.id = 'gradesBody'; document.body.appendChild(t); }
  document.getElementById('gradesBody').innerHTML = '';
  await renderStuTpNotes(e);
  return [...document.querySelectorAll('#gradesBody [data-stu-tp]')].map((r) => r.textContent.replace(/\\s+/g, ' ').trim()); }"""


def essai():
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page(viewport={"width": 1280, "height": 900}, service_workers="block")
        err = []
        pg.on("pageerror", lambda e: err.append(str(e)))
        pg.add_init_script(FAUSSE)
        pg.route("**/*", lambda r: r.continue_() if r.request.url.startswith(f"http://127.0.0.1:{PORT}") else r.fulfill(status=204, body=""))
        pg.goto(f"http://127.0.0.1:{PORT}/index.html", wait_until="domcontentloaded")
        pg.wait_for_timeout(1800)
        avant = pg.evaluate(PREPARER, False)
        apres = pg.evaluate(PREPARER, True)
        txt_av, txt_ap = " | ".join(avant), " | ".join(apres)
        if len(avant) < 3 or "Symposium" not in txt_av or "Matière essai" not in txt_av:
            pb.append(f"lignes des TP absentes ou incomplètes : {avant}")
        else:
            vus.append(f"« Mes notes » : {len(avant) - 1} travaux de la classe sous « Travaux pratiques », avec la matière")
        if "15,5" in txt_av or "15.5" in txt_av or "visibles à la proclamation" not in txt_av:
            pb.append(f"avant la proclamation, une note est montrée ou l’avis manque : {txt_av}")
        else:
            vus.append("avant la proclamation de fin d’année : aucune note, avis « visibles à la proclamation »")
        if not any(("15,5" in x or "15,50" in x) for x in apres) or "visibles à la proclamation" in txt_ap:
            pb.append(f"après la proclamation, la note du symposium manque : {txt_ap}")
        else:
            vus.append("après la proclamation : notes des TP affichées")
        for x in err:
            pb.append(f"erreur JavaScript : {x[:160]}")
        b.close()


try:
    essai()
finally:
    srv.shutdown()
print("## Notes des TP dans « Mes notes » (Portail Étudiant)\n")
for v in vus:
    print("- ✅ " + v)
if pb:
    print(f"- ❌ {len(pb)} problème(s) :")
    for x in pb:
        print("  - " + x)
    sys.exit(1)
# v1141 : les deux portails (séance proposée, « À faire », cloche, « Aller à »), dans la même étape du garde-fou
import subprocess
sys.exit(subprocess.run([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), "essai_portails.py"), RACINE]).returncode)
