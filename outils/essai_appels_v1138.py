#!/usr/bin/env python3
"""GSTF · v1138 : appels de Serasera, situations qui laissaient l'appelant sans réponse (deux vrais navigateurs, WebRTC réel, fausse base).

  - personne déjà en appel : « Déjà en communication » ; son appel n'est pas coupé, elle voit qui appelle ;
  - micro refusé au décroché : l'appelant est prévenu, l'écran d'appel ne revient pas chez l'appelé ;
  - deux personnes s'appellent en même temps : un seul appel, la communication s'établit (voix, vidéo) ;
  - écran gardé allumé pendant l'appel, rendu ensuite ; en voix, écran noir protégé contre la joue ;
  - notification « Appel de… » fermée (décroché, refusé, terminé) ; les autres appareils se taisent ;
  - décroché dans l'application 2.0.7 : pas de second toucher, seulement avec l'identifiant de CE téléphone ;
  - appels suspendus : le serveur le dit, l'appel s'arrête.
Usage : python3 outils/essai_appels_v1138.py [dossier du dépôt]
"""
import os, sys, subprocess, tempfile
R = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
src = open(os.path.join(R, "outils", "essai_appels.py"), encoding="utf-8").read()
exec(compile(src[:src.index("with sync_playwright() as p:")], "essai_appels.py", "exec"))   # même fausse base, mêmes pages

ETAT = "((document.getElementById('msgAppelEtat')||{}).textContent||'')"   # les parenthèses comptent : sans elles, « ETAT === … » était vrai dès qu'un texte s'affichait
TOASTS = "(window.__toasts||[]).join(' // ')"
def attendre(pg, js, titre, ms=9000):
    try: pg.wait_for_function(js, timeout=ms); return True
    except Exception: fautes.append(titre + " (écran : « " + pg.evaluate(ETAT) + " »)"); return False
PREP = """()=>{window.__notifs=[];window.__verrous=0;window.__ouverts=0;
 const reg={getNotifications:async f=>window.__notifs.filter(n=>!f||!f.tag||n.tag===f.tag)};
 Object.defineProperty(navigator.serviceWorker,'getRegistration',{value:async()=>reg,configurable:true});
 Object.defineProperty(navigator,'wakeLock',{value:{request:async()=>{window.__verrous++;window.__ouverts++;const v={released:false,release:async()=>{if(!v.released){v.released=true;window.__ouverts--}}};return v}},configurable:true});
 window.__poser=s=>{const n={tag:'appel-'+s,close(){window.__notifs=window.__notifs.filter(x=>x!==n)}};window.__notifs.push(n)}}"""

