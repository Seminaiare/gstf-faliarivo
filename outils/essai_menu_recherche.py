#!/usr/bin/env python3
"""GSTF · Garde-fou : la recherche du menu de l’Administration trouve vite (v928).

1. L’index du menu (ADM_MOTS dans m-membre.js) est à jour : outils/menu_mots.py --verifier.
2. Les 100 questions de la secrétaire (C6, outils/questions_aide.json) : pour chaque question dont la réponse attendue
   ouvre une page de l’Administration (go: adm), cette page sort dans les 3 premiers résultats de la recherche du menu.
   Le score ne recule jamais : il doit rester au moins égal à celui de outils/menu_reference.json.
3. Un nom trouve la personne (étudiant, enseignant) avec ses actions ; une recherche sans résultat est notée
   (aideNoter « Menu : … »), pour ajouter le mot qui manquait.
Usage : python3 outils/essai_menu_recherche.py [dossier du dépôt]"""
import functools, http.server, json, os, re, subprocess, sys, threading
from playwright.sync_api import sync_playwright

RACINE = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
ICI = os.path.dirname(os.path.abspath(__file__))
FAUSSE = open(os.path.join(ICI, "fausse_base_essai.js"), encoding="utf-8").read()
REF = json.load(open(os.path.join(ICI, "menu_reference.json"), encoding="utf-8"))
pb = []

r = subprocess.run([sys.executable, os.path.join(ICI, "menu_mots.py"), RACINE, "--verifier"], capture_output=True, text=True)
if r.returncode:
    pb.append(r.stdout.strip() or r.stderr.strip()[-200:])

# les questions mesurables : réponse attendue = fiche qui ouvre une page de l’Administration
sys.path.insert(0, ICI)
import importlib.util
spec = importlib.util.spec_from_file_location("menu_mots", os.path.join(ICI, "menu_mots.py"))
mm = importlib.util.module_from_spec(spec)
sys.argv_sauve = sys.argv
spec.loader.exec_module(mm)
mm.RACINE = RACINE
a = mm.lire("aide.js")
titre_page = {}
for m in re.finditer(r'\{q:"((?:[^"\\]|\\.)*)",r:\[[^\]]*\]', a):
    seg = a[m.end():m.end() + 8000]
    e = seg.find('{q:"')
    seg = seg[:e if e > 0 else len(seg)]
    go = re.search(r'go:\{tab:"admin"(?:,\w+:"[^"]*")*?,adm:"([a-z0-9_-]+)"', seg)
    if go:
        titre_page[json.loads('"' + m.group(1) + '"')] = go.group(1)
for x in json.loads(re.search(r"const AIDE_GABARITS=(\[.*?\]);\n", FAUSSE, re.S).group(1)):
    go = x["fiche"].get("go") or {}
    if go.get("tab") == "admin" and go.get("adm"):
        titre_page[x["fiche"]["q"]] = go["adm"]
Q = json.load(open(os.path.join(ICI, "questions_aide.json"), encoding="utf-8"))["questions"]
C6 = []
for x in Q:
    if not str(x.get("source", "")).startswith("C6"):
        continue
    att = x["attendu"] if isinstance(x["attendu"], list) else [x["attendu"]]
    pages = sorted({titre_page[t] for t in att if t in titre_page})
    if pages:
        C6.append((x["q"], pages))


