#!/usr/bin/env python3
"""GSTF · Garde-fou : app.js coupé en morceaux (v885, v888 : étape 2 de la vitesse).

app.js ne garde que ce qu’un visiteur utilise ; le reste est dans m-membre.js, chargé après la connexion
ou à la demande, par des relais qui portent le même nom que la fonction rangée à part.
1. Un visiteur qui ouvre tous les onglets et pose des questions à l’Aide ne télécharge jamais m-membre.js.
2. Chaque relais d’app.js est bien remplacé par la vraie fonction une fois m-membre.js chargé
   (sinon un relais s’appellerait lui-même sans fin).
3. m-membre.js ne fait rien en se chargeant : il ne contient que des fonctions et des tables.
4. Un membre connecté reçoit m-membre.js tout seul, juste après l’ouverture de la page.
5. app.js ne regrossit pas : au plus 270 Ko une fois compressé (v888).
6. (v888) m-visiteur.js garde ce qui ne sert qu’après le premier écran (onglets, Aide…) : il arrive tout seul,
   pour tout le monde, juste après l’ouverture ; ses relais sont remplacés comme ceux de m-membre.js.
Usage : python3 outils/essai_morceaux.py [dossier du dépôt]"""
import functools, gzip, http.server, os, re, sys, threading
from playwright.sync_api import sync_playwright

RACINE = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
FAUSSE = open(os.path.join(RACINE, "outils", "fausse_base_essai.js"), encoding="utf-8").read()
APP = open(os.path.join(RACINE, "app.js"), encoding="utf-8").read()
MEMBRE = open(os.path.join(RACINE, "m-membre.js"), encoding="utf-8").read()
VISITEUR = open(os.path.join(RACINE, "m-visiteur.js"), encoding="utf-8").read()
pb = []

# 5. le poids
ko = len(gzip.compress(APP.encode("utf-8"), 9)) // 1024
if ko > 270:
    pb.append(f"app.js pèse {ko} Ko compressé (au plus 270) : ce qui ne sert qu’aux membres va dans m-membre.js")

# 2. la liste des relais
RELAIS = sorted(set(re.findall(r'chargerMorceau\("membre"\)\)\)return;return ([\w$]+)\(\.\.\.a\)', APP)
                    + re.findall(r'chargerMorceau\("membre"\)\.then\(o=>\{o&&([\w$]+)\(\.\.\.a\)\}\)', APP)))
if len(RELAIS) < 50:
    pb.append(f"seulement {len(RELAIS)} relais vers m-membre.js trouvés dans app.js (attendu : plus de 50)")
RELAIS_V = sorted(set(re.findall(r'chargerMorceau\("visiteur"\)\)\)return;return ([\w$]+)\(\.\.\.a\)', APP)
                      + re.findall(r'chargerMorceau\("visiteur"\)\.then\(o=>\{o&&([\w$]+)\(\.\.\.a\)\}\)', APP)))
manquent_v = [n for n in RELAIS_V if not re.search(r"(?:^|\n|/\*-\*/)(?:async )?function " + re.escape(n) + r"\(", VISITEUR)]
if manquent_v:
    pb.append("relais sans vraie fonction dans m-visiteur.js : " + ", ".join(manquent_v[:10]))
if not re.search(r'chargerMorceau\("visiteur"\)', APP.split("/* v888 : m-visiteur")[-1]):
    pb.append("app.js ne précharge plus m-visiteur.js après l’ouverture de la page")
manquent = [n for n in RELAIS if not re.search(r"(?:^|\n|/\*-\*/)(?:async )?function " + re.escape(n) + r"\(", MEMBRE)]
if manquent:
    pb.append("relais sans vraie fonction dans m-membre.js : " + ", ".join(manquent[:10]))

# 4. un membre connecté le reçoit tout seul, juste après l’ouverture de la page
if not re.search(r'[\w$]+&&setTimeout\(\(\)=>\{try\{chargerMorceau\("membre"\)\}catch\{\}\},1000\)', APP):
    pb.append("app.js ne charge plus m-membre.js après la connexion d’un membre")

