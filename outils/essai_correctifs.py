#!/usr/bin/env python3
"""GSTF · Essai des mises à jour par correctif (v1100).

1. Construit le site publié (liste blanche) ; un téléphone l'ouvre et garde app.js (service worker sw.js).
2. Une « nouvelle version » change une ligne d'app.js ; le correctif maj/app.js/<ancienne>-<nouvelle>.json est fabriqué.
3. Le téléphone revient : il doit demander le correctif (pas le fichier entier), reconstruire le nouvel app.js,
   vérifier son empreinte, et la page doit exécuter le nouveau code.
4. Un correctif FAUX (empreinte qui ne correspond pas) doit être refusé : le téléphone télécharge alors le fichier entier.
Aucune donnée réelle, aucune clé : un faux serveur local.
"""
import json, os, re, shutil, subprocess, sys, tempfile, time
from playwright.sync_api import sync_playwright

R = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
sys.path.insert(0, os.path.join(R, "outils"))
from maj_patch import correctif, emp  # noqa: E402

T = tempfile.mkdtemp(); A, B = os.path.join(T, "a"), os.path.join(T, "b")
subprocess.run([sys.executable, os.path.join(R, "outils", "publication", "construire.py"), R, A], check=True, capture_output=True)
pb = []


def nouvelle(faux):
    shutil.rmtree(B, ignore_errors=True); shutil.copytree(A, B)
    old = open(os.path.join(A, "app.js"), "rb").read(); e0 = emp(old)
    s = old.decode().replace("const ROLES_ADMIN=", "window.__ESSAI_CORRECTIF=1;const ROLES_ADMIN=", 1)
    assert "__ESSAI_CORRECTIF" in s
    nb = s.encode(); e1 = emp(nb); open(os.path.join(B, "app.js"), "wb").write(nb)
    h = open(os.path.join(B, "index.html"), encoding="utf-8").read().replace(e0, e1)
    open(os.path.join(B, "index.html"), "w", encoding="utf-8").write(h)
    ops = correctif(old.decode(), s)
    if faux:
        ops = [x + "/*faux*/" if isinstance(x, str) else x for x in ops]
    os.makedirs(os.path.join(B, "maj", "app.js"), exist_ok=True)
    json.dump(ops, open(os.path.join(B, "maj", "app.js", f"{e0}-{e1}.json"), "w", encoding="utf-8"), ensure_ascii=False)
    return e0, e1


JOURNAL = os.path.join(T, "journal.txt")


def serveur(d, port):
    # v1100 : le journal du faux serveur dit ce que le téléphone a demandé (le navigateur du garde-fou ne montre pas
    # toujours les demandes faites par le service worker)
    return subprocess.Popen([sys.executable, "-m", "http.server", str(port), "--bind", "127.0.0.1"], cwd=d, stdout=subprocess.DEVNULL, stderr=open(JOURNAL, "a"))


for faux, port in ((False, 8781), (True, 8782)):
    e0, e1 = nouvelle(faux)
    srv = serveur(A, port); time.sleep(1)
    try:
        with sync_playwright() as p:
            b = p.chromium.launch(); ctx = b.new_context(bypass_csp=True); pg = ctx.new_page()
            # tout ce qui n'est pas le faux serveur est refusé (aucune vraie base, aucun site extérieur)
            ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith(f"http://127.0.0.1:{port}") else r.fulfill(status=204, body=""))
            pg.goto(f"http://127.0.0.1:{port}/"); pg.evaluate("()=>{navigator.serviceWorker.register('/sw.js');return 1}")
            pg.wait_for_timeout(3000); pg.reload(); pg.wait_for_function("navigator.serviceWorker.controller!==null", timeout=60000)
            # v1100 : attendre que le téléphone ait vraiment gardé l'ancien app.js (machine du garde-fou plus lente)
            pg.wait_for_function(f"caches.open('gstf-v8').then(c=>c.keys()).then(k=>k.some(x=>x.url.includes('app.js?v={e0}')))", timeout=60000, polling=500)
            srv.terminate(); srv.wait(); srv = serveur(B, port); time.sleep(1)
            vues = []; ctx.on("request", lambda r: vues.append(r.url.split(str(port))[-1]))
            for _ in range(8):   # jusqu'à ce que la nouvelle version soit gardée (ou 8 essais)
                pg.reload(); pg.wait_for_timeout(4000)
                if pg.evaluate(f"caches.open('gstf-v8').then(c=>c.keys()).then(k=>k.some(x=>x.url.includes('app.js?v={e1}')))") and pg.evaluate("window.__ESSAI_CORRECTIF||0"):
                    break
            cache = pg.evaluate("caches.open('gstf-v8').then(async c=>{const o={};for(const k of await c.keys()){if(/\\/app\\.js/.test(k.url)){const r=await c.match(k);o[k.url.split('v=')[1]]=r.headers.get('x-gstf-correctif')}}return o})")
            neuf = pg.evaluate("window.__ESSAI_CORRECTIF||0")
            srv.terminate(); srv.wait()
            demande = any(f"/maj/app.js/{e0}-{e1}.json" in x for x in vues) or f"/maj/app.js/{e0}-{e1}.json" in open(JOURNAL, encoding="utf-8", errors="replace").read()
            if not demande:
                pb.append(("faux : " if faux else "") + "le correctif n'a pas été demandé")
            if neuf != 1:
                pb.append(("faux : " if faux else "") + "la nouvelle version d'app.js ne s'exécute pas")
            if not faux and cache.get(e1) != "1":
                pb.append(f"app.js n'a pas été reconstruit par le correctif ({cache})")
            if faux and cache.get(e1) == "1":
                pb.append("un correctif FAUX a été accepté (l'empreinte n'est pas vérifiée)")
            b.close()
    finally:
        srv.terminate()

shutil.rmtree(T, ignore_errors=True)
texte = "## Mises à jour par correctif (v1100)\n\n" + ("\n".join(f"- ❌ {x}" for x in pb) if pb else
        "- ✅ le téléphone demande seulement les lignes changées, reconstruit app.js, vérifie l'empreinte ; un correctif faux est refusé et le fichier entier téléchargé.")
print(texte)
if os.environ.get("GITHUB_STEP_SUMMARY"):
    open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8").write(texte + "\n")
sys.exit(1 if pb else 0)
