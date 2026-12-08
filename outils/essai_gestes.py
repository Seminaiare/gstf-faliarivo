#!/usr/bin/env python3
"""GSTF · Garde-fou : gestes vérifiés en mode exercice (Partie K, v881).

Avec la fausse base : « Me former » lance les trois gestes du bilan (K0) ; le site passe en mode exercice et montre le cadre
des gestes ; trois enregistrements dans la base d’exercice (inscription, attestation, annonce) cochent les trois gestes ;
« Terminer » revient au vrai site ; « Me former » annonce 3 / 3 et note « k0-gestes : réussie » dans la progression.
Rien n’est envoyé à la vraie base. Les sept gestes de l’épreuve (K1) sont tous définis.
Usage : python3 outils/essai_gestes.py [dossier du dépôt]"""
import functools, http.server, os, sys, threading
from playwright.sync_api import sync_playwright

RACINE = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
FAUSSE = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "fausse_base_essai.js"), encoding="utf-8").read()
SECR = "{type:'enseignant',role:'secretariat',id:'s1',email:'essai.secr@gstf-faliarivo.ovh',nom:'ESSAI',prenoms:'Secrétaire'}"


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
        vraie, phase = [], {"exo": False}
        pg.add_init_script(FAUSSE)

        def route(r):
            u = r.request.url
            if "supabase.co" in u and phase["exo"]:
                vraie.append(u)
            return r.continue_() if u.startswith(f"http://127.0.0.1:{PORT}") else r.fulfill(status=204, body="")
        pg.route("**/*", route)
        pg.goto(f"http://127.0.0.1:{PORT}/index.html", wait_until="domcontentloaded")
        pg.wait_for_timeout(1500)
        pg.evaluate(f"() => {{ state.profil = {SECR}; return aideOuvrir(); }}")
        pg.wait_for_timeout(800)
        pg.evaluate("formationCharger()")
        pg.wait_for_timeout(800)
        k1 = pg.evaluate("typeof EXO_K1 !== 'undefined' ? EXO_K1.length : 0")
        if k1 != 7:
            pb.append(f"[{nom}] épreuve des gestes : {k1} gestes au lieu de 7")
        phase["exo"] = True
        pg.evaluate("exoLancer('k0')")
        pg.wait_for_load_state("domcontentloaded")
        pg.wait_for_timeout(2500)
        if not pg.evaluate("!!window.GSTF_EXERCICE") or not pg.locator("#exoMissions").count():
            pb.append(f"[{nom}] le mode exercice ou le cadre des gestes ne s'ouvre pas")
            b.close()
            return
        manque = pg.evaluate("EXO_K1.filter(k => !(window.GSTF_EXERCICE_MISSIONS || {})[k])") if pg.evaluate("typeof EXO_K1 !== 'undefined'") else []
        if manque:
            pb.append(f"[{nom}] gestes sans mission dans exercice.js : {manque}")
        if "0 / 3" not in pg.inner_text("#exoMissions"):
            pb.append(f"[{nom}] des gestes sont cochés avant d'être faits")
        pg.evaluate("""async () => { const c = window.GSTF_EXERCICE; await c.from('etudiants').insert({ nom: 'NOUVEAU', prenoms: 'Essai', annee: 1 });
            await c.from('attestation_demandes').update({ statut: 'acceptee' }).eq('id', 1); await c.from('annonces').insert({ titre: 'Essai', cible: 'tous' }); }""")
        pg.wait_for_timeout(2000)
        if "3 / 3" not in pg.inner_text("#exoMissions"):
            pb.append(f"[{nom}] les trois gestes faits ne sont pas cochés ({pg.inner_text('#exoMissions')[:60]})")
        phase["exo"] = False
        pg.click("#exoMissions [data-exo-fin]")
        pg.wait_for_load_state("domcontentloaded")
        pg.wait_for_timeout(2500)
        if pg.evaluate("!!window.GSTF_EXERCICE"):
            pb.append(f"[{nom}] « Terminer » ne revient pas au vrai site")
        pg.evaluate(f"() => {{ state.profil = {SECR}; return aideOuvrir(); }}")
        pg.wait_for_timeout(800)
        pg.evaluate("formerAccueil()")
        pg.wait_for_timeout(800)
        if "3 / 3" not in pg.inner_text("#aideRes"):
            pb.append(f"[{nom}] « Me former » n'annonce pas le résultat des gestes")
        ap = pg.evaluate("window.__appels.filter(a => a.rpc === 'aide_progression_noter').map(a => a.a.p_lecon + ':' + a.a.p_statut)")
        if "k0-gestes:reussie" not in ap:
            pb.append(f"[{nom}] le résultat des gestes n'est pas noté dans la progression ({ap})")
        if pg.evaluate("localStorage.getItem('gstf-exo-resultat')"):
            pb.append(f"[{nom}] le résultat des gestes reste sur l'appareil après avoir été noté")
        if vraie:
            pb.append(f"[{nom}] requête vers la vraie base : {vraie[0][:80]}")
        for e in err:
            pb.append(f"[{nom}] erreur JavaScript : {e[:160]}")
        b.close()


try:
    essai(380, "telephone")
    essai(1280, "ordinateur")
finally:
    srv.shutdown()
lignes = ["## Gestes vérifiés en mode exercice (Partie K)", ""]
lignes.append("- ✅ bilan : 3 gestes lancés, cochés quand la base d’exercice les reçoit, résultat noté au retour ; 7 gestes pour l’épreuve ; rien vers la vraie base (téléphone et ordinateur)." if not pb else f"- ❌ {len(pb)} problème(s) :")
lignes += [f"  - {x}" for x in pb]
texte = "\n".join(lignes)
print(texte)
if os.environ.get("GITHUB_STEP_SUMMARY"):
    open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8").write(texte + "\n")
sys.exit(1 if pb else 0)
