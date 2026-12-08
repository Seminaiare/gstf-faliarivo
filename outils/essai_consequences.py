#!/usr/bin/env python3
"""GSTF · Garde-fou : annonce des conséquences avant un geste qu’on ne peut pas défaire (C3, étendu en v861).

Le site est servi en local avec la FAUSSE base (fausse_base_essai.js) : rien n'est lu ni écrit dans la vraie.
Des boutons d'essai portent les identifiants des vrais gestes (#plagPurge, #sigSuppr, #demPurge) ; le geste
lui-même est imité par un compteur. Vérifie, sur téléphone (380 px) et sur ordinateur :
  - pour le Père Préfet comme pour le secrétariat, un résumé s'affiche avant le geste, et rien ne se fait encore ;
  - « Annuler » n'exécute pas le geste ; « Continuer » l'exécute une seule fois ;
  - le Père Préfet n'a pas « Demander d'abord au Père Préfet » ; le secrétariat l'a ;
  - un compte qui n'est pas de l'administration n'a pas de résumé ;
  - aucune erreur JavaScript.
Usage : python3 outils/essai_consequences.py [dossier du dépôt]"""
import functools, http.server, os, sys, threading
from playwright.sync_api import sync_playwright

RACINE = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
FAUSSE = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "fausse_base_essai.js"), encoding="utf-8").read()


class Silence(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Silence, directory=RACINE))
PORT = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
pb = []
PROFILS = {
    "Préfet": ("{type:'enseignant',role:'prefet',id:'p1',email:'p@gstf-faliarivo.ovh',nom:'ESSAI',prenoms:'Préfet'}", True),
    "secrétariat": ("{type:'enseignant',role:'secretariat',id:'s1',email:'s@gstf-faliarivo.ovh',nom:'ESSAI',prenoms:'Secrétaire'}", True),
    "étudiant": ("{type:'etudiant',id:7,annee:2,email:'etu@exemple.mg',nom:'ESSAI',prenoms:'Étudiant'}", False),
}


def essai(largeur, nom):
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_context(viewport={"width": largeur, "height": 860}, service_workers="block").new_page()
        err = []
        pg.on("pageerror", lambda e: err.append(str(e)))
        pg.on("dialog", lambda d: d.accept())
        pg.add_init_script(FAUSSE)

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
        pg.evaluate("""() => { window.__gestes = {}; const z = document.createElement('div'); z.style.cssText = 'position:fixed;top:90px;left:8px;z-index:70;background:#fff';
            for (const id of ['plagPurge', 'sigSuppr', 'demPurge']) { const b = document.createElement('button'); b.type = 'button'; b.id = id; b.textContent = id;
              b.onclick = () => { window.__gestes[id] = (window.__gestes[id] || 0) + 1; }; z.appendChild(b); }
            document.body.appendChild(z); }""")
        for qui, (profil, admin) in PROFILS.items():
            pg.evaluate(f"() => {{ state.profil = {profil}; window.isAdmin = () => {str(admin).lower()}; window.__gestes = {{}}; }}")
            for gid in ("plagPurge", "sigSuppr", "demPurge"):
                pg.click(f"#{gid}")
                pg.wait_for_timeout(250)
                dlg = pg.locator("#c3Dlg")
                if not admin:
                    if dlg.count():
                        pb.append(f"[{nom}] {qui} : un résumé s'affiche alors qu'il n'est pas de l'administration")
                        pg.click("#c3Dlg [data-c3=non]")
                    if pg.evaluate(f"window.__gestes['{gid}'] || 0") != 1:
                        pb.append(f"[{nom}] {qui} : le geste {gid} ne s'est pas fait")
                    continue
                if not dlg.count():
                    pb.append(f"[{nom}] {qui} : pas de résumé avant {gid}")
                    continue
                if pg.evaluate(f"window.__gestes['{gid}'] || 0"):
                    pb.append(f"[{nom}] {qui} : {gid} s'est fait avant le résumé")
                demander = pg.locator("#c3Dlg [data-c3=prefet]").count()
                if qui == "Préfet" and demander:
                    pb.append(f"[{nom}] le Père Préfet a « Demander d’abord au Père Préfet »")
                if qui == "secrétariat" and not demander:
                    pb.append(f"[{nom}] le secrétariat n'a pas « Demander d’abord au Père Préfet »")
                if "ne se retrouvent plus" not in pg.inner_text("#c3Dlg") and gid != "sigSuppr":
                    pb.append(f"[{nom}] {qui} : le résumé de {gid} ne dit pas que c'est définitif")
                pg.click("#c3Dlg [data-c3=non]")
                pg.wait_for_timeout(200)
                if pg.evaluate(f"window.__gestes['{gid}'] || 0"):
                    pb.append(f"[{nom}] {qui} : « Annuler » a quand même fait {gid}")
                pg.click(f"#{gid}")
                pg.wait_for_timeout(250)
                pg.click("#c3Dlg [data-c3=oui]")
                pg.wait_for_timeout(250)
                if pg.evaluate(f"window.__gestes['{gid}'] || 0") != 1:
                    pb.append(f"[{nom}] {qui} : « Continuer » n'a pas fait {gid} une seule fois")
        for x in err:
            pb.append(f"[{nom}] erreur JavaScript : {x[:160]}")
        b.close()


try:
    essai(380, "telephone")
    essai(1280, "ordinateur")
finally:
    srv.shutdown()
lignes = ["## Annonce des conséquences (C3, v861)", ""]
lignes.append("- ✅ résumé avant les gestes définitifs pour toute l’administration ; Annuler ne fait rien ; Continuer fait le geste une fois ; pas de « Demander au Père Préfet » pour lui-même ; rien pour un étudiant (téléphone et ordinateur)." if not pb else f"- ❌ {len(pb)} problème(s) :")
lignes += [f"  - {x}" for x in pb]
texte = "\n".join(lignes)
print(texte)
if os.environ.get("GITHUB_STEP_SUMMARY"):
    open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8").write(texte + "\n")
sys.exit(1 if pb else 0)
