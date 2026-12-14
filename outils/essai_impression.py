#!/usr/bin/env python3
"""GSTF · Garde-fou : fenêtres d’impression sans code écrit dans la page (v814, sécurité du navigateur, étape 4).

Ouvre, avec la fausse base, les fenêtres des actes, de l’invitation, du dépliant et de la couverture : aucune balise <script>
sans adresse (hors données JSON), aucun attribut onclick/onchange/onerror/onload, impression.js chargé et actif
(« Enregistrer en Word », changement de format et noir et blanc de l’invitation, marge de la couverture). Aucune erreur JavaScript.
Usage : python3 outils/essai_impression.py [dossier du dépôt]"""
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
ACTE = {"theme": "Essai", "contributions": [{"titre": "Une contribution", "auteurs": [{"nom": "P. ESSAI"}], "resume": "Résumé.", "questions": "Q ?"}], "couv": {}, "date": "2027-01-10", "lieu": "Faliarivo"}
FEN = [("actes", "()=>acteFenetre('Essai','<p>Bonjour</p>')", "typeof window.gstfWord==='function'"),
       ("invitation", "a=>{const w=window.open('','_blank');fabriquerInvitation(a,w)}", "typeof window.FORMAT==='function'"),
       ("dépliant", "a=>{const w=window.open('','_blank');fabriquerDepliant(a,w,3)}", "!!document.querySelector('[data-imp=depliant]')"),
       ("couverture", "a=>{const w=window.open('','_blank');fabriquerCouverture26(a,w)}", "!!document.body.style.paddingTop")]
pb = []
# contrôle du code source : aucune balise <script> écrite (hors données JSON) ni attribut on…= dans les fichiers du site
import glob, re
for f in sorted(glob.glob(os.path.join(RACINE, "*.js"))):
    t = open(f, encoding="utf-8").read()
    for m in re.finditer(r"<script(?![^>]*\bsrc=)[^>]*>", t):
        if "application/json" not in m.group(0) and "application/ld+json" not in m.group(0):
            pb.append(f"{os.path.basename(f)} : une balise <script> avec du code écrit dedans (position {m.start()})")
    for m in re.finditer(r"\son(click|change|error|load|input|submit|keydown)=", t):
        pb.append(f"{os.path.basename(f)} : un attribut {m.group(0).strip()} (position {m.start()})")
