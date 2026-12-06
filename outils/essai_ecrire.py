#!/usr/bin/env python3
"""GSTF · Garde-fou : E4, écrire comme le Père Préfet.

Site servi en local avec la FAUSSE base. Pour un compte de l'administration, sur ordinateur et sur téléphone :
« Rédiger une lettre à un évêque » ouvre la fiche ; « ✍ Rédiger une lettre » prépare une lettre libre avec « Excellence, »
et l'objet écrit ; « ✍ Formules de politesse pour » change l'appel et la formule finale ; dans Messages reçus,
« ✍ Proposer une réponse » devine « Mon Père, » pour « P. Jean ESSAI » et la réponse ne part pas tant que
« [Écrivez ici votre réponse.] » reste dans le texte. Rien n'est envoyé ni numéroté par l'Aide. Aucune erreur JavaScript.
Usage : python3 outils/essai_ecrire.py [dossier du dépôt]"""
import functools, http.server, os, sys, threading
from playwright.sync_api import sync_playwright

RACINE = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
FAUSSE = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "fausse_base_essai.js"), encoding="utf-8").read()
MSG = r"""window.__DB.messages_contact = [
 {id: 71, nom: 'P. Jean ESSAI', email: 'essai@exemple.invalid', objet: 'Visite', numero: 'C-1', message: 'Message d’essai.', recu_le: '2026-12-01T08:00:00Z', traite: false, reponse: null}];"""
FICHE = "Écrire comme le Père Préfet : lettre ou réponse à un message"


class Silence(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Silence, directory=RACINE))
PORT = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
pb = []


def essai(largeur, nom):
    with sync_playwright() as p:
        b = p.chromium.launch()
        c = b.new_context(viewport={"width": largeur, "height": 900}, service_workers="block")
        pg = c.new_page()
        err = []
        pg.on("pageerror", lambda e: err.append(str(e)))
        pg.on("dialog", lambda d: d.accept())
        pg.add_init_script(FAUSSE + MSG + "try{localStorage.setItem('gstf-visite-admin','1')}catch(e){}")
        pg.route("**/*", lambda r: r.continue_() if r.request.url.startswith(f"http://127.0.0.1:{PORT}") else r.fulfill(status=204, body=""))
        pg.goto(f"http://127.0.0.1:{PORT}/index.html", wait_until="domcontentloaded")
        pg.wait_for_timeout(1500)
        pg.evaluate("() => { state.profil = {type: 'enseignant', role: 'prefet', id: 1, email: 'prefet@exemple.invalid', nom: 'ESSAI', prenoms: 'Préfet'}; state.adminStudents = null; }")
        pg.evaluate("aideOuvrir()")
        pg.wait_for_timeout(1000)
        # 1. la question mène à la fiche et à son formulaire
        pg.evaluate("""q => { document.querySelector('#aidePanel').hidden = false;
            document.querySelector('#aideQ').value = q; document.querySelector('#aideForm').requestSubmit(); }""", "Rédiger une lettre à un évêque")
        pg.wait_for_timeout(1800)
        f = pg.locator("#aideRes [data-ec-f]")
        if not f.count():
            pb.append(f"[{nom}] « Rédiger une lettre à un évêque » n’ouvre pas « {FICHE} »")
        else:
            pg.select_option("#aideRes [data-ec-pour]", "eveque")
            pg.fill("#aideRes [data-ec-f] [name=objet]", "Objet d’essai")
            pg.click("#aideRes [data-ec-f] button[type=submit]")
            pg.wait_for_timeout(3000)
            l = pg.evaluate("typeof LETTRE !== 'undefined' && LETTRE ? [LETTRE.modele, LETTRE.appel, LETTRE.objet, (document.querySelector('#ltPour') || {}).value || null, (document.querySelector('#ltAp') || {}).textContent || ''] : null")
            if not l or l[0] != "libre" or l[1] != "Excellence," or l[2] != "Objet d’essai" or l[3] != "eveque":
                pb.append(f"[{nom}] la lettre n’est pas préparée pour un évêque ({l and l[:4]})")
            elif "Excellence" not in l[4]:
                pb.append(f"[{nom}] l’aperçu de la lettre ne montre pas « Excellence, »")
            # 2. changer la formule
            if pg.locator("#ltPour").count():
                pg.select_option("#ltPour", "pretre")
                pg.wait_for_timeout(1500)
                a = pg.evaluate("[LETTRE.appel, LETTRE.fin, LETTRE.objet]")
                if a[0] != "Mon Père," or "mon Père" not in a[1] or a[2] != "Objet d’essai":
                    pb.append(f"[{nom}] « Formules de politesse pour : un prêtre » ne change pas la lettre comme attendu ({a})")
        # 3. message reçu : proposition de réponse, jamais envoyée avec le trou
        pg.evaluate("() => { document.querySelector('#aidePanel').hidden = true; aideAller({tab: 'admin', adm: 'messages'}); }")
        pg.wait_for_timeout(2500)
        m = pg.locator("#admMsgList [data-msg='71']")
        if not m.count():
            pb.append(f"[{nom}] Messages reçus : le message d’essai n’apparaît pas")
        else:
            m.locator(".msg-open").click()
            v = m.locator(".msg-pour").input_value()
            if v != "pretre":
                pb.append(f"[{nom}] « P. Jean ESSAI » n’est pas reconnu comme prêtre ({v})")
            m.locator(".msg-propose").click()
            t = m.locator(".msg-text").input_value()
            if not t.startswith("Mon Père,") or "[Écrivez ici votre réponse.]" not in t or "décembre 2026" not in t:
                pb.append(f"[{nom}] la proposition de réponse est incomplète : {t[:80]!r}")
            n0 = pg.evaluate("window.__appels.length")
            m.locator(".msg-send").click()
            pg.wait_for_timeout(800)
            if pg.evaluate(f"window.__appels.slice({n0}).some(x => x.fn === 'inviter')"):
                pb.append(f"[{nom}] la réponse est partie avec « [Écrivez ici votre réponse.] »")
        if pg.evaluate("window.__appels.some(x => x.rpc === 'courrier_enregistrer')"):
            pb.append(f"[{nom}] l’Aide a numéroté un courrier toute seule")
        for e in err:
            pb.append(f"[{nom}] erreur JavaScript : {e[:160]}")
        b.close()


essai(1280, "ordinateur")
essai(390, "téléphone")
print("## Écrire comme le Père Préfet (E4)\n")
if pb:
    for x in pb:
        print("- ❌ " + x)
    print(f"\n**{len(pb)} problème(s).**")
    sys.exit(1)
print("- ✅ lettre préparée avec la bonne formule, formules modifiables, proposition de réponse jamais envoyée avec le trou à remplir.")
