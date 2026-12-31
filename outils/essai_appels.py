#!/usr/bin/env python3
"""GSTF · v1069 : essai des appels de la messagerie, avec deux vrais navigateurs qui se parlent (WebRTC réel).

Deux pages (un étudiant, un professeur) ouvrent la messagerie. La base Supabase est remplacée par un faux client ;
ses canaux privés « appel:… » et « appels:… » sont imités par des BroadcastChannel entre les deux pages. Caméra et micro
sont simulés par Chromium. On vérifie :
  - appel vidéo : la sonnerie arrive chez l'appelé, il décroche, la connexion WebRTC s'établit des deux côtés,
    l'image de l'autre arrive ; couper le micro coupe la piste ; raccrocher ferme les deux côtés ;
  - la notification de sonnerie est demandée à « inviter » (appel_sonner) ;
  - une trace « 🎥 Appel vidéo · … » est laissée dans la discussion par l'appelant ;
  - appel vocal refusé : l'appelant voit « Appel refusé », la trace dit « refusé » ;
  - pas de bouton d'appel dans un salon (Général).
Usage : python3 outils/essai_appels.py [dossier du dépôt]
"""
import os, sys, json, tempfile, shutil, threading, http.server, socketserver, functools, urllib.parse
from playwright.sync_api import sync_playwright

R = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
ETU, PROF = "u-etu1", "u-prof"
SALONS = [{"id": "s-gen", "cle": "general", "nom": "Général", "kind": "salon", "ecriture_admin": False, "cree_le": "2026-12-01T08:00:00Z"},
          {"id": "s-prive", "cle": None, "nom": "Privé", "kind": "prive", "ecriture_admin": False, "cree_le": "2026-12-02T08:00:00Z"}]
MEMBRES = [{"salon_id": "s-prive", "user_id": ETU}, {"salon_id": "s-prive", "user_id": PROF}]
ANNUAIRE = [{"user_id": ETU, "nom": "Un ETUDIANT", "role": "etudiant", "type": "etudiant", "annee": "1"},
            {"user_id": PROF, "nom": "Père Professeur", "role": "enseignant", "type": "enseignant", "annee": None}]

FAUX = r"""
const D = window.__DONNEES; window.__appels = []; window.__envoyes = []; window.__invocations = [];
function Q(t) { this.t = t; this.f = {}; this.op = "select"; this.ligne = null; this.opts = {}; }
["select","order","limit","single"].forEach(k => Q.prototype[k] = function () { return this; });
Q.prototype.eq = function (k, v) { this.f[k] = v; return this; }; Q.prototype.in = function (k, v) { this.f[k] = v; return this; };
Q.prototype.insert = function (l) { this.op = "insert"; this.ligne = l; return this; };
Q.prototype.upsert = function (l, o) { this.op = "upsert"; this.ligne = l; this.opts = o || {}; return this; };
Q.prototype.update = function (l) { this.op = "update"; this.ligne = l; return this; };
Q.prototype.delete = function () { this.op = "delete"; return this; };
Q.prototype.then = function (ok, ko) { return Promise.resolve().then(() => this.run()).then(ok, ko); };
Q.prototype.run = function () {
  if (this.t === "msg_messages" && (this.op === "upsert" || this.op === "insert")) {
    const m = Object.assign({ id: 100 + window.__envoyes.length, user_id: D.moi, fichier: null, supprime: false, cree_le: new Date().toISOString() }, this.ligne);
    window.__envoyes.push(m); return { data: [m], error: null };
  }
  if (this.t === "appels_mesures" && this.op === "insert") { (window.__mesures = window.__mesures || []).push(this.ligne); return { data: null, error: null }; }   // v1104
  if (this.t === "interrupteurs") return { data: window.__INTER || [], error: null };   // v1083
  if (this.t === "msg_salons") return { data: D.salons, error: null };
  if (this.t === "msg_membres") return { data: D.membres, error: null };
  return { data: [], error: null };
};
const canaux = [];
window.sb = {
  auth: { getSession: async () => ({ data: { session: { user: { id: D.moi, email: D.moi + "@essai.mg" } } } }) },
  from: t => new Q(t),
  rpc: async function (n) { if (n === "msg_annuaire") return { data: D.annuaire, error: null }; if (n === "msg_non_lus") return { data: [], error: null }; return { data: null, error: null }; },
  functions: { invoke: async (n, o) => { window.__invocations.push(o && o.body); return { data: o && o.body && o.body.action === "appel_relais" ? { iceServers: [] } : { ok: true }, error: null }; } },
  storage: { from: () => ({ createSignedUrls: async () => ({ data: [], error: null }) }) },
  channel: (nom, opts) => {
    const h = {}; let bc = null;
    const c = {
      nom, prive: !!(opts && opts.config && opts.config.private),
      on: (type, filtre, f) => { if (type === "broadcast") (h[filtre.event] = h[filtre.event] || []).push(f); return c; },
      subscribe: cb => { if (/^(appel|ici:)/.test(nom)) { bc = new BroadcastChannel(nom); bc.onmessage = ev => (h[ev.data.event] || []).forEach(f => f({ payload: ev.data.payload })); }
        canaux.push(c); setTimeout(() => cb && cb("SUBSCRIBED"), 20); return c; },
      send: m => { window.__appels.push([nom, m.event]); const perdre = window.__PERDRE || {}; if (perdre[m.event] > 0) { perdre[m.event]--; return Promise.resolve("ok"); } bc && bc.postMessage({ event: m.event, payload: m.payload }); return Promise.resolve("ok"); },
      _fermer: () => { try { bc && bc.close(); } catch {} }
    };
    return c;
  },
  removeChannel: c => { c && c._fermer && c._fermer(); }
};
window.toast = (...a) => (window.__toasts = window.__toasts || []).push(a.join(" | "));
window.errText = e => String((e && e.message) || e);
"""

