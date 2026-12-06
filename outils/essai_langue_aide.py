#!/usr/bin/env python3
"""GSTF · Garde-fou : le panneau « Aide » parle une seule langue (v780).

Le panneau « Aide » n'est pas traduit : il reste en français. Avec l'anglais ou l'italien choisis
pour le site, son bouton du bas (« ♡ Besoin d'aide ? ») doit rester en français lui aussi.
Le site est servi en local avec la FAUSSE base : rien n'est lu ni écrit dans la vraie.
Usage : python3 outils/essai_langue_aide.py [dossier du dépôt]"""
import functools, http.server, os, sys, threading
from playwright.sync_api import sync_playwright

RACINE = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
FAUSSE = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "fausse_base_essai.js"), encoding="utf-8").read()


class Silence(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Silence, directory=RACINE))
PORT = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
pb = []
ETRANGERS = ["Hai bisogno", "Ti auguro", "Need help", "Wishing you"]

try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        for langue in ["it", "en"]:
            c = b.new_context(viewport={"width": 390, "height": 850}, service_workers="block")
            pg = c.new_page(); err = []
            pg.on("pageerror", lambda e: err.append(str(e)[:200]))
            pg.add_init_script(FAUSSE)
            pg.add_init_script(f"try{{localStorage.setItem('gstf-langue','{langue}')}}catch(e){{}}")
            pg.route("**/*", lambda r: r.fulfill(status=404, body="") if ("supabase" in r.request.url and r.request.url.endswith(".js"))
                     else (r.continue_() if r.request.url.startswith(f"http://127.0.0.1:{PORT}") else r.fulfill(status=204, body="")))
            pg.goto(f"http://127.0.0.1:{PORT}/index.html", wait_until="domcontentloaded"); pg.wait_for_timeout(2500)
            pg.click("#aideBtn"); pg.wait_for_timeout(1500)
            pg.evaluate("()=>{document.querySelector('#aideQ').value='comment emprunter un livre';document.querySelector('#aideForm').requestSubmit()}")
            pg.wait_for_timeout(1500)
            t = pg.inner_text("#aidePanel")
            vus = [x for x in ETRANGERS if x in t]
            if vus: pb.append(f"[{langue}] le panneau « Aide » mélange les langues : « {vus[0]} » à côté du français")
            if "Besoin d’aide ?" not in t: pb.append(f"[{langue}] le bouton « Besoin d’aide ? » manque dans le panneau")
            if err: pb.append(f"[{langue}] erreurs JavaScript : " + " | ".join(err[:2]))
            c.close()
        b.close()
finally:
    srv.shutdown()

texte = "## Langue du panneau « Aide »\n\n" + ("\n".join(f"- ❌ {x}" for x in pb) if pb else
        "- ✅ Site en italien ou en anglais : le panneau « Aide » et son bouton restent en français, une seule langue.")
print(texte)
if os.environ.get("GITHUB_STEP_SUMMARY"):
    open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8").write(texte + "\n")
sys.exit(1 if pb else 0)
