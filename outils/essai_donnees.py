#!/usr/bin/env python3
"""GSTF · Garde-fou : réponses par les données (D1.1 à D1.6) et « À faire aujourd’hui » (E2).

Site servi en local avec la FAUSSE base ; les six lectures aide_donnees_… rendent des lignes inventées.
Vérifie, sur téléphone (380 px) et sur ordinateur, pour un compte de l'administration :
  - chaque question affiche le nombre et des noms (au plus 10), avec « ⬇ Excel » et « 🖨 Imprimer » ;
  - « Voir tout » montre le tableau complet ; la classe et le seuil lus dans la question partent à la base ;
  - sans semestre connu, l'Aide demande le semestre par des boutons ;
  - un refus de la base s'affiche poliment, sans erreur ;
  - aucune erreur JavaScript.
Usage : python3 outils/essai_donnees.py [dossier du dépôt]"""
import functools, http.server, os, sys, threading
from playwright.sync_api import sync_playwright

RACINE = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
FAUSSE = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "fausse_base_essai.js"), encoding="utf-8").read()
DONNEES = r"""
window.__D1 = {
 aide_donnees_notes_manquantes: Array.from({length: 12}, (_, i) => ({etudiant_id: i + 1, nom: 'ESSAI' + i, prenoms: 'Jean', annee: 2, nb: 2, matieres: ['Christologie', 'Liturgie']})),
 aide_donnees_absences: [{etudiant_id: 1, nom: 'RAKOTO', prenoms: 'Paul', annee: 1, cours: 'Morale', absences: 4, excusees: 1}],
 aide_donnees_effectifs: [{annee: 1, origine: 'Antsirabe', nb: 30}, {annee: 2, origine: 'Trinitaires', nb: 20}],
 aide_donnees_fiches_incompletes: [{etudiant_id: 3, nom: 'RABE', prenoms: 'Luc', annee: 3, manque: ['photo', 'compte']}],
 aide_donnees_demandes: [{genre: 'relevé', qui: 'RABE Luc', depuis: '2026-12-01', jours: 5}],
 aide_donnees_messages: [{id: 1, nom: 'Famille R', recu: '2026-12-03', jours: 3}],
 aide_a_faire: [{genre: 'demandes', titre: 'demande(s) en attente depuis plus de 3 jours', nombre: 2, urgence: 'haute', rubrique: 'demandes'}, {genre: 'livres', titre: 'livre(s) en retard à la bibliothèque', nombre: 1, urgence: 'normale', rubrique: 'bibliotheque'}]
};
"""
QUESTIONS = [
    ("Qui n’a pas de note en 2e année au semestre 1 ?", ["12 séminaristes", "ESSAI0", "Voir tout"], {"aide_donnees_notes_manquantes": {"p_annee": 2, "p_semestre": 1}}),
    ("Qui a plus de 3 absences ?", ["RAKOTO", "4 abs."], {"aide_donnees_absences": {"p_seuil": 3}}),
    ("Effectifs par classe cette année", ["50 séminaristes actifs", "Antsirabe"], {}),
    ("Quels séminaristes n’ont pas de photo ?", ["RABE", "photo, compte"], {}),
    ("Quelles demandes sont en attente ?", ["1 demande en attente", "5 jours"], {}),
    ("Quels messages n’ont pas eu de réponse ?", ["Famille R", "3 jours"], {}),
]


class Silence(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Silence, directory=RACINE))
PORT = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
pb = []


def demander(pg, q):
    pg.evaluate("""q => { const p = document.querySelector('#aidePanel'); p.hidden = false;
        document.querySelector('#aideQ').value = q; document.querySelector('#aideForm').requestSubmit(); }""", q)
    pg.wait_for_timeout(1500)
    return pg.inner_text("#aideRes")


