#!/usr/bin/env python3
"""GSTF · Garde-fou : la proposition « Installer l'application GSTF ? » (v1133).

Sur un téléphone Android imité, avec la fausse base : elle s'affiche à l'accueil seulement, disparaît si on change d'onglet,
et chaque réponse est retenue dans un NOUVEL onglet (« Plus tard » et ✕ : 30 jours, « Non merci » : toujours, « Installer » :
180 jours, sans réponse : 7 jours, trois fois au plus en tout). Ouverte une fois dans l'application, elle ne revient plus dans Chrome.
Usage : python3 outils/essai_installation.py [dossier du dépôt]"""
import functools, http.server, os, sys, threading
from playwright.sync_api import sync_playwright

RACINE = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
FAUSSE = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "fausse_base_essai.js"), encoding="utf-8").read()
UA = "Mozilla/5.0 (Linux; Android 14; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36"
JOUR = 86400000


class Silence(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Silence, directory=RACINE))
BASE = f"http://127.0.0.1:{srv.server_address[1]}"
threading.Thread(target=srv.serve_forever, daemon=True).start()
pb = []


def verifier(nom, ok):
    print(("✅ " if ok else "❌ ") + nom)
    if not ok:
        pb.append(nom)


with sync_playwright() as p:
    nav = p.chromium.launch()

    def telephone():
        c = nav.new_context(viewport={"width": 390, "height": 844}, screen={"width": 390, "height": 844}, user_agent=UA,
                            is_mobile=True, has_touch=True, service_workers="block", accept_downloads=True)
        c.add_init_script(FAUSSE)
        c.route("**/*", lambda r: r.continue_() if r.request.url.startswith(BASE) else r.fulfill(status=204, body=""))
        return c

    def onglet(c, ancre="", decalage=0, referent=None):
        """Un nouvel onglet (mémoire de session vide), éventuellement plusieurs jours plus tard."""
        pg = c.new_page()
        pg.on("pageerror", lambda e: pb.append("erreur dans la page : " + str(e)[:200]))
        if decalage:
            pg.add_init_script(f"{{const v=Date.now.bind(Date);Date.now=()=>v()+{decalage * JOUR};}}")
        if referent:
            pg.add_init_script(f"Object.defineProperty(document,'referrer',{{get:()=>'{referent}'}})")
        pg.goto(BASE + "/index.html" + ancre, wait_until="domcontentloaded")
        return pg

    def vue(pg, attente=12000):
        try:
            pg.wait_for_selector(".app-invit", timeout=attente)
            return True
        except Exception:
            return False

    def reponse(bouton, jours, nom):
        c = telephone()
        pg = onglet(c)
        verifier(f"{nom} : proposée à la première visite", vue(pg, 25000))
        pg.click(".app-invit " + bouton)
        pg.wait_for_timeout(300)
        verifier(f"{nom} : fermée aussitôt", not pg.locator(".app-invit").count())
        pg.close()
        pg = onglet(c)
        verifier(f"{nom} : rien dans un nouvel onglet", not vue(pg))
        pg.close()
        if jours:
            pg = onglet(c, decalage=jours - 1)
            verifier(f"{nom} : rien après {jours - 1} jours", not vue(pg))
            pg.close()
            pg = onglet(c, decalage=jours + 1)
            verifier(f"{nom} : de nouveau après {jours + 1} jours", vue(pg, 25000))
        else:
            pg = onglet(c, decalage=800)
            verifier(f"{nom} : rien, même après 800 jours", not vue(pg))
        c.close()

    reponse("button[data-app-x]:has-text('Plus tard')", 30, "Plus tard")
    reponse("button[aria-label='Fermer']", 30, "✕")
    reponse("[data-app-non]", 0, "Non merci")
    reponse("[data-app-oui]", 180, "Installer")

    # Sans réponse : 7 jours, puis trois fois au plus
    c = telephone()
    for n, d in enumerate((0, 8, 16)):
        pg = onglet(c, decalage=d)
        verifier(f"sans réponse : fois n° {n + 1}", vue(pg, 25000))
        pg.close()
        if n == 0:
            pg = onglet(c, decalage=3)
            verifier("sans réponse : rien après 3 jours", not vue(pg))
            pg.close()
    pg = onglet(c, decalage=400)
    verifier("sans réponse : jamais une quatrième fois", not vue(pg))
    c.close()

    # Accueil seulement
    c = telephone()
    pg = onglet(c, "#agenda")
    verifier("jamais sur un autre onglet que l'accueil", not vue(pg, 14000) and pg.evaluate("currentTab") == "agenda")
    pg.evaluate("showTab('accueil')")
    verifier("proposée une fois revenu à l'accueil", vue(pg, 25000))
    pg.evaluate("showTab('agenda')")
    verifier("disparaît en quittant l'accueil", not pg.locator(".app-invit").count())
    c.close()

    # Déjà ouverte dans l'application
    c = telephone()
    onglet(c, referent="android-app://ovh.gstf_faliarivo.app/").close()
    pg = onglet(c)
    verifier("application déjà ouverte une fois : rien dans Chrome", not vue(pg))
    verifier("le bouton « Installer l'application » reste dans Affichage", not pg.evaluate("document.querySelector('#installBtn').hidden"))
    c.close()
    c = telephone()
    onglet(c, referent="android-app://com.google.android.gm/").close()
    pg = onglet(c)
    verifier("lien ouvert depuis Gmail : ce n'est pas l'application, la proposition reste", vue(pg, 25000))
    c.close()
    nav.close()

if pb:
    print("\n❌ " + "\n❌ ".join(pb))
    sys.exit(1)
print("\n✅ Proposition d'installation : tout est juste.")
