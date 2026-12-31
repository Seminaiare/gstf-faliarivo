#!/usr/bin/env python3
"""GSTF · v1157 (SQL 374) : appui long sur une discussion (base simulée, aucune donnée réelle).

  1. appui long au doigt et clic droit : menu de GSTF, la discussion ne s'ouvre pas ; un simple toucher l'ouvre ;
  2. « Supprimer pour moi » : discussions privées seulement ; anciens messages cachés partout (liste, discussion, recherche, copie du
     téléphone) ; elle revient avec le nouveau message seul ; rien n'est effacé dans la base ;
  3. « Marquer comme non lu » : compteur, puis lu à l'ouverture ;  4. sourdine : 8 heures, 1 semaine, toujours ; fin de la durée ;
  5. sans le SQL 374 : le menu garde épingler, archiver, sourdine simple ; rien d'autre n'est proposé.
Usage : python3 outils/essai_messagerie_ranger.py [dossier du dépôt]     (GSTF_CAPTURES=dossier garde des images)"""
import json, os, re, shutil, sys, tempfile
from playwright.sync_api import sync_playwright
R = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
CAPTURES = os.environ.get("GSTF_CAPTURES")
ICI = os.path.dirname(os.path.abspath(__file__))
FAUX = re.search(r'FAUX = r"""(.*?)"""', open(os.path.join(ICI, "essai_messagerie.py"), encoding="utf-8").read(), re.S).group(1)
SUITE = r"""
window.__rang = {}; window.__sour = {}; window.__rpc = []; window.confirm = t => { window.__question = t; return true; }; window.toast = () => {};
Q.prototype.gt = function (k, v) { (this.apres = this.apres || {})[k] = v; return this; };
const run0 = Q.prototype.run;
Q.prototype.run = function () {
  if (this.t === "msg_rangement") {
    if (this.op === "upsert") { if (window.__sans374 && "non_lu" in this.ligne) return { data: null, error: { message: "column non_lu" } }; __rang[this.ligne.salon_id] = Object.assign({}, __rang[this.ligne.salon_id], this.ligne); return { data: null, error: null }; }
    return { data: Object.values(__rang).map(x => Object.assign({}, x)), error: null }; }
  if (this.t === "msg_sourdine") {
    if (this.op === "upsert" || this.op === "insert") { __sour[this.ligne.salon_id] = this.ligne; return { data: null, error: null }; }
    if (this.op === "delete") { delete __sour[this.f.salon_id]; return { data: null, error: null }; }
    if (window.__sans374 && /jusqu_a/.test(this.col || "")) return { data: null, error: { code: "42703", message: "column msg_sourdine.jusqu_a does not exist" } };
    return { data: Object.values(__sour), error: null }; }
  const r = run0.call(this);
  if (this.apres && r && Array.isArray(r.data)) r.data = r.data.filter(m => Object.entries(this.apres).every(([k, v]) => new Date(m[k]) > new Date(v)));
  return r;
};
const sel0 = Q.prototype.select; Q.prototype.select = function (c) { this.col = c; return sel0.apply(this, arguments); };
const rpc0 = sb.rpc; sb.rpc = async function (n, a) {
  if (n === "msg_effacer") { __rpc.push([n, a]); const t = new Date().toISOString(); __rang[a.p_salon] = Object.assign({ salon_id: a.p_salon }, __rang[a.p_salon], { efface_le: t }); return { data: t, error: null }; }
  if (n === "msg_photos") return { data: [], error: null };
  return rpc0.apply(this, arguments); };
"""
def page_html():
    m = lambda i, s, u, t, h: {"id": i, "salon_id": s, "user_id": u, "texte": t, "supprime": False, "cree_le": f"2026-12-20T{h}:00Z", "cle": f"c{i}"}
    msgs = [m(1, "s-jean", "u-e1", "Ancien secret de Jean", "06:00"), m(2, "s-jean", "moi", "Ma vieille réponse", "06:05"), m(3, "s-paul", "u-e2", "Bonjour de Paul", "07:00"), m(4, "g-1", "u-e2", "Répétition à 17 h", "08:00")]
    dern = lambda i: msgs[i - 1]
    dn = {"connecte": True, "moi": "moi", "prof": "u-p", "messages": msgs,
          "non_lus": [{"salon_id": "s-jean", "non_lus": 0, "dernier": dern(2)}, {"salon_id": "s-paul", "non_lus": 0, "dernier": dern(3)}, {"salon_id": "g-1", "non_lus": 0, "dernier": dern(4)}],
          "salons": [{"id": "s-ann", "cle": "annonces", "nom": "Annonces", "kind": "salon", "cree_le": "2026-12-01T08:00:00Z"}, {"id": "s-jean", "cle": None, "nom": "", "kind": "prive", "cree_le": "2026-12-02T08:00:00Z"},
                     {"id": "s-paul", "cle": None, "nom": "", "kind": "prive", "cree_le": "2026-12-02T08:00:00Z"}, {"id": "g-1", "cle": None, "nom": "Chorale", "kind": "groupe", "cree_par": "u-e2", "cree_le": "2026-12-02T08:00:00Z"}],
          "membres": [{"salon_id": s, "user_id": u} for s, u in (("s-jean", "moi"), ("s-jean", "u-e1"), ("s-paul", "moi"), ("s-paul", "u-e2"), ("g-1", "moi"), ("g-1", "u-e2"))],
          "annuaire": [{"user_id": "moi", "nom": "Père ESSAI", "role": "enseignant", "type": "enseignant"}, {"user_id": "u-e1", "nom": "Jean PREMIER", "role": "etudiant", "type": "etudiant"}, {"user_id": "u-e2", "nom": "Paul SECOND", "role": "etudiant", "type": "etudiant"}]}
    return ('<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><link rel=stylesheet href=site.css><body><div id=msgApp></div><script>window.__DONNEES=' + json.dumps(dn) +
            ';window.state={profil:{type:"enseignant",nom:"Essai",role:"enseignant"}};</script><script src=faux.js></script><script src=suite.js></script><script src=m-messagerie.js></script>')
