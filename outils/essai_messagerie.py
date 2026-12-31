#!/usr/bin/env python3
"""GSTF · v1064 : essai de l'onglet « Serasera » (m-messagerie.js) dans un vrai navigateur, avec une base simulée.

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
    return { data: this.op === "select" ? (this.t === "msg_reactions" && window.__reactions) || [] : null, error: null };
  }
  if (this.t === "msg_lus") { window.__lus.push(this.ligne); return { data: null, error: null }; }
  if (this.t === "msg_profils" && this.op !== "select") return { data: null, error: null };
  if (this.t === "msg_profils") return { data: [{ user_id: D.prof, statut: "Disponible" }], error: null };
  if (this.t === "msg_sourdine") { (window.__sourdine = window.__sourdine || []).push([this.op, this.ligne, this.f]); return { data: this.op === "select" ? [] : null, error: null }; }
  if (this.t === "msg_salons") return { data: D.salons, error: null };
  if (this.t === "msg_membres") return { data: D.membres || [], error: null };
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
    if (n === "msg_lecteurs") return { data: [{ user_id: "u-etu1", nom: "Un ETUDIANT", telephone: "034 00 000 01", lu: false }, { user_id: "u-etu2", nom: "Deux ÉTUDIANT", telephone: null, lu: false }, { user_id: "u-master", nom: "Master UN", telephone: "032 11 222 33", lu: true }], error: null };
    if (n === "msg_permission_repondre") return { data: { type: "permission", motif: "Visite médicale", etat: arguments[1].p_accord ? "accorde" : "refuse", le: "2026-12-21T07:00:00Z" }, error: null };
    if (n === "msg_permissions") return { data: [{ id: 9, salon_id: "s-priv", demandeur_nom: "Un ETUDIANT", motif: "Visite médicale", du: "2026-12-22T08:00", au: "", etat: "accorde", par_nom: "Père Professeur", cree_le: "2026-12-21T06:00:00Z" }], error: null };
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
    'window.state={profil:window.__DONNEES.connecte?(window.__DONNEES.profil||{type:"etudiant",nom:"ETUDIANT",prenoms:"Un",role:null}):null};</script>'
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
    pg.click("#msgNouveau"); pg.wait_for_timeout(100); t = pg.inner_text("#msgList")   # v1117 : les personnes sont dans « Nouvelle discussion »
    verifier("Père Professeur" in t and "Master UN" in t, "annuaire : un compte qui n’a jamais ouvert la messagerie manque")
    verifier("Un ETUDIANT" not in t, "annuaire : on se voit soi-même dans « Personnes »")
    pg.click("[aria-label='Revenir aux discussions']"); pg.wait_for_timeout(100)
    badge = pg.eval_on_selector_all(".msg-it", "l=>l.filter(x=>x.textContent.includes('Général')).map(x=>(x.querySelector('.msg-n')||{}).textContent||'')")
    verifier(badge == ["2"], f"non lus du Général : {badge} au lieu de 2")
    verifier("Disponible" in t, "statut du professeur absent")
    pg.fill(".msg-cherche", "master"); pg.wait_for_timeout(100)
    pers = pg.eval_on_selector_all(".msg-pers b", "l=>l.map(x=>x.textContent)")
    verifier(pers == ["Master UN"], f"recherche « master » : {pers}")
    pg.fill(".msg-cherche", ""); pg.wait_for_timeout(100)

    # v1101 : partage reçu d’une autre application → bandeau « Choisissez la discussion », puis texte déjà écrit
    pg.evaluate("localStorage.setItem('gstf-partage', JSON.stringify({t:'https://www.facebook.com/share/essai', le:Date.now()}))")
    pg.fill(".msg-cherche", "x"); pg.wait_for_timeout(100); pg.fill(".msg-cherche", ""); pg.wait_for_timeout(100)
    verifier(pg.locator("#msgPartage").count() == 1 and "facebook.com/share/essai" in pg.inner_text("#msgPartage"), "v1101 : bandeau du partage reçu absent")
    # 3. Ouvrir le Général
    pg.click(".msg-it:has-text('Général')"); pg.wait_for_timeout(300)
    verifier(pg.input_value("#msgTxt") == "https://www.facebook.com/share/essai" and pg.evaluate("localStorage.getItem('gstf-partage')") is None, "v1101 : texte partagé absent du champ (ou gardé après usage)")
    pg.fill("#msgTxt", "")
    f = pg.inner_text("#msgFlux")
    verifier("Bienvenue à tous" in f, "Général : message absent")
    verifier("effacé après 90 jours" in f, "fichier expiré : mention absente")
    lus = pg.evaluate("window.__lus.map(x=>x.salon_id)")
    verifier("s-gen" in lus, "lecture non notée (msg_lus)")
    badge = pg.eval_on_selector_all(".msg-it", "l=>l.filter(x=>x.textContent.includes('Général')).map(x=>(x.querySelector('.msg-n')||{}).textContent||'')")
    verifier(badge == [""], f"Général ouvert : compteur {badge}")

    # v1090 : appui long (menu contextuel) = menu de GSTF ; « Supprimer pour moi » cache le message sur cet appareil seulement
    pg.click(".msg-b:has-text('Bienvenue à tous')", button="right"); pg.wait_for_timeout(200)
    barre = pg.inner_text("#msgBar") if pg.locator("#msgBar").count() else ""
    verifier("Supprimer pour moi" in barre and "Copier" in barre, f"v1090 : appui long sans le menu de GSTF ({barre[:120]})")
    pg.once("dialog", lambda dl: dl.accept())
    pg.click("#msgBar button:has-text('Supprimer pour moi')"); pg.wait_for_timeout(300)
    verifier("Bienvenue à tous" not in pg.inner_text("#msgFlux"), "v1090 : « Supprimer pour moi » n’a pas caché le message")
    pg.evaluate("localStorage.removeItem('gstf-msg-caches-' + (window.__DONNEES && window.__DONNEES.moi || ''))")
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
    # v1104 : base lente (4 s par message, comme en 3G) : le message se voit tout de suite, l’ordre est gardé, rien en double
    pg.evaluate("""() => { window.__deLent = window.sb.from; window.__posts = 0; window.sb.from = t => { const q = window.__deLent.call(window.sb, t);
      if (t === 'msg_messages' && q.upsert) { const u = q.upsert; q.upsert = (...a) => { window.__posts++; const r = u.apply(q, a), s = r.select; r.select = (...b) => new Promise(z => setTimeout(z, 4000)).then(() => window.__refus ? { data: null, error: { message: window.__refus } } : s.apply(r, b)); return r; }; } return q; }; }""")
    pg.fill("#msgTxt", "Rapide un"); pg.click("button[aria-label='Envoyer']"); pg.wait_for_timeout(150)
    verifier("Rapide un" in pg.inner_text("#msgFlux") and "🕓" in pg.inner_text("#msgFlux") and pg.input_value("#msgTxt") == "", "v1104 : message non affiché tout de suite")
    pg.fill("#msgTxt", "Rapide deux"); pg.click("button[aria-label='Envoyer']"); pg.wait_for_timeout(150)
    verifier("Rapide deux" in pg.inner_text("#msgFlux"), "v1104 : deuxième message bloqué par le premier")
    pg.wait_for_timeout(9000); f = pg.inner_text("#msgFlux")
    verifier(f.count("Rapide un") == 1 and f.count("Rapide deux") == 1 and f.index("Rapide un") < f.index("Rapide deux") and "🕓" not in f, "v1104 : message perdu, en double ou dans le désordre")
    verifier(pg.evaluate("window.__posts") == 2 and pg.evaluate("localStorage.getItem('gstf-msg-attente')") is None, "v1104 : envois en trop ou file non vidée")
    pg.evaluate("window.__refus = 'refus de la base'"); pg.fill("#msgTxt", "Texte refusé"); pg.click("button[aria-label='Envoyer']"); pg.wait_for_timeout(4800)
    verifier("Texte refusé" not in pg.inner_text("#msgFlux") and pg.input_value("#msgTxt") == "Texte refusé", "v1104 : message refusé, texte perdu")
    pg.evaluate("window.__refus = ''; window.sb.from = window.__deLent"); pg.fill("#msgTxt", "")

    # v1104 : une notification touchée ouvre la bonne discussion
    verifier(pg.evaluate("MESSAGERIE.allerSalon('s-etu')") is True, "v1104 : discussion de la notification introuvable"); pg.wait_for_timeout(400)
    verifier("Étudiants" in pg.inner_text("#msgChat .msg-head") and pg.evaluate("window.GSTF_SALON") is None, "v1104 : la notification n’ouvre pas la bonne discussion")
    verifier(pg.evaluate("MESSAGERIE.allerSalon('inconnu')") is False, "v1104 : discussion inconnue acceptée"); pg.evaluate("window.GSTF_SALON=null")
    pg.click(".msg-retour") if pg.is_visible(".msg-retour") else None; pg.click(".msg-it:has-text('Général')"); pg.wait_for_timeout(300)
    n_env = None
    # 6. Direct : message dans une autre discussion
    pg.evaluate("""window.__direct({eventType:'INSERT',new:{id:900,salon_id:'s-etu',user_id:'u-etu2',texte:'Révision ce soir ?',fichier:null,supprime:false,cree_le:new Date().toISOString()}})""")
    pg.wait_for_timeout(150)
    badge = pg.eval_on_selector_all(".msg-it", "l=>l.filter(x=>x.textContent.includes('Révision')).map(x=>(x.querySelector('.msg-n')||{}).textContent||'')")
    verifier(badge == ["1"], f"direct : compteur des Étudiants {badge}")
    for k, f in enumerate(("refusé", "0 min 25 s · 0,8 Mo")): pg.evaluate("([i,f])=>window.__direct({eventType:'INSERT',new:{id:i,salon_id:'s-etu',user_id:'u-etu2',texte:'📞 Appel vocal · '+f,fichier:null,supprime:false,cree_le:new Date().toISOString()}})", [901 + k, f])
    pg.wait_for_timeout(150); badge2 = pg.evaluate("[...document.querySelectorAll('#msgList .msg-it')].filter(x=>x.textContent.includes('Étudiants')).map(x=>(x.querySelector('.n,.msg-n,.nb')||{}).textContent)")
    verifier(badge2 == ["1"], f"v1139 : un appel refusé ou abouti compte comme non lu {badge2}")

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
    verifier(grand and grand[0]["type"] == "image/webp" and max(grand[0]["l"], grand[0]["h"]) == 1600, f"photo : non réduite à 1 600 px ({grand})")
    verifier(vign and max(vign[0]["l"], vign[0]["h"]) == 320, f"photo : vignette absente ou mauvaise ({vign})")
    env = pg.evaluate("window.__envoyes.filter(m=>m.fichier).map(m=>m.fichier)")
    verifier(env and env[-1].get("vignette", "").endswith("-v.jpg") and env[-1]["type"] == "image/webp" and env[-1]["chemin"].endswith(".webp"), f"photo : message sans vignette ({env})")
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
    # v1108 : jamais « null » à la place d'un bouton absent ; toucher une réaction montre qui a réagi
    verifier("null" not in barre, f"v1108 : « null » dans la barre ({barre!r})")
    pg.evaluate("window.__reactions=[{message_id:1,user_id:'u-etu1',emoji:'👍'},{message_id:1,user_id:'u-prof',emoji:'🙏'},{message_id:1,user_id:'u-etu2',emoji:'🙏'}]")
    pg.click("#msgListe button:has-text('Étudiants')") if pg.locator("#msgListe button:has-text('Étudiants')").count() else pg.click("text=Étudiants >> nth=0")
    pg.wait_for_timeout(250); pg.click("text=Général >> nth=0"); pg.wait_for_timeout(400)
    pg.click(".msg-reac button:has-text('🙏 2')"); pg.wait_for_timeout(150)
    qui = pg.inner_text("#msgBar")
    verifier("Réactions (3)" in qui and "👍 Vous" in qui and "🙏 Père Professeur" in qui and "🙏 Deux ÉTUDIANT" in qui and "null" not in qui, f"v1108 : qui a réagi ({qui!r})")
    if os.environ.get("CAPTURE"): pg.screenshot(path=os.environ["CAPTURE"])
    verifier("null" not in pg.inner_text("#msgWrap"), "v1108 : « null » affiché dans la messagerie")
    pg.click("#msgBar button[aria-label='Fermer']"); pg.evaluate("window.__reactions=null")
    pg.click(".msg-b.moi:has-text('Bonjour à tous')"); pg.wait_for_timeout(150)
    pg.click("#msgBar button:has-text('Modifier')"); pg.wait_for_timeout(100)
    verifier(pg.input_value("#msgTxt") == "Bonjour à tous", "v1066 : texte à modifier absent du champ")
    pg.fill("#msgTxt", "Bonjour à tous et à toutes"); pg.click("button[aria-label='Envoyer']"); pg.wait_for_timeout(200)
    mo = pg.evaluate("window.__modifs||[]")
    verifier(mo and mo[-1][1] == {"texte": "Bonjour à tous et à toutes"}, f"v1066 : modification non envoyée ({mo})")
    verifier("Bonjour à tous et à toutes" in pg.inner_text("#msgFlux") and "modifié" in pg.inner_text("#msgFlux"), "v1066 : message modifié non affiché")
    verifier(len(pg.evaluate("window.__envoyes")) == n_env, "v1066 : la modification a créé un nouveau message")
    pg.evaluate("document.querySelector('.msg-form').classList.add('plus')"); pg.click("button[aria-label='Sondage']"); pg.wait_for_timeout(100)
    pg.fill("#msgBar input", "Sortie samedi ?"); pg.fill("#msgBar textarea", "Oui\nNon")
    pg.click("#msgBar button:has-text('Envoyer le sondage')"); pg.wait_for_timeout(200)
    so = pg.evaluate("window.__envoyes.filter(m=>m.sondage).map(m=>m.sondage)")
    verifier(so == [{"question": "Sortie samedi ?", "options": ["Oui", "Non"]}], f"v1066 : sondage {so}")
    pg.click(".msg-sond button:has-text('Non')"); pg.wait_for_timeout(200)
    ex = pg.evaluate("window.__extras||[]")
    verifier(any(x[0] == "msg_votes" and x[1] == "upsert" and x[2].get("choix") == 1 for x in ex) and "✔ Non" in pg.inner_text("#msgFlux"), "v1066 : vote non enregistré ou non affiché")
    pg.click(".msg-b:has-text('Bienvenue à tous') >> .tx >> nth=0"); pg.wait_for_timeout(150)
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
    pg.click("#msgCloche"); pg.wait_for_timeout(500); pg.click(".msg-feuille .msg-choix:has-text('Toujours')"); pg.wait_for_timeout(200)   # v1157 : la durée se choisit
    so = pg.evaluate("window.__sourdine||[]")
    verifier(pg.inner_text("#msgCloche") == "🔕" and any(x[0] == "upsert" and x[1].get("jusqu_a", 0) is None and x[1].get("salon_id") == "s-ann" for x in so), f"v1065 : sourdine non enregistrée ({so})")
    pg.click("#msgCloche"); pg.wait_for_timeout(200)
    so = pg.evaluate("window.__sourdine||[]")
    verifier(pg.inner_text("#msgCloche") == "🔔" and any(x[0] == "delete" and x[2].get("salon_id") == "s-ann" for x in so), f"v1065 : sourdine non retirée ({so})")

    # v1070 : un enseignant envoie un message urgent ; « qui a lu ? » avec téléphones et SMS prêt
    PRIV = {"id": "s-priv", "cle": None, "nom": "Privé", "kind": "prive", "ecriture_admin": False, "cree_le": "2026-12-02T08:00:00Z"}
    MEMB = [{"salon_id": "s-priv", "user_id": MOI}, {"salon_id": "s-priv", "user_id": PROF}]
    dp = donnees(True); dp.update({"moi": PROF, "profil": {"type": "enseignant", "nom": "Père Professeur", "role": "enseignant"}, "salons": SALONS + [PRIV], "membres": MEMB})
    ouvrir(dp)
    pg.click(".msg-it:has-text('Général')"); pg.wait_for_timeout(300)
    verifier(pg.locator("#msgUrg").count() == 1, "v1070 : bouton 🚨 absent pour un enseignant")
    pg.evaluate("document.querySelector('.msg-form').classList.add('plus')"); pg.click("#msgUrg"); pg.fill("#msgTxt", "Réunion à 10 h"); pg.click("button[aria-label='Envoyer']"); pg.wait_for_timeout(300)
    env = pg.evaluate("window.__envoyes.map(m=>[m.texte,!!m.urgent])")
    verifier(["Réunion à 10 h", True] in env, f"v1070 : message urgent non envoyé comme tel ({env})")
    verifier(pg.get_attribute("#msgUrg", "aria-pressed") == "false", "v1070 : 🚨 reste enfoncé après l’envoi")
    verifier(pg.locator(".msg-b.urg:has-text('Réunion à 10 h')").count() == 1 and "🚨 URGENT" in pg.inner_text("#msgFlux"), "v1070 : message urgent non signalé")
    pg.click(".msg-b.urg .msg-lus"); pg.wait_for_timeout(300)
    bar = pg.inner_text("#msgBar")
    verifier("Lu par 1 sur 3" in bar and "Deux ÉTUDIANT" in bar and "pas de téléphone" in bar, f"v1070 : liste des lecteurs ({bar[:160]!r})")
    sms = pg.get_attribute("#msgSms", "href") or ""
    verifier(sms.startswith("sms:0340000001?body=") and "URGENT" in urllib.parse.unquote(sms), f"v1070 : SMS mal préparé ({sms[:80]})")
    verifier(pg.locator("#msgPasLu a[href='tel:0340000001']").count() == 1, "v1070 : lien d’appel (bip) absent")
    # v1071 : l’enseignant répond à une demande de permission
    dem = {"id": 50, "salon_id": "s-priv", "user_id": MOI, "texte": "📝 Demande de permission : Visite médicale", "fichier": None, "repond_a": None, "supprime": False,
           "cree_le": "2026-12-21T06:00:00Z", "cle": "d1", "demande": {"type": "permission", "motif": "Visite médicale", "du": "2026-12-22T08:00", "au": "", "etat": "attente"}}
    dp["messages"] = MESSAGES + [dem]; ouvrir(dp)
    pg.click(".msg-it:has-text('Un ETUDIANT')"); pg.wait_for_timeout(300)
    verifier("⏳ En attente" in pg.inner_text("#msgFlux"), "v1071 : demande non affichée")
    pg.click(".msg-dem button:has-text('Accorder')"); pg.wait_for_timeout(300)
    f = pg.inner_text("#msgFlux")
    verifier("✅ Accordée" in f and any(a.get("rpc") == "msg_permission_repondre" and a["args"]["p_accord"] is True for a in pg.evaluate("window.__appels")), "v1071 : réponse non enregistrée")
    verifier(any(m.get("repond_a") == 50 and m["texte"].startswith("✅ Permission accordée") for m in pg.evaluate("window.__envoyes")), "v1071 : message de réponse non envoyé")
    pg.evaluate("document.getElementById('msgMenu').open=true"); pg.click("button[aria-label='Demandes de permission']"); pg.wait_for_timeout(300)
    verifier("Visite médicale" in pg.inner_text("#msgPerm") and "Père Professeur" in pg.inner_text("#msgPerm"), "v1071 : historique des permissions")
    # v1071 : l’étudiant fait sa demande
    de = donnees(True); de.update({"salons": SALONS + [PRIV], "membres": MEMB}); ouvrir(de)
    pg.click(".msg-it:not(.msg-pers):has(b:text-is('Père Professeur'))"); pg.wait_for_timeout(300)
    verifier(pg.locator("#msgUrg").count() == 0, "v1070 : un étudiant voit le bouton 🚨")
    pg.evaluate("document.querySelector('.msg-form').classList.add('plus')"); pg.click("button[aria-label='Demande de permission']"); pg.fill("#msgDemMotif", "Visite médicale"); pg.fill("#msgDemDu", "2026-12-22T08:00"); pg.click("#msgDemEnvoi"); pg.wait_for_timeout(300)
    env = pg.evaluate("window.__envoyes.filter(m=>m.demande).map(m=>m.demande)")
    verifier(env and env[-1]["motif"] == "Visite médicale" and env[-1]["du"] == "2026-12-22T08:00", f"v1071 : demande non envoyée ({env})")
    # v1071 : le créateur d’un groupe ajoute des membres
    GRP = {"id": "s-grp", "cle": None, "nom": "Éducateur GSTF", "kind": "groupe", "ecriture_admin": False, "cree_par": MOI, "cree_le": "2026-12-03T08:00:00Z"}
    dg = donnees(True); dg.update({"salons": SALONS + [GRP], "membres": [{"salon_id": "s-grp", "user_id": MOI}]}); ouvrir(dg)
    pg.click(".msg-it:has-text('Éducateur GSTF')"); pg.wait_for_timeout(300)
    pg.click("#msgAjout"); pg.wait_for_timeout(100)
    pg.fill("#msgBar .msg-cherche", "master"); pg.wait_for_timeout(100)
    pg.check("#msgAjoutListe input[type=checkbox] >> nth=0"); pg.click("#msgAjoutOk"); pg.wait_for_timeout(300)
    ins = [a["ligne"] for a in pg.evaluate("window.__appels") if a.get("t") == "msg_membres" and a.get("op") == "insert"]
    verifier(ins and ins[-1] == [{"salon_id": "s-grp", "user_id": "u-master"}], f"v1071 : membre non ajouté au groupe ({ins})")
    # v1073 : gérer le groupe (créateur : renommer, retirer ; membre : quitter)
    pg.on("dialog", lambda dl: dl.accept())
    dg["membres"] = [{"salon_id": "s-grp", "user_id": MOI}, {"salon_id": "s-grp", "user_id": ETU2}]; ouvrir(dg)
    pg.click(".msg-it:has-text('Éducateur GSTF')"); pg.wait_for_timeout(300)
    pg.click("#msgGerer"); pg.wait_for_timeout(100)
    verifier("Deux ÉTUDIANT" in pg.inner_text("#msgGrpMembres") and "créateur" in pg.inner_text("#msgGrpMembres"), "v1073 : liste des membres du groupe")
    pg.fill("#msgGrpNom", "Éducateurs 2027"); pg.click("#msgGrpRenommer"); pg.wait_for_timeout(300)
    up = [a["ligne"] for a in pg.evaluate("window.__appels") if a.get("t") == "msg_salons" and a.get("op") == "update"]
    verifier(up and up[-1] == {"nom": "Éducateurs 2027"}, f"v1073 : groupe non renommé ({up})")
    pg.click("#msgGrpMembres button:has-text('Retirer')"); pg.wait_for_timeout(300)
    verifier(any(a.get("t") == "msg_membres" and a.get("op") == "delete" for a in pg.evaluate("window.__appels")), "v1073 : membre non retiré")
    GRP2 = dict(GRP, cree_par=PROF)
    dq = donnees(True); dq.update({"salons": SALONS + [GRP2], "membres": [{"salon_id": "s-grp", "user_id": MOI}, {"salon_id": "s-grp", "user_id": PROF}]}); ouvrir(dq)
    pg.click(".msg-it:has-text('Éducateur GSTF')"); pg.wait_for_timeout(300)
    verifier(pg.locator("#msgAjout").count() == 0, "v1073 : un simple membre voit 👤+")
    pg.click("#msgGerer"); pg.wait_for_timeout(100)
    verifier(pg.locator("#msgGrpMembres button:has-text('Retirer')").count() == 0 and pg.locator("#msgGrpNom").count() == 0, "v1073 : un simple membre peut retirer ou renommer")
    pg.click("#msgQuitter"); pg.wait_for_timeout(300)
    verifier(any(a.get("t") == "msg_membres" and a.get("op") == "delete" for a in pg.evaluate("window.__appels")), "v1073 : quitter le groupe")
    # v1072 : lecture sans connexion (la copie gardée sert quand le réseau manque)
    pg.click(".msg-it:has-text('Général')"); pg.wait_for_timeout(300)
    cache = pg.evaluate("JSON.parse(localStorage.getItem('gstf-msg-cache')||'null')")
    verifier(cache and cache["u"] == MOI and "s-gen" in cache.get("msgs", {}), "v1072 : discussion non gardée sur le téléphone")
    pg.evaluate("""() => { window.__horsLigne = true; const de = window.sb.from, rp = window.sb.rpc;
      window.sb.from = (t) => { const q = de(t); const r = q.run.bind(q); q.run = () => t === "msg_lus" ? r() : ({ data: null, error: { message: "Failed to fetch" } }); return q; };
      window.sb.rpc = async () => ({ data: null, error: { message: "Failed to fetch" } }); }""")
    pg.evaluate("MESSAGERIE.ouvrir()"); pg.wait_for_timeout(400)
    t = pg.inner_text("#msgList")
    verifier("Hors connexion" in t and "Général" in t, f"v1072 : liste non relue sans réseau ({t[:120]!r})")
    pg.click(".msg-it:has-text('Général')"); pg.wait_for_timeout(300)
    verifier("Bienvenue à tous" in pg.inner_text("#msgFlux"), "v1072 : discussion non relue sans réseau")
    pg.goto("file://" + os.path.join(d, "p.html") + "?d=" + urllib.parse.quote(json.dumps(donnees(True))))
    pg.evaluate("localStorage.clear(); window.PAS_A_MOI = () => true; MESSAGERIE.ouvrir()"); pg.wait_for_timeout(300)
    pg.click(".msg-it:has-text('Général')"); pg.wait_for_timeout(300)
    verifier(pg.evaluate("localStorage.getItem('gstf-msg-cache')") is None, "v1072 : copie gardée sur un appareil prêté")

    verifier(not erreurs, f"erreurs JavaScript : {erreurs}")
    b.close()

if fautes:
    print("ÉCHEC essai_messagerie :"); [print("  -", x) for x in fautes]; sys.exit(1)
print("essai_messagerie : tout est en ordre (visiteur, liste, annuaire, non lus, envoi, sans réseau, direct, photo, annonces, notifications, sourdine, réactions, modification, sondage, transfert, recherche, urgent, qui a lu, permissions, lecture sans connexion, gérer un groupe, appui long, supprimer pour moi)")
# v1114 : vu, coupure, anciens messages, vocal (lancé ici pour que le garde-fou le lance aussi)
import subprocess
# v1135 : photo de groupe, messages programmés, diffusion, liens ; v1137 : chaque page s'ouvre en haut
sys.exit(max(subprocess.run([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), e), R]).returncode for e in ("essai_messagerie_fiable.py", "essai_messagerie_plus.py", "essai_positions.py")))