with sync_playwright() as p:
    b = p.chromium.launch()
    c = b.new_context(service_workers="block")
    pg = c.new_page()
    pg.add_init_script(FAUSSE)
    pg.goto(f"http://127.0.0.1:{PORT}/index.html")
    pg.wait_for_timeout(3000)
    pg.evaluate("()=>{state.profil={type:'enseignant',role:'prefet',id:1,email:'p@exemple.invalid',nom:'ESSAI'}}")
    pg.evaluate("()=>chargerEspace()")
    pg.wait_for_timeout(2000)
    for nom, js, actif in FEN:
        try:
            with c.expect_page(timeout=15000) as pi:
                pg.evaluate(js, ACTE)
            w = pi.value
            err = []
            w.on("pageerror", lambda e: err.append(str(e)))
            w.wait_for_timeout(5000)
            r = w.evaluate("()=>({inline:[...document.querySelectorAll('script:not([src])')].filter(s=>s.type!=='application/json').length,attr:document.querySelectorAll('[onclick],[onchange],[onerror],[onload]').length,imp:[...document.querySelectorAll('script[src]')].some(s=>/\\/impression\\.js/.test(s.src)),actif:(" + actif + ")})")
            if r["inline"]:
                pb.append(f"{nom} : {r['inline']} code(s) écrit(s) dans la page")
            if r["attr"]:
                pb.append(f"{nom} : {r['attr']} attribut(s) onclick/onchange/onerror/onload")
            if not r["imp"] or not r["actif"]:
                pb.append(f"{nom} : impression.js n’est pas chargé ou ne s’est pas exécuté")
            if nom == "invitation" and r["actif"]:
                w.select_option("#fmt", "a3")
                w.click("#nb")
                if "420mm" not in w.evaluate("document.getElementById('pg').textContent") or not w.evaluate("document.body.classList.contains('nb')"):
                    pb.append("invitation : le format A3 ou le noir et blanc ne réagit plus")
            for e in err:
                pb.append(f"{nom} : erreur JavaScript : {e[:140]}")
        except Exception as ex:
            pb.append(f"{nom} : la fenêtre ne s’ouvre pas ({str(ex)[:120]})")
    # v815 : les trois fenêtres mises en page par Paged.js
    pg.evaluate("()=>{LVA=lvaDefaut();LVA.reglages.multiple4=true;if(typeof LIVRET!=='undefined'&&!LIVRET)LIVRET={couverture:{}};}")
    ACTE2 = {"theme": "Essai", "contributions": [{"titre": f"Contribution {k}", "auteurs": [{"nom": "P. ESSAI"}], "texte": "Texte assez long pour remplir des pages. " * 60, "resume": "R"} for k in range(4)], "couv": {}, "date": "2027-01-10", "lieu": "Faliarivo", "preface": {"texte": "Préface."}, "introduction": {"texte": "Intro."}, "conclusion": {"texte": "Fin."}, "ouverture": {"texte": ""}, "cloture": {"texte": ""}, "homelie": {"texte": ""}, "liminaires": [], "programme": [], "dates": [], "comite": [], "auteurs": []}
    pg.evaluate("()=>chargerMorceau('master')")
    pg.wait_for_timeout(1500)
    PAGED = [("livret académique", "()=>{const w=window.open('','_blank');fabriquerLivretAcad(w,{public:true})}", None, "window.LVA_PAGES"),
             ("livret des actes", "a=>{const w=window.open('','_blank');fabriquerLivret(a,w,{format:'a5',papier:'a5'})}", ACTE2, "document.querySelectorAll('.pagedjs_page').length&&document.getElementById('bLivret')&&1"),
             ("mémoire aux normes", "()=>{const R={dedicace:[],remerciements:[],sigles:[],blocs:[{t:'h',id:'h1',niv:1,runs:[{t:'Introduction'}]},...Array.from({length:30},(x,i)=>({t:'p',runs:[{t:'Phrase '+i+'. '.repeat(40)}]}))]};const h=m2NormesTest.htmlNormes(R,{titre:'Essai',prenoms:'Jean',nom:'RAKOTO'},null);window.open(URL.createObjectURL(new Blob([h],{type:'text/html'})),'_blank')}", None, "window.GSTF_PAGES")]
    for nom, js, arg, fini in PAGED:
        try:
            with c.expect_page(timeout=20000) as pi:
                pg.evaluate(js, arg) if arg is not None else pg.evaluate(js)
            w = pi.value
            err = []
            w.on("pageerror", lambda e: err.append(str(e)))
            ok = False
            for _ in range(40):
                w.wait_for_timeout(1000)
                if w.evaluate("()=>!!(" + fini + ")"):
                    ok = True
                    break
            if not ok:
                pb.append(f"{nom} : la mise en page ne se termine pas (impression.js ou Paged.js)")
            if w.evaluate("()=>document.querySelectorAll('[onclick],[onchange],[onerror],[onload]').length"):
                pb.append(f"{nom} : attribut onclick/onerror… dans la fenêtre")
            for e in err:
                pb.append(f"{nom} : erreur JavaScript : {e[:140]}")
        except Exception as ex:
            pb.append(f"{nom} : la fenêtre ne s’ouvre pas ({str(ex)[:120]})")
    # v1041 : (1) un élément ajouté hors de <body> (extension du navigateur, ex. dans Edge) ne donne plus de page blanche ;
    # (2) l’impression attend les images (logo de la fiche d’accès au portail) avant de s’ouvrir.
    try:
        pg.evaluate("""()=>{document.querySelector('#printArea').innerHTML='<div class="pa-page rl"><p>Un relevé (page nommée « officiel »)</p></div>';
            const d=document.createElement('div');d.id='horsBody';document.documentElement.appendChild(d)}""")
        n = len(re.findall(rb"/Type\s*/Page[^s]", pg.pdf(prefer_css_page_size=True)))
        if n != 1:
            pb.append(f"impression : un élément hors de <body> donne {n} pages au lieu d’une (page blanche à la fin)")
        pg.evaluate("()=>{const d=document.getElementById('horsBody');d&&d.remove()}")
        pg.route("**/essai-logo-lent.png", lambda r: (__import__("time").sleep(1.5), r.fulfill(status=200, content_type="image/png", body=bytes.fromhex("89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d49444154789c6360000002000154a24f5d0000000049454e44ae426082")))[1])
        ok = pg.evaluate("""async()=>{const z=document.querySelector('#printArea');z.innerHTML='<img class="pa-logo" src="/essai-logo-lent.png?'+Date.now()+'">';
            await attendreImages(z);return z.querySelector('img').complete}""")
        if not ok:
            pb.append("impression : attendreImages n’attend pas le chargement du logo")
        for nomf in ("app.js", "espace.js"):
            t = open(os.path.join(RACINE, nomf), encoding="utf-8").read()
            for m in re.finditer(r"ficheAccesHtml\([^)]*,!0\)[^;]{0,120}", t):
                if "window.print()" in m.group(0) and "attendreImages" not in m.group(0):
                    pb.append(f"{nomf} : la fiche d’accès s’imprime sans attendre le logo")
    except Exception as ex:
        pb.append(f"impression (v1041) : essai impossible ({str(ex)[:120]})")
    b.close()
print("## Fenêtres d’impression sans code dans la page (v814)\n")
if pb:
    for x in pb:
        print("- ❌ " + x)
    sys.exit(1)
print("- ✅ actes, invitation, dépliant, couverture, livret des actes, livret académique et mémoire aux normes : aucun code dans la page, impression.js actif, mise en page terminée ; pas de page blanche due à un élément hors de <body>, logo attendu avant l’impression (v1041).")
