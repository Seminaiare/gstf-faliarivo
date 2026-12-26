#!/usr/bin/env python3
"""GSTF · v1071 : essai de la « vie du Séminaire » dans la messagerie (m-messagerie.js et sw.js), base simulée.

Reprend le faux client de outils/essai_messagerie.py et ajoute les tables vie_offices, vie_services, vie_tours.
Horloge fixée par rapport à HORLOGE_ESSAI (outils/fausse_base_essai.js), en heure de Madagascar. On vérifie :
  - ⛪ pendant un office : bandeau « … jusqu’à … », la messagerie ne sonne pas, sauf un message 🚨 Urgent ;
    l’horaire est gardé pour sw.js (cache « gstf-vie ») ; sw.js : notification silencieuse pendant un office, sauf urgence ;
  - ⛪ un étudiant lit l’horaire sans pouvoir le modifier ; l’administration l’enregistre (refus d’une fin avant le début) ;
  - 🧹 un étudiant voit « Vos services » ; l’administration ajoute une personne, en retire une, reprend la semaine précédente ;
  - 🌙 après 19 h : bandeau du résumé ; résumé : non lus, offices de demain, services ; puis le bandeau disparaît ;
  - sans le SQL 351 : « SQL 351 à exécuter », sans erreur.
Usage : python3 outils/essai_vie.py [dossier du dépôt]
"""
import os, sys, re, json, shutil, tempfile, urllib.parse, datetime
from playwright.sync_api import sync_playwright

R = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
ICI = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(ICI, "essai_messagerie.py"), encoding="utf-8").read()
FAUX = re.search(r'FAUX = r"""(.*?)"""', src, re.S).group(1)
ns = {}
exec(re.search(r"(MOI, PROF, ETU2 = .*?)\nFAUX = ", src, re.S).group(1), ns)
HE = re.search(r'HORLOGE_ESSAI="(\d{4}-\d\d-\d\d)', open(os.path.join(ICI, "fausse_base_essai.js"), encoding="utf-8").read()).group(1)
J0 = datetime.date.fromisoformat(HE)
LUNDI = J0 - datetime.timedelta(days=J0.weekday())
iso = lambda d: d.isoformat()
def instant(hm, jours=0):   # heure de Madagascar (UTC+3) → instant UTC
    h, m = map(int, hm.split(":"))
    return (datetime.datetime.combine(J0 + datetime.timedelta(days=jours), datetime.time(h, m)) - datetime.timedelta(hours=3)).strftime("%Y-%m-%dT%H:%M:00Z")

VIE = r"""
Q.prototype.gte = function (k, v) { (this.gt = this.gt || {})[k] = v; return this; };
Q.prototype.lte = function (k, v) { (this.lt = this.lt || {})[k] = v; return this; };
const runAvant = Q.prototype.run;
Q.prototype.run = function () {
  if (!/^vie_/.test(this.t)) return runAvant.call(this);
  note({ t: this.t, op: this.op, ligne: this.ligne, f: this.f });
  if (window.__sansVie) return { data: null, error: { message: 'relation "public.' + this.t + '" does not exist' } };
  const T = D.vie[this.t];
  if (this.op === "select") return { data: this.un ? T[0] : T.filter(x => Object.keys(this.f).every(k => x[k] === this.f[k])
    && Object.keys(this.gt || {}).every(k => x[k] >= this.gt[k]) && Object.keys(this.lt || {}).every(k => x[k] <= this.lt[k])), error: null };
  if (this.op === "insert" || this.op === "upsert") {
    const l = [].concat(this.ligne).map(x => Object.assign({ id: x.id || ++D.vieId }, x));
    l.forEach(x => { const i = T.findIndex(y => y.id === x.id); if (i >= 0) T[i] = x; else T.push(x); });
    return { data: this.un ? l[0] : l, error: null };
  }
  if (this.op === "delete") { const avant = T.length; D.vie[this.t] = T.filter(x => !(this.f.id === x.id || (Array.isArray(this.f.id) && this.f.id.includes(x.id)))); return { data: null, error: null, n: avant }; }
  if (this.op === "update") { T.filter(x => x.id === this.f.id).forEach(x => Object.assign(x, this.ligne)); return { data: null, error: null }; }
  return { data: [], error: null };
};
const rpcAvant = window.sb.rpc;
window.sb.rpc = async function (n, a) { if (n === "msg_permissions" && a && a.p_jours === 7) { note({ rpc: n, args: a }); return { data: [{ id: 1, etat: "attente" }, { id: 2, etat: "accorde" }], error: null }; } return rpcAvant.apply(this, arguments); };
window.__sons = 0;
const AC = window.AudioContext; window.AudioContext = function () { window.__sons++; return new AC(); };
"""

