#!/usr/bin/env python3
"""GSTF · v1064 : essai de l'onglet « Messagerie » (m-messagerie.js) dans un vrai navigateur, avec une base simulée.

La base Supabase est remplacée par un faux client (en mémoire) : aucune donnée réelle, aucun réseau. On vérifie :
  - visiteur sans compte : seules les annonces publiques ;
  - liste : salons, non lus venus de la base (msg_non_lus), annuaire de tous les comptes (msg_annuaire), recherche ;
  - ouvrir une discussion : le compteur tombe à 0 et la lecture est notée (msg_lus) ;
  - envoyer : chaque message porte une clé (cle) et part par « upsert … on conflict cle » ;
  - sans réseau : le message attend sur l'appareil (⏳), puis part au retour du réseau avec la même clé, une seule fois ;
  - direct : un message arrivé dans une autre discussion ajoute 1 au compteur ;
  - photo : réduite à 1 600 px au plus en JPEG, avec une vignette de 320 px ; la discussion affiche la vignette ;
  - fichier de plus de 90 jours : « effacé après 90 jours » ;
  - salon Annonces : pas de zone d'écriture pour un étudiant ;
  - v1065 : après l'envoi, la notification est demandée à « inviter » (msg_push) ; 🔔/🔕 met une discussion en sourdine ;
  - v1066 : réaction, modification de son message, sondage et vote, transfert vers une autre discussion, recherche.
Usage : python3 outils/essai_messagerie.py [dossier du dépôt]
"""
import os, sys, tempfile, json, shutil
from playwright.sync_api import sync_playwright

R = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
MOI, PROF, ETU2 = "u-etu1", "u-prof", "u-etu2"
SALONS = [
    {"id": "s-gen", "cle": "general", "nom": "Général", "kind": "salon", "ecriture_admin": False, "cree_le": "2026-12-01T08:00:00Z"},
    {"id": "s-etu", "cle": "etudiants", "nom": "Étudiants", "kind": "salon", "ecriture_admin": False, "cree_le": "2026-12-01T08:00:01Z"},
    {"id": "s-ann", "cle": "annonces", "nom": "Annonces", "kind": "salon", "ecriture_admin": True, "cree_le": "2026-12-01T08:00:02Z"},
]
ANNUAIRE = [
    {"user_id": MOI, "nom": "Un ETUDIANT", "role": "etudiant", "type": "etudiant", "annee": "1"},
    {"user_id": PROF, "nom": "Père Professeur", "role": "enseignant", "type": "enseignant", "annee": None},
    {"user_id": ETU2, "nom": "Deux ÉTUDIANT", "role": "etudiant", "type": "etudiant", "annee": "3"},
    {"user_id": "u-master", "nom": "Master UN", "role": "master", "type": "master", "annee": "2026"},
]
MESSAGES = [
    {"id": 1, "salon_id": "s-gen", "user_id": PROF, "texte": "Bienvenue à tous", "fichier": None, "repond_a": None, "supprime": False, "cree_le": "2026-12-17T06:00:00Z", "cle": "a1"},
    {"id": 2, "salon_id": "s-gen", "user_id": ETU2, "texte": "", "fichier": {"expire": True, "nom": "vieux.pdf", "type": "application/pdf"}, "repond_a": None, "supprime": False, "cree_le": "2026-12-17T06:01:00Z", "cle": "a2"},
    {"id": 3, "salon_id": "s-ann", "user_id": PROF, "texte": "Annonce officielle", "fichier": None, "repond_a": None, "supprime": False, "cree_le": "2026-12-17T06:02:00Z", "cle": "a3"},
]
NON_LUS = [
    {"salon_id": "s-gen", "non_lus": 2, "dernier": {"id": 2, "user_id": ETU2, "texte": "", "supprime": False, "cree_le": "2026-12-17T06:01:00Z", "fichier": {"nom": "vieux.pdf", "type": "application/pdf"}}},
    {"salon_id": "s-etu", "non_lus": 0, "dernier": None},
    {"salon_id": "s-ann", "non_lus": 1, "dernier": {"id": 3, "user_id": PROF, "texte": "Annonce officielle", "supprime": False, "cree_le": "2026-12-17T06:02:00Z", "fichier": None}},
]