class Silence(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Silence, directory=RACINE))
PORT = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
rates = []
with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_context(viewport={"width": 1280, "height": 900}, service_workers="block").new_page()
    erreurs = []
    pg.on("pageerror", lambda e: erreurs.append(str(e)))
    pg.add_init_script(FAUSSE)
    pg.route("**/*", lambda rq: rq.continue_() if rq.request.url.startswith(f"http://127.0.0.1:{PORT}") else rq.fulfill(status=204, body=""))
    pg.goto(f"http://127.0.0.1:{PORT}/index.html", wait_until="load")
    pg.wait_for_timeout(1500)
    pret = pg.evaluate("async()=>{await chargerMorceau('membre');return typeof admRang=='function'&&typeof ADM_MOTS=='object'}")
    if not pret:
        pb.append("admRang ou ADM_MOTS absent de m-membre.js")
    else:
        res = pg.evaluate("qs=>qs.map(q=>admRang(q).slice(0,3).map(x=>x[0]))", [q for q, _ in C6])
        for (q, pages), top in zip(C6, res):
            if not any(x in top for x in pages):
                rates.append(f"« {q} » → attendu {', '.join(pages)} ; trouvé {', '.join(top) or 'rien'}")
        # le nom de la page tapé comme avant : toujours en tête
        avant = pg.evaluate("()=>[['relev','releves'],['attestation','lettres'],['emploi du temps','edt'],['cartes','cartes']].filter(([q,a])=>(admRang(q)[0]||[])[0]!==a).map(x=>x[0])")
        if avant:
            pb.append("le nom d’une page tapé ne la met plus en tête : " + ", ".join(avant))
        # 3. personnes et journal
        out = pg.evaluate("""async()=>{
          const notes=[];window.aideNoter=(t,g)=>notes.push(t);state.profil={type:'enseignant',role:'prefet',id:'p0',nom:'Essai'};
          state.adminStudents=[{id:7,nom:'RAKOTOMALALA',prenoms:'Jean Aimé',annee:2,actif:true,email:'j.rakoto@exemple.invalid',telephone:'034 12 345 67'},{id:8,nom:'RABE',prenoms:'Paul',annee:1,actif:false}];
          state.adminProfs=[{id:'p1',nom:'P. Rakotondrabe'}];admPersCharger.v=null;
          let d=document.getElementById('admRes');if(!d){d=document.createElement('div');d.id='admRes';document.body.append(d)}
          let i=document.getElementById('admCherche');if(!i){i=document.createElement('input');i.id='admCherche';document.body.append(i)}
          i.value='rakoto';await admChercheMontrer('rakoto');
          const pers=[...d.querySelectorAll('.adm-pers')].map(x=>x.textContent.replace(/\\s+/g,' ').trim());
          const actions=d.querySelectorAll('[data-res-pers],[data-res-bul],[data-res-prof],[data-res-rec]').length,ecrire=d.querySelectorAll('.adm-pers a[href^="mailto:"],.adm-pers a[href*="wa.me"],.adm-pers a[href*="whatsapp"]').length;
          i.value='rabe';await admChercheMontrer('rabe');const retire=d.querySelectorAll('.adm-pers').length;
          i.value='zzqxw';await admChercheMontrer('zzqxw');await new Promise(r=>setTimeout(r,2700));
          i.value='imprimer la fiche de présence christologie';await admChercheMontrer(i.value);const aide=!!d.querySelector('[data-res-aide]');i.value='<img src=x onerror=window.__X=1>';await admChercheMontrer(i.value);
          return {pers,actions,ecrire,aide,retire,notes,xss:!!window.__X,img:!!d.querySelector('img')}}""")
        if len(out["pers"]) != 2 or out["actions"] != 4:
            pb.append(f"« rakoto » devrait trouver 1 étudiant (3 actions) et 1 enseignant (1 action) : {out['pers']}, {out['actions']} action(s)")
        if out["ecrire"] < 2:
            pb.append(f"« ✉️ Écrire » et « 💬 WhatsApp » attendus pour l’étudiant qui a un email et un téléphone : {out['ecrire']}")
        if not out["aide"]:
            pb.append("une phrase d’action (« imprimer la fiche de présence christologie ») ne propose pas « Demander à l’Aide »")
        if out["retire"]:
            pb.append("un étudiant retiré apparaît dans la recherche du menu")
        if out["notes"] != ["Menu : zzqxw"]:
            pb.append(f"une recherche sans résultat doit être notée une fois (« Menu : zzqxw ») : {out['notes']}")
        if out["xss"] or out["img"]:
            pb.append("la recherche du menu insère du HTML tapé (non protégé)")
    if erreurs:
        pb.append("erreurs JavaScript : " + " | ".join(erreurs[:3]))
    b.close()
srv.shutdown()

juste = len(C6) - len(rates)
print("## Recherche du menu de l’Administration\n")
if juste < REF["juste"]:
    pb.append(f"questions de la secrétaire : {juste}/{len(C6)} trouvées dans les 3 premiers résultats, moins que la référence ({REF['juste']})")
if pb:
    print("\n".join("- ❌ " + x for x in pb))
    if rates:
        print("- ℹ️ Pas dans les 3 premiers :\n" + "\n".join("  - " + x for x in rates))
    sys.exit(1)
print(f"- ✅ {juste}/{len(C6)} questions de la secrétaire : la bonne page sort dans les 3 premiers résultats (référence : {REF['juste']}).")
print("- ✅ un nom trouve la personne et ses actions ; une recherche sans résultat est notée ; index à jour.")
if rates:
    print("- ℹ️ Pas encore dans les 3 premiers :\n" + "\n".join("  - " + x for x in rates))