def donnees(profil=None):
    s1, s2 = iso(LUNDI), iso(LUNDI - datetime.timedelta(days=7))
    return {"connecte": True, "moi": ns["MOI"], "prof": ns["PROF"], "salons": ns["SALONS"], "annuaire": ns["ANNUAIRE"],
            "messages": ns["MESSAGES"], "non_lus": ns["NON_LUS"], "profil": profil, "vieId": 100,
            "vie": {"vie_offices": [{"id": 1, "nom": "Laudes", "debut": "06:00:00", "fin": "06:30:00", "jours": [1, 2, 3, 4, 5, 6, 7], "ordre": 0, "actif": True},
                                    {"id": 2, "nom": "Vêpres", "debut": "18:00:00", "fin": "18:30:00", "jours": [1, 2, 3, 4, 5, 6, 7], "ordre": 1, "actif": True}],
                    "vie_services": [{"id": 1, "nom": "Vaisselle", "ordre": 0, "actif": True}, {"id": 2, "nom": "Sacristie", "ordre": 1, "actif": True}],
                    "vie_tours": [{"id": 1, "semaine": s1, "service_id": 1, "user_id": ns["MOI"]},
                                  {"id": 2, "semaine": s2, "service_id": 2, "user_id": ns["ETU2"]},
                                  {"id": 3, "semaine": s2, "service_id": 1, "user_id": ns["MOI"]}]}}

ADMIN = {"type": "enseignant", "nom": "PRÉFET", "prenoms": "Père", "role": "prefet"}
d = tempfile.mkdtemp()
for f in ("m-messagerie.js", "sw.js"): shutil.copy(os.path.join(R, f), os.path.join(d, f))
open(os.path.join(d, "faux.js"), "w", encoding="utf-8").write(FAUX + VIE)
open(os.path.join(d, "p.html"), "w", encoding="utf-8").write(
    '<!doctype html><meta charset=utf-8><body><div id="msgApp"></div><script>window.__DONNEES=JSON.parse(decodeURIComponent(location.search.slice(3)));'
    'window.state={profil:window.__DONNEES.profil||{type:"etudiant",nom:"ETUDIANT",prenoms:"Un",role:null}};</script>'
    '<script src="faux.js"></script><script src="m-messagerie.js"></script>')

fautes = []
def verifier(c, t):
    if not c: fautes.append(t)

