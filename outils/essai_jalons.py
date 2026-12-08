#!/usr/bin/env python3
"""GSTF · Garde-fou : H5, l’année qui se pilote seule (v860).

Le site est servi en local avec la FAUSSE base (fausse_base_essai.js) : rien n'est lu ni écrit dans la vraie.
Le calendrier académique est remplacé, pour l'essai, par trois jalons datés par rapport à aujourd'hui
(dans 5 jours, aujourd'hui, dans 30 jours), pour que l'essai ne dépende pas de la date du jour.
Vérifie, sur téléphone (380 px) et sur ordinateur :
  - « À faire aujourd'hui » de l'administration annonce « À préparer » trois semaines avant, et « Aujourd'hui » le jour même ;
  - pas un jalon à plus de 21 jours ; rien pour un compte qui n'est pas de l'administration ;
  - chaque jalon connu mène aux réponses de l'Aide qui disent comment le préparer, et ces réponses existent ;
  - « ✓ Fait » retire le jalon, et il ne revient pas ; il est aussi noté dans la base (v866) ;
  - règle du 8 décembre 2026 : le Recteur et le secrétariat voient les jalons, et ceux passés sans être cochés ;
    seul le Père Préfet a le bouton « ✓ Fait » ;
  - aucune erreur JavaScript.
Usage : python3 outils/essai_jalons.py [dossier du dépôt]"""
import functools, http.server, os, re, sys, threading
from playwright.sync_api import sync_playwright

RACINE = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
OUTILS = os.path.dirname(os.path.abspath(__file__))
FAUSSE = open(os.path.join(OUTILS, "fausse_base_essai.js"), encoding="utf-8").read()


class Silence(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Silence, directory=RACINE))
PORT = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
pb = []

# Les réponses citées par les jalons existent-elles ? (aide.js, ou fiches réservées par leur gabarit)
code = open(os.path.join(RACINE, "app.js"), encoding="utf-8").read()
if os.path.exists(os.path.join(RACINE, "m-membre.js")):  # v885 : app.js coupé en deux, la partie des membres à part
    code += "\n" + open(os.path.join(RACINE, "m-membre.js"), encoding="utf-8").read()
m = re.search(r"const JALONS_PREP=(\[.*?\]\]\]);", code, re.S)
titres_cites = set(re.findall(r'"([^"]{12,})"', m.group(1))) if m else set()
if not m:
    pb.append("JALONS_PREP introuvable dans app.js")
connus = set(re.findall(r'\{q:"((?:[^"\\]|\\.)*)"', open(os.path.join(RACINE, "aide.js"), encoding="utf-8").read()))
connus |= set(re.findall(r'"fiche":\{"q":"((?:[^"\\]|\\.)*)"', FAUSSE))
for t in sorted(titres_cites - connus):
    pb.append(f"le jalon renvoie à une réponse qui n'existe pas : « {t} »")

PREFET = "{type:'enseignant',role:'prefet',id:'p1',email:'p@gstf-faliarivo.ovh',nom:'ESSAI',prenoms:'Préfet'}"
ETU = "{type:'etudiant',id:7,annee:2,email:'etu@exemple.mg',nom:'ESSAI',prenoms:'Étudiant'}"


def carte(pg):
    return pg.evaluate("""async () => { const d = document.createElement('div'); document.body.appendChild(d);
        await aFaireCarte(d, true); await new Promise(r => setTimeout(r, 300)); const t = d.innerText;
        const f = [...d.querySelectorAll('[data-jalon-fiche]')].map(b => b.dataset.jalonFiche);
        const b = d.querySelector('[data-jalon-fait]'); b && b.click(); const apres = d.querySelectorAll('[data-jalon]').length;
        d.remove(); return [t, f, apres]; }""")