with sync_playwright() as p:
    b = p.chromium.launch(args=["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"])
    def paire(n=2, tactile=False):
        ctx = b.new_context(permissions=["camera", "microphone"], has_touch=tactile)
        l = [ctx.new_page() for _ in range(n)]
        for i, pg in enumerate(l):
            pg.on("pageerror", lambda e: fautes.append("erreur de page : " + str(e)))
            pg.goto(url(ETU, "etudiant") if i == 0 else url(PROF, "enseignant")); pg.evaluate(PREP)
        for pg in l: pg.evaluate("MESSAGERIE.ouvrir()")
        l[0].wait_for_timeout(500)
        return [ctx] + l
    disc = lambda pg, nom: (pg.click(f".msg-it:has-text('{nom}') >> nth=0"), pg.wait_for_timeout(300))
    sonne = lambda pg: pg.wait_for_selector("#msgAppel button[aria-label='Décrocher']", timeout=9000)

    # 1. déjà en appel
    ctx, A, B = paire()
    B.evaluate("Object.assign(window.__APPEL,{id:'autre-appel',role:'appele',debut:Date.now()})")
    disc(A, "Père Professeur"); A.click("#msgAppelVoix")
    attendre(A, ETAT + "==='Déjà en communication'", "occupé : l’appelant n’est pas prévenu", 5000)
    verifier(B.evaluate("window.__APPEL.id") == "autre-appel" and B.locator("#msgAppel").count() == 0, "occupé : l’appel en cours est touché")
    verifier(B.evaluate(TOASTS).count("vous appelle") == 1, "occupé : la personne ne voit pas (une fois) qui appelle " + str(B.evaluate("[window.__toasts,window.__APPEL.occupes]")))
    attendre(A, "!document.getElementById('msgAppel')", "occupé : l’appelant n’est pas libéré", 5000)
    verifier(any("sans réponse" in x["texte"] for x in A.evaluate("window.__envoyes")), "occupé : pas de trace d’appel manqué")
    ctx.close()

    # 1 bis. v1151 : l'offre n'attend pas le micro ; la voix passe quand même dans les deux sens, relais demandé une seule fois
    LENT = "ms=>{const o=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);navigator.mediaDevices.getUserMedia=async c=>{await new Promise(r=>setTimeout(r,ms));return o(c)}}"
    VOIX = """async()=>{const n=async()=>{let r=0,e=0;(await window.__APPEL.pc.getStats()).forEach(x=>{if(x.type==='inbound-rtp'&&x.kind==='audio'){r=x.packetsReceived;e=x.totalAudioEnergy||0}});return [r,e]};const a=await n();await new Promise(r=>setTimeout(r,2500));const b=await n();return b[0]>a[0]+20&&b[1]>a[1]}"""
    ctx, A, B = paire(); A.evaluate(LENT, 2500); disc(A, "Père Professeur"); A.click("#msgAppelVoix"); sonne(B)
    B.click("#msgAppel button[aria-label='Décrocher']")
    attendre(B, "window.__APPEL.debut", "v1151 : l’appel attend le micro de l’appelant", 2300)
    A.wait_for_function("window.__APPEL.flux", timeout=6000)
    verifier(B.evaluate(VOIX), "v1151 : la voix de l’appelant n’arrive pas"); verifier(A.evaluate(VOIX), "v1151 : la voix de l’appelé n’arrive pas")
    for g in (A, B): verifier(sum(1 for x in g.evaluate("window.__invocations") if (x or {}).get("action") == "appel_relais") == 1, "v1151 : relais demandé plusieurs fois")
    ctx.close()

    # 2. micro refusé
    ctx, A, B = paire(); disc(A, "Père Professeur"); A.click("#msgAppelVoix"); sonne(B)
    B.evaluate("()=>{navigator.mediaDevices.getUserMedia=async()=>{throw new DOMException('x','NotAllowedError')}}"); B.click("#msgAppel button[aria-label='Décrocher']")
    attendre(A, ETAT + "==='Appel impossible'", "micro refusé : l’appelant n’est pas prévenu", 3000)
    B.wait_for_timeout(6500)
    verifier(B.locator("#msgAppel").count() == 0 and A.locator("#msgAppel").count() == 0, "micro refusé : un écran d’appel reste ou revient")
    verifier("Micro ou caméra refusés" in B.evaluate(TOASTS) and not B.evaluate("window.__APPEL.id"), "micro refusé : l’appelé n’est pas prévenu, ou reste en appel")
    B.evaluate("()=>{delete navigator.mediaDevices.getUserMedia}"); A.click("#msgAppelVoix")
    try: sonne(B)
    except Exception: fautes.append("micro refusé : le rappel suivant ne sonne pas")
    ctx.close()

    # 3. appels croisés, voix puis vidéo, puis un de chaque ; deux ordres de départ
    for a, z, v in (("msgAppelVoix", "msgAppelVoix", False), ("msgAppelVideo", "msgAppelVideo", True), ("msgAppelVideo", "msgAppelVoix", False), ("msgAppelVoix", "msgAppelVideo", False)):
        ctx, A, B = paire(); disc(A, "Père Professeur"); disc(B, "Un ETUDIANT")
        A.evaluate(f"document.getElementById('{a}').click()"); B.evaluate(f"document.getElementById('{z}').click()")
        ok = attendre(A, "window.__APPEL.debut>0", f"appels croisés {a}/{z} : pas de communication (A)", 15000) and attendre(B, "window.__APPEL.debut>0", f"appels croisés {a}/{z} : pas de communication (B)", 6000)
        if ok:
            verifier(A.evaluate("window.__APPEL.id") == B.evaluate("window.__APPEL.id") and {A.evaluate("window.__APPEL.role"), B.evaluate("window.__APPEL.role")} == {"appelant", "appele"}, "appels croisés : deux appels différents")
            verifier(A.evaluate("window.__APPEL.loin.getAudioTracks().length") == 1 and B.evaluate("window.__APPEL.loin.getAudioTracks().length") == 1, "appels croisés : pas de son d’un côté")
            if v: verifier(A.evaluate("window.__APPEL.loin.getVideoTracks().length") == 1 and B.evaluate("window.__APPEL.loin.getVideoTracks().length") == 1, "appels croisés : pas d’image d’un côté")
            verifier(not A.evaluate("!!window.__APPEL.tonA") and not B.evaluate("!!window.__APPEL.tonA"), "appels croisés : la tonalité continue")
            A.wait_for_timeout(2500)   # les anciens canaux se ferment : l’appel tient
            A.click("#msgAppel button[aria-label='Raccrocher']", force=True); attendre(B, "!window.__APPEL.id", "appels croisés : raccrocher n’arrête pas l’autre", 4000)
            n = len([x for x in A.evaluate("window.__envoyes") + B.evaluate("window.__envoyes") if "Appel v" in x["texte"]])
            verifier(n == 1, f"appels croisés : {n} traces au lieu d’une")
        ctx.close()

    # 4 et 5. écran, notifications, autres appareils
    ctx, A, B, C = paire(3, True)
    for pg in (A, B): pg.evaluate("__poser('s-prive')")
    disc(A, "Père Professeur"); A.click("#msgAppelVoix"); sonne(B); sonne(C); B.click("#msgAppel button[aria-label='Décrocher']")
    attendre(A, "window.__APPEL.debut>0", "appel : pas de communication", 12000); attendre(B, "window.__APPEL.debut>0", "appel : pas de communication (appelé)", 6000)
    verifier(C.locator("#msgAppel").count() == 0 and "manqué" not in C.evaluate(TOASTS), "décroché ailleurs : l’autre appareil sonne encore ou dit « manqué »")
    verifier(B.evaluate("__notifs.length") == 0, "décroché : la notification reste")
    A.wait_for_timeout(300); verifier(A.evaluate("__ouverts") == 1 and B.evaluate("__ouverts") == 1, "l’écran n’est pas gardé allumé")
    attendre(B, "!!document.getElementById('msgVoile')", "voix : l’écran noir n’arrive pas", 13000)
    if B.locator("#msgVoile").count():
        B.tap("#msgVoile"); B.wait_for_timeout(900); verifier(B.locator("#msgVoile").count() == 1, "un seul toucher retire l’écran noir")
        B.tap("#msgVoile"); B.tap("#msgVoile"); verifier(B.locator("#msgVoile").count() == 0 and B.evaluate("window.__APPEL.debut") > 0, "deux touchers ne ramènent pas les boutons")
    B.tap("#msgAppel button[aria-label='Raccrocher']"); attendre(A, "!window.__APPEL.id", "raccrocher : l’autre reste en appel", 4000); A.wait_for_timeout(300)
    verifier(A.evaluate("__ouverts") == 0 and B.evaluate("__ouverts") == 0, "l’écran reste bloqué allumé après l’appel")
    verifier(A.evaluate("__notifs.length") == 0, "terminé : la notification reste")
    A.wait_for_timeout(1500); B.evaluate("__poser('s-prive')"); A.click("#msgAppelVoix"); sonne(B); sonne(C); B.click("#msgAppel button[aria-label='Refuser']")
    attendre(A, ETAT + "==='Appel refusé'", "refus : l’appelant n’est pas prévenu", 3000)
    attendre(C, "!document.getElementById('msgAppel')", "refusé ailleurs : l’autre appareil sonne encore", 3000); B.wait_for_timeout(4000)
    verifier(B.locator("#msgAppel").count() == 0 and B.evaluate("__notifs.length") == 0 and "manqué" not in C.evaluate(TOASTS), "refus : écran revenu, notification restée ou « manqué »")
    ctx.close()

    # 6. décroché dans l’application : le vrai morceau d’app.js
    app = open(os.path.join(R, "app.js"), encoding="utf-8").read(); i = app.index("{const lireJeton="); morceau = app[i:app.index("lireJeton)}", i) + 11]
    for connu, attendu in (("tel-de-B", True), ("autre-telephone", False), (None, False)):
        ctx, A, B = paire()
        B.evaluate("t=>{localStorage.clear();if(t)localStorage.setItem('gstf_fcm',t)}", connu); B.add_script_tag(content=morceau)
        disc(A, "Père Professeur"); A.click("#msgAppelVoix"); sonne(B)
        B.evaluate("i=>{location.hash='#fcm=tel-de-B&app=2.0.7&decrocher='+i+'&messagerie=s-prive'}", A.evaluate("window.__APPEL.id"))
        if attendu: attendre(A, "window.__APPEL.debut>0", "2.0.7 : l’appel n’est pas décroché tout seul", 12000)
        else: A.wait_for_timeout(2500); verifier(not A.evaluate("window.__APPEL.accepte"), "un lien reçu décroche à la place de la personne")
        verifier(B.evaluate("location.hash") == "#messagerie=s-prive", "2.0.7 : l’adresse garde l’identifiant du téléphone")
        ctx.close()
    # v1139 : liens piégés. Identifiant gardé avant, adresse, réponse à la question, identifiant attendu ensuite, décroché ?
    REF = "Object.defineProperty(document,'referrer',{value:'android-app://ovh.gstf_faliarivo.app/',configurable:true});"
    for titre, avant, adresse, oui, appli, attendu, dec in (
        ("lien direct, personne dit non", "moi", "#fcm=PIRATE", False, False, "moi", False),
        ("lien direct qui veut décrocher", "moi", "#fcm=PIRATE&decrocher=appel-12345678", False, False, "moi", False),
        ("lien par une ancienne application : le vrai identifiant est à la fin", "moi", "#fcm=PIRATE&decrocher=appel-12345678&fcm=moi", False, True, "moi", False),
        ("lien « décrocher » par l’application 2.0.6", "moi", "#messagerie=s&decrocher=appel-12345678&fcm=moi", False, True, "moi", False),
        ("lien qui imite la 2.0.7 par une ancienne application", "moi", "#fcm=moi2&app=2.0.7&decrocher=appel-12345678&fcm=moi", False, True, "moi", False),
        ("application 2.0.4, premier identifiant", None, "#messagerie&fcm=neuf", False, True, "neuf", False),
        ("application ouverte sans origine connue, personne dit oui", None, "#fcm=neuf&app=2.0.7", True, False, "neuf", False),
        ("application 2.0.7 décroche", "moi", "#fcm=moi&app=2.0.7&decrocher=appel-12345678&messagerie=s", False, True, "moi", True)):
        ctx = b.new_context(user_agent="Mozilla/5.0 (Linux; Android 10; K) Chrome/159"); pg = ctx.new_page(); pg.goto(url(ETU, "etudiant"))
        pg.evaluate("([a,h,o,r])=>{localStorage.clear();sessionStorage.clear();if(a)localStorage.setItem('gstf_fcm',a);window.__q=0;window.confirm=()=>{window.__q++;return o};if(r)eval(r);history.replaceState(null,'',h)}", [avant, adresse, oui, REF if appli else ""])
        pg.add_script_tag(content=morceau); v = pg.evaluate("[localStorage.getItem('gstf_fcm'),!!window.GSTF_DECROCHER,location.hash,window.__q]")
        verifier(v[0] == attendu and v[1] == dec and "fcm" not in v[2] and "decrocher" not in v[2], f"v1139, {titre} : {v}"); ctx.close()
    ctx = b.new_context(); pg = ctx.new_page(); pg.goto(url(ETU, "etudiant")); pg.evaluate("()=>{window.confirm=()=>true;history.replaceState(null,'','#fcm=PIRATE')}"); pg.add_script_tag(content=morceau)
    verifier(pg.evaluate("localStorage.getItem('gstf_fcm')") is None, "v1139 : un ordinateur accepte un identifiant de téléphone"); ctx.close()

    # page ouverte APRÈS le toucher, l’appel arrive ensuite
    ctx, A, B = paire(); disc(A, "Père Professeur"); B.evaluate("window.GSTF_DECROCHER=null"); A.evaluate("crypto.randomUUID=()=>'00000000-aaaa-4aaa-8aaa-000000000001'")
    B.evaluate("window.GSTF_DECROCHER={id:'00000000-aaaa-4aaa-8aaa-000000000001',t:Date.now()}"); A.click("#msgAppelVoix")
    attendre(A, "window.__APPEL.debut>0", "2.0.6, page fermée : l’appel n’est pas décroché", 12000); ctx.close()

    # 7. appels suspendus, dit par le serveur
    ctx, A, B = paire(); disc(A, "Père Professeur")
    A.evaluate("()=>{const f=sb.functions.invoke;sb.functions.invoke=async(n,o)=>o.body.action==='appel_sonner'?{data:{ok:false,coupe:true,erreur:'Vérification en cours'}}:f(n,o)}"); A.click("#msgAppelVoix")
    attendre(A, "!window.__APPEL.id&&" + TOASTS + ".includes('Vérification en cours')", "appels suspendus : l’appelant n’est pas arrêté", 4000); ctx.close()
    b.close()

