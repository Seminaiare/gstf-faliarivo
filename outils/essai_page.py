#!/usr/bin/env python3
"""GSTF · Garde-fou, 2e partie : ouvre vraiment le site dans un navigateur.

Le site est servi en local, avec une FAUSSE base (fausse_base_essai.js) : rien n'est lu
ni écrit dans la vraie base Supabase, aucune clé n'est utilisée.
Contrôles :
  - la page d'accueil s'ouvre sans erreur JavaScript et affiche le nom du Séminaire ;
  - Administration › Master II s'affiche (compteurs, liste) sans erreur, sur ordinateur et téléphone.
Usage : python3 outils/garde_fou/essai_page.py [dossier du dépôt] [dossier des captures]
"""
import functools, http.server, os, sys, threading
from playwright.sync_api import sync_playwright

RACINE = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
CAPT = os.path.abspath(sys.argv[2] if len(sys.argv) > 2 else "captures")
os.makedirs(CAPT, exist_ok=True)
FAUSSE = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "fausse_base_essai.js"), encoding="utf-8").read()


class Silence(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


srv = http.server.ThreadingHTTPServer(("127.0.0.1", 8765), functools.partial(Silence, directory=RACINE))
threading.Thread(target=srv.serve_forever, daemon=True).start()
problemes = []


def essai(largeur, nom):
    with sync_playwright() as p:
        b = p.chromium.launch()
        c = b.new_context(viewport={"width": largeur, "height": 900}, service_workers="block")
        pg = c.new_page()
        err = []
        pg.on("pageerror", lambda e: err.append(str(e)))
        pg.add_init_script(FAUSSE)

        def route(r):
            u = r.request.url
            if "supabase" in u and u.endswith(".js"):
                return r.fulfill(status=404, body="")  # la fausse base est déjà en place
            if not u.startswith("http://127.0.0.1"):
                return r.fulfill(status=204, body="")  # rien ne sort vers Internet
            return r.continue_()

        pg.route("**/*", route)
        pg.goto("http://127.0.0.1:8765/index.html", wait_until="domcontentloaded")
        pg.wait_for_timeout(2500)
        if "Séminaire" not in (pg.inner_text("body") or ""):
            problemes.append(f"[{nom}] la page d'accueil ne montre pas le nom du Séminaire")
        pg.screenshot(path=os.path.join(CAPT, f"accueil_{nom}.png"))
        if err:
            problemes.append(f"[{nom}] erreur(s) JavaScript à l'ouverture : " + " | ".join(err[:3]))
        err.clear()
        try:
            res = pg.evaluate("""async () => {
                try { state.profil = { type: 'enseignant', role: 'prefet', prenoms: 'Essai' }; } catch (e) {}
                const d = document.querySelector('#adm-master2');
                if (!d) return 'conteneur #adm-master2 absent de index.html';
                [...document.body.children].forEach((x) => { if (!/toast|dialog|aide/i.test(x.id + x.className + x.tagName)) x.style.display = 'none'; });
                d.hidden = false; d.className = ''; d.style.cssText = 'max-width:1100px;margin:20px auto;padding:0 16px';
                document.body.prepend(d);
                if (!(await chargerMorceau('master'))) return 'm-master.js ne se charge pas';
                await renderAdminMaster2();
                return d.querySelectorAll('[data-cpt]').length + ' compteurs, ' + d.querySelectorAll('tr[data-m]').length + ' mémoires';
            }""")
        except Exception as e:
            res = "plantage : " + str(e).split("\n")[0][:300]
        pg.wait_for_timeout(800)
        pg.locator("#adm-master2").screenshot(path=os.path.join(CAPT, f"master2_{nom}.png"))
        if not res or "compteurs" not in res or res.startswith("0 "):
            problemes.append(f"[{nom}] Master II : {res}")
        if err:
            problemes.append(f"[{nom}] erreur(s) JavaScript dans Master II : " + " | ".join(err[:3]))
        print(f"[{nom}] Master II : {res}")
        b.close()


try:
    essai(1240, "ordinateur")
    essai(390, "telephone")
finally:
    srv.shutdown()
# v884 : le premier écran rempli d’avance a son propre essai, lancé ici (même étape du garde-fou)
import subprocess as _sp
_pe = _sp.run([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), "essai_premier_ecran.py"), RACINE], capture_output=True, text=True)
print(_pe.stdout.strip())
if _pe.returncode:
    problemes.append("premier écran rempli d’avance : voir le détail ci-dessus")
# v885 : app.js coupé en deux (la partie des membres dans m-membre.js), même étape du garde-fou
_mo = _sp.run([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), "essai_morceaux.py"), RACINE], capture_output=True, text=True)
print(_mo.stdout.strip())
if _mo.returncode:
    problemes.append("app.js coupé en deux : voir le détail ci-dessus")
# v928 : la recherche du menu de l’Administration (questions de la secrétaire, personnes), même étape du garde-fou
_mr = _sp.run([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), "essai_menu_recherche.py"), RACINE], capture_output=True, text=True)
print(_mr.stdout.strip())
if _mr.returncode:
    problemes.append("recherche du menu de l’Administration : voir le détail ci-dessus")

texte = "## Essai dans un navigateur\n\n" + ("\n".join(f"- ❌ {x}" for x in problemes) if problemes else "- ✅ Accueil et Master II s'ouvrent sans erreur (ordinateur et téléphone). Captures dans l'artefact « captures ».")
print(texte)
if os.environ.get("GITHUB_STEP_SUMMARY"):
    with open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8") as f:
        f.write(texte + "\n")
sys.exit(1 if problemes else 0)
