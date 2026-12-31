#!/usr/bin/env python3
"""GSTF · Garde-fou (v1156) : une lecture qui échoue ne s'affiche jamais comme « Aucun… ».
Le site est servi en local avec la FAUSSE base ; on coupe la lecture d'une table, on ouvre l'écran, on vérifie
que la panne est dite et qu'aucun faux « Aucun… » n'apparaît, puis on rétablit et on touche « Réessayer ».
Usage : python3 outils/essai_lectures.py [dossier du dépôt]"""
import functools, http.server, os, sys, threading
from playwright.sync_api import sync_playwright

RACINE = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
FAUSSE = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "fausse_base_essai.js"), encoding="utf-8").read()


class Silence(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Silence, directory=RACINE))
PORT = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
pb, err = [], []
COUPURE = """() => { window.__coupe = new Set(); const rate = () => { const q = new Proxy(function () {}, { get: (t, k) =>
    k === 'then' ? (ok, ko) => Promise.resolve({ data: null, error: { message: 'TypeError: Failed to fetch' } }).then(ok, ko) : () => q }); return q; };
  const f = sb.from.bind(sb), r = sb.rpc.bind(sb); sb.from = t => __coupe.has(t) ? rate() : f(t); sb.rpc = (n, a) => __coupe.has(n) ? rate() : r(n, a); }"""
PREFET = "{type:'enseignant',role:'prefet',id:'p1',email:'essai.prefet@gstf-faliarivo.ovh',nom:'ESSAI',prenoms:'Préfet'}"
ETU = "{type:'etudiant',id:9001,annee:1,nom:'ESSAI',prenoms:'Étudiant',email:'essai.etudiant@gstf-faliarivo.ovh'}"
# nom, profil, conteneur, ouverture, tables coupées une à une, faux message interdit
CAS = [
    ("Évaluation", PREFET, "adm-evaluation", "renderAdminEvaluation()", ["est_prefet", "reglages", "evaluations"], ["réservés au Père Préfet", "Aucune évaluation"]),
    ("Devoirs", ETU, "stuDevoirs", "renderStuDevoirs()", ["devoirs", "remises"], ["Aucun devoir", "Non remis", "À rendre"]),
    ("Bibliothécaires", PREFET, "bqGBox", "gReglages()", ["bibliothecaires"], ["Aucun bibliothécaire"]),
    ("Documents du cours", "null", "essaiDocs", "ressourcesCours('C1',document.getElementById('essaiDocs'))", ["documents_cours"], ["Aucun document"]),
]
with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_context(viewport={"width": 390, "height": 860}, service_workers="block").new_page()
    pg.on("pageerror", lambda e: err.append(str(e)))
    pg.add_init_script(FAUSSE)

    def route(r):
        u = r.request.url
        if "supabase" in u and u.endswith(".js"):
            return r.fulfill(status=404, body="")
        return r.continue_() if u.startswith(f"http://127.0.0.1:{PORT}") else r.fulfill(status=204, body="")
    pg.route("**/*", route)
    pg.goto(f"http://127.0.0.1:{PORT}/index.html", wait_until="domcontentloaded")
    pg.wait_for_timeout(1500)
    pg.evaluate("async () => { await chargerEspace(); for (const m of ['membre', 'portail', 'bibliotheque']) await chargerMorceau(m); }")
    pg.wait_for_timeout(1500)
    pg.evaluate(COUPURE)
    for nom, profil, boite, ouvrir, tables, interdits in CAS:
        pg.evaluate("([id]) => { document.querySelectorAll('#' + id).forEach(e => e.remove()); const d = document.createElement('div'); d.id = id; document.body.appendChild(d); }", [boite])
        for t in tables:
            pg.evaluate("([p, i]) => { state.profil = (0, eval)('(' + p + ')'); __coupe = new Set([i]); }", [profil, t])
            pg.evaluate("([id]) => { const e = document.getElementById(id); e.innerHTML = ''; delete e.dataset.ok; }", [boite])
            pg.evaluate("async x => { await (0, eval)(x) }", ouvrir)
            pg.wait_for_timeout(250)
            x = pg.inner_text("#" + boite)
            if "Le chargement a échoué" not in x:
                pb.append(f"{nom} ({t} coupée) : la panne n'est pas dite : « {x[:90]} »")
                continue
            pb += [f"{nom} ({t} coupée) : faux message « {m} »" for m in interdits if m in x]
            pg.evaluate("() => { __coupe = new Set() }")
            pg.evaluate("id => document.querySelector('#' + id + ' [data-relire]').click()", boite)
            pg.wait_for_timeout(500)
            if "Le chargement a échoué" in pg.inner_text("#" + boite):
                pb.append(f"{nom} ({t} rétablie) : « Réessayer » ne recharge pas")
    # Admission aux examens : jamais « ✅ Aucun étudiant » quand la liste ou les absences n'ont pas été lues
    pg.evaluate("p => { state.profil = (0, eval)('(' + p + ')'); state.adminStudents = null; __coupe = new Set(['etudiants']) }", PREFET)
    pg.evaluate("async () => { await exnAdmissionDlg([]) }")
    pg.wait_for_timeout(300)
    if pg.locator("[data-xa=calc]").count():
        pb.append("Admission : le calcul est proposé sans la liste des étudiants")
    if pg.evaluate("state.adminStudents !== null"):
        pb.append("Admission : une liste vide est gardée en mémoire")
    pg.evaluate("async () => { __coupe = new Set(); await exnAdmissionDlg([]); window.exnAdmissionCalc = async L => L.slice(0, 1).map(c => ({ c, err: 'panne' })); exnAdmissionCalc = window.exnAdmissionCalc; }")
    pg.evaluate("document.querySelector('[data-xa=calc]').click()")
    pg.wait_for_timeout(500)
    x = pg.inner_text("[data-xa=res]")
    if "Aucun étudiant n’a dépassé" in x or "Résultat incomplet" not in x:
        pb.append(f"Admission : absences non lues : « {x[:120]} »")
    b.close()
pb += ["erreur JavaScript : " + e[:200] for e in err]
print("essai_lectures : " + ("tout est en ordre" if not pb else "❌\n  - " + "\n  - ".join(pb)))
sys.exit(bool(pb))
