#!/usr/bin/env python3
"""GSTF · Garde-fou, 3e partie : le « Correcteur de bibliographie » suit-il toujours la Méthodologie ?
Chaque ligne de references_attendues.json : ce qu'un étudiant colle → ce que le site doit proposer
(note de bas de page, 1re citation, et bibliographie), en texte simple (nom en capitales = petites capitales).
Les exemples viennent de « Préparer son mémoire » (n° 5 et 6). Aucune base, aucune clé.
Usage : python3 outils/garde_fou/essai_correcteur.py [dossier du dépôt]"""
import functools, http.server, json, os, sys, threading
from playwright.sync_api import sync_playwright
RACINE = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
ICI = os.path.dirname(os.path.abspath(__file__))
CAS = json.load(open(os.path.join(ICI, "references_attendues.json"), encoding="utf-8"))
FAUSSE = open(os.path.join(ICI, "fausse_base_essai.js"), encoding="utf-8").read()
class Silence(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 8766), functools.partial(Silence, directory=RACINE))
threading.Thread(target=srv.serve_forever, daemon=True).start()
fautes = []
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); pg = b.new_context(service_workers="block").new_page()
        pg.add_init_script(FAUSSE)
        pg.route("**/*", lambda r: r.fulfill(status=404, body="") if "supabase" in r.request.url and r.request.url.endswith(".js") else (r.fulfill(status=204, body="") if not r.request.url.startswith("http://127.0.0.1") else r.continue_()))
        pg.goto("http://127.0.0.1:8766/index.html", wait_until="domcontentloaded"); pg.wait_for_timeout(2500)
        res = pg.evaluate("(L) => L.map((c) => { const r = analyserRef(c.colle); return [refTexte(r, 'note', false), refTexte(r, 'biblio', false)]; })", CAS)
        for c, (note, bib) in zip(CAS, res):
            if c.get("note") and note != c["note"]: fautes.append(f"NOTE   « {c['colle']} »\n   attendu : {c['note']}\n   obtenu  : {note}")
            if c.get("biblio") and bib != c["biblio"]: fautes.append(f"BIBLIO « {c['colle']} »\n   attendu : {c['biblio']}\n   obtenu  : {bib}")
        b.close()
finally:
    srv.shutdown()
texte = "## Correcteur de bibliographie\n\n" + (f"- ❌ {len(fautes)} écart(s) avec la Méthodologie :\n```\n" + "\n".join(fautes) + "\n```" if fautes else f"- ✅ Les {len(CAS)} références d’essai ressortent aux normes de la Méthodologie.")
print(texte)
if os.environ.get("GITHUB_STEP_SUMMARY"):
    open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8").write(texte + "\n")
sys.exit(1 if fautes else 0)
