#!/usr/bin/env python3
"""GSTF · v1114 : quatre corrections de Serasera, dans un vrai navigateur, avec une base simulée (aucune donnée réelle).

  1. « Vu » : un message reçu écran éteint, ou quand un autre onglet du site est affiché, n'est pas marqué lu ; il l'est au retour ;
  2. coupure : les messages arrivés pendant la coupure (et les suppressions) apparaissent au retour du réseau, de l'écran ou du direct ;
  3. anciens messages : on remonte au-delà des 100 derniers sans que la lecture saute ; la recherche mène au message ;
  4. vocal : l'écoute continue quand un message ou une réaction arrive, même une réaction au vocal lui-même.
Usage : python3 outils/essai_messagerie_fiable.py [dossier du dépôt]
"""
import base64, io, math, os, re, shutil, struct, sys, tempfile, wave
from playwright.sync_api import sync_playwright
R = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
CAPTURES = os.environ.get("GSTF_CAPTURES")   # dossier où garder trois images, si on le demande
ICI = os.path.dirname(os.path.abspath(__file__))
FAUX = re.search(r'FAUX = r"""(.*?)"""', open(os.path.join(ICI, "essai_messagerie.py"), encoding="utf-8").read(), re.S).group(1)
son = io.BytesIO(); w = wave.open(son, "wb"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(8000)
w.writeframes(b"".join(struct.pack("<h", int(3000 * math.sin(i / 5))) for i in range(8000 * 20))); w.close()
SUITE = r"""
Q.prototype.lt = function (k, v) { this.avant = [k, v]; return this; };
Q.prototype.not = function () { this.fich = true; return this; };
Q.prototype.ilike = function (k, v) { this.mot = v.replace(/%/g, "").toLowerCase(); return this; };
Q.prototype.limit = function (n) { this.n = n; return this; };
const run0 = Q.prototype.run;
Q.prototype.run = function () {
  if (window.__coupure) return { data: null, error: { message: "Failed to fetch" } };
  if (this.t === "msg_messages" && this.op === "select" && this.f.salon_id) {
    window.__lectures = (window.__lectures || 0) + 1;
    let l = D.messages.filter(m => m.salon_id === this.f.salon_id).sort((a, b) => a.cree_le < b.cree_le ? 1 : -1);
    if (this.fich) l = l.filter(m => m.fichier); if (this.mot) l = l.filter(m => (m.texte || "").toLowerCase().includes(this.mot));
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
    b = p.chromium.launch(args=["--autoplay-policy=no-user-gesture-required", "--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"]); erreurs = []
    def neuf():
        pg = b.new_context(viewport={"width": 390, "height": 780}, permissions=["microphone"]).new_page(); pg.set_default_timeout(4000)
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
        pg.click(".msg-head .msg-retour"); pg.wait_for_timeout(200); pg.click("#msgLoupe"); pg.click("[aria-label='Chercher dans les messages']"); pg.fill("#msgCherche", "sakafo"); pg.wait_for_timeout(500)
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
    # v1117 : présentation et confort
    def confort(pg):
        etat = "[...document.querySelectorAll('.msg-list .msg-it b')].map(x=>x.textContent)"
        pg.fill("#msgTxt", "à finir"); pg.click(".msg-head .msg-retour"); pg.wait_for_timeout(300)
        verifier("Brouillon : à finir" in pg.inner_text("#msgList"), "5. brouillon absent de la liste")
        pg.evaluate("arrive(950,'plus récent',true,'s-etu')"); pg.wait_for_timeout(200)
        verifier(pg.evaluate(etat)[:2] == ["Étudiants", "Général"], "5. la discussion la plus récente n'est pas en haut")
        pg.click(".msg-filtres button:has-text('Non lues')"); verifier(pg.evaluate(etat) == ["Étudiants"], "5. filtre Non lues")
        pg.click(".msg-filtres button:has-text('Toutes')")
        if CAPTURES: pg.screenshot(path=CAPTURES + "/1-liste.png")
        pg.click(".msg-it:has-text('Général')"); pg.wait_for_timeout(400)
        verifier(pg.input_value("#msgTxt") == "à finir", "5. brouillon non repris dans la discussion")
        verifier(pg.is_visible("[aria-label='Envoyer']") and not pg.is_visible("#msgMic"), "5. ➤ ne remplace pas le micro quand on écrit")
        pg.fill("#msgTxt", ""); verifier(pg.is_visible("#msgMic") and not pg.is_visible("[aria-label='Envoyer']"), "5. le micro ne revient pas")
        if CAPTURES: pg.screenshot(path=CAPTURES + "/2-discussion.png")
        pg.click(".msg-vit"); verifier(pg.inner_text(".msg-vit") == "×1,5" and pg.evaluate("document.querySelector('#msgFlux audio').playbackRate") == 1.5, "5. vitesse du vocal")
        pg.click("[data-id='350'] .tx"); pg.wait_for_timeout(150)
        verifier(pg.is_visible("#msgBar button:has-text('Transférer')"), "5. menu du message")
        if CAPTURES: pg.screenshot(path=CAPTURES + "/3-menu.png")
        pg.click("#msgBar [aria-label='Fermer']")
        pg.evaluate("""() => { const b = document.querySelector("[data-id='350']"), t = (n, x) => b.dispatchEvent(new TouchEvent(n, { bubbles: true, touches: n === 'touchend' ? [] : [new Touch({ identifier: 1, target: b, clientX: x, clientY: 300 })] }));
          t('touchstart', 100); t('touchmove', 150); t('touchmove', 190); t('touchend', 190); }""")
        verifier("Réponse à" in pg.inner_text("#msgBar"), "5. glisser pour répondre")
        pg.evaluate("document.getElementById('msgBar').querySelector('button').click()")
        pg.evaluate("""() => { sb.storage = { from: () => ({ upload: async c => { (window.__up = window.__up || []).push(c); return { error: null }; }, createSignedUrls: async l => ({ data: [] }) }) }; }""")
        pg.click("#msgMic"); pg.wait_for_timeout(900); pg.click("#msgMic"); pg.wait_for_timeout(500)
        verifier(pg.is_visible("#msgVoixOui") and not pg.evaluate("window.__up"), "5. vocal envoyé sans pouvoir le réécouter")
        pg.click("#msgVoixNon"); pg.wait_for_timeout(200); verifier(not pg.evaluate("window.__up") and not pg.is_visible("#msgBar"), "5. vocal effacé quand même envoyé")
        pg.click("#msgMic"); pg.wait_for_timeout(900); pg.click("#msgMic"); pg.wait_for_timeout(500); pg.click("#msgVoixOui"); pg.wait_for_timeout(500)
        verifier(len(pg.evaluate("window.__up") or []) == 1, "5. vocal réécouté non envoyé")
        verifier(pg.evaluate("document.documentElement.scrollWidth <= innerWidth"), "5. la page déborde en largeur")
    essai("5", confort)
    # v1118 à v1120 (SQL 360) : ranger, importants, mentions, présence, photo, signaler, bloquer
    def plus(pg):
        pg.click(".msg-head .msg-retour"); pg.wait_for_timeout(200)
        pg.evaluate("""() => { const D = __DONNEES; window.__rpc = []; window.__dit = []; window.__ici = {};
          D.annuaire.push({ user_id: "u-e2", nom: "Deux ÉTUDIANT", type: "etudiant" }); state.profil = { type: "enseignant", role: "prefet", roles: ["prefet"], nom: "P" };
          D.salons.push({ id: "s-pr", nom: "Privé", kind: "prive", cree_le: "2026-12-01T09:00:00Z" }); D.membres = [{ salon_id: "s-pr", user_id: "moi" }, { salon_id: "s-pr", user_id: "u-e2" }];
          D.messages.push({ id: 960, salon_id: "s-pr", user_id: "u-e2", texte: "mot blessant", supprime: false, cree_le: "2026-12-26T10:00:00Z", cle: "p1" });
          const r0 = sb.rpc; sb.rpc = async (n, a) => { __rpc.push([n, a]); if (n === "msg_photos") return { data: [{ user_id: "u-e2", photo: "etudiants/2/a.jpg" }] }; if (n === "msg_signalements_liste") return { data: [{ id: 1, auteur_nom: "Deux ÉTUDIANT", signale_par_nom: "Un", texte: "mot blessant", motif: "", cree_le: "2026-12-26T10:00:00Z", traite_le: null }] };
            if (/^msg_(signaler|bloquer|signalement_traite)$/.test(n)) return { data: null, error: null }; return r0(n, a); };
          const st = sb.storage.from; sb.storage = { from: b => b === "photos" ? { createSignedUrls: async l => ({ data: l.map(p => ({ path: p, signedUrl: "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" })) }) } : st(b) };
          const c0 = sb.channel; sb.removeChannel = () => {}; sb.channel = (n, o) => { if (!/^ici:/.test(n)) return c0(n, o); const c = { on: (a, b, f) => { __ici.f = f; return c; }, subscribe: f => { f("SUBSCRIBED"); return c; }, send: x => { __dit.push(x.payload.t); } }; return c; }; }""")
        pg.evaluate("MESSAGERIE.ouvrir()"); pg.wait_for_timeout(700)
        etat = "[...document.querySelectorAll('.msg-list .msg-it b')].map(x=>x.textContent)"
        verifier(pg.locator(".msg-list .msg-av img").count() == 1, "6. photo de profil absente de la liste")
        pg.click(".msg-it:has-text('Étudiants')"); pg.wait_for_timeout(200); pg.click("#msgMenuD summary"); pg.click("#msgMenuD button:has-text('Épingler')"); pg.wait_for_timeout(200)
        verifier(pg.evaluate(etat)[0] == "Étudiants", f"6. discussion épinglée pas en haut ({pg.evaluate(etat)})")
        pg.click("#msgMenuD summary"); pg.click("#msgMenuD button:has-text('Archiver')"); pg.wait_for_timeout(200)
        verifier("Étudiants" not in pg.evaluate(etat), "6. discussion archivée encore dans la liste")
        pg.click(".msg-head .msg-retour"); pg.wait_for_timeout(200); pg.click(".msg-filtres button:has-text('Archivées')"); verifier(pg.evaluate(etat) == ["Étudiants"], "6. filtre Archivées"); pg.click(".msg-filtres button:has-text('Toutes')")
        pg.click(".msg-it:has-text('Général')"); pg.wait_for_timeout(300); pg.locator("#msgTxt").press_sequentially("Bonjour @deu"); pg.wait_for_timeout(100)
        pg.click("#msgAt button"); verifier(pg.input_value("#msgTxt") == "Bonjour @Deux ÉTUDIANT ", "6. mention non proposée")
        pg.evaluate("arrive(961,'Voir <b>ici</b> @Moi merci',true)"); pg.wait_for_timeout(200)
        verifier(pg.locator(".msg-at.moi").count() == 1 and "<b>ici</b>" in texte(pg), "6. mention non mise en valeur, ou texte interprété comme du HTML")
        pg.fill("#msgTxt", ""); pg.click(".msg-head .msg-retour"); pg.wait_for_timeout(200); pg.click(".msg-it:has-text('Deux')"); pg.wait_for_timeout(400)
        pg.evaluate("__ici.f({payload:{t:'ici'}})"); verifier(pg.inner_text("#msgSous") == "en ligne", "6. « en ligne » absent")
        pg.evaluate("__ici.f({payload:{t:'ecrit'}})"); verifier(pg.inner_text("#msgSous") == "écrit…", "6. « écrit… » absent")
        if CAPTURES: pg.screenshot(path=CAPTURES + "/4-privee.png")
        pg.evaluate("__ici.f({payload:{t:'parti'}})"); verifier(pg.inner_text("#msgSous") == "", "6. « en ligne » reste après le départ")
        pg.locator("#msgTxt").press_sequentially("ab"); verifier(pg.evaluate("__dit.includes('ici') && __dit.filter(x=>x==='ecrit').length === 1"), "6. présence non envoyée, ou « écrit… » envoyé à chaque lettre")
        pg.fill("#msgTxt", ""); pg.evaluate("ecran(false)"); verifier(pg.evaluate("__dit.at(-1)") == "parti", "6. encore « en ligne » écran éteint"); pg.evaluate("ecran(true)")
        pg.click("[data-id='960'] .tx"); pg.click("#msgBar button:has-text('Important')"); pg.wait_for_timeout(200); verifier("⭐" in pg.inner_text("[data-id='960']"), "6. étoile absente")
        pg.click("[data-id='960'] .tx"); pg.click("#msgBar button:has-text('Signaler')"); pg.fill("#msgMotif", "insulte"); pg.click("#msgSignalOk"); pg.wait_for_timeout(200)
        verifier(["msg_signaler", {"p_message": 960, "p_motif": "insulte"}] in pg.evaluate("__rpc"), "6. signalement non envoyé")
        pg.once("dialog", lambda x: x.accept()); pg.click("#msgMenuD summary"); pg.click("#msgMenuD button:has-text('Bloquer')"); pg.wait_for_timeout(300)
        verifier(pg.locator("#msgTxt").count() == 0 and "bloqué" in pg.inner_text("#msgChat"), "6. on peut encore écrire à une personne bloquée")
        pg.click(".msg-head .msg-retour"); pg.wait_for_timeout(200); pg.click("#msgMenu summary"); pg.wait_for_timeout(100)
        if CAPTURES: pg.screenshot(path=CAPTURES + "/5-menu-liste.png")
        verifier("(1)" in pg.inner_text("#msgSignaux"), "6. nombre de signalements absent"); pg.click("#msgSignaux"); pg.wait_for_timeout(200)
        verifier("mot blessant" in pg.inner_text("#msgChat") and pg.is_visible("button:has-text('Marquer comme traité')"), "6. signalements illisibles pour le Père Préfet")
    essai("6", plus)
    # v1121 : repère des non lus, nombre sur la barre du bas, bulle cachée quand la barre est là
    def repere(pg):
        pg.click(".msg-head .msg-retour"); pg.wait_for_timeout(200)
        pg.evaluate("document.body.insertAdjacentHTML('beforeend','<nav id=barreBas><button data-bb=messagerie>Serasera</button></nav>'); for(let i=0;i<30;i++)arrive(970+i,'non lu '+i,true)"); pg.wait_for_timeout(1700)
        verifier(pg.inner_text("#barreBas .bb-n") == "30" and not pg.is_visible("#msgBulle"), "7. nombre absent de la barre, ou bulle encore là")
        pg.click(".msg-it:has-text('Général')"); pg.wait_for_timeout(500)
        verifier(pg.inner_text("#msgRepere") == "30 messages non lus" and pg.evaluate("msgRepere.nextElementSibling.textContent.includes('non lu 0')"), "7. repère des non lus mal placé")
        verifier(pg.evaluate("(()=>{const r=msgRepere.getBoundingClientRect(),F=msgFlux.getBoundingClientRect();return r.top>=F.top&&r.bottom<=F.bottom})()"), "7. on n'arrive pas au premier non lu")
    essai("7", repere)
    # v1122 : fermer en touchant ailleurs, chercher dans la discussion, photos et documents, infos, ✓ dans un groupe
    def outils(pg):
        pg.evaluate("state.profil.type='etudiant'"); verifier("✓" in pg.inner_text("[data-id='348']") and "✓" not in pg.inner_text("[data-id='350']"), "9. ✓ absent sur mon message dans un salon, ou présent sur celui d'un autre")
        pg.click("#msgMenuD summary"); pg.mouse.click(60, 400); pg.wait_for_timeout(150)
        verifier(not pg.evaluate("msgMenuD.open") and not pg.is_visible("#msgBar"), "9. le menu ne se ferme pas en touchant ailleurs, ou le toucher ouvre autre chose")
        pg.click("[data-id='350'] .tx"); pg.wait_for_timeout(100); pg.mouse.click(60, 100); pg.wait_for_timeout(150)
        verifier(not pg.is_visible("#msgBar"), "9. le panneau du message ne se ferme pas en touchant ailleurs")
        pg.click("[data-id='348'] .tx"); verifier(pg.is_visible("#msgBar"), "9. le toucher suivant ne marche plus"); pg.click("#msgBar [aria-label='Fermer']")
        pg.click("#msgMenuD summary"); pg.wait_for_timeout(100)
        if CAPTURES: pg.screenshot(path=CAPTURES + "/7-menu.png")
        pg.click("#msgMenuD button:has-text('Chercher')"); pg.fill("#msgIciQ", "numéro 30"); pg.wait_for_timeout(1500)
        verifier(pg.inner_text("#msgIciN") == "1/11", f"9. recherche dans la discussion : {pg.inner_text('#msgIciN')}")
        pg.click("[aria-label='Résultat plus ancien']"); pg.wait_for_timeout(300); verifier(pg.inner_text("#msgIciN") == "2/11" and pg.evaluate("!!document.querySelector('[data-id=\"308\"].msg-ici')"), "9. résultat suivant")
        if CAPTURES: pg.screenshot(path=CAPTURES + "/8-chercher.png")
        pg.click("[aria-label='Fermer la recherche']"); pg.click("#msgMenuD summary"); pg.click("#msgMenuD button:has-text('Photos')"); pg.wait_for_timeout(400)
        verifier(pg.locator("#msgChat audio").count() == 1, "9. photos et documents")
        # le créateur supprime son groupe ; un « non » ne supprime rien
        pg.click(".msg-head .msg-retour"); pg.wait_for_timeout(200)
        pg.evaluate("__DONNEES.salons.push({id:'s-g',nom:'Doublon',kind:'groupe',cree_par:'moi',cree_le:'2026-12-01T08:00:02Z'}); __DONNEES.membres=[{salon_id:'s-g',user_id:'moi'}]; __appels.length=0; MESSAGERIE.ouvrir()"); pg.wait_for_timeout(500)
        dels = "__appels.filter(x=>x.t==='msg_salons'&&x.op==='delete').length"
        pg.click(".msg-it:has-text('Doublon')"); pg.wait_for_timeout(300); pg.click("#msgGerer"); verifier("1 membre ·" in pg.inner_text("#msgBar"), "9. « 1 membres »")
        pg.once("dialog", lambda x: x.dismiss()); pg.click("#msgGrpSuppr"); pg.wait_for_timeout(200); verifier(pg.evaluate(dels) == 0, "9. groupe supprimé malgré « Annuler »")
        pg.once("dialog", lambda x: x.accept()); pg.click("#msgGrpSuppr"); pg.wait_for_timeout(400); verifier(pg.evaluate(dels) == 1, "9. groupe non supprimé")
    essai("9", outils)
    # v1123 : lu par, signalement annoncé, fichiers gardés sans réseau
    def lupar(pg):
        pg.evaluate("""() => { window.__rpc = []; window.__pousse = []; const r0 = sb.rpc, M = __DONNEES.messages; sb.rpc = async (n, a) => { __rpc.push(n);
            if (n === "msg_lus_compte") return { data: [{ total: 7, lus: window.__lusTous || [M[340].cree_le, M[347].cree_le, M[349].cree_le, M[349].cree_le] }], error: null };
            if (n === "msg_lecteurs") return { data: [{ nom: "Rabe", lu: false, telephone: null }, { nom: "Koto", lu: true, telephone: null }], error: null };
            if (n === "msg_signaler") return { data: 5, error: null }; return r0(n, a); };
          sb.functions = { invoke: async (n, o) => { __pousse.push(o.body); return { data: { ok: true } }; } }; }""")
        pg.click(".msg-head .msg-retour"); pg.wait_for_timeout(200); pg.click(".msg-it:has-text('Général')"); pg.wait_for_timeout(500)
        verifier("Lu par 3 sur 7" in pg.inner_text("[data-id='348']") and "Lu par 4 sur 7" in pg.inner_text("[data-id='339']") and "Lu par" not in pg.inner_text("[data-id='350']"), "10. « Lu par » faux ou montré sur le message d'un autre")
        pg.click("[data-id='348'] .msg-lupar"); pg.wait_for_timeout(300); t = pg.inner_text("#msgBar")
        verifier("Koto" in t and "Rabe" not in t and "pas encore lu" not in t and "Lu par 1 sur 2" in t, "10. seuls ceux qui ont lu doivent être montrés, tous")
        if CAPTURES: pg.screenshot(path=CAPTURES + "/9-lupar.png")
        # v1149 : beaucoup de lecteurs : la liste défile, le dernier nom, « Fermer » et le champ « Message » restent accessibles
        pg.click("#msgBar [aria-label='Fermer']")
        pg.evaluate("""() => { const r1 = sb.rpc; window.__r1 = r1; sb.rpc = async (n, a) => n === "msg_lecteurs" ? { data: Array.from({ length: 300 }, (_, i) => ({ nom: "Lecteur numéro " + i, lu: i < 200, telephone: null })), error: null } : r1(n, a); }""")
        pg.click("[data-id='348'] .msg-lupar"); pg.wait_for_timeout(300)
        verifier(pg.locator("#msgOntLu > div").count() == 200, "10. tous les lecteurs ne sont pas dans la liste")
        verifier(pg.evaluate("""() => { const B = document.getElementById("msgBar"), dans = x => { const r = x.getBoundingClientRect(), c = document.querySelector(".msg-wrap").getBoundingClientRect(); return r.top >= c.top && r.bottom <= Math.min(c.bottom, innerHeight) + 1; };
          const ok = dans(B.querySelector("[aria-label='Fermer']")) && dans(document.getElementById("msgTxt")); B.scrollTop = B.scrollHeight; return ok && dans(document.querySelector("#msgOntLu > div:last-child")); }"""), "10. longue liste de lecteurs coupée")
        pg.evaluate("sb.rpc = window.__r1")
        pg.click("#msgBar [aria-label='Fermer']"); pg.click("[data-id='350'] .tx"); pg.click("#msgBar button:has-text('Signaler')"); pg.click("#msgSignalOk"); pg.wait_for_timeout(200)
        verifier(pg.evaluate("__pousse.some(x => x.action === 'msg_push' && x.id === 9000000000000005)"), "10. le téléphone du Père Préfet n'est pas prévenu")
    essai("10", lupar)
    def fichiers(pg):
        png = base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==")
        attend = "[...document.querySelectorAll('.msg-b.attente')].filter(x=>x.textContent.includes('attente du réseau')).length"
        STUB = "() => { window.__up = []; sb.storage = { from: () => ({ upload: async c => { if (window.__coupure) return { error: { message: 'Failed to fetch' } }; __up.push(c); return { error: null }; }, remove: async () => ({}), createSignedUrls: async l => ({ data: l.map(p => ({ path: p, signedUrl: window.__SON })) }) }) }; }"
        ins = "__appels.filter(x => x.t === 'msg_messages' && (x.op === 'insert' || x.op === 'upsert')).length"
        pg.evaluate(STUB); pg.evaluate("window.__coupure = true; __appels.length = 0")
        pg.set_input_files(".msg-form input[type=file]", {"name": "a.png", "mimeType": "image/png", "buffer": png}); pg.wait_for_timeout(900)
        verifier(pg.evaluate(attend) == 1, "11. photo perdue quand le réseau coupe pendant l'envoi")
        pg.set_input_files(".msg-form input[type=file]", {"name": "b.pdf", "mimeType": "application/pdf", "buffer": b"%PDF-1.4"}); pg.wait_for_timeout(600)
        verifier(pg.evaluate(attend) == 2, "11. document non gardé sans réseau")
        if CAPTURES: pg.screenshot(path=CAPTURES + "/10-attente.png")
        pg.reload(); pg.evaluate(STUB); pg.evaluate("window.__coupure = false; __appels.length = 0; MESSAGERIE.ouvrir()"); pg.wait_for_timeout(2500)
        verifier(pg.evaluate("__up.filter(x => !/-v[.]/.test(x)).length") == 2, "11. fichiers non renvoyés après la fermeture de GSTF")
        pg.click(".msg-it:has-text('Général')"); pg.wait_for_timeout(500); verifier(pg.evaluate(attend) == 0, "11. fichier envoyé encore marqué en attente")
        pg.evaluate("__up.length = 0; dispatchEvent(new Event('online'))"); pg.wait_for_timeout(1500); verifier(pg.evaluate("__up.length") == 0, "11. fichier envoyé deux fois")
    essai("11", fichiers)
    # v1124 : bandeau des notifications, signalements à part, salon suivi
    def prevenir(pg):
        pg.click(".msg-head .msg-retour"); pg.wait_for_timeout(200)
        pg.evaluate("""() => { window.__push = 'inactif'; window.etatPush = async () => window.__push; window.activerNotifications = async () => { window.__push = 'actif'; }; __appels.length = 0;
          state.profil = { type: "enseignant", role: "prefet", roles: ["prefet"], nom: "P" }; const r0 = sb.rpc; sb.rpc = async (n, a) => n === "msg_signalements_liste" ? { data: [{ id: 1, traite_le: null, cree_le: "2026-12-26T10:00:00Z", texte: "x" }], error: null } : r0(n, a);
          document.body.insertAdjacentHTML('beforeend','<nav id=barreBas><button data-bb=messagerie>Serasera</button></nav>'); }""")
        pg.evaluate("MESSAGERIE.ouvrir()"); pg.wait_for_timeout(2300)
        verifier(pg.is_visible("#msgActiver"), "12. bandeau absent alors que les notifications sont inactives")
        verifier(pg.is_visible("#msgSignalBandeau") and not pg.is_visible("#barreBas .bb-n"), "12. un signalement est encore compté comme un message")
        if CAPTURES: pg.screenshot(path=CAPTURES + "/11-prevenir.png")
        pg.evaluate("window.__push = 'refuse'; MESSAGERIE.ouvrir()"); pg.wait_for_timeout(600); verifier("bloquées" in pg.inner_text("#msgPrevenir") and not pg.is_visible("#msgActiver"), "12. notifications bloquées : mauvais conseil")
        pg.click("#msgPrevenir button:has-text('Plus tard')"); pg.wait_for_timeout(150); verifier(pg.locator("#msgPrevenir").count() == 0, "12. « Plus tard » ne ferme pas le bandeau")
        pg.evaluate("localStorage.removeItem('gstf-notif-plustard'); window.__push = 'inactif'; MESSAGERIE.ouvrir()"); pg.wait_for_timeout(600); pg.click("#msgActiver"); pg.wait_for_timeout(600); verifier(pg.locator("#msgPrevenir").count() == 0, "12. le bandeau reste après l'activation")
        pg.click(".msg-it:has-text('Général')"); pg.wait_for_timeout(400); pg.click("#msgMenuD summary"); pg.click("#msgMenuD button:has-text('Me prévenir')"); pg.wait_for_timeout(200)
        verifier(pg.evaluate("__appels.some(x => x.t === 'msg_suivis' && x.op === 'insert')") and pg.locator("#msgMenuD button:has-text('Ne plus me prévenir')").count() == 1, "12. suivre un salon")
        # la règle de sw.js : sans son, sauf si je suis cité
        sw = open(os.path.join(R, "sw.js"), encoding="utf-8").read(); f = sw[sw.index("async function salonCalme"):sw.index("async function enOffice")]
        r = pg.evaluate("""async f => { const caches = { open: async () => ({ match: async () => ({ json: async () => ({ nom: 'Moi R.' }) }) }) }; const g = eval('(' + f.trim() + ')');
          const c = (title, body) => g({ tag: 'msg-x', title, body }); return [await c('# Général', 'A : bonjour'), await c('# Général', 'A a cité @Moi R. : viens'), await c('# Général', 'A a cité @Autre : viens'), await c('👥 Chorale', 'A : bonjour'), await c('Père X', 'bonjour')]; }""", f)
        verifier(r == [True, False, True, False, False], f"12. son des notifications de salon : {r}")
    essai("12", prevenir)
    # v1127 : sur téléphone, la liste occupe l'écran ; un geste vers le bas ne remonte au site (« tirer pour actualiser ») que si la liste est tout en haut
    def plein(pg):
        avant = pg.viewport_size; pg.set_viewport_size({"width": 360, "height": 500})
        pg.evaluate("window.__t = 0; addEventListener('touchstart', () => __t++)")
        geste = "s => { __t = 0; const e = document.querySelector(s); e.dispatchEvent(new Event('touchstart', { bubbles: true })); return __t; }"
        if pg.query_selector(".msg-wrap.ouvert"):
            verifier(pg.evaluate(geste, "#msgChat") == 0, "14. geste dans une discussion : le site s'actualiserait"); pg.click(".msg-head .msg-retour"); pg.wait_for_timeout(200)
        r = pg.evaluate("(() => { const b = document.querySelector('#msgWrap').getBoundingClientRect(); return [getComputedStyle(document.querySelector('#msgWrap')).position, b.left, b.top, b.width] })()")
        verifier(r == ["fixed", 0, 0, 360], f"14. la liste n'occupe pas l'écran du téléphone : {r}")
        verifier(pg.evaluate(geste, "#msgList") == 1, "14. liste en haut : on ne peut plus actualiser")
        pg.evaluate("document.querySelector('#msgList').append(Object.assign(document.createElement('div'), { style: 'flex:none;height:2000px' })); document.querySelector('#msgList').scrollTop = 200")
        verifier(pg.evaluate(geste, "#msgList") == 0, "14. liste descendue : le site s'actualiserait")
        if avant: pg.set_viewport_size(avant)
    essai("14", plein)
    # v1128 : 📷 dans la discussion (caméra simulée) : prendre, regarder, envoyer une seule fois avec son texte ; la caméra s'éteint
    def photo(pg):
        if not pg.query_selector(".msg-wrap.ouvert"): pg.click("#msgList .msg-it >> nth=0"); pg.wait_for_timeout(400)
        pg.evaluate("() => { sb.storage = { from: () => ({ upload: async () => ({ error: null }), remove: async () => ({}), createSignedUrls: async () => ({ data: [] }) }) }; }")
        n = pg.evaluate("__envoyes.length"); pg.click("#msgCam"); pg.wait_for_selector("#msgDeclic", timeout=10000); pg.wait_for_timeout(400)
        pg.evaluate("window.__v = document.querySelector('.msg-cam video').srcObject.getTracks()[0]"); pg.click("#msgDeclic"); pg.wait_for_selector("#msgCamOui")
        verifier(pg.evaluate("__v.readyState") == "ended", "15. la caméra reste allumée après la photo")
        pg.fill(".msg-cam input[type=text]", "Légende"); pg.click("#msgCamOui"); pg.wait_for_timeout(1500)
        l = pg.evaluate("n => __envoyes.slice(n).map(m => [m.texte, (m.fichier || {}).type || ''])", n)
        verifier(len(l) == 1 and l[0][0] == "Légende" and l[0][1].startswith("image/"), f"15. photo prise mal envoyée : {l}")
        verifier(not pg.query_selector(".msg-cam") and bool(pg.query_selector(".msg-wrap.ouvert")), "15. la discussion s'est fermée avec la caméra")
    essai("15", photo)
    # v1134 : barre d'écriture : un seul champ, émojis au curseur, trombone avec des noms, rien ne déborde à 320 px
    def barre(pg):
        if not pg.query_selector(".msg-wrap.ouvert"): pg.click("#msgList .msg-it >> nth=0"); pg.wait_for_timeout(400)
        avant = pg.viewport_size; pg.set_viewport_size({"width": 320, "height": 600})
        verifier(pg.evaluate("(() => { const f = document.querySelector('.msg-form'); return f.scrollWidth <= f.clientWidth && document.querySelector('#msgTxt').clientWidth >= 100 && document.querySelector('#msgMic').getBoundingClientRect().top < document.querySelector('.msg-champ').getBoundingClientRect().bottom; })()"), "18. la barre déborde ou le champ est trop étroit à 320 px")
        verifier(not pg.is_visible(".msg-envois") and not pg.is_visible(".msg-emos"), "18. un panneau est ouvert sans être demandé")
        pg.fill("#msgTxt", "ab"); pg.evaluate("document.querySelector('#msgTxt').setSelectionRange(1, 1)")
        pg.click("#msgEmo"); pg.click("[aria-label='Ajouter 🙏']"); pg.evaluate("document.querySelector('#msgTxt').setSelectionRange(0, 0)")   # certains navigateurs oublient le curseur
        pg.click("[aria-label='Ajouter 😀']")
        verifier(pg.input_value("#msgTxt") == "a🙏😀b", "18. émojis mal placés : " + pg.input_value("#msgTxt"))
        pg.click("#msgEmo"); pg.keyboard.type("c"); verifier(pg.input_value("#msgTxt") == "a🙏😀cb", "18. le curseur n'est pas gardé en revenant au clavier : " + pg.input_value("#msgTxt")); pg.fill("#msgTxt", "a🙏😀b")
        pg.click("#msgJoindre"); verifier(pg.is_visible(".msg-envois") and not pg.is_visible(".msg-emos"), "18. le trombone ne remplace pas les émojis")
        verifier("Photo ou document" in pg.inner_text(".msg-envois") and "Sondage" in pg.inner_text(".msg-envois"), "18. envois sans leur nom")
        with pg.expect_file_chooser() as fc: pg.click("button[aria-label='Photo ou document']")
        verifier(bool(fc.value) and not pg.is_visible(".msg-envois"), "18. le choix d'un fichier ne ferme pas le panneau")
        pg.click("#msgEmo"); pg.click("#msgTxt"); verifier(not pg.is_visible(".msg-emos"), "18. toucher le champ ne ferme pas les émojis")
        n = pg.evaluate("__envoyes.length"); pg.click("[aria-label='Envoyer']"); pg.wait_for_timeout(400)
        verifier(pg.evaluate("n => __envoyes.slice(n).map(m => m.texte)", n) == ["a🙏😀b"], "18. message avec émojis mal envoyé")
        pg.fill("#msgTxt", ""); pg.set_viewport_size(avant)
    essai("18", barre)
    # v1129 : nouvelle présentation : photo et compte en haut, Annonces à part, loupe, réglage des notifications dans ⋮
    def allure(pg):
        if pg.query_selector(".msg-wrap.ouvert"): pg.click(".msg-head .msg-retour"); pg.wait_for_timeout(200)
        pg.set_viewport_size({"width": 320, "height": 600})
        pg.evaluate("window.__nl = { 's-etu': 4 }; window.__DONNEES.salons.push({ id: 's-ann', cle: 'annonces', nom: 'Annonces', kind: 'salon', cree_le: '2026-12-01T08:00:02Z' }); MESSAGERIE.ouvrir()"); pg.wait_for_timeout(500)
        verifier("4 nouveaux messages" in pg.inner_text(".msg-devise"), "16. nombre de nouveaux messages faux en haut : " + pg.inner_text(".msg-devise"))
        verifier(pg.evaluate("document.querySelector('#msgList .msg-it').classList.contains('ann')"), "16. les Annonces ne sont pas en premier, dans leur carte")
        verifier(pg.evaluate("document.querySelector('#msgList').scrollWidth") <= 320, "16. la liste déborde sur un petit téléphone")
        verifier(not pg.is_visible("#msgList .msg-cherche"), "16. champ de recherche affiché sans la loupe"); pg.click("#msgLoupe"); pg.keyboard.type("Etud"); pg.wait_for_timeout(150)
        verifier(pg.evaluate("[...document.querySelectorAll('#msgList .msg-it b')].map(x=>x.textContent)")[:1] == ["Étudiants"], "16. la loupe ne filtre pas les discussions")
        pg.click("#msgLoupe"); pg.wait_for_timeout(150); verifier(pg.locator("#msgList .msg-it").count() >= 3, "16. fermer la loupe ne rend pas toute la liste")
        c = "[...document.querySelectorAll('#msgList .msg-av')].map(x=>x.style.background).join()"; a = pg.evaluate(c); pg.evaluate("MESSAGERIE.ouvrir()"); pg.wait_for_timeout(400); verifier(pg.evaluate(c) == a, "16. les couleurs changent d'une fois à l'autre")
        pg.click("#msgMenu summary"); verifier(bool(pg.query_selector("#msgMenu .notif-zone")), "16. réglage des notifications absent de ⋮")
    essai("16", allure)
    # v1131 : animation du haut selon la saison (dates vérifiées), 20 secondes, au choix dans ⋮
    def decor(pg):
        pg.route("**/api.open-meteo.com/**", lambda r: r.abort())
        if pg.query_selector(".msg-wrap.ouvert"): pg.click(".msg-head .msg-retour"); pg.wait_for_timeout(200)
        for jour, attendu in {"2026-11-28": "petales", "2026-11-29": "neige", "2026-12-25": "neige", "2027-01-10": "neige", "2027-01-11": "", "2027-02-09": "", "2027-02-10": "careme", "2027-03-27": "careme", "2027-03-30": "", "2027-04-01": "", "2027-07-15": "", "2027-10-01": "petales", "2027-11-27": "petales", "2027-11-28": "neige", "2028-01-09": "neige", "2028-01-10": "", "2028-03-01": "careme", "2029-01-08": "neige", "2029-01-09": ""}.items():
            r = pg.evaluate("j => MESSAGERIE.saison(Date.parse(j + 'T09:00:00Z'))", jour); verifier(r == attendu, f"17. saison du {jour} : « {r} » au lieu de « {attendu} »")
        pg.evaluate("window.__vrai = Date.now; const de = Date.parse('2026-12-28T09:00:00Z') - Date.now(); Date.now = () => __vrai() + de; MESSAGERIE.ouvrir()"); pg.wait_for_timeout(400)
        verifier(pg.locator("#msgList>.msg-ciel.neige i").count() == 34 and pg.locator(".msg-haut>.msg-ciel.neige i").count() == 34, "17. pas de neige au temps de Noël")
        verifier(pg.evaluate("getComputedStyle(document.querySelector('#msgList>.msg-ciel')).zIndex") == "-1" and pg.evaluate("getComputedStyle(document.querySelector('.msg-haut>.msg-ciel')).zIndex") == "0", "17. v1139 : la neige passe devant les textes")
        pg.wait_for_timeout(1300); verifier(pg.evaluate("(() => { const n = document.querySelector('.msg-ciel.neige>div').getBoundingClientRect(), L = document.querySelector('#msgList').getBoundingClientRect(); return Math.abs(n.height - L.height) < 3 && Math.abs(n.top - L.top) < 3; })()"), "17. la neige ne couvre pas toute la liste")
        verifier(pg.evaluate("(() => { const L = document.querySelector('#msgList'), a = L.scrollHeight; document.querySelectorAll('.msg-ciel').forEach(x => x.style.display = 'none'); const b = L.scrollHeight; document.querySelectorAll('.msg-ciel').forEach(x => x.style.display = ''); return a === b; })()"), "17. la neige allonge la liste")
        verifier(pg.evaluate("getComputedStyle(document.querySelector('.msg-ciel')).pointerEvents") == "none", "17. la neige empêche de toucher les boutons")
        choisir = lambda k: (pg.click("#msgMenu summary"), pg.click("#msgCiel"), pg.wait_for_timeout(200), pg.click(f"[data-ciel='{k}']"), pg.wait_for_timeout(500))
        choisir("0"); verifier(pg.locator(".msg-ciel").count() == 0 and not pg.query_selector(".msg-wrap.ouvert"), "17. « Aucune » n'enlève pas l'animation")
        pg.evaluate("MESSAGERIE.ouvrir()"); pg.wait_for_timeout(300); verifier(pg.locator(".msg-ciel").count() == 0, "17. le choix n'est pas retenu")
        choisir("petales"); verifier(pg.locator(".msg-ciel.petales i").count() == 16, "17. pétales choisis, non affichés")
        pg.evaluate("window.__noel = Date.now; const c = Date.parse('2027-02-20T09:00:00Z') - Date.now(); Date.now = () => __noel() + c; MESSAGERIE.ouvrir()"); pg.wait_for_timeout(300)
        verifier(pg.locator(".msg-ciel.petales").count() == 1, "17. un choix fait à la main doit rester pendant le Carême")
        choisir("saison"); verifier(pg.locator(".msg-ciel").count() == 0, "17. « Automatique » : rien pendant le Carême")
        choisir("pluie"); verifier(pg.locator(".msg-ciel.pluie i").count() == 24, "17. pluie choisie, non affichée")
        # v1132 : la vraie pluie (service imité, aucun appel dehors)
        etat = {"mm": 1.2, "n": 0, "url": ""}
        def repondre(r):
            etat["n"] += 1; etat["url"] = r.request.url
            r.abort() if etat["mm"] is None else r.fulfill(status=200, content_type="application/json", headers={"Access-Control-Allow-Origin": "*"}, body='{"current":{"precipitation":%s}}' % etat["mm"])
        pg.unroute("**/api.open-meteo.com/**"); pg.route("**/api.open-meteo.com/**", repondre)
        def ouvrir(jour, mm, garde=False):
            etat["mm"] = mm; etat["n"] = etat["n"] if garde else 0
            pg.evaluate("([j, g]) => { window.__noel = window.__noel || Date.now; if (!g) localStorage.removeItem('gstf-msg-meteo'); localStorage.removeItem('gstf-msg-ciel'); const c = Date.parse(j) - __vrai(); Date.now = () => __vrai() + c; MESSAGERIE.ouvrir(); }", [jour, garde]); pg.wait_for_timeout(700)
        nb = lambda k: pg.locator(".msg-ciel." + k).count()
        ouvrir("2027-07-01T09:00:00Z", 1.2); verifier(nb("pluie") == 1 and pg.locator(".msg-ciel").count() == 1, "17. il pleut au Séminaire, pas dans Serasera")
        verifier("latitude=-18.92&longitude=47.54" in etat["url"], "17. la position demandée n'est pas celle du Séminaire")
        ouvrir("2027-07-01T09:20:00Z", 0, True); verifier(etat["n"] == 1 and nb("pluie") == 1, "17. météo redemandée avant une demi-heure")
        ouvrir("2027-07-01T09:45:00Z", 0, True); verifier(etat["n"] == 2 and pg.locator(".msg-ciel").count() == 0, "17. la pluie finie reste affichée")
        ouvrir("2027-12-20T09:00:00Z", 0); verifier(nb("neige") == 2, "17. pas de pluie à Noël : la neige doit rester")
        ouvrir("2027-12-22T09:00:00Z", 2); verifier(nb("pluie") == 1 and nb("neige") == 0, "17. la vraie pluie doit remplacer la neige")
        ouvrir("2028-03-01T09:00:00Z", 2); verifier(etat["n"] == 0 and pg.locator(".msg-ciel").count() == 0, "17. rien pendant le Carême, même s'il pleut")
        ouvrir("2028-07-01T09:00:00Z", None); verifier(pg.locator(".msg-ciel").count() == 0 and pg.locator(".msg-haut").count() == 1, "17. la météo ne répond pas : Serasera doit rester comme d'habitude")
        ouvrir("2028-08-01T09:00:00Z", 0); pg.click("#msgMenu summary"); pg.click("#msgCiel"); pg.wait_for_timeout(300); verifier("pas de pluie" in pg.inner_text("#msgMeteo") and "Open-Meteo" in pg.inner_text("#msgMeteo"), "17. météo ou source non affichée dans le choix")
        pg.click("[data-ciel='pluie']"); pg.wait_for_timeout(400)
        pg.evaluate("const v = Date.now; Date.now = () => v() + 30000; MESSAGERIE.ouvrir()"); pg.wait_for_timeout(300); verifier(pg.locator(".msg-ciel").count() == 0, "17. l'animation ne s'arrête pas après 20 secondes")
        pg.emulate_media(reduced_motion="reduce"); pg.evaluate("const w = Date.now; Date.now = () => w() + 7e5; MESSAGERIE.ouvrir()"); pg.wait_for_timeout(300); verifier(pg.locator(".msg-ciel").count() == 0, "17. animation malgré « réduire les animations »")
        pg.emulate_media(reduced_motion="no-preference")
    essai("17", decor)
    # v1125 : liste des appels
    def appels(pg):
        pg.click(".msg-head .msg-retour"); pg.wait_for_timeout(200)
        pg.evaluate("""() => { const D = __DONNEES, a = (id, u, t, h, s) => D.messages.push({ id, salon_id: s || "s-pr", user_id: u, texte: t, supprime: false, cree_le: "2026-12-2" + h + ":00.000Z", cle: "a" + id });
          D.salons.push({ id: "s-pr", nom: "Privé", kind: "prive", cree_le: "2026-12-01T09:00:00Z" }); D.membres = [{ salon_id: "s-pr", user_id: "moi" }, { salon_id: "s-pr", user_id: "u-prof" }];
          a(801, "moi", "🎥 Appel vidéo · 1 min 07 s · 1,4 Mo", "0T10:00"); a(802, "u-prof", "📞 Appel vocal · sans réponse", "1T10:00"); a(803, "u-prof", "📞 Appel vocal · sans réponse", "1T10:05"); a(804, "u-prof", "Appel vers midi ?", "1T10:06"); a(805, "u-prof", "📞 Appel vocal · 5 s", "1T10:07", "s-gen"); D.messages.sort((x, y) => x.cree_le < y.cree_le ? 1 : -1); }""")
        pg.evaluate("MESSAGERIE.ouvrir()"); pg.wait_for_timeout(500); pg.click(".msg-filtres button:has-text('Appels')"); pg.wait_for_timeout(400)
        t = pg.eval_on_selector_all(".msg-appelit", "l => l.map(x => x.innerText.replace(/\\s+/g, ' '))")
        verifier(len(t) == 2 and "(2)" in t[0] and "Manqué" in t[0] and "↗" in t[1] and "1 min 07 s" in t[1], f"13. liste des appels : {t}")
        if CAPTURES: pg.screenshot(path=CAPTURES + "/12-appels.png")
        pg.click(".msg-appelit .ouvre >> nth=0"); pg.wait_for_timeout(400); verifier("Professeur" in pg.inner_text(".msg-head"), "13. toucher un appel n'ouvre pas la discussion")
    essai("13", appels)
    # v1121 : appel vers quelqu'un qui n'est pas en ligne : le dire, et proposer un message
    def absent(pg):
        pg.click(".msg-head .msg-retour"); pg.wait_for_timeout(200)
        pg.evaluate("""() => { const D = __DONNEES; D.salons.push({ id: "s-pr", nom: "Privé", kind: "prive", cree_le: "2026-12-01T09:00:00Z" }); D.membres = [{ salon_id: "s-pr", user_id: "moi" }, { salon_id: "s-pr", user_id: "u-prof" }];
          sb.removeChannel = () => {}; sb.channel = n => { const c = { on: () => c, subscribe: f => { f && setTimeout(() => f("SUBSCRIBED"), 10); return c; }, send: () => {} }; return c; };
          sb.functions = { invoke: async () => ({ data: { ok: true, envoyes: 0 } }) }; }""")
        pg.evaluate("MESSAGERIE.ouvrir()"); pg.wait_for_timeout(500); pg.click(".msg-it:has-text('Père Professeur')"); pg.wait_for_timeout(400); pg.click("#msgAppelVoix"); pg.wait_for_timeout(3000)
        verifier("Ça sonne" not in pg.inner_text("#msgAppel"), "8. « Ça sonne » alors que personne n'est là"); pg.wait_for_timeout(6500)
        verifier("ne semble pas en ligne" in pg.inner_text("#msgAppel"), "8. l'appelant n'apprend pas que l'autre n'est pas en ligne")
        if CAPTURES: pg.screenshot(path=CAPTURES + "/6-absent.png")
        pg.click("#msgAppelAbs button:has-text('Écrire')"); pg.wait_for_timeout(700)
        verifier(pg.locator("#msgAppel").count() == 0 and pg.evaluate("document.activeElement.id") == "msgTxt", "8. « Écrire » ne ramène pas à la discussion")
    essai("8", absent)
    verifier(not erreurs, f"erreurs JavaScript : {erreurs}"); b.close()
shutil.rmtree(d, ignore_errors=True)
if fautes: print("ÉCHEC essai_messagerie_fiable :"); [print("  -", x) for x in fautes]; sys.exit(1)
print("essai_messagerie_fiable : tout est en ordre (vu, coupure, anciens messages, recherche, vocal, présentation et confort, SQL 360)")
