#!/usr/bin/env python3
"""GSTF · Garde-fou : aucune erreur d'enregistrement ne passe inaperçue (v809).

Site servi en local ; la vraie bibliothèque Supabase, une base simulée qui refuse un envoi (403).
Vérifie : le code qui a fait l'envoi reçoit bien l'erreur ; « ⚠️ 1 » s'affiche pour un compte connecté ;
la liste montre la table, l'opération et le message, sans les valeurs saisies.
Usage : python3 outils/essai_erreurs.py [dossier du dépôt]"""
import functools, http.server, json, os, sys, threading
from playwright.sync_api import sync_playwright

RACINE = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")


class Silence(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Silence, directory=RACINE))
PORT = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()


def route(r):
    u = r.request.url
    if u.startswith(f"http://127.0.0.1:{PORT}") or "cdn.jsdelivr.net" in u:
        return r.continue_()
    if "supabase.co/rest/v1/essai_coupe" in u and r.request.method == "POST":
        return r.abort("connectionreset")   # v829 : envoi coupé avant d’arriver
    if "supabase.co/rest/v1/essai_table" in u and r.request.method == "POST":
        return r.fulfill(status=403, content_type="application/json", body=json.dumps({"message": "permission denied for table essai_table", "code": "42501"}))
    return r.fulfill(status=204, body="")


pb = []
with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_context(service_workers="block").new_page()
    pg.route("**/*", route)
    pg.goto(f"http://127.0.0.1:{PORT}/index.html", wait_until="domcontentloaded")
    for _ in range(30):
        if pg.evaluate("typeof sb!=='undefined'&&!!sb"):
            break
        pg.wait_for_timeout(500)
    pg.wait_for_timeout(6000)  # laisser le site finir de démarrer (session lue, profil remis à zéro)
    if not pg.evaluate("typeof sb!=='undefined'&&!!sb"):
        pb.append("la bibliothèque Supabase ne s'est pas chargée (réseau ?)")
    else:
        m = pg.evaluate("async()=>{state.profil={type:'enseignant',role:'secretariat',id:9,email:'x@exemple.invalid'};const x=await sb.from('essai_table').insert({secret:'VALEUR-SAISIE'});return x.error&&x.error.message}")
        pg.wait_for_timeout(500)
        if not m or "permission denied" not in m:
            pb.append(f"le code qui envoie ne reçoit plus l'erreur ({m})")
        if (pg.evaluate("(document.getElementById('errBadge')||{}).textContent||''") or "").strip() != "⚠️ 1":
            pb.append("« ⚠️ 1 » ne s'affiche pas après un envoi refusé")
        else:
            pg.click("#errBadge")
            pg.wait_for_timeout(300)
            t = pg.evaluate("document.querySelector('#errDlg [data-err-l]').textContent")
            if "essai_table (POST, 403)" not in t:
                pb.append(f"la liste ne dit pas la table et l'opération : {t[:120]}")
            if "VALEUR-SAISIE" in t or "VALEUR-SAISIE" in pg.evaluate("localStorage.getItem('gstf-erreurs')||''"):
                pb.append("une valeur saisie est gardée dans la liste des erreurs")
        # v829 : un envoi coupé (réseau) est noté aussi
        n0 = pg.evaluate("JSON.parse(localStorage.getItem('gstf-erreurs')||'[]').length")
        pg.evaluate("async()=>{try{await sb.from('essai_coupe').insert({secret:'VALEUR-COUPEE'})}catch(e){}}")
        pg.wait_for_timeout(800)
        l = pg.evaluate("JSON.parse(localStorage.getItem('gstf-erreurs')||'[]')")
        if len(l) <= n0 or l[0].get("quoi") != "essai_coupe" or l[0].get("statut") != 0:
            pb.append(f"un envoi coupé par le réseau n'est pas noté dans la liste ({l[:1]})")
        if "VALEUR-COUPEE" in pg.evaluate("localStorage.getItem('gstf-erreurs')||''"):
            pb.append("une valeur saisie est gardée dans la liste des erreurs (envoi coupé)")
    b.close()
print("## Erreurs d'enregistrement visibles (v809, v829)\n")
if pb:
    for x in pb:
        print("- ❌ " + x)
    sys.exit(1)
print("- ✅ un envoi refusé est rendu au code, signalé par « ⚠️ 1 » et listé sans les valeurs saisies ; un envoi coupé par le réseau est noté aussi (v829).")
