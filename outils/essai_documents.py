#!/usr/bin/env python3
"""GSTF · Garde-fou : D2, « ⚙ Générer » ouvre le bon modèle avec le bon séminariste ; D3, réparations sans risque seulement ; C3, accompagnement de la secrétaire.

Site servi en local avec la FAUSSE base (des séminaristes inventés). Pour un compte de l'administration, sur ordinateur et
sur téléphone : « l’attestation de RAKOTO Jean » prépare l’attestation de cet étudiant ; « le relevé de RABE Paul » affiche
sa ligne dans Relevés de notes ; « une lettre de recommandation pour ESSAI Paul » choisit le modèle et l’étudiant.
Rien n'est imprimé ni numéroté par l'Aide. Aucune erreur JavaScript.
Usage : python3 outils/essai_documents.py [dossier du dépôt]"""
import functools, http.server, os, sys, threading
from playwright.sync_api import sync_playwright

RACINE = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
FAUSSE = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "fausse_base_essai.js"), encoding="utf-8").read()
ETU = r"""window.__DB.etudiants = [
 {id: 501, nom: 'RAKOTO', prenoms: 'Jean', annee: 2, actif: true, numero: 4, origine: 'Diocèse d’essai', date_naissance: '2000-01-01', lieu_naissance: 'Antsirabe'},
 {id: 502, nom: 'RAKOTO', prenoms: 'Marc', annee: 1, actif: true, numero: 7, origine: 'Diocèse d’essai'},
 {id: 503, nom: 'RABE', prenoms: 'Paul', annee: 3, actif: true, numero: 9, origine: 'Congrégation d’essai'},
 {id: 504, nom: 'ESSAI', prenoms: 'Paul', annee: 1, actif: true, numero: 2, origine: 'Diocèse d’essai'}];"""


class Silence(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Silence, directory=RACINE))
PORT = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
pb = []


def generer(pg, q, cle):
    pg.evaluate("""q => { const p = document.querySelector('#aidePanel'); p.hidden = false;
        document.querySelector('#aideQ').value = q; document.querySelector('#aideForm').requestSubmit(); }""", q)
    pg.wait_for_timeout(1400)
    b = pg.locator(f'#aideRes [data-aide-gen="{cle}"]')
    if not b.count():
        return False
    b.first.click()
    pg.wait_for_timeout(2500)
    return True


