#!/usr/bin/env python3
"""GSTF · pages publiques des articles, homélies et actualités : un titre, un auteur ou un texte piégé ne peut ajouter aucun programme (aucun réseau, faux articles).
Usage : python3 outils/essai_pages_articles.py [dossier du dépôt]"""
import glob, html.parser, json, os, shutil, subprocess, sys, tempfile
R = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else "."); fautes = []
P = '"\'></script></title></p><script>alert(1)</script><img src=x onerror=alert(2)><svg onload=alert(3)>&\u2028'
art = lambda i, **k: dict(dict(id=i, titre="Titre", auteur="A", resume="R", texte="T", couverture=None, affiche=None, rubrique="Articles", publie_le="2026-01-01T00:00:00+00:00", modifie_le=None, payant=False, fichier=None, public=True, destinataires=[]), **k)
A = [art(1, titre=P, auteur=P, resume=P, rubrique=P, texte="## " + P + "\n### " + P + "\n> " + P + "\n- " + P + "\n*" + P + "* ((" + P + "))", couverture="https://x.y/" + P, modifie_le=P), art(2, affiche="javascript:alert(4)"), art(3, titre="Payant", payant=True, texte="SECRET PAYANT"), art(4, titre="Réservé", destinataires=["x@y.z"]), art(5, titre="Futur", publie_le="2099-01-01T00:00:00+00:00")]
H = [dict(video_id="abcdefghijk", titre=P, dimanche="2026-01-04", publie_le="2026-01-04T00:00:00+00:00", visible=True)]
N = [dict(id=1, titre=P, texte=P, date_evenement=None, photos=["https://x.y/" + P, "javascript:alert(5)"], public=True, publie_le="2026-01-01T00:00:00+00:00", statut="publie", resumes={"fr": P})]
class Lire(html.parser.HTMLParser):
    def __init__(s): super().__init__(); s.scripts = []; s.mauvais = []; s.dans = False; s.json = ""
    def handle_starttag(s, t, a):
        a = dict(a)
        if t == "script": s.scripts.append(a.get("type")); s.dans = True
        if t in ("svg", "object", "embed", "base", "form"): s.mauvais.append(t)
        s.mauvais += [t + " " + k for k, v in a.items() if k.startswith("on") or str(v or "").strip().lower().startswith("javascript:")]
    def handle_endtag(s, t): s.dans = s.dans and t != "script"
    def handle_data(s, x): s.json += x if s.dans else ""
with tempfile.TemporaryDirectory() as d:
    os.mkdir(d + "/outils"); shutil.copy(os.path.join(R, "outils", "pages_articles.py"), d + "/outils/"); env = dict(os.environ, PYTHONDONTWRITEBYTECODE="1", AUTORISER_SUPPRESSIONS="oui")
    for n, v in (("ARTICLES", A), ("HOMELIES", H), ("ACTUALITES", N)): json.dump(v, open(f"{d}/{n}.json", "w", encoding="utf-8")); env[n + "_JSON"] = f"{d}/{n}.json"
    r = subprocess.run([sys.executable, d + "/outils/pages_articles.py"], env=env, capture_output=True, text=True); L = sorted(glob.glob(d + "/articles/*.html") + glob.glob(d + "/homelies/*.html") + glob.glob(d + "/actualites/*.html"))
    if r.returncode or len(L) != 6: fautes.append(f"{len(L)} pages au lieu de 6 : {r.stderr[-300:]}")
    for f in L:
        t = open(f, encoding="utf-8").read(); x = Lire(); x.feed(t); nom = os.path.relpath(f, d)[:60]
        if x.scripts not in ([], ["application/ld+json"]): fautes.append(f"{nom} : programme ajouté {x.scripts}")
        if x.mauvais: fautes.append(f"{nom} : {x.mauvais[:4]}")
        if "SECRET PAYANT" in t: fautes.append(f"{nom} : texte payant visible")
        if not x.mauvais and len(x.scripts) == 1 and "/1-" in f and "articles/" in f and json.loads(x.json)["author"]["name"] != P: fautes.append("le nom de l'auteur est abîmé dans les données pour Google")
if fautes: print("essai_pages_articles : ÉCHEC\n  - " + "\n  - ".join(fautes)); sys.exit(1)
print("essai_pages_articles : tout est en ordre (titre, auteur, résumé, texte, images et vidéos piégés ; payant, réservé et futur absents)")