FAUX = r"""
window.__appels = []; window.__envoyes = []; window.__lus = []; window.__fichiers = {};
const D = window.__DONNEES, note = (x) => window.__appels.push(x);
function Q(table) { this.t = table; this.f = {}; this.op = "select"; this.ligne = null; this.opts = {}; }
Q.prototype.select = function () { if (this.op === "select") this.op = "select"; this.avecSelect = true; return this; };
Q.prototype.order = function () { return this; }; Q.prototype.limit = function () { return this; };
Q.prototype.eq = function (k, v) { this.f[k] = v; return this; }; Q.prototype.single = function () { this.un = true; return this; };
Q.prototype.insert = function (l) { this.op = "insert"; this.ligne = l; return this; };
Q.prototype.upsert = function (l, o) { this.op = "upsert"; this.ligne = l; this.opts = o || {}; return this; };
Q.prototype.update = function (l) { this.op = "update"; this.ligne = l; return this; };
Q.prototype.delete = function () { this.op = "delete"; return this; };
Q.prototype.in = function (k, v) { this.f[k] = v; return this; };
Q.prototype.then = function (ok, ko) { return Promise.resolve().then(() => this.run()).then(ok, ko); };
Q.prototype.run = function () {
  note({ t: this.t, op: this.op, ligne: this.ligne, opts: this.opts });
  if (this.t === "msg_messages" && (this.op === "upsert" || this.op === "insert")) {
    if (navigator.onLine === false || window.__coupure) return { data: null, error: { message: "TypeError: Failed to fetch" } };
    const l = this.ligne;
    if (l.cle && D.messages.some(m => m.cle === l.cle)) return { data: [], error: null };
    const m = Object.assign({ id: D.messages.length + 100, user_id: D.moi, fichier: null, repond_a: null, supprime: false, cree_le: new Date().toISOString() }, l);
    D.messages.push(m); window.__envoyes.push(m);
    return { data: this.op === "upsert" ? [m] : m, error: null };
  }
  if (this.t === "msg_messages" && this.op === "update") {
    (window.__modifs = window.__modifs || []).push([this.f.id, this.ligne]);
    const m = D.messages.find(x => x.id === this.f.id); if (m) Object.assign(m, this.ligne, { modifie_le: new Date().toISOString() });
    return { data: m ? [m] : [], error: null };
  }
  if (this.t === "msg_reactions" || this.t === "msg_votes") {
    (window.__extras = window.__extras || []).push([this.t, this.op, this.ligne, this.opts]);
    return { data: this.op === "select" ? [] : null, error: null };
  }
  if (this.t === "msg_lus") { window.__lus.push(this.ligne); return { data: null, error: null }; }
  if (this.t === "msg_profils" && this.op !== "select") return { data: null, error: null };
  if (this.t === "msg_profils") return { data: [{ user_id: D.prof, statut: "Disponible" }], error: null };
  if (this.t === "msg_sourdine") { (window.__sourdine = window.__sourdine || []).push([this.op, this.ligne, this.f]); return { data: this.op === "select" ? [] : null, error: null }; }
  if (this.t === "msg_salons") return { data: D.salons, error: null };
  if (this.t === "msg_membres") return { data: [], error: null };
  if (this.t === "msg_messages") return { data: D.messages.filter(m => !this.f.salon_id || m.salon_id === this.f.salon_id).slice().reverse(), error: null };
  return { data: [], error: null };
};
window.sb = {
  auth: { getSession: async () => ({ data: { session: D.connecte ? { user: { id: D.moi } } : null } }) },
  from: (t) => new Q(t),
  functions: { invoke: async (n, o) => { (window.__invocations = window.__invocations || []).push([n, o && o.body]); return { data: { ok: true }, error: null }; } },
  rpc: async function (n) { note({ rpc: n, args: arguments[1] });
    if (n === "msg_annuaire") return { data: D.annuaire, error: null };
    if (n === "msg_non_lus") return { data: D.non_lus, error: null };
    if (n === "msg_chercher") return { data: D.messages.filter(m => m.texte && m.texte.toLowerCase().includes(String(arguments[1].p_q).toLowerCase())).map(m => ({ id: m.id, salon_id: m.salon_id, user_id: m.user_id, texte: m.texte, cree_le: m.cree_le })), error: null };
    if (n === "msg_vu") return { data: null, error: null };
    if (n === "msg_epingler") return { data: null, error: null };
    if (n === "msg_annonces_publiques") return { data: [{ texte: "Annonce officielle", cree_le: "2026-12-17T06:02:00Z" }], error: null };
    return { data: null, error: { message: "rpc inconnue " + n } }; },
  storage: { from: () => ({
    upload: async (chemin, blob, o) => { const b = await createImageBitmap(blob).catch(() => null);
      window.__fichiers[chemin] = { type: o && o.contentType, taille: blob.size, l: b ? b.width : 0, h: b ? b.height : 0 }; return { data: { path: chemin }, error: null }; },
    createSignedUrls: async (l) => ({ data: l.map(p => ({ path: p, signedUrl: "data:image/gif;base64,R0lGODlhAQABAAAAACw=" })), error: null }),
    createSignedUrl: async (p) => ({ data: { signedUrl: "about:blank#" + p }, error: null }),
    remove: async () => ({ data: null, error: null }) }) },
  channel: () => { const c = { on: (a, b, f) => { if (b && b.table === "msg_messages") window.__direct = f; return c; }, subscribe: () => c }; return c; },
};
window.toast = (...a) => { (window.__toasts = window.__toasts || []).push(a.join(" | ")); };
window.errText = (e) => String((e && e.message) || e);
window.showTab = () => {};
"""