def essai(largeur, nom):
    with sync_playwright() as p:
        b = p.chromium.launch()
        c = b.new_context(viewport={"width": largeur, "height": 900}, service_workers="block")
        pg = c.new_page()
        err = []
        pg.on("pageerror", lambda e: err.append(str(e)))
        pg.on("dialog", lambda d: d.dismiss())
        pg.add_init_script(FAUSSE + ETU + "try{localStorage.setItem('gstf-visite-admin','1')}catch(e){}")
        pg.route("**/*", lambda r: r.continue_() if r.request.url.startswith(f"http://127.0.0.1:{PORT}") else r.fulfill(status=204, body=""))
        pg.goto(f"http://127.0.0.1:{PORT}/index.html", wait_until="domcontentloaded")
        pg.wait_for_timeout(1500)
        pg.evaluate("() => { state.profil = {type: 'enseignant', role: 'prefet', id: 1, email: 'prefet@exemple.invalid', nom: 'ESSAI', prenoms: 'Préfet'}; state.adminStudents = null; }")
        pg.evaluate("aideOuvrir()")
        pg.wait_for_timeout(1000)
        # attestation
        if not generer(pg, "Refais l’attestation de RAKOTO Jean", "att"):
            pb.append(f"[{nom}] pas de « ⚙ Générer : attestation » pour « l’attestation de RAKOTO Jean »")
        else:
            etu = pg.evaluate("typeof ATT_PREP !== 'undefined' && ATT_PREP ? String(ATT_PREP.etu) : null")
            if etu != "501":
                pb.append(f"[{nom}] l’attestation n’est pas préparée pour RAKOTO Jean (étudiant {etu})")
        # relevé
        if not generer(pg, "Prépare le relevé de RABE Paul", "releve"):
            pb.append(f"[{nom}] pas de « ⚙ Générer : relevé » pour « le relevé de RABE Paul »")
        else:
            v = pg.evaluate("(document.querySelector('#rlCherEtu') || {}).value || null")
            if v != "RABE":
                pb.append(f"[{nom}] la recherche des relevés n’est pas remplie avec RABE ({v})")
        # lettre de recommandation
        if not generer(pg, "Fais une lettre de recommandation pour ESSAI Paul", "lt-recommandation"):
            pb.append(f"[{nom}] pas de « ⚙ Générer : lettre de recommandation »")
        else:
            m = pg.evaluate("typeof LETTRE !== 'undefined' ? [LETTRE.modele, (document.querySelector('#ltEtu') || {}).value || null] : null")
            if not m or m[0] != "recommandation" or m[1] != "504":
                pb.append(f"[{nom}] la lettre de recommandation n’est pas préparée pour ESSAI Paul ({m})")
        # D3 : seules deux réparations sans risque, après confirmation
        cles = pg.evaluate("Object.keys(AIDE_REPARER).sort()")
        if cles != ["cache", "recharger"]:
            pb.append(f"[{nom}] réparations de l'Aide hors de la liste sans risque : {cles}")
        pg.evaluate("""() => { const p = document.querySelector('#aidePanel'); p.hidden = false;
            document.querySelector('#aideQ').value = 'La page reste blanche et ne charge pas'; document.querySelector('#aideForm').requestSubmit(); }""")
        pg.wait_for_timeout(1400)
        go = pg.locator("#aideRes [data-panne-go]")
        if go.count():
            go.first.click()
            pg.wait_for_timeout(2500)
            r = pg.locator("#aideRes [data-panne-reparer]")
            if not r.count():
                pb.append(f"[{nom}] pas de « 🔧 Le faire pour moi » dans le dépannage")
            else:
                pg.evaluate("window.__recharge = 1")
                r.first.click()   # la confirmation est refusée (dialog.dismiss) : rien ne doit se passer
                pg.wait_for_timeout(800)
                if pg.evaluate("window.__recharge") != 1:
                    pb.append(f"[{nom}] une réparation s'est faite sans le « Oui »")
        else:
            pb.append(f"[{nom}] le dépannage « page blanche » ne s'ouvre pas")
        if pg.evaluate("window.__appels.some(x => x.rpc === 'courrier_enregistrer')"):
            pb.append(f"[{nom}] l’Aide a numéroté un courrier toute seule")
        # C3 : compte secrétariat : guide proposé une seule fois par écran ; résumé avant un geste qu'on ne peut pas défaire
        pg.evaluate("() => { document.querySelector('#aidePanel').hidden = true; state.profil = {type: 'enseignant', role: 'secretariat', id: 2, email: 'secr@exemple.invalid', nom: 'ESSAI', prenoms: 'Secr'}; showTab('admin'); }")
        pg.wait_for_timeout(800)
        def ouvre(adm):
            pg.evaluate("a => { const d = document.querySelector('#c3Dlg'); d && d.remove(); document.querySelector(`[data-adm=\"${a}\"]`).click(); }", adm)
            pg.wait_for_timeout(1200)
            return pg.locator("#c3Dlg[open]").count()
        if not ouvre("cartes"):
            pb.append(f"[{nom}] « Voulez-vous que je vous guide ? » ne s'affiche pas à la première ouverture de Cartes")
        else:
            pg.click("#c3Dlg [data-c3=non]")
        if ouvre("cartes"):
            pb.append(f"[{nom}] le guide est proposé deux fois pour le même écran")
        n = pg.evaluate("""() => { let r = null; const d = document.createElement('button'); d.id = 'rlFigerBtn'; d.addEventListener('click', () => { window.__fige = 1; });
            document.body.appendChild(d); window.__btn = d; window.__fige = 0; d.click(); return !!document.querySelector('#c3Dlg[open]'); }""")
        pg.wait_for_timeout(300)
        if not n:
            pb.append(f"[{nom}] pas de résumé avant « Figer les bulletins »")
        else:
            pg.click("#c3Dlg [data-c3=non]")
            pg.wait_for_timeout(300)
            if pg.evaluate("window.__fige") != 0:
                pb.append(f"[{nom}] « Annuler » n'a pas arrêté le geste")
            pg.evaluate("window.__btn.click()")
            pg.wait_for_timeout(300)
            pg.wait_for_timeout(300)
            if not pg.locator("#c3Dlg[open]").count():
                pb.append(f"[{nom}] pas de résumé au deuxième essai du geste")
            else:
                pg.click("#c3Dlg [data-c3=oui]")
            pg.wait_for_timeout(800)
            if pg.evaluate("window.__fige") != 1:
                pb.append(f"[{nom}] « Continuer » ne fait pas le geste")
        for e in err:
            pb.append(f"[{nom}] erreur JavaScript : {e[:160]}")
        b.close()


try:
    essai(1280, "ordinateur")
    essai(380, "telephone")
finally:
    srv.shutdown()
lignes = ["## Fabriquer tout document (D2)", ""]
lignes.append("- ✅ attestation, relevé et lettre préparés pour le bon séminariste ; rien de numéroté par l’Aide ; réparations sans risque seulement, après « Oui » ; guide proposé une fois, résumé avant un geste qu’on ne peut pas défaire (ordinateur et téléphone)." if not pb else f"- ❌ {len(pb)} problème(s) :")
lignes += [f"  - {x}" for x in pb]
texte = "\n".join(lignes)
print(texte)
if os.environ.get("GITHUB_STEP_SUMMARY"):
    open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8").write(texte + "\n")
sys.exit(1 if pb else 0)
