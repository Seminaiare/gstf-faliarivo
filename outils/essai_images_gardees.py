#!/usr/bin/env python3
"""GSTF · essai : les images publiques sont gardées sur le téléphone (sw.js), les fichiers privés jamais.
Deux petits serveurs locaux : le site et un faux Supabase qui compte les demandes. Aucune vraie donnée.
Usage : python3 outils/essai_images_gardees.py [dossier du dépôt]"""
import base64, collections, http.server, os, sys, threading
from playwright.sync_api import sync_playwright
R = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
PNG = base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==")
N, RETIREE = collections.Counter(), set()
class Base(http.server.BaseHTTPRequestHandler):
    def do_GET(s):
        N[s.path] += 1; ok = s.path not in RETIREE
        s.send_response(200 if ok else 400); s.send_header("access-control-allow-origin", "*"); s.send_header("cache-control", "no-store")
        s.send_header("content-type", "image/png" if ok else "application/json"); s.end_headers(); s.wfile.write(PNG if ok else b"{}")
    def log_message(s, *a): pass
def serveur(h): x = http.server.ThreadingHTTPServer(("127.0.0.1", 0), h); threading.Thread(target=x.serve_forever, daemon=True).start(); return x.server_port
B = f"http://127.0.0.1:{serveur(Base)}"
SW = open(os.path.join(R, "sw.js"), encoding="utf-8").read(); VRAI = "https://lznusbdqkzcxhskgdyip.supabase.co"
assert SW.count(f"BASE_IMAGES = '{VRAI}'") == 1, "adresse de la base introuvable dans sw.js"
SW = SW.replace(f"BASE_IMAGES = '{VRAI}'", f"BASE_IMAGES = '{B}', T = 1").replace("IMAGES_MAX = 300", "IMAGES_MAX = 5")
class Site(http.server.BaseHTTPRequestHandler):
    def do_GET(s):
        js = s.path == "/sw.js"; s.send_response(200); s.send_header("content-type", "text/javascript" if js else "text/html"); s.end_headers()
        s.wfile.write(SW.encode() if js else b"<!doctype html><title>essai</title>")
    def log_message(s, *a): pass
S = f"http://127.0.0.1:{serveur(Site)}/"
IMG = "u=>new Promise(ok=>{const i=new Image();i.onload=()=>ok(true);i.onerror=()=>ok(false);i.src=u;document.body.append(i)})"
P = "/storage/v1/object/public/"
fautes = []
def verifier(c, t):
    print(("✅ " if c else "❌ ") + t); c or fautes.append(t)
with sync_playwright() as p:
    chrome = next((x for x in ("/usr/bin/google-chrome",) if os.path.exists(x)), None)
    try: nav = p.chromium.launch()
    except Exception: nav = p.chromium.launch(executable_path=chrome)
    ctx = nav.new_context(); pg = ctx.new_page(); pg.goto(S)
    pg.evaluate("async()=>{await navigator.serviceWorker.register('/sw.js');await navigator.serviceWorker.ready}"); pg.wait_for_timeout(1500); pg.reload()
    verifier(pg.evaluate("()=>!!navigator.serviceWorker.controller"), "le gardien (sw.js) est actif")
    def voir(chemin, fois=3):
        r = []
        for _ in range(fois): pg.reload(); r.append(pg.evaluate(IMG, B + chemin)); pg.wait_for_timeout(250)
        return r
    a = P + "documents/livres/1-couverture-1.png"
    verifier(all(voir(a)) and N[a] == 1, f"couverture affichée 3 fois, demandée {N[a]} fois (attendu 1)")
    b = P + "actualites/2026/photo.png"
    verifier(all(voir(b)) and N[b] == 1, f"photo d'actualité affichée 3 fois, demandée {N[b]} fois (attendu 1)")
    for c, t in (("/storage/v1/object/sign/photos/x.png?token=abc", "photo d'une personne"), ("/storage/v1/object/sign/messagerie/x.png?token=abc", "messagerie"), (P + "photos/x.png", "autre espace")):
        voir(c); verifier(N[c] == 3, f"{t} : jamais gardée ({N[c]} demandes sur 3)")
    cles = pg.evaluate("async()=>(await(await caches.open('gstf-images')).keys()).map(x=>x.url)")
    verifier(len(cles) == 2 and all("/object/public/" in k for k in cles), "le téléphone ne garde que les 2 images publiques")
    for i in range(7): voir(P + f"documents/n{i}.png", 1)
    n = pg.evaluate("async()=>(await(await caches.open('gstf-images')).keys()).length"); verifier(n == 5, f"nombre limité, les plus anciennes effacées ({n} sur 5)")
    v = P + "documents/n6.png"
    pg.evaluate("async u=>{const c=await caches.open('gstf-images');await c.put(u,new Response(await(await c.match(u)).blob(),{headers:{'content-type':'image/png','x-gstf-le':'1'}}))}", B + v)
    RETIREE.add(v); r = voir(v, 1); reste = pg.evaluate("async u=>!!(await(await caches.open('gstf-images')).match(u))", B + v)
    verifier(r == [False] and not reste, "image retirée du site : effacée du téléphone après 30 jours")
    nav.close()
print("essai_images_gardees : tout est en ordre" if not fautes else f"{len(fautes)} faute(s)"); sys.exit(1 if fautes else 0)