with sync_playwright() as p:
    b = p.chromium.launch()
    def page(quand, dn, sans_vie=False):
        ctx = b.new_context(); pg = ctx.new_page()
        pg.clock.install(time=quand)
        err = []; pg.on("pageerror", lambda e: err.append(str(e)))
        pg.goto("file://" + os.path.join(d, "p.html") + "?d=" + urllib.parse.quote(json.dumps(dn)))
        if sans_vie: pg.evaluate("window.__sansVie = true")
        pg.evaluate("localStorage.clear(); MESSAGERIE.ouvrir()"); pg.clock.run_for(600)
        return ctx, pg, err

    # ⛪ Pendant les Laudes, étudiant
    ctx, pg, err = page(instant("06:10"), donnees())
    t = pg.inner_text("#msgList")
    verifier("Laudes jusqu’à 6 h 30" in t, f"office : bandeau absent ({t[:160]!r})")
    pg.evaluate("window.__sons = 0; window.__direct && window.__direct({ eventType: 'INSERT', new: { id: 900, salon_id: 's-etu', user_id: 'u-prof', texte: 'bonjour', cree_le: new Date().toISOString() } })")
    pg.clock.run_for(300)
    s1 = pg.evaluate("window.__sons")
    pg.evaluate("window.__direct && window.__direct({ eventType: 'INSERT', new: { id: 901, salon_id: 's-etu', user_id: 'u-prof', texte: 'vite', urgent: true, cree_le: new Date().toISOString() } })")
    pg.clock.run_for(300)
    s2 = pg.evaluate("window.__sons")
    verifier(s1 == 0, f"office : la messagerie a sonné ({s1})")
    verifier(s2 >= 1, "office : le message urgent n’a pas sonné")
    pg.evaluate("document.getElementById('msgMenu').open=true"); pg.click("text=⛪ Offices"); pg.clock.run_for(300)
    t = pg.inner_text("#msgChat")
    verifier("Vêpres" in t and "6 h – 6 h 30" in t and not pg.query_selector("#vieOffOk"), "offices : lecture étudiant incorrecte")
    pg.evaluate("document.getElementById('msgMenu').open=true"); pg.click("text=🧹 Services"); pg.clock.run_for(300)
    t = pg.inner_text("#msgChat")
    verifier("Vos services : Vaisselle" in t and not pg.query_selector(".vie-ajout"), f"services étudiant : {t[:200]!r}")
    verifier(not err, "erreurs JS (étudiant) : " + "; ".join(err))
    ctx.close()

    # ⛪🧹 Administration, 10 h
    dn = donnees(ADMIN)
    ctx, pg, err = page(instant("10:00"), dn)
    verifier("jusqu’à" not in pg.inner_text("#msgList"), "hors office : bandeau d’office affiché")
    pg.evaluate("document.getElementById('msgMenu').open=true"); pg.click("text=⛪ Offices"); pg.clock.run_for(300)
    pg.fill(".vie-off >> nth=1 >> .vie-fin", "17:00"); pg.click("#vieOffOk"); pg.clock.run_for(300)
    verifier("heure de fin après" in pg.inner_text("#msgChat"), "offices : fin avant début acceptée")
    pg.fill(".vie-off >> nth=1 >> .vie-fin", "18:40"); pg.click("text=+ Un office")
    pg.fill(".vie-off >> nth=2 >> .vie-nom", "Complies"); pg.fill(".vie-off >> nth=2 >> .vie-deb", "20:30"); pg.fill(".vie-off >> nth=2 >> .vie-fin", "20:50")
    pg.click("#vieOffOk"); pg.clock.run_for(500)
    off = pg.evaluate("window.__DONNEES.vie.vie_offices.map(o => o.nom + ' ' + o.fin)")
    verifier("Vêpres 18:40" in off and "Complies 20:50" in off, f"offices : non enregistrés ({off})")
    pg.evaluate("document.getElementById('msgMenu').open=true"); pg.click("text=🧹 Services"); pg.clock.run_for(300)
    pg.fill(".vie-serv >> nth=1 >> .vie-ajout", "Deux ÉTUDIANT (3e)"); pg.dispatch_event(".vie-serv >> nth=1 >> .vie-ajout", "change"); pg.clock.run_for(300)
    ajout = pg.evaluate("window.__DONNEES.vie.vie_tours.filter(t => t.service_id === 2 && t.user_id === 'u-etu2' && t.semaine === '%s').length" % iso(LUNDI))
    verifier(ajout == 1, "services : personne non ajoutée")
    pg.click("[aria-label='Retirer Un ETUDIANT']"); pg.clock.run_for(300)
    verifier(pg.evaluate("window.__DONNEES.vie.vie_tours.every(t => t.id !== 1)"), "services : personne non retirée")
    pg.click("#msgChat summary"); pg.click("text=↺ Reprendre les services de la semaine précédente"); pg.clock.run_for(300)
    n = pg.evaluate("window.__DONNEES.vie.vie_tours.filter(t => t.semaine === '%s').length" % iso(LUNDI))
    verifier(n == 2, f"services : reprise de la semaine précédente : {n} au lieu de 2 (sans doublon)")
    verifier(not err, "erreurs JS (administration) : " + "; ".join(err))
    ctx.close()

    # 🌙 Résumé du soir, 20 h, professeur
    ctx, pg, err = page(instant("20:00"), donnees({"type": "enseignant", "nom": "PROFESSEUR", "prenoms": "Père", "role": None}))
    verifier("Résumé du soir" in pg.inner_text("#msgList"), "résumé : bandeau absent à 20 h")
    pg.click("#vieBandeau"); pg.clock.run_for(500)
    t = pg.inner_text("#msgChat")
    verifier("3 messages non lus" in t, f"résumé : non lus ({t[:200]!r})")
    verifier("1 en attente" in t, "résumé : demandes de permission en attente absentes")
    verifier("Laudes à 6 h" in t and "Vêpres à 18 h" in t, "résumé : offices de demain absents")
    pg.eval_on_selector(".msg-retour", "b => b.click()"); pg.clock.run_for(200)
    verifier("Résumé du soir" not in pg.inner_text("#msgList"), "résumé : bandeau encore là après lecture")
    verifier(not err, "erreurs JS (résumé) : " + "; ".join(err))
    ctx.close()

    # Sans le SQL 351
    ctx, pg, err = page(instant("10:00"), donnees(), sans_vie=True)
    pg.evaluate("document.getElementById('msgMenu').open=true"); pg.click("text=🧹 Services"); pg.clock.run_for(300)
    verifier("SQL 351 à exécuter" in pg.inner_text("#msgChat"), "sans SQL 351 : message absent")
    verifier(not err, "erreurs JS (sans SQL 351) : " + "; ".join(err))
    ctx.close()

    # sw.js : notification silencieuse pendant un office, sauf urgence
    swsrc = open(os.path.join(d, "sw.js"), encoding="utf-8").read()
    ctx = b.new_context(); pg = ctx.new_page(); pg.clock.install(time=instant("06:10")); pg.goto("about:blank")
    res = pg.evaluate("""async (src) => {
      const ecoute = {}, montrees = [], CACHE_V = {};
      const caches = { open: async () => ({ match: async () => ({ json: async () => [{ debut: "06:00", fin: "06:30", jours: [1,2,3,4,5,6,7] }] }) }) };
      const self = { addEventListener: (n, f) => ecoute[n] = f, registration: { showNotification: async (t, o) => montrees.push([t, o]) }, location: { origin: "https://x" }, clients: {} };
      new Function("self", "caches", "fetch", src)(self, caches, async () => ({ ok: false }));
      for (const m of [{ title: "Père Professeur", body: "bonjour" }, { title: "🚨 Urgent · Père Préfet", body: "vite" }]) {
        let w; ecoute.push({ data: { json: () => m, text: () => "" }, waitUntil: x => w = x }); await w; }
      return montrees.map(([t, o]) => !!o.silent);
    }""", swsrc)
    verifier(res == [True, False], f"sw.js : silence pendant l’office incorrect ({res})")
    ctx.close(); b.close()

if fautes:
    print("❌ essai_vie :"); [print("  -", f) for f in fautes]; sys.exit(1)
print("essai_vie : tout est en ordre (offices et silence, sw.js, tours de service, résumé du soir, sans SQL 351)")
