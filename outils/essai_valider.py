#!/usr/bin/env python3
"""GSTF · Garde-fou : E7, « l’Aide prépare, un administrateur valide » (v812, décision du Père Préfet, 6 décembre 2026).

Site servi en local avec la FAUSSE base. Une demande d’attestation en attente ; compte du secrétariat sans signature enregistrée.
Vérifie : avant validation, l’aperçu porte « PROJET », sans numéro, sans code QR ; « ✅ Valider » demande le numéro à la base
(courrier_enregistrer, réservé à l’administration par la base) ; le document enregistré pour l’étudiant n’est plus un projet,
porte le numéro, et le nom et la fonction de la personne qui a validé (pas le signataire réglé d’avance).
Usage : python3 outils/essai_valider.py [dossier du dépôt]"""
import functools, http.server, os, sys, threading
from playwright.sync_api import sync_playwright

RACINE = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
FAUSSE = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "fausse_base_essai.js"), encoding="utf-8").read()
DON = r"""window.__DB.etudiants = [{id: 501, nom: 'RAKOTO', prenoms: 'Jean', annee: 2, actif: true, numero: 4, origine: 'Diocèse d’essai', date_naissance: '2000-01-01', lieu_naissance: 'Antsirabe'}];
window.__DB.attestation_demandes = [{id: 77, etudiant_id: 501, statut: 'en_attente', cree_le: '2026-12-05T08:00:00Z', motif: 'Visa'}];"""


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
        pg = b.new_context(viewport={"width": largeur, "height": 900}, service_workers="block").new_page()
        err = []
        pg.on("pageerror", lambda e: err.append(str(e)))
        pg.on("dialog", lambda d: d.accept())
        pg.add_init_script(FAUSSE + DON + "try{localStorage.setItem('gstf-visite-admin','1')}catch(e){}")
        pg.route("**/*", lambda r: r.continue_() if r.request.url.startswith(f"http://127.0.0.1:{PORT}") else r.fulfill(status=204, body=""))
        pg.goto(f"http://127.0.0.1:{PORT}/index.html", wait_until="domcontentloaded")
        pg.wait_for_timeout(1500)
        pg.evaluate("""() => { state.profil = {type: 'enseignant', role: 'secretariat', id: 2, email: 'secr@exemple.invalid', nom: 'RASOA', prenoms: 'Ninah'};
            state.adminStudents = null; window.__maj = [];
            const r0 = sb.rpc.bind(sb); sb.rpc = (n, a) => n === 'courrier_enregistrer' ? (window.__appels.push({rpc: n, a}), Promise.resolve({data: {id: 1, numero: 12, reference: '012/GSTF/SECR/2026', code: 'ABCDEF123456', deja: false}, error: null})) : r0(n, a);
            const f0 = sb.from.bind(sb); sb.from = t => { const q = f0(t); if (t === 'attestation_demandes') { const u0 = q.update.bind(q); q.update = v => { window.__maj.push(v); return u0(v) } } return q } }""")
        pg.evaluate("() => { showTab('admin'); const d = document.querySelector('#c3Dlg'); d && d.remove(); }")
        pg.wait_for_timeout(800)
        pg.evaluate("() => { const b = document.querySelector('[data-adm=\"lettres\"]'); b && b.click(); }")
        pg.wait_for_timeout(2500)
        pg.evaluate("() => { const d = document.querySelector('#c3Dlg'); d && d.close && d.close(); }")
        v = pg.locator("[data-att-prep]")
        if not v.count():
            pb.append(f"[{nom}] la demande d’attestation n’apparaît pas dans « À valider »")
        else:
            v.first.click()
            pg.wait_for_timeout(1500)
            ap = pg.evaluate("(document.querySelector('#attAp') || {}).innerHTML || ''")
            if "PROJET" not in ap:
                pb.append(f"[{nom}] l’aperçu avant validation ne porte pas « PROJET »")
            if "ABCDEF123456" in ap or "012/GSTF" in ap or "sig-img" in ap:
                pb.append(f"[{nom}] l’aperçu avant validation a déjà un numéro, un QR ou une signature")
            if pg.evaluate("window.__appels.some(x => x.rpc === 'courrier_enregistrer')"):
                pb.append(f"[{nom}] un numéro a été demandé avant « Valider »")
            pg.click("#attValider")
            pg.wait_for_timeout(2000)
            if not pg.evaluate("window.__appels.some(x => x.rpc === 'courrier_enregistrer')"):
                pb.append(f"[{nom}] « Valider » n’a pas demandé le numéro à la base")
            doc = pg.evaluate("(window.__maj.find(x => x.statut === 'acceptee') || {}).document || ''")
            if not doc:
                pb.append(f"[{nom}] la demande n’a pas été validée")
            else:
                if "PROJET" in doc:
                    pb.append(f"[{nom}] le document validé porte encore « PROJET »")
                if "012/GSTF/SECR/2026" not in doc:
                    pb.append(f"[{nom}] le document validé n’a pas son numéro")
                if "Ninah RASOA" not in doc or "secrétariat" not in doc.lower():
                    pb.append(f"[{nom}] le document validé ne porte pas le nom et la fonction de la personne qui a validé")
        for e in err:
            pb.append(f"[{nom}] erreur JavaScript : {e[:160]}")
        b.close()


essai(1280, "ordinateur")
essai(390, "téléphone")
print("## L’Aide prépare, un administrateur valide (E7)\n")
if pb:
    for x in pb:
        print("- ❌ " + x)
    sys.exit(1)
print("- ✅ projet sans numéro, sans QR ni signature ; numéro donné par la base à la validation ; nom et fonction de la personne qui valide.")
