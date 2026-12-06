#!/usr/bin/env python3
"""GSTF · Garde-fou : « Organiser mon menu » (Affichage) marche-t-il encore ?

Le site est servi en local avec la FAUSSE base (fausse_base_essai.js) : rien n'est lu ni écrit dans la vraie.
Vérifie, sur ordinateur et sur téléphone :
  - sans connexion : la fenêtre demande de se connecter, le menu reste celui du Séminaire ;
  - connecté : monter un onglet, en masquer un ; l'Accueil ne se masque pas ;
  - le réglage est gardé pour CE compte après rechargement, et un autre compte voit le menu d'origine ;
  - un onglet masqué qui a du nouveau (point rouge) réapparaît ;
  - un onglet ajouté au site après le réglage se place à côté de son voisin d'origine, et il est signalé ;
  - le menu « Plus » du téléphone suit ; « Rétablir le menu d'origine » remet tout ;
  - aucune erreur JavaScript.
Usage : python3 outils/essai_menu.py [dossier du dépôt]"""
import functools, http.server, os, sys, threading
from playwright.sync_api import sync_playwright

RACINE = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
FAUSSE = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "fausse_base_essai.js"), encoding="utf-8").read()

class Silence(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

srv = http.server.ThreadingHTTPServer(("127.0.0.1", 8769), functools.partial(Silence, directory=RACINE))
threading.Thread(target=srv.serve_forever, daemon=True).start()
HAUT = 'header nav[aria-label="Sections"] [role=tablist]'
pb = []

def visibles(pg):
    return pg.evaluate("""s => [...document.querySelectorAll(s + ' > .tab[data-tab]')]
        .filter(b => !b.hidden && getComputedStyle(b).display !== 'none').map(b => b.dataset.tab)""", HAUT)

def connecter(pg, ident):
    pg.evaluate("""id => { state.profil = { type: 'etudiant', id: id, annee: 1, prenoms: 'Essai', nom: 'MENU', numero: id };
                           appliquerMenuPerso(); }""", ident)

def ouvrir(pg):
    pg.evaluate("organiserMenu()"); pg.wait_for_timeout(150)

def essai(largeur, nom):
    with sync_playwright() as p:
        b = p.chromium.launch()
        c = b.new_context(viewport={"width": largeur, "height": 900}, service_workers="block")
        pg = c.new_page(); err = []
        pg.on("pageerror", lambda e: err.append(str(e)))
        pg.add_init_script(FAUSSE)
        def route(r):
            u = r.request.url
            if "supabase" in u and u.endswith(".js"): return r.fulfill(status=404, body="")
            if not u.startswith("http://127.0.0.1"): return r.fulfill(status=204, body="")
            return r.continue_()
        pg.route("**/*", route)
        pg.goto("http://127.0.0.1:8769/index.html", wait_until="domcontentloaded"); pg.wait_for_timeout(1500)
        origine = visibles(pg)
        if not pg.locator("#menuPersoBtn").count(): pb.append(f"[{nom}] bouton « Organiser mon menu » absent du menu Affichage")
        # 1. visiteur
        ouvrir(pg)
        if "Connectez-vous" not in pg.inner_text("#menuPersoDlg"): pb.append(f"[{nom}] sans connexion, la fenêtre ne demande pas de se connecter")
        pg.click("[data-mp-fermer]")
        # 2. compte A : monter « Contact » de deux places, masquer « Fêtes »
        connecter(pg, 101); ouvrir(pg)
        if not pg.locator('[data-mp-voir="accueil"]').is_disabled(): pb.append(f"[{nom}] l'Accueil peut être masqué")
        pg.click('[data-mp-monter="contact"]'); pg.click('[data-mp-monter="contact"]')
        pg.uncheck('[data-mp-voir="fetes"]'); pg.click("[data-mp-fermer]")
        attendu = list(origine); k = attendu.index("contact"); attendu.insert(k - 2, attendu.pop(k)); attendu = [x for x in attendu if x != "fetes"]
        if visibles(pg) != attendu: pb.append(f"[{nom}] ordre après réglage : {visibles(pg)} au lieu de {attendu}")
        # 3. gardé pour ce compte, pas pour un autre ; déconnexion = menu d'origine
        pg.reload(wait_until="domcontentloaded"); pg.wait_for_timeout(1200)
        if visibles(pg) != origine: pb.append(f"[{nom}] sans connexion, le menu n'est pas celui du Séminaire")
        connecter(pg, 202)
        if visibles(pg) != origine: pb.append(f"[{nom}] un autre compte voit le menu du premier")
        connecter(pg, 101)
        if visibles(pg) != attendu: pb.append(f"[{nom}] le réglage du compte n'est pas gardé : {visibles(pg)}")
        # 4. du nouveau sur l'onglet masqué : il réapparaît
        pg.evaluate("document.querySelector('#tab-fetes').classList.add('a-nouveau')")
        if "fetes" not in visibles(pg): pb.append(f"[{nom}] un onglet masqué avec du nouveau ne réapparaît pas")
        pg.evaluate("document.querySelector('#tab-fetes').classList.remove('a-nouveau')")
        # 5. un onglet ajouté au site après le réglage (comme s'il était dans index.html juste après Agenda) : à côté d'Agenda, et signalé
        pg.evaluate("""() => { const a = document.querySelector('#tab-agenda'), n = document.createElement('button');
            n.className = 'tab'; n.setAttribute('role', 'tab'); n.dataset.tab = 'essai-nouveau'; n.id = 'tab-essai-nouveau'; n.textContent = 'Onglet neuf';
            n.dataset.ordreOrig = String(Number(a.dataset.ordreOrig) + 0.5); a.after(n); appliquerMenuPerso(); }""")
        v = visibles(pg)
        if "essai-nouveau" not in v or v.index("essai-nouveau") != v.index("agenda") + 1: pb.append(f"[{nom}] onglet nouveau mal placé : {v}")
        if "Nouvel onglet" not in pg.evaluate("[...document.querySelectorAll('.toast, [role=status]')].map(t => t.innerText).join(' ')"):
            pb.append(f"[{nom}] l'onglet nouveau n'est pas signalé")
        # 6. téléphone : le menu « Plus » suit
        if largeur < 500 and pg.evaluate("typeof ouvrirFeuille") == "function":
            pg.evaluate("ouvrirFeuille()"); pg.wait_for_timeout(200)
            if "fetes" in pg.evaluate("[...document.querySelectorAll('#feuilleGrille [data-ft]')].map(b => b.dataset.ft)"):
                pb.append(f"[{nom}] « Fêtes » masqué reste dans le menu Plus")
            pg.evaluate("typeof fermerFeuille === 'function' && fermerFeuille()")
        # 7. rétablir
        ouvrir(pg); pg.click("[data-mp-retablir]"); pg.click("[data-mp-fermer]")
        v = [x for x in visibles(pg) if x != "essai-nouveau"]
        if v != origine: pb.append(f"[{nom}] « Rétablir » ne remet pas le menu d'origine : {v}")
        if err: pb.append(f"[{nom}] erreurs JavaScript : " + " | ".join(err[:3]))
        b.close()

try:
    essai(1280, "ordinateur"); essai(390, "telephone")
finally:
    srv.shutdown()
texte = "## Organiser mon menu\n\n" + ("\n".join(f"- ❌ {x}" for x in pb) if pb else
        "- ✅ Visiteur, compte, autre compte, point rouge, onglet nouveau, menu Plus, rétablir (ordinateur et téléphone).")
print(texte)
if os.environ.get("GITHUB_STEP_SUMMARY"):
    open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8").write(texte + "\n")
sys.exit(1 if pb else 0)
