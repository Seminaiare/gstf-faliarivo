#!/usr/bin/env python3
"""GSTF · v1140 : « Livres à valider » (fausse base, aucun réseau).
  1. le professeur voit les livres de ses matières, peut voir les autres ; le Préfet voit tout ;
  2. valider ou écarter : la bonne fiche part, le livre disparaît ; « Annuler » le remet ; déjà décidé ailleurs : absent, ou dit par qui ;
  3. un titre ne fabrique jamais de balise ; un lien qui n'est pas https n'est pas montré ;
  4. l'étudiant n'a pas la page, mais le rayon « Livres recommandés » ; 5. sans le SQL 369 : une phrase claire.
  6. le programme de la semaine : 100 livres, ni revue, ni livre d'enfants, ni livre déjà proposé.
Usage : python3 outils/essai_livres.py .     (GSTF_CAPTURES=dossier garde des images)"""
import functools, http.server, json, os, subprocess, sys, tempfile, threading
from playwright.sync_api import sync_playwright
R = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else "."); ICI = os.path.dirname(os.path.abspath(__file__)); CAP = os.environ.get("GSTF_CAPTURES")
FAUSSE = open(os.path.join(ICI, "fausse_base_essai.js"), encoding="utf-8").read(); fautes = []
def verifier(c, t):
    if not c: fautes.append(t)