d = tempfile.mkdtemp()
shutil.copy(os.path.join(R, "m-messagerie.js"), os.path.join(d, "m-messagerie.js"))
open(os.path.join(d, "faux.js"), "w", encoding="utf-8").write(FAUX)
open(os.path.join(d, "p.html"), "w", encoding="utf-8").write(
    '<!doctype html><meta charset=utf-8><style>:root{--line:#ccc;--muted:#666;--ink:#111;--accent:#13295c;--accent-ink:#fff;--accent-soft:#eef;--gold:#c90}</style>'
    '<body><div id="msgApp"></div><script>window.__DONNEES=JSON.parse(decodeURIComponent(location.search.slice(3)));'
    'window.state={profil:window.__DONNEES.connecte?{type:"etudiant",nom:"ETUDIANT",prenoms:"Un",role:null}:null};</script>'
    '<script src="faux.js"></script><script src="m-messagerie.js"></script>')

def donnees(connecte=True):
    return {"connecte": connecte, "moi": MOI, "prof": PROF, "salons": SALONS, "annuaire": ANNUAIRE,
            "messages": MESSAGES, "non_lus": NON_LUS}

fautes = []
def verifier(cond, texte):
    if not cond: fautes.append(texte)

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(); pg = ctx.new_page()
    erreurs = []; pg.on("pageerror", lambda e: erreurs.append(str(e)))
    import urllib.parse
    def ouvrir(dn):
        pg.goto("file://" + os.path.join(d, "p.html") + "?d=" + urllib.parse.quote(json.dumps(dn)))
        pg.evaluate("localStorage.clear()")
        pg.evaluate("MESSAGERIE.ouvrir()"); pg.wait_for_timeout(300)

    # 1. Visiteur
    ouvrir(donnees(False))
    t = pg.inner_text("#msgApp")
    verifier("Annonce officielle" in t and "Se connecter" in t, f"visiteur : annonces publiques absentes ({t[:120]!r})")

    # 2. Liste
    ouvrir(donnees(True))
    t = pg.inner_text("#msgList")
    verifier(all(x in t for x in ["Général", "Étudiants", "Annonces"]), "liste : salons manquants")
    verifier("Père Professeur" in t and "Master UN" in t, "annuaire : un compte qui n’a jamais ouvert la messagerie manque")
    verifier("Un ETUDIANT" not in t, "annuaire : on se voit soi-même dans « Personnes »")
    badge = pg.eval_on_selector_all(".msg-it", "l=>l.filter(x=>x.textContent.includes('Général')).map(x=>(x.querySelector('.msg-n')||{}).textContent||'')")
    verifier(badge == ["2"], f"non lus du Général : {badge} au lieu de 2")
    verifier("Disponible" in t, "statut du professeur absent")
    pg.fill(".msg-cherche", "master"); pg.wait_for_timeout(100)
    pers = pg.eval_on_selector_all(".msg-pers b", "l=>l.map(x=>x.textContent)")
    verifier(pers == ["Master UN"], f"recherche « master » : {pers}")
    pg.fill(".msg-cherche", ""); pg.wait_for_timeout(100)

    # 3. Ouvrir le Général
    pg.click(".msg-it:has-text('Général')"); pg.wait_for_timeout(300)
    f = pg.inner_text("#msgFlux")
    verifier("Bienvenue à tous" in f, "Général : message absent")
    verifier("effacé après 90 jours" in f, "fichier expiré : mention absente")
    lus = pg.evaluate("window.__lus.map(x=>x.salon_id)")
    verifier("s-gen" in lus, "lecture non notée (msg_lus)")
    badge = pg.eval_on_selector_all(".msg-it", "l=>l.filter(x=>x.textContent.includes('Général')).map(x=>(x.querySelector('.msg-n')||{}).textContent||'')")
    verifier(badge == [""], f"Général ouvert : compteur {badge}")

    # 4. Envoyer
    pg.fill("#msgTxt", "Bonjour à tous"); pg.click("button[aria-label='Envoyer']"); pg.wait_for_timeout(200)
    env = pg.evaluate("window.__envoyes")
    verifier(len(env) == 1 and env[0]["texte"] == "Bonjour à tous" and len(env[0].get("cle") or "") >= 8, f"envoi : {env}")
    up = pg.evaluate("window.__appels.filter(a=>a.t==='msg_messages'&&a.op==='upsert').map(a=>a.opts)")
    verifier(up and up[-1].get("onConflict") == "cle" and up[-1].get("ignoreDuplicates") is True, f"envoi sans « on conflict cle » : {up}")
    verifier("Bonjour à tous" in pg.inner_text("#msgFlux"), "envoi : message absent de la discussion")
    inv = pg.evaluate("window.__invocations||[]")
    verifier(inv and inv[-1][0] == "inviter" and inv[-1][1].get("action") == "msg_push" and inv[-1][1].get("id") == env[0]["id"], f"v1065 : notification non demandée après l’envoi ({inv})")
    verifier(pg.locator("#msgCloche").count() == 0, "v1065 : cloche affichée dans le Général (qui ne sonne pas)")

    # 5. Sans réseau, puis retour
    ctx.set_offline(True); pg.wait_for_timeout(100)
    verifier(pg.is_visible("#msgHl"), "sans réseau : bandeau absent")
    pg.fill("#msgTxt", "Écrit sans réseau"); pg.click("button[aria-label='Envoyer']"); pg.wait_for_timeout(200)
    f = pg.inner_text("#msgFlux")
    verifier("Écrit sans réseau" in f and "en attente du réseau" in f, "sans réseau : bulle « en attente » absente")
    att = pg.evaluate("JSON.parse(localStorage.getItem('gstf-msg-attente')||'[]')")
    verifier(len(att) == 1, f"sans réseau : file d’attente {att}")
    cle = att[0]["cle"] if att else None
    ctx.set_offline(False); pg.wait_for_timeout(400)
    env = pg.evaluate("window.__envoyes.map(m=>[m.texte,m.cle])")
    verifier(["Écrit sans réseau", cle] in env, f"retour du réseau : message non parti avec sa clé ({env})")
    verifier(pg.evaluate("localStorage.getItem('gstf-msg-attente')") is None, "retour du réseau : file d’attente non vidée")
    verifier(pg.inner_text("#msgFlux").count("Écrit sans réseau") == 1, "retour du réseau : message affiché deux fois")
    verifier(pg.is_hidden("#msgHl"), "retour du réseau : bandeau encore visible")

    n_env = None
    # 6. Direct : message dans une autre discussion
    pg.evaluate("""window.__direct({eventType:'INSERT',new:{id:900,salon_id:'s-etu',user_id:'u-etu2',texte:'Révision ce soir ?',fichier:null,supprime:false,cree_le:new Date().toISOString()}})""")
    pg.wait_for_timeout(150)
    badge = pg.eval_on_selector_all(".msg-it", "l=>l.filter(x=>x.textContent.includes('Révision')).map(x=>(x.querySelector('.msg-n')||{}).textContent||'')")
    verifier(badge == ["1"], f"direct : compteur des Étudiants {badge}")

    # 7. Photo réduite + vignette
    png = os.path.join(d, "grande.png")
    pg.evaluate("""async()=>{const c=document.createElement('canvas');c.width=3000;c.height=2000;const x=c.getContext('2d');
       for(let i=0;i<400;i++){x.fillStyle='hsl('+(i*37%360)+',70%,50%)';x.fillRect((i*97)%3000,(i*53)%2000,300,200)}
       window.__png=c.toDataURL('image/png')}""")
    import base64
    open(png, "wb").write(base64.b64decode(pg.evaluate("window.__png").split(",")[1]))
    pg.set_input_files(".msg-form input[type=file]", png); pg.wait_for_timeout(1500)
    fi = pg.evaluate("window.__fichiers")
    grand = [v for k, v in fi.items() if not k.endswith("-v.jpg")]
    vign = [v for k, v in fi.items() if k.endswith("-v.jpg")]
    verifier(grand and grand[0]["type"] == "image/jpeg" and max(grand[0]["l"], grand[0]["h"]) == 1600, f"photo : non réduite à 1 600 px ({grand})")
    verifier(vign and max(vign[0]["l"], vign[0]["h"]) == 320, f"photo : vignette absente ou mauvaise ({vign})")
    env = pg.evaluate("window.__envoyes.filter(m=>m.fichier).map(m=>m.fichier)")
    verifier(env and env[-1].get("vignette", "").endswith("-v.jpg") and env[-1]["type"] == "image/jpeg", f"photo : message sans vignette ({env})")
    verifier(pg.locator("#msgFlux img.vign").count() == 1, "photo : vignette non affichée")
    n_env = len(pg.evaluate("window.__envoyes"))

    # 7 bis. v1066 : réaction, modification, sondage, transfert, recherche
    pg.click(".msg-b:has-text('Bienvenue à tous')"); pg.wait_for_timeout(150)
    barre = pg.inner_text("#msgBar")
    verifier("Transférer" in barre and "Modifier" not in barre and "Épingler" not in barre, f"v1066 : barre d’un message d’autrui ({barre!r})")
    pg.click("#msgBar button[title='Réagir 👍']"); pg.wait_for_timeout(200)
    ex = pg.evaluate("window.__extras||[]")
    verifier(any(x[0] == "msg_reactions" and x[1] == "upsert" and x[2].get("emoji") == "👍" for x in ex), f"v1066 : réaction non envoyée ({ex})")
    verifier("👍 1" in pg.inner_text("#msgFlux"), "v1066 : réaction non affichée")
    pg.click(".msg-b.moi:has-text('Bonjour à tous')"); pg.wait_for_timeout(150)
    pg.click("#msgBar button:has-text('Modifier')"); pg.wait_for_timeout(100)
    verifier(pg.input_value("#msgTxt") == "Bonjour à tous", "v1066 : texte à modifier absent du champ")
    pg.fill("#msgTxt", "Bonjour à tous et à toutes"); pg.click("button[aria-label='Envoyer']"); pg.wait_for_timeout(200)
    mo = pg.evaluate("window.__modifs||[]")
    verifier(mo and mo[-1][1] == {"texte": "Bonjour à tous et à toutes"}, f"v1066 : modification non envoyée ({mo})")
    verifier("Bonjour à tous et à toutes" in pg.inner_text("#msgFlux") and "modifié" in pg.inner_text("#msgFlux"), "v1066 : message modifié non affiché")
    verifier(len(pg.evaluate("window.__envoyes")) == n_env, "v1066 : la modification a créé un nouveau message")
    pg.click("button[aria-label='Sondage']"); pg.wait_for_timeout(100)
    pg.fill("#msgBar input", "Sortie samedi ?"); pg.fill("#msgBar textarea", "Oui\nNon")
    pg.click("#msgBar button:has-text('Envoyer le sondage')"); pg.wait_for_timeout(200)
    so = pg.evaluate("window.__envoyes.filter(m=>m.sondage).map(m=>m.sondage)")
    verifier(so == [{"question": "Sortie samedi ?", "options": ["Oui", "Non"]}], f"v1066 : sondage {so}")
    pg.click(".msg-sond button:has-text('Non')"); pg.wait_for_timeout(200)
    ex = pg.evaluate("window.__extras||[]")
    verifier(any(x[0] == "msg_votes" and x[1] == "upsert" and x[2].get("choix") == 1 for x in ex) and "✔ Non" in pg.inner_text("#msgFlux"), "v1066 : vote non enregistré ou non affiché")
    pg.click(".msg-b:has-text('Bienvenue à tous')"); pg.wait_for_timeout(150)
    pg.click("#msgBar button:has-text('Transférer')"); pg.wait_for_timeout(150)
    pg.click("#msgChat .msg-it:has-text('Étudiants')"); pg.wait_for_timeout(300)
    tr = pg.evaluate("window.__envoyes.filter(m=>m.transfere).map(m=>[m.salon_id,m.texte])")
    verifier(tr == [["s-etu", "Bienvenue à tous"]], f"v1066 : transfert {tr}")
    pg.click("button[aria-label='Chercher dans les messages']"); pg.wait_for_timeout(100)
    pg.fill("#msgCherche", "bienvenue"); pg.wait_for_timeout(600)
    verifier("Bienvenue à tous" in pg.inner_text("#msgRes"), "v1066 : recherche sans résultat")
    pg.click("#msgRes .msg-it >> nth=0"); pg.wait_for_timeout(300)
    verifier(pg.locator("#msgFlux").count() == 1, "v1066 : un résultat de recherche n’ouvre pas sa discussion")

    # 8. Annonces : pas d’écriture pour un étudiant
    pg.click(".msg-it:has-text('Annonces')"); pg.wait_for_timeout(300)
    verifier(pg.locator("#msgTxt").count() == 0 and "réservé à l’administration" in pg.inner_text("#msgChat"), "Annonces : un étudiant peut écrire")
    verifier(pg.inner_text("#msgCloche") == "🔔", "v1065 : cloche absente du salon Annonces")
    pg.click("#msgCloche"); pg.wait_for_timeout(200)
    so = pg.evaluate("window.__sourdine||[]")
    verifier(pg.inner_text("#msgCloche") == "🔕" and any(x[0] == "insert" and x[1].get("salon_id") == "s-ann" for x in so), f"v1065 : sourdine non enregistrée ({so})")
    pg.click("#msgCloche"); pg.wait_for_timeout(200)
    so = pg.evaluate("window.__sourdine||[]")
    verifier(pg.inner_text("#msgCloche") == "🔔" and any(x[0] == "delete" and x[2].get("salon_id") == "s-ann" for x in so), f"v1065 : sourdine non retirée ({so})")

    verifier(not erreurs, f"erreurs JavaScript : {erreurs}")
    b.close()

if fautes:
    print("ÉCHEC essai_messagerie :"); [print("  -", x) for x in fautes]; sys.exit(1)
print("essai_messagerie : tout est en ordre (visiteur, liste, annuaire, non lus, envoi, sans réseau, direct, photo, annonces, notifications, sourdine, réactions, modification, sondage, transfert, recherche)")
