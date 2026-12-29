#!/usr/bin/env python3
"""GSTF · essai : appel VOCAL décroché dans l'application Android 2.1 (canal secret « pont »), avec un vrai appel WebRTC.

A est le site de l'appelant (m-messagerie.js, faux client Supabase d'essai_appels.py). T imite l'application : elle répond comme
AppelVocal.java (accepte par « inviter », puis offre, réponse et candidats dans le pont). On vérifie :
  - la sonnerie dit natif=1 en voix, 0 en vidéo ; - l'appel s'établit, la voix arrive des deux côtés ;
  - l'offre et les candidats ne passent que par le pont ; - raccrocher ferme l'autre côté, dans les deux sens ;
  - un nom de pont inattendu est ignoré : l'appel continue comme avant, par le canal de la discussion.
Usage : python3 outils/essai_appels_appli21.py [dossier du dépôt]
"""
import os, sys, re, json, tempfile, shutil, threading, http.server, socketserver, functools, urllib.parse
from playwright.sync_api import sync_playwright
R = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
src = open(os.path.join(R, "outils/essai_appels.py"), encoding="utf-8").read()
FAUX = re.search(r'FAUX = r"""(.*?)"""', src, re.S).group(1)
assert "/^(appel|ici:)/" in FAUX; FAUX = FAUX.replace("/^(appel|ici:)/", "/^(app|ici:)/")
ETU, PROF, SALON = "u-etu1", "u-prof", "s-prive"
DON = {"moi": ETU, "type": "etudiant", "salons": [{"id": SALON, "cle": None, "nom": "Privé", "kind": "prive", "ecriture_admin": False, "cree_le": "2026-12-02T08:00:00Z"}],
       "membres": [{"salon_id": SALON, "user_id": ETU}, {"salon_id": SALON, "user_id": PROF}],
       "annuaire": [{"user_id": ETU, "nom": "Un ETUDIANT", "role": "etudiant", "type": "etudiant", "annee": "1"}, {"user_id": PROF, "nom": "Père Professeur", "role": "enseignant", "type": "enseignant", "annee": None}]}
