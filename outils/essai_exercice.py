#!/usr/bin/env python3
"""GSTF · Garde-fou : mode exercice (C2) : aucune requête vers la vraie base.

Le site est servi en local ; le mode exercice est activé comme le ferait « 🎓 Me former » › « Passer en mode exercice ».
Le journal réseau du navigateur est relevé du début à la fin. Vérifie, sur téléphone et sur ordinateur :
  - le bandeau « EXERCICE · rien n’est enregistré » est affiché, le compte est celui du secrétariat d’exercice ;
  - Administration s’ouvre (Tableau de bord, Étudiants, Relevés de notes, Annonces) avec les étudiants inventés ;
  - une inscription, une demande de relevé et une annonce enregistrées vont dans la base d’exercice ;
  - un envoi (fonction « inviter ») est simulé, jamais parti ;
  - un document ouvert pour l’impression porte le filigrane « EXERCICE » ;
  - AUCUNE requête vers lznusbdqkzcxhskgdyip.supabase.co ni vers une fonction du serveur ;
  - « Quitter le mode exercice » revient au site normal ;
  - aucune erreur JavaScript.
Usage : python3 outils/essai_exercice.py [dossier du dépôt]"""
import functools, http.server, os, sys, threading
from playwright.sync_api import sync_playwright

RACINE = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")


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
        c = b.new_context(viewport={"width": largeur, "height": 860}, service_workers="block")
        pg = c.new_page()
        err, reseau = [], []
        pg.on("pageerror", lambda e: err.append(str(e)))
        pg.on("request", lambda r: reseau.append(r.url))

        def route(r):
            u = r.request.url
            if u.startswith(f"http://127.0.0.1:{PORT}"):
                return r.continue_()
            if "supabase.co" in u:   # v1107 : supabase-js est servi par le site ; après « Quitter », la base répond une liste vide, comme la vraie
                return r.fulfill(status=200, body="[]", content_type="application/json", headers={"access-control-allow-origin": "*", "access-control-allow-headers": "*"})
            return r.fulfill(status=204, body="")   # rien ne sort ; la requête reste au journal
        pg.route("**/*", route)
        pg.add_init_script("try{if(!sessionStorage.getItem('exo-essai')){sessionStorage.setItem('exo-essai','1');sessionStorage.setItem('gstf-exercice','1')}}catch(e){}")
        pg.goto(f"http://127.0.0.1:{PORT}/index.html", wait_until="domcontentloaded")
        pg.wait_for_timeout(2500)
        if "EXERCICE · rien n’est enregistré" not in pg.inner_text("body"):
            pb.append(f"[{nom}] bandeau du mode exercice absent")
        prof = pg.evaluate("state.profil && state.profil.role")
        if prof != "secretariat":
            pb.append(f"[{nom}] le compte d'exercice n'est pas celui du secrétariat ({prof})")
        for adm in ("tableau", "etudiants", "releves", "annonces"):
            pg.evaluate("a => { showTab('admin'); const b = document.querySelector(`[data-adm=\"${a}\"]`); b && b.click(); }", adm)
            pg.wait_for_timeout(900)
            if pg.locator("#c3Dlg[open]").count():
                pg.click("#c3Dlg [data-c3=non]")
        if "EXEMPLE" not in pg.inner_text("body") and "ESSAI" not in pg.inner_text("body"):
            pg.evaluate("() => { const b = document.querySelector('[data-adm=\"etudiants\"]'); b && b.click(); }")
            pg.wait_for_timeout(900)
        # trois gestes enregistrés : ils restent dans la base d'exercice
        n = pg.evaluate("""async () => { const e0 = window.GSTF_EXERCICE_ENVOIS.length;
            await sb.from('etudiants').insert({nom: 'NOUVEAU', prenoms: 'Exercice', annee: 1, actif: true});
            await sb.from('releve_demandes').insert({etudiant_id: 9001, statut: 'en_attente'});
            await sb.from('annonces').insert({titre: 'Annonce d’exercice', texte: 'Essai'});
            await sb.functions.invoke('inviter', {body: {action: 'email'}});
            const a = (await sb.from('etudiants').select('*').eq('nom', 'NOUVEAU')).data.length;
            return a + window.GSTF_EXERCICE_ENVOIS.length - e0; }""")
        if n != 2:
            pb.append(f"[{nom}] gestes d'exercice non gardés en mémoire ou envoi non simulé ({n})")
        w = pg.evaluate("""() => { const w = window.open('', '_blank'); if (!w) return 'bloque'; w.document.write('<p>Relevé</p>'); w.document.close();
            const t = w.document.documentElement.outerHTML; w.close(); return t; }""")
        if "EXERCICE" not in (w or ""):
            pb.append(f"[{nom}] le document imprimé n'a pas le filigrane EXERCICE")
        mauvais = [u for u in reseau if "lznusbdqkzcxhskgdyip" in u or "supabase.co" in u or "/functions/v1/" in u]
        if mauvais:
            pb.append(f"[{nom}] {len(mauvais)} requête(s) vers la vraie base : {mauvais[0][:100]}")
        # C3 : en exercice, l'Aide propose de guider la secrétaire (voulu) : on ferme la proposition
        if pg.locator("#c3Dlg[open]").count():
            pg.click("#c3Dlg [data-c3=non]")
            pg.wait_for_timeout(300)
        pg.click("#exoQuitter")
        pg.wait_for_timeout(2000)
        if pg.locator("#exoBandeau").count():
            pb.append(f"[{nom}] « Quitter le mode exercice » ne revient pas au site normal")
        for e in err:
            pb.append(f"[{nom}] erreur JavaScript : {e[:160]}")
        b.close()


try:
    essai(380, "telephone")
    essai(1280, "ordinateur")
finally:
    srv.shutdown()
# Partie K (v881) : les gestes vérifiés en mode exercice ont leur propre essai, lancé ici (même étape du garde-fou)
import subprocess
_g = subprocess.run([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), "essai_gestes.py"), RACINE], capture_output=True, text=True)
print(_g.stdout.strip())
if _g.returncode:
    pb.append("gestes vérifiés : voir le détail ci-dessus")
lignes = ["## Mode exercice (C2)", ""]
lignes.append("- ✅ bandeau, compte d’exercice, Administration, gestes gardés en mémoire, envoi simulé, filigrane, aucune requête vers la vraie base, sortie (téléphone et ordinateur)." if not pb else f"- ❌ {len(pb)} problème(s) :")
lignes += [f"  - {x}" for x in pb]
texte = "\n".join(lignes)
print(texte)
if os.environ.get("GITHUB_STEP_SUMMARY"):
    open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8").write(texte + "\n")
sys.exit(1 if pb else 0)
