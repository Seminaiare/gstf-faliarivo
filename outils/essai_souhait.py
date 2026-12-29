#!/usr/bin/env python3
"""GSTF · v1142 : souhait de 4 secondes à l'ouverture de l'accueil et de Serasera (vraie page, fausse base).
  - il apparaît, disparaît seul après 4 s, se ferme d'un toucher ; textes et animations suivent le jour ;
  - rien pendant un appel, dans une discussion ouverte, ni à l'arrivée par une notification ; « ne plus afficher » respecté ;
  - anniversaire et fête patronale : enregistrés dans le compte, jour impossible refusé, vus de la personne seule.
Usage : python3 outils/essai_souhait.py [dossier du dépôt]     (GSTF_CAPTURES=dossier garde des images)"""
import os, sys, json, tempfile, shutil
from playwright.sync_api import sync_playwright
R = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else "."); CAP = os.environ.get("GSTF_CAPTURES")
app = open(os.path.join(R, "app.js"), encoding="utf-8").read(); d = tempfile.mkdtemp()
for f in ("m-souhait.js", "site.css", "serasera-entete.webp"): shutil.copy(os.path.join(R, f), d)
PAGE = """<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><link rel=stylesheet href=site.css><body><header style="height:64px;background:#fff">GSTF</header>
<div id=msgWrap class=msg-wrap><div id=msgList><div class=msg-haut style="height:192px;background:url(serasera-entete.webp) center/cover">Serasera</div><p>Discussion</p></div></div>
<script>window.__h=10;Date.prototype.getHours=function(){return window.__h};window.__maj=[];window.__meta={};window.GSTF_SITE_PRET=1;var currentTab="accueil",state={profil:{type:"etudiant",id:3,prenoms:"Jean Marie",nom:"RAKOTO"}},CAL_ROMAIN={"07-03":[{nom:"Saint Thomas, apôtre"}],"12-29":[{nom:"Saint Thomas Becket, évêque et martyr"}]};
window.__L={temps:"Temps de Noël",libelle:"Mardi du temps de Noël",facult:["Saint Thomas Becket, évêque et martyr"]};function liturgieDuJour(){return window.__L}function jourMg(){return "2026-12-29"}function toast(){}
var sb={auth:{onAuthStateChange(){},getSession:async()=>({data:{session:{user:{id:"u1",user_metadata:window.__meta}}}}),updateUser:async x=>{window.__maj.push(x);window.__meta=x.data;return{data:{}}}},from:()=>({select(c){window.__col=c;return this},eq(){return this},maybeSingle:async()=>({data:{date_naissance:window.__ne||null}})})};</script><script src=m-souhait.js></script>"""
open(os.path.join(d, "p.html"), "w", encoding="utf-8").write(PAGE); fautes = []
def verifier(c, t):
    if not c: fautes.append(t)