# 3. rien ne s’exécute au chargement
for l in MEMBRE.split("\n/*-*/") + VISITEUR.split("\n/*-*/"):
    l = l.split("*/", 1)[1].lstrip("\n") if l.startswith("/* GSTF") else l   # v1097 : l’en-tête peut être suivi directement d’un /*-*/
    if not l.strip():
        continue
    l = re.sub(r"\nwindow\.__M_(membre|visiteur)=1;\n", "", l)
    if not re.match(r"(async function |function |const |let )", l) or re.match(r"(const|let) [\w$]+=\((\(\)|function|async)", l):
        pb.append("m-membre.js ou m-visiteur.js exécute quelque chose en se chargeant : " + l[:80])
        break


class Silence(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Silence, directory=RACINE))
P = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f"http://127.0.0.1:{P}/index.html"
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        for largeur in (390, 1240):
            ctx = b.new_context(viewport={"width": largeur, "height": 860}, service_workers="block")
            pg = ctx.new_page()
            pg.add_init_script(FAUSSE)
            pg.route("**/*", lambda r: r.continue_() if r.request.url.startswith(f"http://127.0.0.1:{P}") else r.fulfill(status=204, body=""))
            charges, erreurs, vis = [], [], []
            pg.on("request", lambda r: charges.append(r.url) if "/m-membre.js" in r.url else None)
            pg.on("request", lambda r: vis.append(r.url) if "/m-visiteur.js" in r.url else None)
            pg.on("pageerror", lambda e: erreurs.append(str(e)))
            pg.goto(URL)
            pg.wait_for_timeout(3500)
            onglets = pg.evaluate("[...document.querySelectorAll('[role=tab][id^=tab-]:not([hidden])')].map(t=>t.id.slice(4))")
            for t in onglets:
                pg.evaluate("t=>{try{showTab(t)}catch(e){}}", t)
                pg.wait_for_timeout(700)
            pg.evaluate("showTab('accueil'); typeof aideOuvrir=='function' && aideOuvrir()")
            pg.wait_for_timeout(1500)
            for q in ("horaires de la bibliotheque", "inscription au seminaire", "messe dimanche"):
                pg.evaluate("q=>{const f=document.querySelector('#aideForm');if(f){document.querySelector('#aideQ').value=q;f.requestSubmit()}}", q)
                pg.wait_for_timeout(600)
            if charges:
                pb.append(f"[{largeur}px] un visiteur a téléchargé m-membre.js (onglets et Aide)")
            if not vis:
                pb.append(f"[{largeur}px] m-visiteur.js n’est pas arrivé après l’ouverture de la page")
            if erreurs:
                pb.append(f"[{largeur}px] erreur dans la page du visiteur : {erreurs[0][:160]}")
            if largeur == 390:
                # 2. une fois chargé, chaque relais est remplacé
                restent_v = pg.evaluate("ns=>ns.filter(n=>typeof window[n]!='function'||/chargerMorceau\\(\"visiteur\"\\)/.test(String(window[n])))", RELAIS_V)
                if restent_v:
                    pb.append("relais encore en place après le chargement de m-visiteur.js : " + ", ".join(restent_v[:10]))
                ok = pg.evaluate("chargerMorceau('membre')")
                if not ok:
                    pb.append("m-membre.js ne se charge pas (window.__M_membre absent)")
                else:
                    restent = pg.evaluate("ns=>ns.filter(n=>typeof window[n]!='function'||/chargerMorceau\\(\"membre\"\\)/.test(String(window[n])))", RELAIS)
                    if restent:
                        pb.append("relais encore en place après le chargement de m-membre.js : " + ", ".join(restent[:10]))
            ctx.close()

        b.close()
finally:
    srv.shutdown()

texte = "## app.js coupé en morceaux (m-visiteur.js après l’ouverture, m-membre.js pour les membres)\n\n" + ("\n".join(f"- ❌ {x}" for x in pb) if pb else
        f"- ✅ app.js : {ko} Ko compressé ; {len(RELAIS_V)} relais vers m-visiteur.js (arrivé après l’ouverture) et {len(RELAIS)} vers m-membre.js, tous remplacés au chargement ; "
        "un visiteur (onglets et Aide, téléphone et ordinateur) ne le télécharge jamais.")
print(texte)
sys.exit(1 if pb else 0)