# 8. notifications du téléphone (sw.js)
JS = r"""import fs from 'fs';import vm from 'vm';let N=[],h;const self={addEventListener:(k,f)=>{if(k==='push')h=f},location:{origin:'https://x'},navigator:{},registration:{getNotifications:async()=>[...N],showNotification:async(t,o)=>{N=N.filter(n=>n.tag!==o.tag);N.push({title:t,...o,close(){N=N.filter(n=>n!==this)}})}}};
const c={self,caches:{open:async()=>({match:async()=>null})},Intl,Date,URL,Response,console};vm.createContext(c);vm.runInContext(fs.readFileSync(process.argv[2],'utf8'),c);
const p=async m=>{let x;h({data:{json:()=>m},waitUntil:y=>x=y});await x};const r=[];
for(const f of['refusé','sans réponse','3:12']){N=[];await p({title:'📞 Appel de X',tag:'appel-1'});await p({title:'Y',body:'a',tag:'appel-2'});await p({title:'X',body:'📞 Appel vocal · '+f,tag:'msg-1'});r.push(N.map(n=>n.tag).join())}
N=[];await p({title:'📞 Appel de X',tag:'appel-1'});await p({title:'X',body:'Appelle-moi',tag:'msg-1'});r.push(N.map(n=>n.tag).join());console.log(r.join(' '))"""
with tempfile.NamedTemporaryFile("w", suffix=".mjs", delete=False, encoding="utf-8") as f: f.write(JS)
r = subprocess.run(["node", f.name, os.path.join(R, "sw.js")], capture_output=True, text=True); os.unlink(f.name)
verifier(r.stdout.strip() == "appel-2,msg-1 appel-2,manque-1 appel-2,msg-1 appel-1,msg-1", "notifications : " + r.stdout + r.stderr[-300:])

if fautes:
    print("essai_appels_v1138 : ÉCHEC"); [print("  ❌", x) for x in dict.fromkeys(fautes)]; sys.exit(1)
print("essai_appels_v1138 : tout est en ordre (occupé, micro refusé, appels croisés, écran allumé, notifications, autres appareils, application 2.0.6, appels suspendus)")