APPLI = """
window.vu = []; window.decrocher = async (id, pont) => {
  const c = new BroadcastChannel(pont), dire = (event, p) => c.postMessage({ event, payload: Object.assign({ id }, p) }); window.dire = dire; let file = [];
  const flux = await navigator.mediaDevices.getUserMedia({ audio: true }); let pc = null, faite = "";
  c.onmessage = async ({ data: { event, payload: p } }) => { vu.push(event); if (p.id !== id) return;
    if (event === "raccroche") { window.fini = true; pc && pc.close(); }
    if (event === "ice") { pc && pc.remoteDescription ? pc.addIceCandidate(p.c) : file.push(p.c); }
    if (event === "offre" && p.sdp.sdp !== faite) { faite = p.sdp.sdp; window.offre = faite;
      if (!pc) { pc = window.pc = new RTCPeerConnection(); pc.addTrack(flux.getTracks()[0], flux); pc.onicecandidate = e => e.candidate && dire("ice", { c: { candidate: e.candidate.candidate, sdpMid: e.candidate.sdpMid, sdpMLineIndex: e.candidate.sdpMLineIndex } }); }
      await pc.setRemoteDescription(p.sdp); file.forEach(x => pc.addIceCandidate(x)); file = [];
      await pc.setLocalDescription(await pc.createAnswer()); dire("reponse", { sdp: { type: "answer", sdp: pc.localDescription.sdp } }); } };
  const d = new BroadcastChannel("appel:""" + SALON + """"); d.postMessage({ event: "accepte", payload: { id, de: "u-prof", video: false, pont } });
};
window.recus = async () => { let n = 0; (await pc.getStats()).forEach(r => { if (r.type === "inbound-rtp" && r.kind === "audio") n = r.packetsReceived; }); return n; };
"""
d = tempfile.mkdtemp(); shutil.copy(os.path.join(R, "m-messagerie.js"), d)
open(d + "/faux.js", "w", encoding="utf-8").write(FAUX)
open(d + "/t.html", "w", encoding="utf-8").write("<!doctype html><meta charset=utf-8><script>" + APPLI + "</script>")
open(d + "/p.html", "w", encoding="utf-8").write('<!doctype html><meta charset=utf-8><body><div id="msgApp"></div><script>window.__DONNEES=JSON.parse(decodeURIComponent(location.search.slice(3)));window.state={profil:{type:"etudiant",nom:"x",role:null}};</script><script src="faux.js"></script><script src="m-messagerie.js"></script>')
class Calme(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.TCPServer(("127.0.0.1", 0), functools.partial(Calme, directory=d)); U = f"http://127.0.0.1:{srv.server_address[1]}/"
threading.Thread(target=srv.serve_forever, daemon=True).start()
ko = []
def dire(c, t):
    print(("✅ " if c else "❌ ") + t); c or ko.append(t)
PONT = "app-" + "Zz9_-" * 8 + "abc"
with sync_playwright() as p:
    b = p.chromium.launch(args=["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"])
    ctx = b.new_context(permissions=["camera", "microphone"]); A, T = ctx.new_page(), ctx.new_page(); err = []
    for g in (A, T): g.on("pageerror", lambda e: err.append(str(e)))
    A.goto(U + "p.html?d=" + urllib.parse.quote(json.dumps(DON))); T.goto(U + "t.html")
    A.on("dialog", lambda x: x.accept()); A.evaluate("MESSAGERIE.ouvrir()"); A.wait_for_timeout(400)
    A.click(".msg-it:has-text('Père Professeur') >> nth=0"); A.wait_for_timeout(300)
    def appeler(b_="#msgAppelVoix"):
        A.evaluate("localStorage.removeItem('gstf-appels-s-prive'); window.__appels.length = 0; window.__invocations.length = 0"); A.click(b_); A.wait_for_timeout(700)
        return A.evaluate("window.__APPEL.id"), next(x for x in A.evaluate("window.__invocations") if x and x.get("action") == "appel_sonner")
    def relie():
        try: A.wait_for_function("window.__APPEL.debut > 0", timeout=12000); return True
        except Exception: return False
    i, s = appeler(); dire(s.get("natif") == 1, "voix : la sonnerie dit que le site sait faire (natif=1)")
    T.evaluate("([i,p]) => decrocher(i,p)", [i, PONT]); dire(relie(), "l'appel s'établit avec l'application")
    A.wait_for_timeout(2500); dire(T.evaluate("recus()") > 5, "la voix arrive à l'application")
    dire(A.evaluate("(async()=>{let n=0;(await window.__APPEL.pc.getStats()).forEach(r=>{if(r.type==='inbound-rtp'&&r.kind==='audio')n=r.packetsReceived});return n})()") > 5, "la voix arrive à l'appelant")
    env = A.evaluate("window.__appels"); dire(any(c == PONT and e == "offre" for c, e in env) and not any(c.startswith("appel:") and e in ("offre", "ice") for c, e in env), "offre et candidats : dans le canal secret seulement")
    if os.environ.get("SDP"):
        o = A.evaluate("(async()=>{const q=new RTCPeerConnection();q.addTransceiver('audio');return (await q.createOffer()).sdp})()"); f = re.search(r"function sdpEco\(d\) \{.*?\n  \}\n", open(d + "/m-messagerie.js", encoding="utf-8").read(), re.S).group(0)
        for n, x in (("offre.sdp", o), ("offre-site.sdp", A.evaluate("o => { " + f + " return sdpEco({type:'offer',sdp:o}).sdp }", o))): open(os.path.join(os.environ["SDP"], n), "w", encoding="utf-8", newline="").write(x)
    A.evaluate("document.querySelector('#msgAppel button.rouge').click()"); A.wait_for_timeout(600)
    dire(T.evaluate("window.fini === true"), "l'appelant raccroche : l'application le sait"); A.wait_for_timeout(1200)
    dire(A.evaluate("window.__APPEL.id === null && window.__APPEL.pont === null") and any("Appel vocal ·" in (m.get("texte") or "") for m in A.evaluate("window.__envoyes")), "l'appel est noté dans la discussion")
    T.goto(U + "t.html"); i, s = appeler(); T.evaluate("([i,p]) => decrocher(i,p)", [i, PONT]); dire(relie(), "deuxième appel : établi")
    T.evaluate("dire('raccroche', {id:'autre'})"); A.wait_for_timeout(400); dire(A.evaluate("!!window.__APPEL.id"), "« raccroché » d'un autre appel : ignoré")
    T.evaluate("dire('raccroche', {})"); A.wait_for_timeout(1500); dire(A.evaluate("window.__APPEL.id === null"), "l'application raccroche : l'appel se ferme")
    T.goto(U + "t.html"); i, s = appeler(); T.evaluate("([i,p]) => decrocher(i,p)", [i, "app-court"]); A.wait_for_timeout(1500)
    env = A.evaluate("window.__appels"); dire(A.evaluate("window.__APPEL.pont == null") and any(c.startswith("appel:") and e == "offre" for c, e in env), "canal au nom inattendu : ignoré, l'appel suit l'ancien chemin")
    A.evaluate("document.querySelector('#msgAppel button.rouge').click()"); A.wait_for_timeout(1500)
    i, s = appeler("#msgAppelVideo"); dire(s.get("natif") == 0, "vidéo : natif=0")
    dire(not err, "aucune erreur de page " + str(err[:2])); b.close()
print("❌ " + str(len(ko)) + " échec(s)" if ko else "✅ Application 2.1 : tout est en ordre"); sys.exit(1 if ko else 0)
