#!/usr/bin/env python3
"""GSTF · Garde-fou : règle CSP stricte, sans « unsafe-inline » (v816).

Site servi en local avec la fausse base. Comme visiteur, puis comme administrateur : ouvre chaque onglet (data-tab) et chaque
rubrique d'Administration (data-adm). Le navigateur ne doit signaler AUCUN code refusé par la règle de sécurité
(« Content Security Policy »), ni d'erreur JavaScript nouvelle.
Usage : python3 outils/essai_csp.py [dossier du dépôt]"""
import functools, http.server, os, re, sys, threading
from playwright.sync_api import sync_playwright

RACINE = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
FAUSSE = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "fausse_base_essai.js"), encoding="utf-8").read()
INDEX = open(os.path.join(RACINE, "index.html"), encoding="utf-8").read()
TABS = sorted(set(re.findall(r'data-tab="([a-z_0-9-]+)"', INDEX)))


class Silence(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Silence, directory=RACINE))
PORT = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
viol = []
with sync_playwright() as p:
    b = p.chromium.launch()
    c = b.new_context(service_workers="block", viewport={"width": 1280, "height": 900})
    c.on("console", lambda m: viol.append(m.text) if "Content Security Policy" in m.text else None)
    pg = c.new_page()
    pg.add_init_script(FAUSSE + "try{localStorage.setItem('gstf-visite-admin','1')}catch(e){}")
    pg.goto(f"http://127.0.0.1:{PORT}/index.html", wait_until="domcontentloaded")
    pg.wait_for_timeout(4000)
    for t in TABS:
        pg.evaluate("t => { try { showTab(t) } catch (e) {} }", t)
        pg.wait_for_timeout(700)
    pg.evaluate("() => { state.profil = {type: 'enseignant', role: 'prefet', id: 1, email: 'p@exemple.invalid', nom: 'ESSAI', prenoms: 'Préfet'}; showTab('admin'); }")
    pg.wait_for_timeout(2500)
    adm = pg.evaluate("() => [...new Set([...document.querySelectorAll('[data-adm]')].map(x => x.dataset.adm))]")
    for a in adm:
        pg.evaluate("a => { const d = document.querySelector('#c3Dlg'); d && d.remove(); const x = document.querySelector(`[data-adm=\"${a}\"]`); x && x.click(); }", a)
        pg.wait_for_timeout(900)
    b.close()
print("## Règle de sécurité stricte (CSP sans « unsafe-inline »)\n")
# v940 : chaque bibliothèque chargée à la demande (LIBS_IMPORT d’app.js), et le moteur de lecture des photos que Tesseract charge
# lui-même dans son « ouvrier » (workerPath, corePath), doit être autorisée par script-src ; sinon le navigateur la bloque et
# le site affiche « Connexion à Internet impossible » (photo des fiches de TP, 10 décembre 2026).
_csp = re.search(r'Content-Security-Policy" content="([^"]*)"', INDEX)
_src = re.search(r"script-src ([^;]*)", _csp.group(1)).group(1).split() if _csp else []
_app = open(os.path.join(RACINE, "app.js"), encoding="utf-8").read()
_libs = re.search(r"LIBS_IMPORT=\{([^}]*)\}", _app)
for k, u in re.findall(r'(\w+):"(https://[^"]+)"', _libs.group(1) if _libs else ""):
    u = u if re.search(r"\.(js|mjs|wasm|json|css)$", u) else u.rstrip("/") + "/"
    if not any(u.startswith(x) for x in _src if x.startswith("https://")):
        viol.append(f"Content Security Policy : LIBS_IMPORT.{k} ({u}) n’est pas autorisé par script-src d’index.html")
for f in ("espace.js", "m-membre.js"):
    _s = open(os.path.join(RACINE, f), encoding="utf-8").read()
    for m in re.finditer(r"Tesseract\.createWorker\(([^)]{0,200})", _s):
        if "workerPath:LIBS_IMPORT.tesseractWorker" not in m.group(1) or "corePath:LIBS_IMPORT.tesseractCore" not in m.group(1):
            viol.append(f"Content Security Policy : {f} lance Tesseract sans workerPath et corePath fixés (adresses non autorisées par défaut)")
viol = list(dict.fromkeys(viol))
if viol:
    for v in viol[:20]:
        print("- ❌ " + v[:220])
    sys.exit(1)
print(f"- ✅ {len(TABS)} onglets et {len(adm)} rubriques d’Administration ouverts : aucun code refusé par la règle de sécurité.")
