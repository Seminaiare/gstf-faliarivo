#!/usr/bin/env python3
"""GSTF · Garde-fou : le site et l'Aide marchent-ils sans réseau ? (v778)

Le site est servi en local avec la FAUSSE base (fausse_base_essai.js) : rien n'est lu ni écrit dans la vraie.
Sur téléphone, avec le service worker (sw.js) :
  1. première visite avec Internet, sans ouvrir l'Aide ; après le préchargement, la page, son code,
     ses styles et l'Aide sont gardés sur l'appareil ;
  2. Internet coupé, la page se rouvre (pas la page « hors connexion ») et l'Aide répond ;
  3. une nouvelle version paraît (aide.js change) : sans réseau, l'Aide répond encore (copie de la veille).
Usage : python3 outils/essai_hors_ligne.py [dossier du dépôt]"""
import functools, http.server, os, re, shutil, subprocess, sys, tempfile, threading
from playwright.sync_api import sync_playwright

SOURCE = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
ICI = os.path.dirname(os.path.abspath(__file__))
FAUSSE = open(os.path.join(ICI, "fausse_base_essai.js"), encoding="utf-8").read()
# une copie : l'étape 3 modifie aide.js et le numéro de version
RACINE = tempfile.mkdtemp(prefix="gstf-hl-")
shutil.copytree(SOURCE, RACINE, dirs_exist_ok=True, ignore=shutil.ignore_patterns(".git", "captures", "node_modules"))


class Silence(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Silence, directory=RACINE))
PORT = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
pb = []


def route(r):
    u = r.request.url
    if "supabase" in u and u.endswith(".js"): return r.fulfill(status=404, body="")
    if not u.startswith(f"http://127.0.0.1:{PORT}"): return r.fulfill(status=204, body="")
    return r.continue_()


def demander(pg, q):
    pg.evaluate("()=>{const p=document.querySelector('#aidePanel');if(p&&p.hidden){const b=document.querySelector('#aideBtn');b&&b.click()}}")
    pg.wait_for_timeout(1500)
    if not pg.evaluate("()=>!!document.querySelector('#aideQ')"):
        return "(pas de champ « Aide » : la page n'est pas celle du site)"
    pg.evaluate("q=>{document.querySelector('#aideQ').value=q;document.querySelector('#aideForm').requestSubmit()}", q)
    pg.wait_for_timeout(2500)
    return pg.evaluate("()=>document.querySelector('#aideRes').innerText.replace(/\\s+/g,' ')")


try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        c = b.new_context(viewport={"width": 390, "height": 850})
        pg = c.new_page(); err = []
        pg.on("pageerror", lambda e: err.append(str(e)[:200]))
        pg.add_init_script(FAUSSE)
        pg.route("**/*", route)
        base = f"http://127.0.0.1:{PORT}/index.html"
        pg.goto(base, wait_until="domcontentloaded"); pg.wait_for_timeout(2000)
        # le site n'inscrit le service worker qu'en https : ici (127.0.0.1, sûr pour le navigateur) on l'inscrit nous-mêmes
        pg.evaluate("()=>{navigator.serviceWorker.register('/sw.js');return 1}"); pg.wait_for_timeout(4000)
        pg.reload(wait_until="domcontentloaded"); pg.wait_for_timeout(17000)   # préchargement de l'Aide : 12 s après l'ouverture
        garde = pg.evaluate("async()=>{const o=[];for(const n of await caches.keys())for(const r of await (await caches.open(n)).keys()){const u=new URL(r.url);o.push(u.pathname)}return o}")
        for x in ["/", "/app.js", "/site.css", "/aide.js"]:
            if x not in garde: pb.append(f"1. {x} n'est pas gardé sur l'appareil après la première visite")
        # 2. sans Internet
        c.set_offline(True)
        try: pg.reload(wait_until="domcontentloaded", timeout=20000)
        except Exception as e: pb.append(f"2. la page ne se rouvre pas sans Internet ({str(e)[:80]})")
        pg.wait_for_timeout(2500)
        t = demander(pg, "comment emprunter un livre")
        if "Emprunter ou réserver un livre" not in t: pb.append(f"2. sans Internet, l'Aide ne répond pas : {t[:140]}")
        # 3. nouvelle version : aide.js change, la page suit
        c.set_offline(False)
        with open(os.path.join(RACINE, "aide.js"), "a", encoding="utf-8") as f: f.write("\n/* essai hors ligne : nouvelle version */\n")
        v = int(re.search(r"GSTF_V=(\d+)", open(os.path.join(RACINE, "index.html"), encoding="utf-8").read()).group(1)) + 1
        subprocess.run([sys.executable, os.path.join(ICI, "numeroter.py"), str(v), RACINE], capture_output=True, check=True)
        pg.reload(wait_until="domcontentloaded"); pg.wait_for_timeout(6000)
        c.set_offline(True)
        try: pg.reload(wait_until="domcontentloaded", timeout=20000)
        except Exception: pass
        pg.wait_for_timeout(2500)
        t = demander(pg, "comment emprunter un livre")
        if "Emprunter ou réserver un livre" not in t: pb.append(f"3. après une mise à jour, sans Internet, l'Aide ne répond pas : {t[:140]}")
        if err: pb.append("erreurs JavaScript : " + " | ".join(err[:3]))
        b.close()
finally:
    srv.shutdown()
    shutil.rmtree(RACINE, ignore_errors=True)

texte = "## Hors connexion\n\n" + ("\n".join(f"- ❌ {x}" for x in pb) if pb else
        "- ✅ Page, code, styles et Aide gardés dès la première visite ; sans Internet, le site s'ouvre et l'Aide répond, même juste après une mise à jour.")
print(texte)
if os.environ.get("GITHUB_STEP_SUMMARY"):
    open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8").write(texte + "\n")
sys.exit(1 if pb else 0)
