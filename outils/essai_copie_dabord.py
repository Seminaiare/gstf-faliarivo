#!/usr/bin/env python3
"""GSTF · v1107 : Agenda, Articles et Bibliothèque montrent d'abord la copie gardée sur le téléphone, puis se mettent à jour.
Réseau lent simulé : chaque demande à la base attend DELAI secondes. Vrai programme supabase-js, aucun réseau.
Usage : python3 outils/essai_copie_dabord.py [dossier du dépôt] [--mesure]"""
import functools, http.server, json, os, sys, threading, time
from playwright.sync_api import sync_playwright
arg = [a for a in sys.argv[1:] if not a.startswith("--")]; MESURE = "--mesure" in sys.argv
R = os.path.abspath(arg[0] if arg else "."); DELAI = 1.5
UMD = open(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "supabase-2.118.0.js"), encoding="utf-8").read()
class S(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(S, directory=R)); P = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
pb, base = [], {"mot": "PREMIER", "n": 0, "lent": False}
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
    base["n"] += 1; c = []
    if "/rest/v1/agenda?" in u: c = [{"id": 1, "titre": "Récollection " + base["mot"], "debut": jour, "fin": None, "categorie": "autre", "public": True, "lieu": "", "description": "", "pour": "tous"}]
    elif "/rest/v1/articles?" in u: c = [{"id": 7, "titre": "Article " + base["mot"], "auteur": "Essai", "resume": "", "rubrique": "Théologie", "public": True, "publie_le": "2026-12-01T08:00:00Z", "langue": "fr"}]
    elif "/rpc/stats_bibliotheque" in u: c = {"titres": 1234, "volumes": 1234}
    elif "/rpc/" in u and "accueil_lot" in u: return r.fulfill(status=404, headers=H, content_type="application/json", body='{"message":"absente"}')
    rep = lambda: r.fulfill(status=200, headers=H, content_type="application/json", body=json.dumps(c))
    if base["lent"]: page_attente.append((time.time() + DELAI, rep))
    else: rep()
page_attente = []
def tourner(pg, cond, max_s=25):
    t0 = time.time()
    while time.time() - t0 < max_s:
        for x in [x for x in page_attente if x[0] <= time.time()]:
            page_attente.remove(x)
            try: x[1]()
            except BaseException: pass
        if cond and pg.evaluate(cond): return time.time() - t0
        pg.wait_for_timeout(40)
    return None
with sync_playwright() as p:
    b = p.chromium.launch(); err = []
    for onglet, mot in (("agenda", "Récollection"), ("articles", "Article")):
        base.update(mot="PREMIER", lent=False); page_attente.clear()
        c = b.new_context(viewport={"width": 390, "height": 850}, service_workers="block"); pg = c.new_page(); pg.on("pageerror", lambda e: err.append(str(e)[:160])); pg.route("**/*", route)
        vu = lambda m: f"(document.getElementById('panel-{onglet}').innerText||'').includes('{mot} {m}')"
        ouvrir = f"showTab('{onglet}')" if onglet == "agenda" else "void 0"
        # Agenda : ouvert depuis l'accueil ; Articles : ouvert directement (lien, notification)
        def nouvelle_visite():
            pg.goto("about:blank"); pg.goto(f"http://127.0.0.1:{P}/" + ("#articles" if onglet == "articles" else ""), wait_until="domcontentloaded")
            if onglet == "agenda": tourner(pg, None, 7)
        base["lent"] = False; nouvelle_visite(); pg.evaluate(ouvrir); a = tourner(pg, vu("PREMIER")); tourner(pg, None, 2)
        if a is None: dire(False, f"{onglet} : première ouverture sans contenu"); continue
        # 2e visite, réseau lent, la base a changé
        base.update(lent=True, mot="DEUXIEME"); nouvelle_visite()
        pg.evaluate(ouvrir); t1 = tourner(pg, f"{vu('PREMIER')}||{vu('DEUXIEME')}"); t2 = tourner(pg, vu("DEUXIEME"))
        print(f"   {onglet} : premier contenu {t1 and round(t1, 1)} s, à jour {t2 is not None and round((t1 or 0) + t2, 1)} s (réseau : {DELAI} s par demande)")
        if MESURE:
            pg.unroute_all(behavior="ignoreErrors"); c.close(); continue
        dire(t1 is not None and t1 < (1.2 if onglet == "agenda" else 3), f"{onglet} : la copie s’affiche tout de suite")
        dire(t2 is not None, f"{onglet} : la page se met à jour toute seule")
        # 3e visite : la personne touche la page avant la réponse
        base["mot"] = "TROISIEME"; nouvelle_visite()
        pg.evaluate(ouvrir); tourner(pg, vu("DEUXIEME")); pg.evaluate(f"document.getElementById('panel-{onglet}').dispatchEvent(new Event('input',{{bubbles:true}}))")
        k = tourner(pg, "!!document.getElementById('cdNeuf')", 15); dire(k is not None and pg.evaluate(vu("DEUXIEME")), f"{onglet} : page déjà touchée : rien n’est remplacé, un bouton le propose")
        if k is not None:
            pg.evaluate("document.getElementById('cdNeuf').click()"); dire(tourner(pg, vu("TROISIEME"), 8) is not None and not pg.evaluate("!!document.getElementById('cdNeuf')"), f"{onglet} : le bouton affiche les nouvelles informations")
        # rien n'a changé : pas de deuxième affichage
        nouvelle_visite()
        pg.evaluate("window.__m=0"); pg.evaluate(ouvrir); tourner(pg, vu("TROISIEME")); pg.evaluate(f"new MutationObserver(l=>{{for(const m of l)if([...m.removedNodes].some(n=>(n.innerText||n.textContent||'').includes('TROISIEME')))window.__m++}}).observe(document.getElementById('panel-{onglet}'),{{childList:true,subtree:true}})")
        tourner(pg, None, 8); dire(pg.evaluate("window.__m") == 0, f"{onglet} : rien n’a changé, la page ne bouge pas")
        if onglet == "agenda":  # après une action, la base est relue (jamais la vieille copie)
            base["mot"] = "QUATRIEME"; pg.evaluate("void renderAgenda()"); dire(tourner(pg, vu("QUATRIEME"), 15) is not None, "agenda : après un enregistrement, la base est relue")
        pg.unroute_all(behavior="ignoreErrors"); c.close()
    b.close()
if err: pb.append("erreurs JavaScript : " + " | ".join(sorted(set(err))[:4]))
print("\n".join(["", "❌ Copie d’abord :"] + pb) if pb else "\n✅ Copie d’abord : tout est bon"); sys.exit(1 if pb else 0)
