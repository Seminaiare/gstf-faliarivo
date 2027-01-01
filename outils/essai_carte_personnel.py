#!/usr/bin/env python3
"""GSTF · v1159 : carte du personnel, durée du blocage après des codes faux (vraie page, fausse base ; SQL 376 imité).
Usage : python3 outils/essai_carte_personnel.py [dossier du dépôt]"""
import functools, http.server, os, sys, threading
from playwright.sync_api import sync_playwright
R = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else "."); pb = []
FAUSSE = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "fausse_base_essai.js"), encoding="utf-8").read()
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
S = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(H, directory=R)); threading.Thread(target=S.serve_forever, daemon=True).start(); BASE = f"http://127.0.0.1:{S.server_port}"
def verifier(c, t):
    if not c: pb.append(t)
CAS = [({"erreur": "non"}, "Numéro ou code incorrect."), ({"erreur": "trop"}, "réessayez dans une minute"), ({"erreur": "bloque"}, "Trop de codes faux : demandez un nouveau code au secrétariat."),
       ({"erreur": "bloque", "attente": 1}, "dans 1 minute,"), ({"erreur": "bloque", "attente": 15}, "dans 15 minutes, ou demandez"), ({"erreur": "bloque", "attente": 60}, "dans 1 heure,"),
       ({"erreur": "bloque", "attente": 61}, "dans 2 heures,"), ({"erreur": "bloque", "attente": 1440}, "dans 24 heures,")]
with sync_playwright() as p:
    b = p.chromium.launch()
    for largeur in (360, 1280):
        n = f"[{largeur}] "
        pg = b.new_context(viewport={"width": largeur, "height": 800}, service_workers="block").new_page(); pg.on("pageerror", lambda e: pb.append(n + "erreur de page : " + str(e)[:200]))
        pg.add_init_script(FAUSSE); pg.route("**/*", lambda r: r.continue_() if r.request.url.startswith(BASE) else r.fulfill(status=204, body=""))
        pg.goto(BASE + "/index.html", wait_until="domcontentloaded"); pg.wait_for_function("typeof chargerMorceau === 'function'"); pg.wait_for_timeout(1200)
        pg.evaluate("async () => { await chargerMorceau('membre'); await chargerEspace(); window.__R = null; const a = sb.rpc; sb.rpc = (x, y) => x === 'personnel_connexion' ? Promise.resolve({data: __R, error: null}) : a(x, y); await ouvrirCartePersonnel(); }"); pg.wait_for_selector("#cpForm")
        for rep, attendu in CAS:
            pg.evaluate("r => { __R = r }", rep); pg.fill("#cpTel", "034 11 111 11"); pg.fill("#cpCode", "0000"); pg.click("#cpForm button"); pg.wait_for_timeout(120)
            lu = pg.inner_text("#carteRes"); verifier(attendu in lu, n + f"{rep} : « {attendu} » absent")
            verifier(pg.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"), n + "la page déborde")
        # administration : étiquette « bloqué »
        adm = pg.evaluate("""() => { const d = h => new Date(Date.now() + h * 36e5).toISOString(); return [agentBloque({echecs: 5}), agentBloque({echecs: 4}), agentBloque({echecs: 5, bloque_jusqua: d(1)}), agentBloque({echecs: 5, bloque_jusqua: d(-1)}), agentBloque({echecs: 5, bloque_jusqua: null}), agentBloque({echecs: 30, bloque_jusqua: null})]; }""")
        verifier("bloqué<" in adm[0] and not adm[1] and "bloqué jusqu’au" in adm[2] and not adm[3] and not adm[4] and "nouveau code" in adm[5], n + f"étiquettes de l’administration : {adm}")
    b.close()
if pb: print("essai_carte_personnel : ÉCHEC"); [print("  ❌", x) for x in dict.fromkeys(pb)]; sys.exit(1)
print("essai_carte_personnel : tout est en ordre (durée du blocage, nouveau code, administration, base sans le SQL 376)")