class S(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(S, directory=R)); threading.Thread(target=srv.serve_forever, daemon=True).start(); B = f"http://127.0.0.1:{srv.server_address[1]}"
def livre(i, m, **k): return dict(dict(cle=f"isbn:978220400{i:04d}", titre=f"Livre d’essai {i}", auteur="Auteur, Jean", editeur="Éditeur", annee=2025, pages=200, isbn=f"978220400{i:04d}", url=f"https://catalogue.bnf.fr/{i}", sujets=["Foi"], acces="achat", verifier=False, matiere=m), **k)
L = [livre(1, "bible", titre="<img src=x onerror=window.__pirate=1>Exégèse"), livre(2, "bible", url="javascript:alert(1)"), livre(3, "bible"), livre(4, "dogme", acces="libre", isbn="", sujets=[], pages=None), livre(5, "morale", verifier=True), livre(6, "pastorale")] + [livre(i, "bible") for i in range(10, 40)]
LISTE = json.dumps({"semaines": [{"le": "2026-12-28", "livres": L}]})
MONTER = """async ([profil, cours, sans]) => {
  window.__R = []; window.__faits = [{ cle: 'isbn:9782204000003' }];
  const f0 = sb.from.bind(sb), r0 = sb.rpc.bind(sb);
  sb.from = t => { if (t !== 'livres_choix') return f0(t); const q = {}; ['select', 'gte', 'eq', 'order'].forEach(m => q[m] = (...a) => { if (m === 'eq') q['_' + a[0]] = a[1]; return q; });
    q.range = async () => sans ? { data: null, error: { code: 'PGRST205', message: "Could not find the table 'public.livres_choix'" } } : { data: q._decision ? [{ cle: 'x', matiere: 'dogme', titre: '<b>Validé</b>', auteur: 'A', editeur: 'E', annee: 2024, isbn: '', url: 'https://www.vatican.va/x', acces: 'libre' }] : window.__faits, error: null }; return q; };
  sb.rpc = async (n, a) => { if (!/^livre_/.test(n)) return r0(n, a); window.__R.push([n, a]); if (n === 'livre_annuler') return { data: true, error: null }; return window.__deja ? { data: { ok: false, nouveau: false, decision: 'valide', par: 'P. Autre' }, error: null } : { data: { ok: true, nouveau: true, decision: a.p_decision, par: 'Moi' }, error: null }; };
  state.profil = profil; if (cours) COURS.filter(c => c.prof === profil.id).forEach(c => { c.prof = 'x'; }), COURS[0].prof = profil.id, COURS[0].nom = cours;
  if (profil.type === 'enseignant') { showTab('professeur'); await renderProfPanel(); profOnglet('livres'); } else showTab('bibliotheque');
  await new Promise(r => setTimeout(r, 900));
}"""
with sync_playwright() as p:
    b = p.chromium.launch(); err = []
    def neuf(profil, cours=None, sans=False, l=360):
        pg = b.new_context(viewport={"width": l, "height": 800}, service_workers="block").new_page(); pg.set_default_timeout(6000); pg.on("pageerror", lambda e: err.append(str(e))); pg.add_init_script(FAUSSE); pg.add_init_script("try { ['enseignant', 'etudiant', 'admin'].forEach(x => localStorage.setItem('gstf-visite-' + x, '1')); } catch {}")   # visite guidée déjà vue
        def route(r):
            u = r.request.url
            if u.endswith("/livres-a-valider.json"): return r.fulfill(status=200, body=LISTE, content_type="application/json")
            return r.continue_() if u.startswith(B) else r.fulfill(status=404 if u.endswith(".js") else 204, body="")
        pg.route("**/*", route); pg.goto(B + "/index.html", wait_until="domcontentloaded"); pg.wait_for_timeout(2500); pg.evaluate(MONTER, [profil, cours, sans]); return pg
    n = lambda pg: pg.locator("#profLivres [data-livre]").count(); puces = lambda pg: pg.eval_on_selector_all("#profLivres [data-mat]", "l => l.map(x => x.textContent)")
    def toucher(pg, q): pg.eval_on_selector(q, "e => e.scrollIntoView({ block: 'center' })"); pg.click(q)   # jamais sous l'en-tête fixe
    def essai(nom, f):
        try: f()
        except Exception as e: fautes.append(nom + " : " + " ".join(str(e).split("\n"))[:900])
    PROF, PREF = {"type": "enseignant", "id": "p1", "nom": "P. Essai", "role": "enseignant"}, {"type": "enseignant", "id": "p1", "nom": "P. Essai", "role": "prefet"}
    def prof():
        pg = neuf(PROF, "Exégèse des évangiles synoptiques"); t = pg.inner_text("#profLivres")
        verifier(puces(pg) == ["Écriture sainte (31)"], f"1. le professeur d'exégèse ne voit pas seulement sa matière : {puces(pg)}"); verifier(n(pg) == 20, f"1. {n(pg)} fiches au lieu de 20")
        verifier("Livre d’essai 3 " not in t + " " and "Livre d’essai 2\n" not in t, "2-3. livre déjà décidé ou lien dangereux affiché"); verifier("<img" in t and not pg.evaluate("window.__pirate"), "3. un titre a fabriqué une balise")
        verifier(pg.evaluate("document.documentElement.scrollWidth <= innerWidth"), "1. la page déborde sur un téléphone")
        if CAP: pg.evaluate("document.querySelector('#profLivres').scrollIntoView()"); pg.wait_for_timeout(300); pg.screenshot(path=CAP + "/livres_prof.png")
        toucher(pg, "[data-tout]"); verifier(len(puces(pg)) == 5, "1. les autres matières ne s'ouvrent pas"); toucher(pg, "[data-mat='bible']"); toucher(pg, "[data-livre='isbn:9782204000001'] [data-valider]"); pg.wait_for_timeout(200)
        a = pg.evaluate("__R[0]"); verifier(a[0] == "livre_decider" and a[1]["p_decision"] == "valide" and a[1]["p_cle"] == "isbn:9782204000001" and a[1]["p_fiche"]["matiere"] == "bible" and "sujets" not in a[1]["p_fiche"], f"2. décision mal envoyée : {a}")
        verifier(pg.locator("[data-livre='isbn:9782204000001']").count() == 0, "2. le livre validé reste affiché"); verifier("✓ Validé" in pg.inner_text("#profLivres") and "Livre validé" not in pg.inner_text("body"), "2. v1146 : un message couvre encore les boutons, ou la ligne « Validé » manque"); toucher(pg, "[data-annuler]"); pg.wait_for_timeout(200); verifier(pg.locator("[data-livre='isbn:9782204000001']").count() == 1, "2. « Annuler » ne remet pas le livre")
        pg.evaluate("window.__deja = 1"); toucher(pg, "[data-livre='isbn:9782204000001'] [data-ecarter]"); pg.wait_for_timeout(200); verifier(pg.locator("[data-livre='isbn:9782204000001']").count() == 0 and pg.locator("[data-annuler]").count() == 0, "2. livre décidé par un autre : encore affiché, ou « Annuler » proposé")
        pg.evaluate("window.__deja = 0"); k = pg.locator("#profLivres [data-livre]").nth(5).get_attribute("data-livre"); toucher(pg, f"[data-livre='{k}'] [data-ecarter]"); pg.wait_for_timeout(200)
        verifier(pg.evaluate("[...document.querySelector('#profLivres [data-annuler]').closest('.grid').children].indexOf(document.querySelector('#profLivres [data-annuler]').parentElement)") == 5 and "✗ Écarté" in pg.inner_text("#profLivres"), "2. v1146 : « Annuler » n'est pas à la place du livre")
        if CAP: pg.screenshot(path=CAP + "/livres_annuler.png")
        toucher(pg, "[data-annuler]"); pg.wait_for_timeout(200)
        toucher(pg, "[data-plus]"); verifier(n(pg) == 30, f"1. « Voir plus » : {n(pg)}")
    essai("prof", prof)
    def prefet():
        pg = neuf(PREF, l=1100); q = puces(pg); verifier(q == ["Tout (34)", "Dogmatique et sacrements (1)", "Écriture sainte (31)", "Morale (1)", "Pastorale (1)"], f"1. le Préfet ne voit pas tout : {q}")
        toucher(pg, "[data-mat='morale']"); verifier("éditeur à vérifier" in pg.inner_text("#profLivres"), "1. « éditeur à vérifier » absent"); toucher(pg, "[data-mat='dogme']"); verifier("null" not in pg.inner_text("#profLivres"), "1. « null » affiché")
        if CAP: toucher(pg, "[data-mat='tout']"); pg.evaluate("document.querySelector('#profOnglets').scrollIntoView()"); pg.wait_for_timeout(300); pg.screenshot(path=CAP + "/livres_prefet.png")
    essai("préfet", prefet)
    def etudiant():
        pg = neuf({"type": "etudiant", "id": 5, "nom": "E", "prenoms": "E", "annee": 1}); verifier(pg.is_visible("#bqRecom") and pg.evaluate("__R.length") == 0, "4. rayon absent pour l'étudiant")
        toucher(pg, "#bqRecom summary"); pg.wait_for_timeout(900); t = pg.inner_text("#bqRecomL"); verifier("<b>Validé</b>" in t and "gratuit à lire" in t and "Valider" not in t.replace("Validé", ""), "4. rayon de l'étudiant faux : " + t[:200])
        if CAP: pg.evaluate("document.querySelector('#bqRecom').scrollIntoView()"); pg.wait_for_timeout(300); pg.screenshot(path=CAP + "/livres_etudiant.png")
    essai("étudiant", etudiant)
    essai("sans", lambda: verifier("SQL 369" in neuf(PREF, sans=True).inner_text("#profLivres"), "5. sans le SQL 369 : pas d'explication"))
    b.close()
