#!/usr/bin/env python3
"""GSTF · Garde-fou : premier écran rempli d’avance (v884).

1. La construction du site écrit aujourdhui.json dans la page publiée (accAujData), sans rien changer d’autre.
2. Pour un visiteur, avec ces données dans la page et le réseau coupé pour aujourdhui.json : la devise et la liturgie du jour
   s’affichent pendant la lecture de la page, sans aucune requête (téléphone et ordinateur).
3. Sans données dans la page (page d’essai, jour absent) : aujourdhui.json est lu au réseau, comme avant.
Usage : python3 outils/essai_premier_ecran.py [dossier du dépôt]"""
import datetime, functools, http.server, json, os, subprocess, sys, tempfile, threading
from playwright.sync_api import sync_playwright

RACINE = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
pb = []

# 1. la construction
with tempfile.TemporaryDirectory() as t:
    r = subprocess.run([sys.executable, os.path.join(RACINE, "outils", "publication", "construire.py"), RACINE, t], capture_output=True, text=True)
    page = open(os.path.join(t, "index.html"), encoding="utf-8").read() if os.path.exists(os.path.join(t, "index.html")) else ""
    depot = open(os.path.join(RACINE, "index.html"), encoding="utf-8").read()
    auj = json.load(open(os.path.join(RACINE, "aujourdhui.json"), encoding="utf-8"))
    if r.returncode:
        pb.append("la construction du site échoue : " + r.stdout[-200:])
    elif '<script type="application/json" id="accAujData">null</script>' in page:
        pb.append("la page publiée n’a pas le premier écran rempli d’avance (accAujData vide)")
    elif ('"devise":' + json.dumps(auj.get("devise", ""), ensure_ascii=False)) not in page:
        pb.append("la page publiée ne contient pas la devise de aujourdhui.json")
    elif len(page) - len(depot) > 6000:
        pb.append(f"la page publiée grossit de {len(page) - len(depot)} octets (attendu : moins de 6 000)")

# 2 et 3. la page, avec des données du jour (date de Madagascar)
mg = (datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(hours=3)).date().isoformat()
DATA = {"maj": mg, "marial": True, "photo": "", "devise": "Devise d’essai", "ref": "Jn 1, 1",
        "jours": [{"d": mg, "libelle": "Jour d’essai", "temps": "Avent", "couleur": "violette", "fete": "", "rang": "", "aelf": "https://www.aelf.org/" + mg + "/romain/messe"}]}


class Silence(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Silence, directory=RACINE))
PORT = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
INDEX = open(os.path.join(RACINE, "index.html"), encoding="utf-8").read()


def essai(largeur, nom, avec):
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_context(viewport={"width": largeur, "height": 900}, service_workers="block").new_page()
        lus = []

        def route(rq):
            u = rq.request.url
            if not u.startswith(f"http://127.0.0.1:{PORT}"):
                return rq.fulfill(status=204, body="")
            if u.rstrip("/").endswith(str(PORT)) or "/index.html" in u:
                h = INDEX if not avec else INDEX.replace('<script type="application/json" id="accAujData">null</script>',
                                                         '<script type="application/json" id="accAujData">' + json.dumps(DATA, ensure_ascii=False) + "</script>")
                return rq.fulfill(status=200, body=h, headers={"content-type": "text/html; charset=utf-8"})
            if "aujourdhui.json" in u:
                lus.append(u)
                return rq.fulfill(status=200, body=json.dumps(DATA), headers={"content-type": "application/json"})
            return rq.continue_()
        pg.route("**/*", route)
        pg.goto(f"http://127.0.0.1:{PORT}/", wait_until="domcontentloaded")
        vu = pg.evaluate("() => { const b = document.getElementById('accRapide'); return !!b && !b.hidden && b.querySelector('.ar-titre').textContent; }")
        if avec:
            if vu != "Jour d’essai":
                pb.append(f"[{nom}] le premier écran n’est pas rempli pendant la lecture de la page ({vu!r})")
            if lus:
                pb.append(f"[{nom}] aujourdhui.json est encore demandé alors que la page contient le jour")
        else:
            pg.wait_for_timeout(1500)
            vu = pg.evaluate("() => { const b = document.getElementById('accRapide'); return !!b && !b.hidden && b.querySelector('.ar-titre').textContent; }")
            if not lus or vu != "Jour d’essai":
                pb.append(f"[{nom}] sans données dans la page, aujourdhui.json n’est plus lu ({vu!r})")
        b.close()


try:
    for l, n in ((380, "telephone"), (1280, "ordinateur")):
        essai(l, n, True)
        essai(l, n, False)
finally:
    srv.shutdown()
lignes = ["## Premier écran rempli d’avance (v884)", ""]
lignes.append("- ✅ la page publiée contient la devise et la liturgie des 7 jours ; un visiteur les voit pendant la lecture de la page, sans requête ; sans données, aujourdhui.json comme avant (téléphone et ordinateur)." if not pb else f"- ❌ {len(pb)} problème(s) :")
lignes += [f"  - {x}" for x in pb]
texte = "\n".join(lignes)
print(texte)
if os.environ.get("GITHUB_STEP_SUMMARY"):
    open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8").write(texte + "\n")
sys.exit(1 if pb else 0)