with sync_playwright() as p:
    b = p.chromium.launch()
    def page(avant="", **k):
        pg = b.new_context(viewport={"width": 390, "height": 760}, device_scale_factor=2 if CAP else 1, **k).new_page(); pg.on("pageerror", lambda e: fautes.append("erreur de page : " + str(e)))
        pg.goto("file://" + d + "/p.html"); pg.evaluate("()=>{localStorage.clear();" + avant + "}"); return pg
    def ouvrir(pg, o="accueil"): pg.evaluate("o=>{currentTab=o;SOUHAIT.ouvrir(o)}", o); pg.wait_for_timeout(1100)
    vu = lambda pg: pg.evaluate("(e=>e?[e.className,e.querySelector('b').textContent,e.querySelector('small').textContent]:null)(document.querySelector('.souhait'))")
    pg = page(); L = []
    for k in range(3):
        ouvrir(pg); v = vu(pg); L.append(v)
        if CAP: pg.screenshot(path=f"{CAP}/souhait-{k}.png")
        if k == 0: pg.wait_for_timeout(3600); verifier(vu(pg) is None, "le souhait ne disparaît pas après 4 s")
        elif v: pg.click(".souhait"); verifier(vu(pg) is None, "un toucher ne ferme pas le souhait")
    verifier(all(L) and "GSTF vous souhaite" in L[0][1] and "saint Thomas Becket" in L[1][1] and "Noël" in L[2][1], f"textes en alternance : {L}")
    verifier(all(L) and "doux" in L[0][0] and "ruban" in L[1][0], f"animations en alternance : {L}")
    q = page("window.__h=20"); ouvrir(q); v = vu(q); verifier(v and v[1].startswith("Bonne soirée, Jean"), f"le soir : {v}")   # v1147 : l'heure de l'essai est fixée (10 h, puis 20 h) ; avant, il échouait chaque soir
    ouvrir(pg, "messagerie"); r = pg.evaluate("(()=>{const a=document.querySelector('.souhait'),h=document.querySelector('.msg-haut');if(!a)return null;const x=a.getBoundingClientRect(),y=h.getBoundingClientRect();return [x.top-y.top,x.height-y.height,x.right<=innerWidth]})()"); verifier(r and abs(r[0]) < 2 and abs(r[1]) < 2 and r[2], f"Serasera : le souhait n’est pas dans la photo {r}")
    if CAP: pg.screenshot(path=f"{CAP}/souhait-serasera.png")
    for titre, js in (("appel", "const x=document.createElement('div');x.id='msgAppel';document.body.append(x)"), ("discussion ouverte", "msgWrap.classList.add('ouvert')"), ("notification", "window.GSTF_SALON='s1'"), ("coupé", "localStorage.setItem('gstf-souhait-non','1')"), ("autre page", "setTimeout(()=>{currentTab='agenda'},50);window.GSTF_SITE_PRET=0;setTimeout(()=>{window.GSTF_SITE_PRET=1},300)")):
        q = page(js); ouvrir(q); verifier(vu(q) is None, "souhait affiché quand même : " + titre)
    q = page("window.__ne='2003-12-29'"); ouvrir(q); v = vu(q); verifier(v and "Joyeux anniversaire, Jean" in v[1] and "lum" in v[0] and q.evaluate("window.__col") == "date_naissance" and "2003" not in q.evaluate("localStorage.getItem('gstf-souhait-dates')"), f"anniversaire de la fiche : {v}")
    if CAP: q.screenshot(path=f"{CAP}/souhait-fete.png")
    q = page("state.profil={type:'enseignant',id:'x',nom:'P. Rodolphe ESSAI'};window.__meta={gstf_fetes:{n:'',f:'12-29'}}"); ouvrir(q); v = vu(q); verifier(v and v[1].startswith("Bonne fête, mon Père"), f"fête patronale : {v}")
    q = page("window.__L={temps:'Carême',libelle:'Vendredi saint, la Passion du Seigneur'}"); ouvrir(q); v = vu(q); verifier(v and "croix" in v[1] and "doux" in v[0], f"Vendredi saint : {v}")
    q = page(reduced_motion="reduce"); ouvrir(q); verifier(q.evaluate("getComputedStyle(document.querySelector('.souhait')).animationName") == "none", "animations réduites non respectées")
    q = page(); q.evaluate("SOUHAIT.reglage()"); q.wait_for_selector("#souhaitD"); q.select_option("#souh-n-j", "31"); q.select_option("#souh-n-m", "02"); q.click("#souhaitOk"); verifier("existent" in q.inner_text("#souhaitD") and not q.evaluate("window.__maj.length"), "31 février accepté")
    q.select_option("#souh-n-j", "14"); q.fill("#souhaitD input[type=search]", "thom"); q.click("#souhaitD .li button:has-text('apôtre')")
    if CAP: q.screenshot(path=f"{CAP}/souhait-reglage.png")
    q.click("#souhaitOk"); q.wait_for_timeout(200); verifier(q.evaluate("window.__maj") == [{"data": {"gstf_fetes": {"n": "02-14", "f": "07-03"}}}] and q.locator("#souhaitD").count() == 0, "dates mal enregistrées " + str(q.evaluate("window.__maj")))
    b.close()
for t, a in (("app.js n’ouvre plus le souhait", "souhaitOuvrir(e)"), ("signal « site prêt » absent", "window.GSTF_SITE_PRET=1")): verifier(a in app, t)
verifier('"dialog[open],.souhait"' in open(os.path.join(R, "m-membre.js"), encoding="utf-8").read(), "la fenêtre du saint du jour peut couvrir le souhait")
if fautes: print("essai_souhait : ÉCHEC"); [print("  ❌", x) for x in dict.fromkeys(fautes)]; sys.exit(1)
print("essai_souhait : tout est en ordre (textes, trois animations, 4 secondes, toucher, appel, notification, anniversaire, fête patronale, réglage)")