# 6. le programme de la semaine, avec des réponses au format de la BnF
sys.path.insert(0, ICI); import livres_semaine as LS
with tempfile.TemporaryDirectory() as f, tempfile.TemporaryDirectory() as d:
    os.mkdir(d + "/outils"); k = 0
    rec = lambda t, e, i, ty="texte imprimé", pp=250: f'<srw:record><srw:recordData><d xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier>http://catalogue.bnf.fr/ark:/12148/cb{i[-9:]}</dc:identifier><dc:title>{t} / X</dc:title><dc:creator>Essai, Jean (1961-....). Auteur du texte</dc:creator><dc:publisher>{e} (Paris)</dc:publisher><dc:date>ANNEE</dc:date><dc:identifier>ISBN {i}</dc:identifier><dc:format>1 vol. ({pp} p.)</dc:format><dc:language>fre</dc:language><dc:type>{ty}</dc:type></d></srw:recordData></srw:record>'
    y = LS.datetime.date.today().year
    for m in LS.DEWEY:
        for haut, nbre in ((y + 1, 40), (y - 4, 40)):
            x = ""
            for _ in range(nbre): k += 1; x += rec(f"Théologie {k}", "Cerf", f"97822{k:08d}")
            for t, e, ty, pp in (("Revue de théologie X", "Cerf", "publication en série imprimée", 200), ("Coloriage de la Bible X", "Mame", "texte imprimé", 200), ("Théologie plaquette X", "Cerf", "texte imprimé", 32),
                                 ("100 rhums X", "Cerf", "texte imprimé", 200), ("La Bible et la franc-maçonnerie X", "Cerf", "texte imprimé", 200), ("La foi inconnue X", "Éditeur Inconnu", "texte imprimé", 200)):
                k += 1; x += rec(t, e, f"97833{k:08d}", ty, pp)
            open(f"{f}/bnf_{m}_{haut}_1.xml", "w", encoding="utf-8").write(f'<srw:r xmlns:srw="http://www.loc.gov/zing/srw/"><srw:numberOfRecords>46</srw:numberOfRecords>{x.replace("ANNEE", str(haut - 1))}</srw:r>')
    env = dict(os.environ, LIVRES_FAUX=f, PYTHONDONTWRITEBYTECODE="1"); go = lambda **e: subprocess.run([sys.executable, ICI + "/livres_semaine.py", d], env=dict(env, **e), capture_output=True, text=True); l = lambda: json.load(open(d + "/livres-a-valider.json", encoding="utf-8"))["semaines"][0]["livres"]
    r1 = go(); a = l(); verifier(r1.returncode == 0 and len(a) == 100, f"6. {len(a)} livres au lieu de 100"); verifier(not [x for x in a if " X" in x["titre"]], "6. revue, coloriage, plaquette, hors sujet ou éditeur inconnu proposés"); verifier("déjà faite" in go().stdout, "6. la semaine est refaite")
    go(LIVRES_FORCER="oui"); verifier(not {x["cle"] for x in a} & {x["cle"] for x in l()}, "6. un livre est proposé deux fois")
if err: fautes.append("erreurs dans la page : " + " | ".join(sorted(set(err))[:3]))
if fautes: print("ÉCHEC essai_livres :\n  - " + "\n  - ".join(fautes)); sys.exit(1)
print("essai_livres : tout est en ordre (professeur, Préfet, étudiant, sans le SQL 369, programme de la semaine)")