d = tempfile.mkdtemp()
shutil.copy(os.path.join(R, "m-messagerie.js"), d)
open(os.path.join(d, "faux.js"), "w", encoding="utf-8").write(FAUX)
open(os.path.join(d, "p.html"), "w", encoding="utf-8").write(
    '<!doctype html><meta charset=utf-8><style>:root{--line:#ccc;--muted:#666;--ink:#111;--accent:#13295c;--accent-soft:#eef}</style>'
    '<body><div id="msgApp"></div><script>window.__DONNEES=JSON.parse(decodeURIComponent(location.search.slice(3)));'
    'window.state={profil:{type:window.__DONNEES.type,nom:"x",role:null}};</script><script src="faux.js"></script><script src="m-messagerie.js"></script>')

class Calme(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.TCPServer(("127.0.0.1", 0), functools.partial(Calme, directory=d)); port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()

fautes = []
def verifier(c, t):
    if not c: fautes.append(t)

def url(moi, typ):
    dn = {"moi": moi, "type": typ, "salons": SALONS, "membres": MEMBRES, "annuaire": ANNUAIRE}
    return f"http://127.0.0.1:{port}/p.html?d=" + urllib.parse.quote(json.dumps(dn))

with sync_playwright() as p:
    b = p.chromium.launch(args=["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"])
    ctx = b.new_context(permissions=["camera", "microphone"])
    A, B = ctx.new_page(), ctx.new_page()
    erreurs = []
    for pg in (A, B): pg.on("pageerror", lambda e: erreurs.append(str(e)))
    A.goto(url(ETU, "etudiant")); B.goto(url(PROF, "enseignant"))
    A.evaluate("MESSAGERIE.ouvrir()"); B.evaluate("MESSAGERIE.veiller()")   # v1071 : l’appelé n’a pas ouvert l’onglet Serasera
    A.wait_for_timeout(400)

    # pas d'appel dans un salon
    A.click(".msg-it:has-text('Général')"); A.wait_for_timeout(200)
    verifier(A.locator("#msgAppelVoix").count() == 0, "salon Général : bouton d’appel affiché")

    # v1105 : sonnerie au choix
    A.evaluate("document.getElementById('msgMenu').open=true"); A.click("#msgSon"); A.wait_for_timeout(200)
    verifier(A.locator("[data-son]").count() == 7 and A.get_attribute("[data-son=classique]", "aria-pressed") == "true", "v1105 : panneau des sonneries incomplet")
    for k in ("telephone", "cloches", "douce", "montante", "vibreur"): A.click(f"[data-son={k}]")
    verifier(A.evaluate("localStorage.getItem('gstf-sonnerie')") == "vibreur" and A.locator("[data-son][aria-pressed=true]").count() == 1, "v1105 : choix de la sonnerie non gardé")
    # musique du téléphone : fichier illisible refusé, vrai son gardé et joué
    import io, math, struct, wave
    w = io.BytesIO(); o = wave.open(w, "wb"); o.setnchannels(1); o.setsampwidth(2); o.setframerate(8000)
    o.writeframes(b"".join(struct.pack("<h", int(6000 * math.sin(k / 3))) for k in range(16000))); o.close()
    A.set_input_files("#msgSonFichier", {"name": "faux.mp3", "mimeType": "audio/mpeg", "buffer": b"pas un son"}); A.wait_for_timeout(600)
    verifier(A.evaluate("localStorage.getItem('gstf-sonnerie')") == "vibreur", "musique illisible acceptée comme sonnerie")
    A.set_input_files("#msgSonFichier", {"name": "Ma chanson.wav", "mimeType": "audio/wav", "buffer": w.getvalue()}); A.wait_for_timeout(800)
    verifier(A.evaluate("localStorage.getItem('gstf-sonnerie')") == "musique" and A.get_attribute("[data-son=musique]", "aria-pressed") == "true" and "Ma chanson" in A.inner_text("#msgSonNom"), "musique choisie non gardée")
    verifier(A.evaluate("!!(window.__APPEL.mus && !window.__APPEL.mus.paused)"), "musique choisie : pas d’écoute")
    A.click("[data-son=douce]"); verifier(A.evaluate("!window.__APPEL.mus"), "la musique continue après un autre choix")
    A.evaluate("localStorage.setItem('gstf-sonnerie','cloches')")   # même navigateur : vaut aussi pour B, l’appelé
    A.set_viewport_size({"width": 390, "height": 800}); A.wait_for_timeout(200)
    if os.environ.get("CAPTURE_SON"): A.screenshot(path=os.environ["CAPTURE_SON"])
    A.click(".msg-retour"); A.wait_for_timeout(200); A.set_viewport_size({"width": 1280, "height": 720}); A.wait_for_timeout(200)

    # 1. appel vidéo
    A.click(".msg-it:has-text('Père Professeur') >> nth=0"); A.wait_for_timeout(300)
    verifier(A.locator("#msgAppelVideo").count() == 1, "discussion privée : bouton 🎥 absent")
    A.click("#msgAppelVideo")
    A.wait_for_timeout(300)
    A.wait_for_timeout(400)
    verifier(A.evaluate("!!(window.__APPEL.tonA && !window.__APPEL.tonA.paused && !window.__APPEL.tonA.muted)"), "v1089 : la tonalité d’attente ne joue pas chez l’appelant")
    try: B.wait_for_selector("#msgAppel button[aria-label='Décrocher en vidéo']", timeout=8000)
    except Exception: fautes.append("la sonnerie n’arrive pas chez l’appelé")
    try: A.wait_for_function("document.getElementById('msgAppelEtat').textContent.includes('Ça sonne')", timeout=6000)
    except Exception: fautes.append("v1121 : l’appelant ne sait pas que ça sonne chez l’autre")
    verifier(B.evaluate("window.__APPEL.sonJoue") == "cloches", "v1105 : la sonnerie choisie ne sonne pas chez l’appelé")
    verifier(any(x and x.get("action") == "appel_sonner" and x.get("salon") == "s-prive" for x in A.evaluate("window.__invocations")), "notification de sonnerie non demandée")
    if not fautes:
        # v1111 : le premier « accepte », la première offre et la première réponse se perdent (3G) : l’appel doit aboutir quand même
        A.evaluate("window.__PERDRE={offre:1}"); B.evaluate("window.__PERDRE={accepte:1,reponse:1}")
        B.click("#msgAppel button[aria-label='Décrocher en vidéo']")
        ok = False
        for _ in range(60):
            A.wait_for_timeout(500)
            ea = A.evaluate("window.__APPEL.pc && window.__APPEL.pc.connectionState"); eb = B.evaluate("window.__APPEL.pc && window.__APPEL.pc.connectionState")
            if ea == "connected" and eb == "connected": ok = True; break
        verifier(ok, f"connexion WebRTC non établie (appelant : {ea}, appelé : {eb})")
        A.wait_for_timeout(1000)
        verifier(A.evaluate("!!(window.__APPEL.loin && window.__APPEL.loin.getVideoTracks().length)"), "l’image de l’appelé n’arrive pas")
        verifier(B.evaluate("!!(window.__APPEL.loin && window.__APPEL.loin.getAudioTracks().length)"), "le son de l’appelant n’arrive pas")
        verifier("En communication" in A.text_content("#msgAppel"), "l’écran d’appel n’indique pas « En communication »")
        # v1094 : vidéo : plein écran sans écritures dès que l’image arrive ; un toucher les montre ; puis elles repartent
        A.wait_for_timeout(1500)
        cl = A.evaluate("document.getElementById('msgAppel').className")
        A.wait_for_timeout(4200)
        cl2 = A.evaluate("document.getElementById('msgAppel').className")
        A.click("#msgVidLoin", force=True); A.wait_for_timeout(200)
        cl3 = A.evaluate("document.getElementById('msgAppel').className")
        verifier("plein" in cl and "calme" in cl2 and "calme" not in cl3 and not A.locator("#msgAppel .qui").is_visible(), f"v1094 : plein écran vidéo ({cl} / {cl2} / {cl3})")
        verifier(A.evaluate("!window.__APPEL.tonA"), "v1083 : la tonalité d’attente continue après le décroché")
        verifier(A.evaluate("!!window.__APPEL.qualite"), "v1071 : la mesure du réseau ne tourne pas pendant l’appel vidéo")
        A.evaluate("window.__APPEL_RESEAU.regler(1)"); A.wait_for_timeout(300)
        p1 = A.evaluate("(()=>{const s=window.__APPEL.pc.getSenders().find(x=>x.track&&x.track.kind==='video');const e=s.getParameters().encodings[0];return [e.maxBitrate,e.scaleResolutionDownBy,e.active]})()")
        verifier(p1[0] == 250000 and p1[1] == 2 and p1[2] is not False and "Réseau faible" in A.text_content("#msgAppel"), f"v1071 : réseau faible, image non réduite ({p1})")
        A.evaluate("window.__APPEL_RESEAU.regler(3)"); A.wait_for_timeout(300)
        p2 = A.evaluate("(()=>{const s=window.__APPEL.pc.getSenders().find(x=>x.track&&x.track.kind==='video');return s.getParameters().encodings[0].active})()")
        verifier(p2 is False and "vidéo en pause" in A.text_content("#msgAppel") and A.evaluate("window.__APPEL.pc.connectionState") == "connected", f"v1071 : réseau très faible, vidéo non coupée ou appel perdu ({p2})")
        A.evaluate("window.__APPEL_RESEAU.regler(0)"); A.wait_for_timeout(300)
        p0 = A.evaluate("(()=>{const s=window.__APPEL.pc.getSenders().find(x=>x.track&&x.track.kind==='video');const e=s.getParameters().encodings[0];return [e.active, e.maxBitrate||0]})()")
        verifier(p0[0] is not False and p0[1] == 1500000, f"v1071 : la vidéo ne revient pas ({p0})")
        # v1080 : appels économes
        verifier("usedtx=1" in A.evaluate("window.__APPEL.pc.localDescription.sdp") and "maxaveragebitrate=24000;maxplaybackrate=24000" in B.evaluate("window.__APPEL.pc.localDescription.sdp"), "v1152 : voix claire absente (Opus 24 kbit/s, silences)")
        verifier((A.evaluate("window.__APPEL_RESEAU.mesurer().then(()=>window.__APPEL.octets||0)") or 0) > 0, "v1080 : la consommation de l’appel n’est pas mesurée")
        A.evaluate("window.__APPEL_RESEAU.eco(true)"); A.wait_for_timeout(800)
        cap = lambda P: P.evaluate("(()=>{const s=window.__APPEL.pc.getSenders().find(x=>x.track&&x.track.kind==='video');const e=s.getParameters().encodings[0];return [e.maxBitrate||0,e.maxFramerate||0,e.active]})()")
        ca, cb = cap(A), cap(B)
        verifier(ca[0] == 120000 and ca[1] == 15 and ca[2] is not False and "Économie de données" in A.text_content("#msgAppel"), f"v1080 : économie, petite image non appliquée chez celui qui paie ({ca})")
        verifier(cb[0] == 120000 and cb[1] == 15, f"v1080 : l’autre téléphone n’a pas réduit l’image qu’il envoie à celui qui paie ({cb})")
        # v1110 : écran large = image entière ; téléphone debout = plein écran ; caméra debout : on réduit selon le petit côté
        ajust = lambda: A.evaluate("getComputedStyle(document.getElementById('msgVidLoin')).objectFit")
        grand = A.viewport_size; large = ajust(); A.set_viewport_size({"width": 390, "height": 800}); debout = ajust(); A.set_viewport_size(grand)
        verifier(large == "contain" and debout == "cover", f"v1110 : image mal ajustée à l’écran (large {large}, debout {debout})")
        ech = A.evaluate("""(async()=>{const s=window.__APPEL.pc.getSenders().find(x=>x.track&&x.track.kind==='video'),t=s.track,v=t.getSettings;
          const e=async(w,h)=>{t.getSettings=()=>({width:w,height:h});await window.__APPEL_RESEAU.regler(0,true);return s.getParameters().encodings[0].scaleResolutionDownBy};
          const r=[await e(240,320),await e(320,240),await e(480,640)];t.getSettings=v;await window.__APPEL_RESEAU.regler(0,true);return r})()""")
        verifier([round(x, 2) for x in ech] == [1, 1, 1.33], f"v1110 : réduction de l’image fausse pour un téléphone debout ({ech})")
        # v1109 : image nette, seulement avec l'accord des deux ; refus, accord, arrêt
        net = lambda P: P.evaluate("(()=>{const s=window.__APPEL.pc.getSenders().find(x=>x.track&&x.track.kind==='video');const e=s.getParameters().encodings[0];return [e.maxBitrate||0,e.maxFramerate||0]})()")
        A.evaluate("document.getElementById('msgAppelNet').click()"); B.wait_for_timeout(600)
        verifier(net(A)[0] == 120000 and "propose l’image nette" in B.text_content("#msgAppelPause"), f"v1109 : image nette sans accord, ou demande absente ({net(A)})")
        B.evaluate("[...document.querySelectorAll('#msgAppelPause button')].find(b=>b.textContent==='Non merci').click()"); A.wait_for_timeout(600)
        verifier(net(A)[0] == 120000 and not A.evaluate("window.__APPEL.moiNet"), "v1109 : le refus ne marche pas")
        A.evaluate("document.getElementById('msgAppelNet').click()"); B.wait_for_timeout(600)
        B.evaluate("[...document.querySelectorAll('#msgAppelPause button')].find(b=>b.textContent==='Accepter').click()"); A.wait_for_timeout(1500)
        verifier(net(A) == [300000, 20] and net(B) == [300000, 20], f"v1109 : image nette non appliquée aux deux ({net(A)}, {net(B)})")
        if os.environ.get("CAPTURE"): A.set_viewport_size({"width": 360, "height": 740}); A.wait_for_timeout(9000); A.evaluate("document.getElementById('msgAppel').classList.remove('calme')"); A.wait_for_timeout(500); A.screenshot(path=os.environ["CAPTURE"]); A.set_viewport_size({"width": 1280, "height": 720}); print("reçu par B :", B.evaluate("[document.getElementById('msgVidLoin').videoWidth,document.getElementById('msgVidLoin').videoHeight]"), "palier", A.evaluate("window.__APPEL.niveau"))
        taille = A.viewport_size; A.set_viewport_size({"width": 320, "height": 640}); A.wait_for_timeout(200)
        verifier(A.evaluate("[...document.querySelectorAll('#msgAppel .bts button')].every(b=>{const r=b.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth})"), "v1109 : un bouton de l’appel sort de l’écran (320 px)")
        A.set_viewport_size(taille)
        # v1110 : montée à 480 lignes si le réseau est bon, retour à 360 s'il faiblit, jamais par le relais (statistiques simulées)
        faux = """async ([debit, perte, fois, relais]) => { const pc = window.__APPEL.pc, v = pc.getStats, d = Date.now; let k = 0; const saut = (window.__saut = (window.__saut || 0) + 60000); Date.now = () => d() + saut;
          pc.getStats = async () => new Map([["p", {type:"candidate-pair", nominated:true, state:"succeeded", availableOutgoingBitrate:debit, localCandidateId:"l"}], ["l", {candidateType: relais ? "relay" : "host"}], ["r", {type:"remote-inbound-rtp", kind:"video", fractionLost:perte}]]);
          for (; k < fois; k++) await window.__APPEL_RESEAU.mesurer(); await new Promise(o => setTimeout(o, 150)); pc.getStats = v; Date.now = d; }"""
        A.evaluate("window.__APPEL.bons = 0")
        A.evaluate(faux, [600000, 0, 3, False]); verifier(net(A) == [700000, 24], f"v1110 : bon réseau, pas de montée à 480 lignes ({net(A)})")
        A.evaluate(faux, [600000, 0.08, 1, False]); verifier(net(A) == [300000, 20], f"v1110 : réseau qui faiblit, pas de retour à 360 lignes ({net(A)})")
        A.evaluate(faux, [600000, 0, 9, False]); verifier(net(A) == [700000, 24], f"v1110 : pas de nouvelle montée ({net(A)})")
        A.evaluate(faux, [600000, 0, 12, True]); verifier(net(A) == [300000, 20], f"v1110 : le relais ne doit pas porter la grande image ({net(A)})")
        A.evaluate("window.__APPEL.parRelais = false")
        B.evaluate("document.getElementById('msgAppelNet').click()"); A.wait_for_timeout(900)
        verifier(net(A)[0] == 120000 and net(B)[0] == 120000, "v1109 : l’arrêt ne revient pas à la petite image")
        A.evaluate("window.__APPEL_RESEAU.regler(1)"); A.wait_for_timeout(300)
        verifier(cap(A)[0] == 60000 and cap(A)[1] == 10, f"v1080 : réseau faible en économie, image pas assez réduite ({cap(A)})")
        A.evaluate("window.__APPEL_RESEAU.eco(false)"); A.evaluate("window.__APPEL_RESEAU.regler(0)"); A.wait_for_timeout(800)
        verifier(cap(A)[0] == 1500000 and cap(B)[0] == 1500000, f"v1080 : la vidéo normale ne revient pas en Wi-Fi ({cap(A)}, {cap(B)})")
        B.evaluate("window.__APPEL.id && document.dispatchEvent(new Event('visibilitychange'))")
        # v1104 : reconnexion après changement de réseau (nouvelle négociation, « ICE restart ») sans couper l’appel
        u1 = A.evaluate("(window.__APPEL.pc.localDescription.sdp.match(/a=ice-ufrag:(\\S+)/)||[])[1]")
        A.evaluate("window.__APPEL_RESEAU.relancer(window.__APPEL.pc, true)"); A.wait_for_timeout(3000)
        u2 = A.evaluate("(window.__APPEL.pc.localDescription.sdp.match(/a=ice-ufrag:(\\S+)/)||[])[1]")
        verifier(u1 and u2 and u1 != u2 and A.evaluate("window.__APPEL.pc.connectionState") == "connected" and B.evaluate("window.__APPEL.pc.connectionState") == "connected", f"v1104 : reconnexion (ICE restart) ratée ({u1} → {u2})")
        A.click("#msgVidLoin"); A.wait_for_timeout(300)   # un toucher sur l’image montre de nouveau les boutons
        A.click("#msgAppel button[aria-label='Micro']")
        verifier(A.evaluate("window.__APPEL.flux.getAudioTracks()[0].enabled") is False, "couper le micro ne coupe pas la piste")
        A.click("#msgAppel button[aria-label='Raccrocher']"); A.wait_for_timeout(1800)
        verifier(B.evaluate("window.__APPEL.id") is None and B.locator("#msgAppel").count() == 0, "raccrocher ne ferme pas l’appel chez l’autre")
        verifier(A.locator("#msgAppel").count() == 0, "l’écran d’appel reste ouvert chez l’appelant")
        tr = A.evaluate("window.__envoyes.map(m => m.texte)")
        verifier(any(t.startswith("🎥 Appel vidéo · ") and " min " in t for t in tr), f"trace de l’appel absente ({tr})")
        ms = A.evaluate("window.__mesures||[]")
        verifier(ms and ms[-1].get("video") is True and ms[-1].get("duree_s", 0) >= 5 and ms[-1].get("envoye_o", 0) > 0 and ms[-1].get("recu_o", 0) > 0 and "relais" in ms[-1], f"v1104 : mesure de fin d’appel absente ou incomplète ({ms})")

    # 2. appel vocal refusé
    A.wait_for_timeout(500)
    A.click("#msgAppelVoix")
    try:
        B.wait_for_selector("#msgAppel button[aria-label='Refuser']", timeout=8000)
        verifier(B.locator("#msgAppel button[aria-label='Décrocher en vidéo']").count() == 0, "appel vocal : bouton vidéo proposé")
        B.click("#msgAppel button[aria-label='Refuser']"); A.wait_for_timeout(2500)
        tr = A.evaluate("window.__envoyes.map(m => m.texte)")
        verifier(any(t == "📞 Appel vocal · refusé" for t in tr), f"appel refusé : trace {tr}")
        verifier(A.evaluate("!window.__APPEL.tonA"), "v1083 : la tonalité d’attente continue après le refus")
        verifier(A.locator("#msgAppel").count() == 0 and B.locator("#msgAppel").count() == 0, "appel refusé : écrans restés ouverts")
    except Exception as e:
        fautes.append("appel vocal : sonnerie absente (" + str(e)[:80] + ")")
    # v1089 : appel vocal décroché : pas de micro pendant la sonnerie, micro ouvert au décroché, son dans les deux sens
    A.evaluate("localStorage.setItem('gstf-sonnerie','musique')")   # cet appel sonne avec la musique choisie plus haut
    A.wait_for_timeout(800); A.click("#msgAppelVoix"); A.wait_for_timeout(600)
    verifier(A.evaluate("!window.__APPEL.flux"), "v1089 : appel vocal, micro ouvert pendant la sonnerie")
    try:
        B.wait_for_selector("#msgAppel button[aria-label='Décrocher']", timeout=8000); B.wait_for_timeout(500)
        # page jamais touchée : si le navigateur bloque le son, « Téléphone » prend le relais (jamais un appel muet sans raison)
        joue = B.evaluate("window.__APPEL.sonJoue === 'musique' ? !!(window.__APPEL.mus && !window.__APPEL.mus.paused) : window.__APPEL.sonJoue === 'telephone'")
        print("appel avec musique :", B.evaluate("window.__APPEL.sonJoue")); verifier(joue, "la musique choisie ne sonne pas chez l’appelé")
        B.click("#msgAppel button[aria-label='Décrocher']"); B.wait_for_timeout(200)
        verifier(B.evaluate("!window.__APPEL.mus"), "la musique continue après le décroché")
        okv = False
        for _ in range(30):
            A.wait_for_timeout(500)
            if A.evaluate("window.__APPEL.pc && window.__APPEL.pc.connectionState") == "connected" and B.evaluate("window.__APPEL.pc && window.__APPEL.pc.connectionState") == "connected": okv = True; break
        A.wait_for_timeout(1500)
        verifier(okv and A.evaluate("!!(window.__APPEL.flux && window.__APPEL.flux.getAudioTracks().length)") and B.evaluate("!!(window.__APPEL.loin && window.__APPEL.loin.getAudioTracks().length)") and A.evaluate("!!(window.__APPEL.loin && window.__APPEL.loin.getAudioTracks().length)"), "v1089 : appel vocal décroché sans son dans les deux sens")
        # v1152 : données mobiles : paquets de 40 ms et 24 kbit/s au plus (mesure de laboratoire, voix simulée continue)
        m1 = A.evaluate("window.__APPEL.pc.getStats().then(s=>{let p=0,b=0;s.forEach(r=>{if(r.type==='outbound-rtp'&&r.kind==='audio'){p=r.packetsSent;b=r.bytesSent}});return [p,b,Date.now()]})")
        A.wait_for_timeout(4000)
        m2 = A.evaluate("window.__APPEL.pc.getStats().then(s=>{let p=0,b=0;s.forEach(r=>{if(r.type==='outbound-rtp'&&r.kind==='audio'){p=r.packetsSent;b=r.bytesSent}});return [p,b,Date.now()]})")
        dt = (m2[2] - m1[2]) / 1000; pps = (m2[0] - m1[0]) / dt; kbps = (m2[1] - m1[1]) * 8 / dt / 1000
        print(f"  (laboratoire) voix envoyée : {pps:.1f} paquets/s, {kbps:.1f} kbit/s de voix (sans en-têtes)")
        verifier("a=ptime:40" in (A.evaluate("window.__APPEL.pc.remoteDescription.sdp") or "") and pps < 28 and kbps < 27, f"v1152 : voix hors limites ({pps:.1f} paquets/s, {kbps:.1f} kbit/s)")
        # v1152 : réseau faible : la voix s'allège, puis redevient claire
        DEB = "()=>window.__APPEL.pc.getSenders().find(x=>x.track&&x.track.kind==='audio').getParameters().encodings[0].maxBitrate"
        verifier(A.evaluate(DEB) == 24000, "v1152 : débit de départ")
        A.evaluate("()=>{const v=window.__APPEL_RESEAU.voixSelonReseau;v(.2);v(.2)}"); A.wait_for_timeout(300); verifier(A.evaluate(DEB) == 16000, "v1152 : la voix ne s’allège pas")
        A.evaluate("()=>{for(let i=0;i<6;i++)window.__APPEL_RESEAU.voixSelonReseau(0)}"); A.wait_for_timeout(300); verifier(A.evaluate(DEB) == 24000, "v1152 : la voix ne redevient pas claire")
        A.click("#msgAppel button[aria-label='Raccrocher']"); A.wait_for_timeout(1800)
    except Exception as e:
        fautes.append("v1089 : appel vocal décroché impossible (" + str(e)[:80] + ")")
    # v1083 : 🚦 interrupteur d’urgence : appels suspendus, rien ne sonne, un message le dit
    A.wait_for_timeout(500); A.evaluate("window.__INTER=[{coupe:true,motif:'Appels suspendus (essai)'}]; window.__APPEL_INTER()"); A.evaluate("window.__toasts=[]")
    A.click("#msgAppelVoix"); A.wait_for_timeout(1500)
    verifier(A.locator("#msgAppel").count() == 0 and B.locator("#msgAppel").count() == 0 and any("Appels suspendus" in t for t in A.evaluate("window.__toasts||[]")), "v1083 : appels suspendus, mais l’appel part quand même")
    A.evaluate("window.__INTER=[]; window.__APPEL_INTER()")
    # v1111 : une demande de relais sans résultat n’est pas gardée 6 heures ; rien ne répond : l’appel s’arrête seul
    verifier(A.evaluate("!!(window.__APPEL.relais && window.__APPEL.relais.vide)"), "v1111 : relais vide non signalé")
    # v1086 : au plus 5 appels par heure dans une même discussion
    A.evaluate("localStorage.setItem('gstf-appels-s-prive', JSON.stringify([1,2,3,4,5].map(i=>Date.now()-i*60000))); window.__toasts=[]")
    A.click("#msgAppelVoix"); A.wait_for_timeout(1200)
    verifier(A.locator("#msgAppel").count() == 0 and any("Trop d’appels" in t for t in A.evaluate("window.__toasts||[]")), "v1086 : 6e appel de l’heure non arrêté")
    A.evaluate("localStorage.removeItem('gstf-appels-s-prive')")
    # v1093 : bulle 💬 : présente, cachée dans Serasera, visible ailleurs
    A.evaluate("window.MESSAGERIE && document.getElementById('msgBulle') || null")
    b1 = A.evaluate("(()=>{const b=document.getElementById('msgBulle');return b?b.hidden:null})()")
    A.evaluate("document.getElementById('msgApp').style.display='none'"); A.wait_for_timeout(1800)
    b2 = A.evaluate("(()=>{const b=document.getElementById('msgBulle');return b?b.hidden:null})()")
    A.evaluate("document.getElementById('msgApp').style.display=''"); A.wait_for_timeout(1600)
    verifier(b1 is True and b2 is False, f"v1093 : bulle 💬 mal cachée ou absente (dans Serasera : {b1}, ailleurs : {b2})")
    # v1088 : les traces d’appel qui se suivent sont regroupées sur une ligne
    verifier(A.locator("#msgFlux .msg-appels").count() >= 1, "v1088 : appels qui se suivent non regroupés")
    # v1079 : sur téléphone, la discussion ouverte prend tout l’écran et la zone d’écriture reste visible
    A.set_viewport_size({"width": 360, "height": 740}); A.wait_for_timeout(300)
    # v1088 : même avec 80 messages, la zone d’écriture reste fixée en bas de l’écran
    A.evaluate("(()=>{const F=document.getElementById('msgFlux');for(let i=0;i<80;i++){const d=document.createElement('div');d.className='msg-b';d.textContent='Message '+i;F.append(d);}})()"); A.wait_for_timeout(300)
    bx = A.locator("#msgTxt").bounding_box()
    pos = A.evaluate("getComputedStyle(document.getElementById('msgWrap')).position")
    verifier(pos == "fixed" and bx and bx["y"] + bx["height"] <= 740 and A.evaluate("(()=>{const r=document.getElementById('msgTxt').getBoundingClientRect();const e=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return e&&e.id==='msgTxt'})()"), f"v1079 : téléphone, zone d’écriture cachée ou hors de l’écran ({pos}, {bx})")
    # v1081 : 🔧 Vérifier ce téléphone
    B.set_viewport_size({"width": 360, "height": 740}); B.evaluate("localStorage.setItem('gstf_fcm','jeton-essai-1234567890abcdef');sessionStorage.setItem('gstf_fcm_vu','jeton-essai-1234567890abcdef')")
    # v1082 : profil d’enseignant SANS email (comme dans la base) : le compte est reconnu par la connexion
    try:
        B.evaluate("MESSAGERIE.ouvrir()"); B.wait_for_timeout(400); B.evaluate("document.getElementById('msgMenu').open=true"); B.click("#msgDiag"); B.wait_for_function("window.__GSTF_DIAG && window.__GSTF_DIAG.length >= 8", timeout=15000)
        dg = B.evaluate("window.__GSTF_DIAG")
        verifier(any("Téléphone inscrit pour la vraie sonnerie" in x and x.startswith("✅") for x in dg) and any("Compte connecté" in x and x.startswith("✅") for x in dg) and any("Réseau" in x for x in dg) and any("Micro" in x for x in dg), f"v1081 : diagnostic incomplet ({dg})")
        verifier(any(x.get("action") == "etat" for x in B.evaluate("window.__invocations") if x), "v1081 : le diagnostic n’interroge pas « inviter »")
        B.evaluate("()=>{sessionStorage.removeItem('gstf_fcm_vu');window.__GSTF_DIAG=null}"); B.evaluate("MESSAGERIE.ouvrir()"); B.wait_for_timeout(400); B.evaluate("document.getElementById('msgMenu').open=true"); B.click("#msgDiag"); B.wait_for_function("window.__GSTF_DIAG && window.__GSTF_DIAG.length >= 8", timeout=20000)
        dg = B.evaluate("window.__GSTF_DIAG"); verifier(any("Application GSTF non vérifiée" in x for x in dg) and not any(x.startswith("✅") and "sonnerie" in x for x in dg), f"v1139 : ligne verte venue d’une ancienne installation {dg}")
        verifier("📋 Copier le rapport" in B.inner_text("#msgDiagF") or "📋 Copier le rapport" in B.inner_text("#msgChat"), "v1081 : bouton « Copier le rapport » absent")
    except Exception as e:
        fautes.append("v1081 : diagnostic impossible (" + str(e)[:120] + ")")
    # v1090 : le bouton Retour du téléphone revient d’abord à la liste des discussions
    if not A.evaluate("document.getElementById('msgWrap').classList.contains('ouvert')"):
        A.click(".msg-it:has-text('Père Professeur') >> nth=0"); A.wait_for_timeout(300)
    ouvert1 = A.evaluate("document.getElementById('msgWrap').classList.contains('ouvert') && !!(history.state && history.state.msgOuvert)")
    A.evaluate("history.back()"); A.wait_for_timeout(400)
    verifier(ouvert1 and not A.evaluate("document.getElementById('msgWrap').classList.contains('ouvert')") and A.locator("#msgList").is_visible(), f"v1090 : Retour ne revient pas à la liste ({ouvert1})")
    verifier(not erreurs, f"erreurs JavaScript : {erreurs}")
    b.close()
srv.shutdown()
if fautes:
    print("ÉCHEC essai_appels :"); [print("  -", x) for x in fautes]; sys.exit(1)
print("essai_appels : tout est en ordre (sonnerie, notification, WebRTC vidéo dans les deux sens, micro, raccrocher, trace, refus, réseau faible, appel reçu sans ouvrir Serasera, économie de données : voix légère, petite image alignée sur celui qui paie, consommation mesurée ; téléphone : discussion plein écran, zone d’écriture visible ; 🔧 vérifier ce téléphone ; tonalité d’attente ; 🚦 interrupteur d’urgence ; 5 appels par heure au plus ; appels regroupés, zone d’écriture fixe avec 80 messages ; appel vocal décroché, micro ouvert au décroché ; Retour par étapes ; voix 16 kbit/s en paquets de 60 ms ; bulle 💬 ; vidéo plein écran)")