d = tempfile.mkdtemp()
for f in ("m-messagerie.js", "site.css", "serasera-entete.webp"): shutil.copy(os.path.join(R, f), d)
for n, t in (("faux.js", FAUX), ("suite.js", SUITE), ("p.html", page_html())): open(os.path.join(d, n), "w", encoding="utf-8").write(t)
fautes, erreurs = [], []
def verifier(c, t):
    if not c: fautes.append(t)
with sync_playwright() as p:
    b = p.chromium.launch()
    def neuf(avant=""):
        pg = b.new_context(viewport={"width": 360, "height": 740}, device_scale_factor=2 if CAPTURES else 1, color_scheme=os.environ.get("GSTF_THEME", "light"), locale="fr-FR", timezone_id="Europe/Rome", is_mobile=True, has_touch=True).new_page(); pg.set_default_timeout(5000)
        pg.on("pageerror", lambda e: erreurs.append(str(e))); pg.goto("file://" + d + "/p.html")
        if avant: pg.evaluate(avant)
        pg.evaluate("MESSAGERIE.ouvrir()"); pg.wait_for_timeout(700); return pg
    it = lambda pg, n: pg.locator("#msgList .msg-it").filter(has=pg.locator("b", has_text=n))
    def doigt(pg, n, ms=750):   # un vrai doigt, tenu puis levé
        r = it(pg, n).bounding_box(); q = {"x": r["x"] + 120, "y": r["y"] + r["height"] / 2}; c = pg.context.new_cdp_session(pg)
        c.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [q]}); pg.wait_for_timeout(ms); c.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []}); pg.wait_for_timeout(450)
    choix = lambda pg: [x.strip() for x in pg.locator(".msg-feuille .msg-choix").all_inner_texts()]
    def prendre(pg, mot): pg.click(f".msg-feuille .msg-choix:has-text('{mot}')"); pg.wait_for_timeout(350)
    def garder(pg, n):
        if CAPTURES: pg.screenshot(path=os.path.join(CAPTURES, n + ".png"))
    ouverte = lambda pg: pg.evaluate("document.getElementById('msgWrap').classList.contains('ouvert')")
    # 1. appui long
    pg = neuf(); doigt(pg, "Jean PREMIER"); c = " | ".join(choix(pg)); garder(pg, "1-menu")
    verifier(pg.locator(".msg-feuille").count() == 1 and not ouverte(pg), "1. l'appui long n'ouvre pas le menu, ou ouvre la discussion")
    verifier(all(x in c for x in ("Épingler", "Marquer comme non lu", "Mettre en sourdine", "Archiver", "Supprimer pour moi")), "1. menu incomplet : " + c)
    verifier(pg.evaluate("getComputedStyle(document.querySelector('.msg-it')).userSelect") == "none", "1. le texte se sélectionne encore")
    prendre(pg, "Annuler"); verifier(pg.locator(".msg-feuille").count() == 0, "1. Annuler ne ferme pas")
    doigt(pg, "Chorale"); verifier("Supprimer pour moi" not in " ".join(choix(pg)), "1. suppression proposée pour un groupe"); prendre(pg, "Annuler")
    doigt(pg, "Annonces"); c = " ".join(choix(pg)); verifier("Archiver" not in c and "Supprimer" not in c and "sourdine" in c, "1. menu des Annonces : " + c); prendre(pg, "Annuler")
    it(pg, "Paul SECOND").click(button="right"); pg.wait_for_timeout(450); verifier(pg.locator(".msg-feuille").count() == 1, "1. clic droit sans menu"); prendre(pg, "Annuler"); pg.wait_for_timeout(900)
    it(pg, "Paul SECOND").tap(); pg.wait_for_timeout(500); verifier(ouverte(pg), "1. un simple toucher n'ouvre plus la discussion")
    # 2. supprimer pour moi
    pg = neuf(); it(pg, "Jean PREMIER").tap(); pg.wait_for_timeout(500); verifier("Ancien secret" in pg.inner_text("#msgFlux"), "2. départ"); pg.click(".msg-head .msg-retour"); pg.wait_for_timeout(400)
    doigt(pg, "Jean PREMIER"); prendre(pg, "Supprimer pour moi")
    verifier("L’autre personne garde les siens" in pg.evaluate("window.__question||''"), "2. pas de question claire"); verifier(it(pg, "Jean PREMIER").count() == 0, "2. la discussion reste dans la liste"); garder(pg, "2-supprimee")
    verifier(pg.evaluate("__DONNEES.messages.filter(m=>m.salon_id==='s-jean'&&!m.supprime).length") == 2 and not pg.evaluate("window.__modifs"), "2. un message a été touché dans la base")
    verifier("Ancien secret" not in pg.evaluate("JSON.stringify(localStorage)"), "2. la copie du téléphone garde les messages")
    pg.evaluate("MESSAGERIE.ouvrir()"); pg.wait_for_timeout(700); verifier(it(pg, "Jean PREMIER").count() == 0, "2. elle revient au rechargement")
    pg.evaluate("""()=>{const m={id:50,salon_id:'s-jean',user_id:'u-e1',texte:'Un mot tout neuf',supprime:false,cree_le:new Date(Date.now()+1000).toISOString(),cle:'n1'};__DONNEES.messages.push(m);__DONNEES.non_lus[0]={salon_id:'s-jean',non_lus:1,dernier:m}}""")
    pg.evaluate("MESSAGERIE.ouvrir()"); pg.wait_for_timeout(700); verifier(it(pg, "Jean PREMIER").count() == 1, "2. elle ne revient pas avec un nouveau message")
    it(pg, "Jean PREMIER").tap(); pg.wait_for_timeout(600); t = pg.inner_text("#msgFlux"); verifier("tout neuf" in t and "Ancien secret" not in t and "vieille réponse" not in t, "2. anciens messages visibles : " + t[:120])
    # 3. non lu
    pg = neuf(); doigt(pg, "Paul SECOND"); prendre(pg, "Marquer comme non lu"); verifier(it(pg, "Paul SECOND").locator(".msg-n").count() == 1 and pg.evaluate("__rang['s-paul'].non_lu") is True, "3. pas marquée non lue"); garder(pg, "3-non-lu")
    it(pg, "Paul SECOND").tap(); pg.wait_for_timeout(500); pg.click(".msg-head .msg-retour"); pg.wait_for_timeout(400); verifier(it(pg, "Paul SECOND").locator(".msg-n").count() == 0 and pg.evaluate("__rang['s-paul'].non_lu") is False, "3. reste non lue après l'ouverture")
    # 4. sourdine
    doigt(pg, "Paul SECOND"); prendre(pg, "Mettre en sourdine"); c = " | ".join(choix(pg)); garder(pg, "4-sourdine"); verifier(all(x in c for x in ("8 heures", "1 semaine", "Toujours")) and "appels" in pg.inner_text(".msg-feuille"), "4. choix de durée : " + c)
    pg.wait_for_timeout(200); prendre(pg, "8 heures"); h = pg.evaluate("(new Date(__sour['s-paul'].jusqu_a)-Date.now())/36e5"); verifier(7.9 < h <= 8 and "🔕" in it(pg, "Paul SECOND").inner_text(), f"4. durée enregistrée : {h}")
    pg.evaluate("__sour['s-paul'].jusqu_a=new Date(Date.now()-1000).toISOString()"); pg.evaluate("MESSAGERIE.ouvrir()"); pg.wait_for_timeout(700); verifier("🔕" not in it(pg, "Paul SECOND").inner_text(), "4. durée finie : encore en sourdine")
    doigt(pg, "Chorale"); prendre(pg, "Mettre en sourdine"); pg.wait_for_timeout(200); prendre(pg, "Toujours"); verifier(pg.evaluate("__sour['g-1'].jusqu_a") is None, "4. « Toujours » a une fin")
    doigt(pg, "Chorale"); prendre(pg, "Rétablir"); verifier(not pg.evaluate("!!__sour['g-1']"), "4. notifications non rétablies")
    # 5. sans le SQL 374
    pg = neuf("window.__sans374=1"); doigt(pg, "Jean PREMIER"); c = " | ".join(choix(pg)); verifier("Épingler" in c and "Archiver" in c and "sourdine" in c and "Supprimer" not in c and "non lu" not in c, "5. sans le SQL 374 : " + c)
    prendre(pg, "Épingler"); verifier("📌" in it(pg, "Jean PREMIER").inner_text(), "5. épingler ne marche plus sans le SQL 374")
    b.close()
shutil.rmtree(d, ignore_errors=True)
fautes += ["erreur JavaScript : " + e[:200] for e in erreurs]
print("essai_messagerie_ranger : " + ("tout est en ordre" if not fautes else "❌\n  - " + "\n  - ".join(fautes))); sys.exit(bool(fautes))
