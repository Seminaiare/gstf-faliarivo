#!/usr/bin/env python3
"""GSTF · v1104 : une notification touchée ouvre la bonne page, sans recharger le site ; chaque sorte a son image.
Base simulée (fausse_base_essai.js), aucun réseau. Usage : python3 outils/essai_notifications.py [dossier du dépôt]"""
import functools, http.server, os, re, sys, threading
from playwright.sync_api import sync_playwright
R = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
F = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "fausse_base_essai.js"), encoding="utf-8").read()
class S(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(S, directory=R)); P = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
pb = []
def dire(ok, t):
    print(("✅ " if ok else "❌ ") + t)
    if not ok: pb.append(t)
def route(r):
    u = r.request.url
    if "supabase" in u and u.endswith(".js"): return r.fulfill(status=404, body="")
    return r.continue_() if u.startswith(f"http://127.0.0.1:{P}") else r.fulfill(status=204, body="")
sw = open(os.path.join(R, "sw.js"), encoding="utf-8").read()
fn = sw[sw.index("const SORTES"):sw.index("self.addEventListener('push'")]
with sync_playwright() as p:
    b = p.chromium.launch(); err = []
    def page(h=""):
        pg = b.new_context(viewport={"width": 390, "height": 850}, service_workers="block").new_page(); pg.on("pageerror", lambda e: err.append(str(e)[:160]))
        pg.add_init_script(F); pg.route("**/*", route); pg.goto(f"http://127.0.0.1:{P}/{h}", wait_until="domcontentloaded"); pg.wait_for_timeout(3500); return pg
    pg = page()
    cas = [({"tag": "msg-3"}, "message"), ({"tag": "appel-3"}, "appel"), ({"tag": "annonce-1"}, "annonce"), ({"tag": "actu-1"}, "actu"), ({"tag": "article-1"}, "article"), ({"tag": "homelie-x"}, "homelie"),
           ({"tag": "livres-1"}, "livre"), ({"url": "https://x/#bibliotheque"}, "livre"), ({"tag": "agenda-1"}, "agenda"), ({"tag": "accord-1"}, "accord"), ({"tag": "alerte"}, "alerte"), ({"genre": "appel", "tag": "msg-1"}, "appel"), ({}, ""), ({"genre": "../x"}, "")]
    r = pg.evaluate("([f,c])=>{const g=new Function(f+';return sorteDe')();return c.map(x=>g(x[0]))}", [fn, cas])
    dire(r == [c[1] for c in cas], f"chaque sorte reconnue {'' if r == [c[1] for c in cas] else r}")
    # v1112 : le vrai sw.js reçoit des notifications (poste simulé) : message, appel en absence, nombre, sonnerie effacée, office
    v = pg.evaluate("""async src=>{
      const h={},vues=[],bad=[];const reg={getNotifications:async()=>vues.slice(),showNotification:async(t,o)=>{const i=vues.findIndex(n=>o.tag&&n.tag===o.tag);if(i>=0)vues.splice(i,1);const n=Object.assign({title:t,close(){const k=vues.indexOf(n);if(k>=0)vues.splice(k,1)}},o);vues.push(n)}};
      const self={addEventListener:(k,f)=>{h[k]=h[k]||[];h[k].push(f)},registration:reg,navigator:{setAppBadge:async n=>bad.push(n),clearAppBadge:async()=>bad.push(0)},location:{origin:'https://x'},clients:{matchAll:async()=>[],openWindow:async()=>1}};
      new Function('self','caches',src)(self,{open:async()=>({match:async()=>null})});
      const go=async(k,ev)=>{const w=[];h[k].forEach(f=>f(Object.assign({waitUntil:p=>w.push(p)},ev)));await Promise.all(w)};
      const push=m=>go('push',{data:{json:()=>m,text:()=>''}});
      await push({title:'📞 Appel vidéo de Ninah',body:'Touchez',tag:'appel-s1',genre:'appel',url:'/#messagerie=s1'});
      await push({title:'Ninah',body:'🎥 Appel vidéo · sans réponse',tag:'msg-s1',genre:'message',url:'/#messagerie=s1'});
      const un=vues.map(n=>[n.tag,n.title,n.icon]);
      await push({title:'Ninah',body:'📞 Appel vocal · sans réponse',tag:'msg-s1',genre:'message'});await push({title:'Ninah',body:'Bonjour',tag:'msg-s1',genre:'message'});await push({title:'Ninah',body:'Salut',tag:'msg-s1',genre:'message'});await push({title:'Actu',body:'x',tag:'actu-1'});
      const tout=vues.map(n=>[n.tag,n.title]);const avant=bad.at(-1);await go('notificationclick',{notification:vues.find(n=>n.tag==='msg-s1')});return {un,tout,avant,apres:bad.at(-1)}}""", sw)
    dire(v["un"] == [["manque-s1", "📵 Appel en absence · Ninah", "/notif-appel.png"]], f"appel en absence : signal à part, sonnerie effacée {v['un']}")
    dire(v["tout"] == [["manque-s1", "📵 2 appels en absence · Ninah"], ["msg-s1", "Ninah (2 messages)"], ["actu-1", "Actu"]], f"nombre d’appels et de messages {v['tout']}")
    dire(v["avant"] == 4 and v["apres"] == 2, f"nombre sur l’icône ({v['avant']} puis {v['apres']})")
    # v1113 : la nuit à Madagascar : message et appel en absence sans son ; urgent, annonce et sonnerie d’appel gardent le leur ; le jour, tout sonne
    v = pg.evaluate("""async src=>{const out={},fab=new Function('self','caches','Date',src);
      for(const [nom,quand] of [['nuit','2026-12-25T19:00:00Z'],['aube','2026-12-26T02:59:00Z'],['matin','2026-12-26T03:00:00Z'],['jour','2026-12-25T10:00:00Z']]){
        const h={},vues=[];const D=class extends Date{constructor(...a){a.length?super(...a):super(quand)}};
        const self={addEventListener:(k,f)=>{(h[k]=h[k]||[]).push(f)},registration:{getNotifications:async()=>[],showNotification:async(t,o)=>vues.push(!!o.silent)},navigator:{},location:{origin:'https://x'},clients:{}};
        fab(self,{open:async()=>({match:async u=>u==='/__annonces.json'?new Response('["s-ann"]'):null})},D);
        for(const m of [{title:'Ninah',body:'Salut',tag:'msg-s1'},{title:'Ninah',body:'📞 Appel vocal · sans réponse',tag:'msg-s1'},{title:'🚨 Ninah',body:'Vite',tag:'msg-s1'},{title:'Père Recteur',body:'Demain',tag:'msg-s-ann'},{title:'📞 Appel de Ninah',body:'',tag:'appel-s1'}]){const w=[];h.push.forEach(f=>f({waitUntil:p=>w.push(p),data:{json:()=>m}}));await Promise.all(w)}
        out[nom]=vues}return out}""", sw)
    n = [True, True, False, False, False]; j = [False] * 5
    dire(v == {"nuit": n, "aube": n, "matin": j, "jour": j}, f"nuit sans son, sauf urgent, annonce et sonnerie d’appel {'' if v == {'nuit': n, 'aube': n, 'matin': j, 'jour': j} else v}")
    noms = re.findall(r"(\w+): '", fn[:fn.index("};")])
    liste = open(os.path.join(R, "outils/publication/racine.txt"), encoding="utf-8").read().split("\n")
    dire(all(os.path.exists(os.path.join(R, f"notif-{n}.png")) and f"notif-{n}.png" in liste for n in noms) and len(noms) == 10, "les 10 images existent et sont publiées")
    pg.evaluate("window.__temoin=1")
    aller = "h=>new Promise(ok=>{const k=new MessageChannel();k.port1.onmessage=()=>ok(true);setTimeout(()=>ok(false),1000);navigator.serviceWorker.dispatchEvent(new MessageEvent('message',{data:{type:'gstf-aller',hash:h},ports:[k.port2]}))})"
    for h, tab in [("#messagerie=s-prive", "messagerie"), ("#homelie=abc_123", "accueil"), ("#agenda", "agenda"), ("#annonce=4", "accueil"), ("#livre=3", "bibliotheque"), ("#evt=2026-12-24", "agenda"), ("#article=2", "articles")]:
        ack = pg.evaluate(aller, h); pg.wait_for_timeout(900); t = pg.evaluate("[currentTab,window.__temoin]")
        dire(ack and t == [tab, 1], f"{h} → {tab}, sans recharger {'' if t == [tab, 1] else t}")
    dire(pg.evaluate(aller, "javascript:alert(1)") is False, "adresse étrangère refusée"); pg.close()
    for h, tab in [("#messagerie=s-prive", "messagerie"), ("#homelie=abc", "accueil"), ("#article=2", "articles"), ("#agenda", "agenda"), ("", "accueil")]:
        pg = page(h); t = pg.evaluate("currentTab"); dire(t == tab, f"site fermé, {h} → {tab} {'' if t == tab else t}")
        if tab == "messagerie": dire(pg.evaluate("window.GSTF_SALON") == "s-prive", "la discussion demandée est retenue")
        pg.close()
    b.close()
if err: pb.append("erreurs JavaScript : " + " | ".join(sorted(set(err))[:4]))
print("\n".join(["", "❌ Notifications :"] + pb) if pb else "\n✅ Notifications : tout est bon"); sys.exit(1 if pb else 0)