def essai(largeur, nom):
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_context(viewport={"width": largeur, "height": 860}, service_workers="block").new_page()
        err = []
        pg.on("pageerror", lambda e: err.append(str(e)))
        pg.add_init_script(FAUSSE)

        def route(r):
            u = r.request.url
            if "supabase" in u and u.endswith(".js"):
                return r.fulfill(status=404, body="")
            if not u.startswith(f"http://127.0.0.1:{PORT}"):
                return r.fulfill(status=204, body="")
            return r.continue_()
        pg.route("**/*", route)
        pg.goto(f"http://127.0.0.1:{PORT}/index.html", wait_until="domcontentloaded")
        pg.wait_for_timeout(1500)
        pg.evaluate("""() => { const j = n => { const d = new Date(TODAY + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
            for (const k of Object.keys(CALENDRIER)) CALENDRIER[k].items = [];
            CALENDRIER[1].items = [[j(5), 'Examens semestriels, jusqu’au 3 février', true], [j(0), 'Vacances de Noël (après-midi)'], [j(30), 'Sakafom-pitiavana']]; }""")

        pg.evaluate(f"() => {{ state.profil = {ETU}; }}")
        t, f, _ = carte(pg)
        if "À préparer" in t or "Aujourd’hui :" in t:
            pb.append(f"[{nom}] un étudiant voit les jalons de l'administration")

        pg.evaluate(f"() => {{ state.profil = {PREFET}; }}")
        t, f, apres = carte(pg)
        if "À préparer : Examens semestriels" not in t or "dans 5 jours" not in t:
            pb.append(f"[{nom}] « À préparer » manque pour un jalon dans 5 jours")
        if "Aujourd’hui : Vacances de Noël" not in t:
            pb.append(f"[{nom}] « Aujourd’hui » manque pour un jalon du jour")
        if "Sakafom" in t:
            pb.append(f"[{nom}] un jalon à 30 jours est déjà annoncé")
        if "Tableau de bord : suivre la saisie des notes" not in f or "Exporter toutes les données du site (sauvegarde complète)" not in f:
            pb.append(f"[{nom}] les jalons ne mènent pas aux bonnes réponses de l'Aide ({f})")
        if apres != 1:
            pb.append(f"[{nom}] « ✓ Fait » ne retire pas le jalon ({apres} restant(s))")
        t2, _, _ = carte(pg)
        if "Vacances de Noël" in t2 or "Examens semestriels" not in t2:
            pb.append(f"[{nom}] un jalon coché « fait » revient")
        # v866 : « ✓ Fait » est aussi noté dans la base ; v869 : le Recteur ne reçoit aucune alerte de jalon
        n = pg.evaluate("window.__appels.filter(a => a.rpc === 'jalon_fait').length")
        if n < 1:
            pb.append(f"[{nom}] « ✓ Fait » n'est pas noté dans la base (jalon_fait)")
        pg.evaluate("""() => { const j = n => { const d = new Date(TODAY + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
            CALENDRIER[1].items.push([j(-3), 'Réunion des enseignants'], [j(-5), 'Fête patronale']);
            window.__faits = [j(-5) + '|Fête patronale'];
            if (!sb.__jal) { const rpc = sb.rpc.bind(sb); sb.__jal = true;
              sb.rpc = (n, a) => n === 'jalons_faits_lire' ? Promise.resolve({ data: window.__faits.map(c => ({ cle: c })), error: null }) : rpc(n, a); }
            state.profil = {type:'enseignant',role:'recteur',id:'r1',email:'r@gstf-faliarivo.ovh',nom:'ESSAI',prenoms:'Recteur'}; }""")
        t3, _, _ = carte(pg)
        if "Pas encore marqué fait : Réunion des enseignants" not in t3:
            pb.append(f"[{nom}] le Recteur ne voit pas un jalon passé non coché")
        if "Fête patronale" in t3:
            pb.append(f"[{nom}] le Recteur voit en retard un jalon déjà coché")
        if "✓ Fait" in t3:
            pb.append(f"[{nom}] le Recteur a un bouton « ✓ Fait » (réservé au Père Préfet)")
        pg.evaluate("() => { state.profil = {type:'enseignant',role:'secretariat',id:'s1',email:'s@gstf-faliarivo.ovh',nom:'ESSAI',prenoms:'Secrétaire'}; }")
        t4, _, _ = carte(pg)
        if "Pas encore marqué fait : Réunion des enseignants" not in t4 or "À préparer" not in t4:
            pb.append(f"[{nom}] le secrétariat ne voit pas les jalons")
        if "✓ Fait" in t4:
            pb.append(f"[{nom}] le secrétariat a un bouton « ✓ Fait » (réservé au Père Préfet)")
        for x in err:
            pb.append(f"[{nom}] erreur JavaScript : {x[:160]}")
        b.close()


try:
    essai(380, "telephone")
    essai(1280, "ordinateur")
finally:
    srv.shutdown()
lignes = ["## L’année qui se pilote seule (H5)", ""]
lignes.append(f"- ✅ « À préparer » 21 jours avant, « Aujourd’hui » le jour même, d’après le calendrier publié ; {len(titres_cites)} réponses de l’Aide citées, toutes existantes ; « Fait » retenu ; rien pour un étudiant (téléphone et ordinateur)." if not pb else f"- ❌ {len(pb)} problème(s) :")
lignes += [f"  - {x}" for x in pb]
texte = "\n".join(lignes)
print(texte)
if os.environ.get("GITHUB_STEP_SUMMARY"):
    open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8").write(texte + "\n")
sys.exit(1 if pb else 0)
