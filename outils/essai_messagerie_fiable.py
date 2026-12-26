#!/usr/bin/env python3
"""GSTF · v1114 : quatre corrections de la Messagerie, dans un vrai navigateur, avec une base simulée (aucune donnée réelle).

  1. « Vu » : un message reçu écran éteint, ou quand un autre onglet du site est affiché, n'est pas marqué lu ; il l'est au retour ;
  2. coupure : les messages arrivés pendant la coupure (et les suppressions) apparaissent au retour du réseau, de l'écran ou du direct ;
  3. anciens messages : on remonte au-delà des 100 derniers sans que la lecture saute ; la recherche mène au message ;
  4. vocal : l'écoute continue quand un message ou une réaction arrive, même une réaction au vocal lui-même.
Usage : python3 outils/essai_messagerie_fiable.py [dossier du dépôt]
"""
import base64, io, math, os, re, shutil, struct, sys, tempfile, wave
from playwright.sync_api import sync_playwright
R = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
ICI = os.path.dirname(os.path.abspath(__file__))
FAUX = re.search(r'FAUX = r"""(.*?)"""', open(os.path.join(ICI, "essai_messagerie.py"), encoding="utf-8").read(), re.S).group(1)
son = io.BytesIO(); w = wave.open(son, "wb"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(8000)
w.writeframes(b"".join(struct.pack("<h", int(3000 * math.sin(i / 5))) for i in range(8000 * 20))); w.close()
SUITE = r"""
Q.prototype.lt = function (k, v) { this.avant = [k, v]; return this; };
Q.prototype.limit = function (n) { this.n = n; return this; };
const run0 = Q.prototype.run;
Q.prototype.run = function () {
  if (window.__coupure) return { data: null, error: { message: "Failed to fetch" } };
  if (this.t === "msg_messages" && this.op === "select" && this.f.salon_id) {
    window.__lectures = (window.__lectures || 0) + 1;
    let l = D.messages.filter(m => m.salon_id === this.f.salon_id).sort((a, b) => a.cree_le < b.cree_le ? 1 : -1);
    if (this.avant) l = l.filter(m => m[this.avant[0]] < this.avant[1]);
    return { data: l.slice(0, this.n || 1000).map(m => Object.assign({}, m)), error: null };
  }
  return run0.call(this);
};
const creer = sb.storage.from("x").createSignedUrls;
sb.storage = { from: () => ({ createSignedUrls: async l => ({ data: l.map(p => ({ path: p, signedUrl: window.__SON })), error: null }) }) };
sb.channel = () => { const c = { on: (a, b, f) => { if (b && b.table === "msg_messages") window.__direct = f; if (b && b.table === "msg_reactions") window.__reagit = f; return c; },
  subscribe: f => { if (f && window.__direct && !window.__etat) { window.__etat = f; f("SUBSCRIBED"); } return c; } }; return c; };
let cache = false; Object.defineProperty(document, "hidden", { get: () => cache });
window.ecran = allume => { cache = !allume; document.dispatchEvent(new Event("visibilitychange")); };
window.arrive = (id, texte, direct, salon) => { const m = { id, salon_id: salon || "s-gen", user_id: D.prof, texte, fichier: null, repond_a: null, supprime: false, cree_le: new Date(Date.now() + id).toISOString(), cle: "n" + id };
  D.messages.push(m); if (direct) window.__direct({ eventType: "INSERT", new: Object.assign({}, m) }); };
"""
PAGE = """<!doctype html><meta charset=utf-8><style>:root{--line:#ccc;--muted:#666;--ink:#111;--accent:#13295c;--accent-ink:#fff;--accent-soft:#eef;--gold:#c90}</style>
<body><div id=onglet><div id=msgApp></div></div><script>
const M=[];for(let i=1;i<=350;i++)M.push({id:i,salon_id:"s-gen",user_id:i%3?"u-prof":"moi",texte:"Message numéro "+i+(i===20?" sakafo":""),fichier:null,repond_a:null,supprime:false,cree_le:new Date(Date.UTC(2026,11,10,0,i)).toISOString(),cle:"c"+i});
M[348].fichier={chemin:"v.wav",nom:"Message vocal",type:"audio/wav",taille:9};M[348].texte="";
window.__DONNEES={connecte:true,moi:"moi",prof:"u-prof",messages:M,salons:[{id:"s-gen",cle:"general",nom:"Général",kind:"salon",cree_le:"2026-12-01T08:00:00Z"},{id:"s-etu",cle:"etudiants",nom:"Étudiants",kind:"salon",cree_le:"2026-12-01T08:00:01Z"}],
annuaire:[{user_id:"moi",nom:"Moi",type:"etudiant"},{user_id:"u-prof",nom:"Père Professeur",type:"enseignant"}],get non_lus(){return this.salons.map(s=>({salon_id:s.id,non_lus:window.__nl&&window.__nl[s.id]||0,dernier:null}))}};
window.state={profil:{type:"etudiant",nom:"X",prenoms:"Y",role:null}};</script><script src=faux.js></script><script src=suite.js></script><script src=m-messagerie.js></script>"""
d = tempfile.mkdtemp(); shutil.copy(os.path.join(R, "m-messagerie.js"), d)
open(d + "/faux.js", "w", encoding="utf-8").write(FAUX)
open(d + "/suite.js", "w", encoding="utf-8").write('window.__SON="data:audio/wav;base64,' + base64.b64encode(son.getvalue()).decode() + '";' + SUITE)
open(d + "/p.html", "w", encoding="utf-8").write(PAGE)
fautes = []
def verifier(c, t):
    if not c: fautes.append(t)
with sync_playwright() as p:
    b = p.chromium.launch(args=["--autoplay-policy=no-user-gesture-required"]); erreurs = []
    def neuf():
        pg = b.new_context(viewport={"width": 390, "height": 780}).new_page(); pg.set_default_timeout(4000)
        pg.on("pageerror", lambda e: erreurs.append(str(e))); pg.goto("file://" + d + "/p.html")
        pg.evaluate("MESSAGERIE.ouvrir()"); pg.wait_for_timeout(300); pg.click(".msg-it:has-text('Général')"); pg.wait_for_timeout(500); return pg
    def essai(nom, f):
        try: f(neuf())
        except Exception as e: fautes.append(nom + " : " + str(e).split("\n")[0])
    texte = lambda pg: pg.inner_text("#msgFlux")

    def vu(pg):
        verifier(pg.evaluate("__lus.length") >= 1, "1. ouvrir une discussion doit la marquer lue")
        pg.evaluate("__lus.length=0; ecran(false); arrive(901,'écran éteint',true)"); pg.wait_for_timeout(200)
        verifier(pg.evaluate("__lus.length") == 0, "1. message marqué « vu » écran éteint")
        pg.evaluate("ecran(true)"); pg.wait_for_timeout(200)
        verifier(pg.evaluate("__lus.length && __lus.at(-1).lu_jusque === __DONNEES.messages.find(m=>m.id===901).cree_le"), "1. message non marqué lu quand l'écran revient")
        pg.evaluate("__lus.length=0; document.getElementById('onglet').style.display='none'; arrive(902,'autre onglet',true)"); pg.wait_for_timeout(200)
        verifier(pg.evaluate("__lus.length") == 0, "1. message marqué « vu » alors qu'un autre onglet du site est affiché")
    essai("1", vu)

    def coupure(pg):
        pg.evaluate("__nl={'s-etu':3}; arrive(911,'pendant la coupure'); __DONNEES.messages.find(m=>m.id===350).supprime=true; dispatchEvent(new Event('online'))"); pg.wait_for_timeout(1300)
        t = texte(pg); verifier("pendant la coupure" in t, "2. message manqué absent au retour du réseau")
        verifier("Message numéro 350" not in t, "2. message supprimé pendant la coupure encore affiché")
        verifier(pg.evaluate("[...document.querySelectorAll('.msg-it')].some(x=>x.textContent.includes('Étudiants')&&x.querySelector('.msg-n')?.textContent==='3')"), "2. compteur d'une autre discussion non mis à jour")
        pg.evaluate("arrive(912,'direct revenu'); __etat && __etat('SUBSCRIBED')"); pg.wait_for_timeout(1300)
        verifier("direct revenu" in texte(pg), "2. message manqué absent au retour du direct")
        n = pg.evaluate("__lectures"); pg.evaluate("ecran(false);ecran(true);ecran(false);ecran(true)"); pg.wait_for_timeout(1200)
        verifier(pg.evaluate("__lectures") == n, "2. demandes inutiles à la base pour un simple coup d'œil ailleurs")
        pg.evaluate("for(let i=0;i<130;i++)arrive(1000+i,'rafale '+i); dispatchEvent(new Event('online'))"); pg.wait_for_timeout(1300)
        t = texte(pg); verifier("rafale 129" in t and "Message numéro 349" not in t, "2. plus de 100 messages manqués : trou caché dans la discussion")
        pg.evaluate("document.getElementById('msgFlux').scrollTop=0"); pg.wait_for_timeout(500)
        verifier("rafale 0" in texte(pg), "2. les messages du trou ne se retrouvent pas en remontant")
    essai("2", coupure)

    def anciens(pg):
        verifier("Message numéro 251\n" in texte(pg) and "Message numéro 250\n" not in texte(pg), "3. on doit commencer par les 100 derniers")
        pg.evaluate("document.getElementById('msgFlux').scrollTop=30"); pg.wait_for_timeout(600)
        verifier("Message numéro 201\n" in texte(pg), "3. impossible de remonter au-delà de 100 messages")
        verifier(pg.evaluate("(()=>{const F=msgFlux.getBoundingClientRect(),x=document.querySelector('[data-id=\"251\"]').getBoundingClientRect();return x.top>=F.top-60&&x.top<F.bottom})()"), "3. la lecture saute quand les anciens arrivent")
        for _ in range(6): pg.evaluate("document.getElementById('msgFlux').scrollTop=0"); pg.wait_for_timeout(250)
        l = pg.evaluate("[...document.querySelectorAll('#msgFlux [data-id]')].map(x=>+x.dataset.id)")
        verifier(l == list(range(1, 351)), f"3. discussion incomplète, en double ou en désordre ({len(l)} messages)")
        verifier(pg.locator(".msg-anciens").count() == 0, "3. bouton « plus anciens » encore là au début de la discussion")
    essai("3", anciens)
    def recherche(pg):
        pg.click(".msg-head .msg-retour"); pg.wait_for_timeout(200); pg.click("[aria-label='Chercher dans les messages']"); pg.fill("#msgCherche", "sakafo"); pg.wait_for_timeout(500)
        pg.click("#msgRes .msg-it"); pg.wait_for_timeout(1500)
        verifier(pg.evaluate("(()=>{const x=document.querySelector('[data-id=\"20\"]');if(!x)return false;const r=x.getBoundingClientRect(),F=msgFlux.getBoundingClientRect();return r.top>=F.top&&r.bottom<=F.bottom})()"), "3. la recherche ne mène pas au message")
    essai("3 (recherche)", recherche)

    def vocal(pg):
        pg.evaluate("(async()=>{window.A=document.querySelector('#msgFlux audio');await A.play()})()"); pg.wait_for_timeout(300)
        joue = "!A.paused && A.isConnected"
        verifier(pg.evaluate(joue), "4. le vocal ne démarre pas")
        pg.evaluate("arrive(921,'pendant le vocal',true)"); pg.wait_for_timeout(500); verifier(pg.evaluate(joue), "4. vocal interrompu par un nouveau message")
        pg.evaluate("__reactions=[{message_id:349,user_id:'u-prof',emoji:'🙏'}]; __reagit&&__reagit()"); pg.wait_for_timeout(700)
        verifier("🙏" in texte(pg), "4. réaction absente"); verifier(pg.evaluate(joue), "4. vocal interrompu par une réaction")
        pg.evaluate("document.getElementById('msgFlux').scrollTop=0"); pg.wait_for_timeout(600); verifier(pg.evaluate(joue), "4. vocal interrompu par les anciens messages")
    essai("4", vocal)
    verifier(not erreurs, f"erreurs JavaScript : {erreurs}"); b.close()
shutil.rmtree(d, ignore_errors=True)
if fautes: print("ÉCHEC essai_messagerie_fiable :"); [print("  -", x) for x in fautes]; sys.exit(1)
print("essai_messagerie_fiable : tout est en ordre (vu, coupure, anciens messages, recherche, vocal)")
