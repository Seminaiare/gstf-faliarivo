#!/usr/bin/env python3
"""GSTF · v1106 : Supabase refuse tout (402 : quota dépassé). Le site doit rester utilisable et honnête :
message clair (jamais le texte technique), Agenda toujours là (copie du téléphone, sinon calendrier de l’Église), session gardée,
pas de demandes en rafale, retour tout seul. Vrai programme supabase-js, aucun réseau.
Usage : python3 outils/essai_base_bloquee.py [dossier du dépôt]"""
import functools, http.server, json, os, sys, threading, time, base64
from playwright.sync_api import sync_playwright
R = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
UMD = open(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "supabase-2.118.0.js"), encoding="utf-8").read()
class S(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(S, directory=R)); P = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
pb, base = [], {"etat": "ok", "n": 0}
def dire(ok, t):
    print(("✅ " if ok else "❌ ") + t)
    if not ok: pb.append(t)
H = {"access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*"}
jour = time.strftime("%Y-%m-%d", time.gmtime(time.time() + 5 * 86400))
def route(r):
    u, q = r.request.url, r.request
    if u.startswith(f"http://127.0.0.1:{P}"): return r.continue_()
    if "supabase-js" in u: return r.fulfill(status=200, body=UMD, content_type="text/javascript", headers=H)
    if "supabase.co" not in u: return r.fulfill(status=204, body="")
    if q.method == "OPTIONS": return r.fulfill(status=200, headers=H, body="")
    base["n"] += 1
    if base["etat"] == "bloquee": return r.fulfill(status=402, headers=H, content_type="application/json", body='{"message":"Service for this project is restricted due to the following violations: exceed_cached_egress_quota."}')
    corps = [{"id": 1, "titre": "Récollection d’essai", "debut": jour, "fin": None, "categorie": "autre", "public": True, "lieu": "", "details": "", "pour": "tous"}] if "/rest/v1/agenda" in u else []
    return r.fulfill(status=200, headers=H, content_type="application/json", body=json.dumps(corps))
main = lambda pg: pg.evaluate("document.querySelector('main').innerText")
with sync_playwright() as p:
    b = p.chromium.launch(); err = []
    def nouveau():
        c = b.new_context(viewport={"width": 390, "height": 850}, service_workers="block"); pg = c.new_page(); pg.on("pageerror", lambda e: err.append(str(e)[:160])); pg.route("**/*", route); return pg
    def aller(pg, h, ms=6000): pg.goto("about:blank"); pg.goto(f"http://127.0.0.1:{P}/{h}", wait_until="domcontentloaded"); pg.wait_for_timeout(ms)
    # 1. première visite, base déjà bloquée
    base["etat"] = "bloquee"; pg = nouveau(); aller(pg, "#agenda", 9000)
    t = main(pg); bar = pg.evaluate("(document.getElementById('baseBarre')||{}).textContent||''")
    dire("momentanément suspendu" in bar, "message clair affiché")
    dire("restricted" not in pg.evaluate("document.body.innerText"), "aucun texte technique en anglais")
    dire("Sainte Famille" in t or "Épiphanie" in t or "Cette semaine" in t, "sans copie : l’Agenda montre le calendrier de l’Église")
    n = base["n"]; pg.wait_for_timeout(10000); dire(base["n"] - n <= 1, f"pas de rafale : {base['n'] - n} demande(s) en 10 s")
    # 2. retour de la base
    base["etat"] = "ok"
    if pg.evaluate("typeof BASE!=='undefined'"):
        pg.evaluate("BASE.t=0"); pg.evaluate("showTab('agenda');renderAgenda()"); pg.wait_for_timeout(2500)
        dire(pg.evaluate("!document.getElementById('baseBarre')") and "Récollection d’essai" in main(pg), "au retour de la base : le message part et l’Agenda se met à jour")
    pg.context.close()
    # 3. déjà venu : la copie du téléphone sert
    pg = nouveau(); aller(pg, "#agenda"); dire("Récollection d’essai" in main(pg), "base normale : Agenda lu")
    base["etat"] = "bloquee"; aller(pg, "#agenda", 8000); dire("Récollection d’essai" in main(pg), "base bloquée : l’Agenda vient de la copie du téléphone")
    dire("gardées sur cet appareil" in pg.evaluate("(document.getElementById('baseBarre')||{}).textContent||''"), "la date de la copie est dite"); pg.context.close()
    # 4. une personne connectée n’est pas déconnectée
    x = lambda d: base64.urlsafe_b64encode(json.dumps(d).encode()).decode().rstrip("=")
    exp = int(time.time()) - 100; u = {"id": "00000000-0000-0000-0000-000000000001", "aud": "authenticated", "role": "authenticated", "email": "essai@exemple.org", "app_metadata": {}, "user_metadata": {}}
    ses = {"access_token": x({"alg": "HS256"}) + "." + x({"sub": u["id"], "exp": exp}) + ".x", "refresh_token": "essai", "token_type": "bearer", "expires_in": 3600, "expires_at": exp, "user": u}
    pg = nouveau(); pg.add_init_script("if(!sessionStorage.vu){sessionStorage.vu=1;localStorage.setItem('sb-lznusbdqkzcxhskgdyip-auth-token'," + json.dumps(json.dumps(ses)) + ")}")
    pg.goto(f"http://127.0.0.1:{P}/", wait_until="domcontentloaded"); pg.wait_for_timeout(40000)
    dire(pg.evaluate("!!localStorage.getItem('sb-lznusbdqkzcxhskgdyip-auth-token')"), "session gardée : personne n’est déconnecté"); b.close()
if err: pb.append("erreurs JavaScript : " + " | ".join(sorted(set(err))[:4]))
print("\n".join(["", "❌ Base bloquée :"] + pb) if pb else "\n✅ Base bloquée : tout est bon"); sys.exit(1 if pb else 0)
