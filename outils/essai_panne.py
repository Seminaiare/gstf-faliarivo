#!/usr/bin/env python3
"""GSTF · Garde-fou : H8, signaler une panne (v857).

Le site est servi en local avec la FAUSSE base (fausse_base_essai.js) : rien n'est lu ni écrit dans la vraie.
Vérifie, sur téléphone (380 px) et sur ordinateur :
  - « Signaler une panne du site » répond par un message tout prêt : version du site, écran, appareil ;
  - les envois refusés notés sur l'appareil y figurent, sans aucune valeur saisie ;
  - pour un visiteur, le message va au secrétariat ; pour l'administration, l'Aide dit « Ceci demande un informaticien » ;
  - les boutons Copier, WhatsApp et Email sont là ; le site n'envoie rien lui-même ;
  - aucune erreur JavaScript, rien qui déborde en largeur.
Usage : python3 outils/essai_panne.py [dossier du dépôt]"""
import functools, http.server, os, sys, threading
from playwright.sync_api import sync_playwright

RACINE = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
FAUSSE = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "fausse_base_essai.js"), encoding="utf-8").read()
TITRE = "Signaler une panne du site : le message tout prêt (version, écran, erreurs)"


class Silence(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Silence, directory=RACINE))
PORT = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
pb = []
PREFET = "{type:'enseignant',role:'prefet',id:'p1',email:'essai.prefet@gstf-faliarivo.ovh',nom:'ESSAI',prenoms:'Préfet'}"


def demander(pg, q):
    pg.evaluate("""q => { const p = document.querySelector('#aidePanel'); p.hidden = false;
        document.querySelector('#aideQ').value = q; document.querySelector('#aideForm').requestSubmit(); }""", q)
    pg.wait_for_timeout(900)


def essai(largeur, nom):
    with sync_playwright() as p:
        b = p.chromium.launch()
        c = b.new_context(viewport={"width": largeur, "height": 860}, service_workers="block")
        pg = c.new_page()
        err = []
        pg.on("pageerror", lambda e: err.append(str(e) + " | " + str(getattr(e, "stack", "")).replace(chr(10), " / ")[:1500]))
        pg.add_init_script(FAUSSE)
        pg.add_init_script("""localStorage.setItem('gstf-erreurs', JSON.stringify([{le:'2026-12-08T09:15:00.000Z', quoi:'notes', op:'POST',
            statut:403, msg:'permission denied for table notes', v:'856'}]));""")

        def route(r):
            u = r.request.url
            if "supabase" in u and u.endswith(".js"):
                return r.fulfill(status=404, body="")
            if not u.startswith(f"http://127.0.0.1:{PORT}"):
                return r.fulfill(status=204, body="")
            return r.continue_()
        pg.route("**/*", route)
        pg.goto(f"http://127.0.0.1:{PORT}/index.html", wait_until="domcontentloaded")
        pg.wait_for_timeout(1500)
        pg.click("#aideBtn")
        pg.wait_for_timeout(1500)

        for qui, profil in (("visiteur", None), ("administration", PREFET)):
            if profil:
                pg.evaluate(f"() => {{ state.profil = {profil}; window.aideRoles = () => new Set(['tous','admin','prof']); window.isAdmin = () => true; }}")
            demander(pg, "signaler une panne du site")
            t = pg.inner_text("#aideRes")
            if TITRE not in t:
                pb.append(f"[{nom}] {qui} : la réponse n'est pas « {TITRE[:40]}… »")
                continue
            m = pg.evaluate("(document.querySelector('#aideRes [data-panne] textarea') || {}).value || ''")
            v = pg.evaluate("String(VERSION_SITE)")
            for x in (f"Version du site : {v}", "Écran :", "Appareil :", "notes (POST 403)"):
                if x not in m:
                    pb.append(f"[{nom}] {qui} : le message ne contient pas « {x} »")
            if qui == "visiteur" and "secrétariat" not in t:
                pb.append(f"[{nom}] visiteur : le message n'est pas adressé au secrétariat")
            if qui == "administration" and "Ceci demande un informaticien" not in t:
                pb.append(f"[{nom}] administration : « Ceci demande un informaticien » manque")
            for sel in ("[data-panne-copier]", "[data-panne-wa]", "[data-panne-mail]"):
                if not pg.locator(f"#aideRes {sel}").count():
                    pb.append(f"[{nom}] {qui} : bouton {sel} absent")
            w = pg.evaluate("document.querySelector('#aideRes').scrollWidth > document.querySelector('#aideRes').clientWidth + 2")
            if w:
                pb.append(f"[{nom}] {qui} : la réponse déborde en largeur")
        envois = pg.evaluate("window.__appels.filter(a => a.fn || (a.rpc && /panne|signal/.test(a.rpc))).length")
        if envois:
            pb.append(f"[{nom}] le site a envoyé quelque chose lui-même ({envois} appel(s))")
        for x in err:
            pb.append(f"[{nom}] erreur JavaScript : {x[:160]}")
        b.close()


try:
    essai(380, "telephone")
    essai(1280, "ordinateur")
finally:
    srv.shutdown()
lignes = ["## Signaler une panne (H8)", ""]
lignes.append("- ✅ message tout prêt (version, écran, appareil, envois refusés sans saisie) ; secrétariat pour un visiteur, « Ceci demande un informaticien » pour l’administration (téléphone et ordinateur)." if not pb else f"- ❌ {len(pb)} problème(s) :")
lignes += [f"  - {x}" for x in pb]
texte = "\n".join(lignes)
print(texte)
if os.environ.get("GITHUB_STEP_SUMMARY"):
    open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8").write(texte + "\n")
sys.exit(1 if pb else 0)