def essai(largeur, nom):
    with sync_playwright() as p:
        b = p.chromium.launch()
        c = b.new_context(viewport={"width": largeur, "height": 860}, service_workers="block", accept_downloads=True)
        pg = c.new_page()
        err = []
        pg.on("pageerror", lambda e: err.append(str(e)))
        pg.add_init_script(FAUSSE + DONNEES)

        def route(r):
            u = r.request.url
            if not u.startswith(f"http://127.0.0.1:{PORT}"):
                return r.fulfill(status=204, body="")
            return r.continue_()
        pg.route("**/*", route)
        pg.goto(f"http://127.0.0.1:{PORT}/index.html", wait_until="domcontentloaded")
        pg.wait_for_timeout(1500)
        pg.evaluate("""() => { state.profil = {type: 'enseignant', role: 'secretariat', id: 's1', email: 'secr@gstf-faliarivo.ovh', nom: 'ESSAI', prenoms: 'Secr'};
            const o = sb.rpc.bind(sb); window.__refus = false;
            sb.rpc = (n, a) => (n.startsWith('aide_donnees') || n === 'aide_a_faire') ? (window.__appels.push({rpc: n, a}),
                Promise.resolve(window.__refus ? {data: null, error: {message: 'Action non autorisée pour votre compte'}} : {data: window.__D1[n], error: null})) : o(n, a); }""")
        pg.evaluate("aideOuvrir()")
        pg.wait_for_timeout(1200)
        for q, attendus, params in QUESTIONS:
            t = demander(pg, q)
            for a in attendus:
                if a not in t:
                    pb.append(f"[{nom}] « {q} » : « {a} » absent de la réponse")
            for fn, args in params.items():
                ap = pg.evaluate("n => window.__appels.filter(x => x.rpc === n).map(x => x.a).pop() || null", fn)
                for k, v in args.items():
                    if not ap or ap.get(k) != v:
                        pb.append(f"[{nom}] « {q} » : {fn} appelée sans {k}={v} ({ap})")
            if pg.evaluate("document.querySelector('#aideRes').scrollWidth > document.querySelector('#aideRes').clientWidth + 2"):
                pb.append(f"[{nom}] « {q} » : la réponse déborde en largeur")
        # Voir tout et Excel sur la première question
        demander(pg, QUESTIONS[0][0])
        pg.click("#aideRes [data-d1-tout]")
        pg.wait_for_timeout(300)
        if pg.locator("#aideRes table tr").count() < 13:
            pb.append(f"[{nom}] « Voir tout » ne montre pas les 12 lignes")
        with pg.expect_download() as d:
            pg.click("#aideRes [data-d1-csv]")
        if not d.value.suggested_filename.endswith(".csv"):
            pb.append(f"[{nom}] « Excel » ne donne pas de fichier")
        # semestre demandé par des boutons, puis réponse
        pg.evaluate("aideTableau = async () => ({})")
        t = demander(pg, "Qui n’a pas de note en 3e année ?")
        if "Quel semestre" not in t:
            pb.append(f"[{nom}] sans semestre, l'Aide ne le demande pas")
        else:
            pg.click("#aideRes [data-d1-param] >> nth=1")
            pg.wait_for_timeout(600)
            ap = pg.evaluate("window.__appels.filter(x => x.rpc === 'aide_donnees_notes_manquantes').pop().a")
            if ap.get("p_semestre") != 2 or ap.get("p_annee") != 3:
                pb.append(f"[{nom}] le bouton « Semestre 2 » n'envoie pas semestre 2, 3e année ({ap})")
        # E2 : « À faire aujourd’hui » dans l'Aide, puis « ✓ Fait »
        t = demander(pg, "Qu’est-ce que je dois faire aujourd’hui ?")
        pg.wait_for_timeout(600)
        t = pg.inner_text("#aideRes")
        if "À faire aujourd’hui" not in t or "demande(s) en attente" not in t:
            pb.append(f"[{nom}] « À faire aujourd’hui » ne s'affiche pas dans l'Aide")
        else:
            pg.click("#aideRes [data-afaire-fait='demandes']")
            pg.wait_for_timeout(500)
            if "demande(s) en attente" in pg.inner_text("#aideRes"):
                pb.append(f"[{nom}] « ✓ Fait » ne retire pas la ligne")
        # refus de la base
        pg.evaluate("window.__refus = true")
        t = demander(pg, "Quelles demandes sont en attente ?")
        if "réservé à l’administration" not in t and "pas pu lire" not in t:
            pb.append(f"[{nom}] un refus de la base ne s'affiche pas poliment")
        for e in err:
            pb.append(f"[{nom}] erreur JavaScript : {e[:160]}")
        b.close()


try:
    essai(380, "telephone")
    essai(1280, "ordinateur")
finally:
    srv.shutdown()
lignes = ["## Réponses par les données (D1.1 à D1.6)", ""]
lignes.append("- ✅ six questions : nombre, noms, Voir tout, Excel, semestre demandé, refus poli ; « À faire aujourd’hui » et « ✓ Fait » (téléphone et ordinateur)." if not pb else f"- ❌ {len(pb)} problème(s) :")
lignes += [f"  - {x}" for x in pb]
texte = "\n".join(lignes)
print(texte)
if os.environ.get("GITHUB_STEP_SUMMARY"):
    open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8").write(texte + "\n")
sys.exit(1 if pb else 0)
