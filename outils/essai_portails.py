#!/usr/bin/env python3
"""GSTF · v1141 : les deux portails, étudiant et professeur. Fausse base, noms inventés, 29 décembre 2026 (vacances).
  Étudiant : 1. plus de date limite dépassée (« 22 décembre ») ; 2. cloche : nouveau devoir, document, attestation, rien pour une
  autre classe ; 3. « Aller à… » : un bouton par partie affichée, et il y mène sans passer sous l’en-tête.
  Professeur : 4. un jour sans cours, la séance proposée est la dernière passée (l’appel n’est pas bloqué) ; 5. « À faire » : appels à
  enregistrer, copies, TP, prochain cours ; un appel enregistré ou une absence signalée n’y est pas ; une ligne mène au bon cours.
Usage : python3 outils/essai_portails.py [dossier du dépôt] [dossier des captures]"""
import functools, http.server, os, sys, threading
from playwright.sync_api import sync_playwright

RACINE = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
CAP = sys.argv[2] if len(sys.argv) > 2 else None
FAUSSE = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "fausse_base_essai.js"), encoding="utf-8").read()
pb = []


class Silence(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Silence, directory=RACINE))
URL = f"http://127.0.0.1:{srv.server_address[1]}"
threading.Thread(target=srv.serve_forever, daemon=True).start()

DONNEES = """async (role) => { await chargerMorceau('membre'); await chargerMorceau('portail'); await chargerEspace();
  const D = window.__DB, j = n => new Date(Date.now() + n * 864e5).toISOString();
  // un professeur qui a un cours de 1re année au 1er semestre, avec au moins trois séances dans les 21 jours passés
  const de = iso(new Date(Date.now() - 21 * 864e5)), S = {};
  Object.keys(EDT).sort().filter(d => d >= de && d < TODAY).forEach(d => (EDT[d].y[1] || []).forEach(id => { if (C[id] && C[id].prof !== 'nc') { S[id] = S[id] || []; S[id].includes(d) || S[id].push(d); } }));
  const id = Object.keys(S).find(k => S[k].length >= 3), c = C[id], autre = COURS.find(x => x.an === 2);
  D.etudiants = [{id: 3, nom: 'ESSAI', prenoms: 'Jean', annee: 1, numero: 1, actif: true}, {id: 4, nom: 'MODELE', prenoms: 'Paul', annee: 1, numero: 2, actif: true}];
  D.devoirs = [{id: 1, titre: 'Commentaire', cours_id: id, type: 'devoir', date_limite: j(5), publie_le: j(-1), etudiant_id: null, cours: {nom: c.nom}},
    {id: 2, titre: 'Fiche ancienne', cours_id: id, type: 'devoir', date_limite: j(-3), publie_le: j(-40), etudiant_id: null, cours: {nom: c.nom}},
    {id: 3, titre: 'Autre classe', cours_id: autre.id, type: 'devoir', date_limite: j(5), publie_le: j(-1), etudiant_id: null, cours: {nom: autre.nom}}];
  D.remises = [{id: 9, devoir_id: 2, etudiant_id: 4, fichier: 'x.pdf', remis_le: j(-4), note: null, corrige_le: null}];
  D.documents_cours = [{id: 5, titre: 'Chapitre 2', cours_id: id, etudiant_id: null, pour_annees: null, publie_le: j(-2)}, {id: 6, titre: 'Document autre classe', cours_id: autre.id, etudiant_id: null, pour_annees: null, publie_le: j(-2)}];
  D.attestation_demandes = [{id: 7, etudiant_id: 3, motif: 'Visa', statut: 'acceptee', cree_le: j(-3), traite_le: j(-1), document: '<p>x</p>'}];
  D.cloche_vus = [{cle: 'debut:2026-10-01'}];
  D.seances = [{cours_id: id, date_seance: S[id][0], duree: 2}]; D.cours_absences = [{id: 1, enseignant_id: c.prof, cours_id: id, jour: S[id][1], annee: 1, creneau: 0, statut: 'annulee'}];
  window.__RPC = Object.assign(window.__RPC || {}, {est_prefet: false, tp_mes_etudiants: [{id: 1, annee: 1, case_tp: 'cr', nom: 'MODELE', prenoms: 'Paul', fichier: 'y.pdf', note: null, etat: 'rendu'}]});
  state.profil = role === 'etudiant' ? {type: 'etudiant', id: 3, annee: 1, nom: 'ESSAI', prenoms: 'Jean', origine: 'Essai', email: 'e@x'} : {type: 'enseignant', role: 'enseignant', id: c.prof, nom: 'P. ESSAI', prenoms: '', email: 'p@x'};
  $('#sessionDate').value = ''; showTab(role); role === 'etudiant' ? await renderStudentPanel() : await renderProfPanel();
  return {id, nom: c.nom, jours: S[id]}; }"""

with sync_playwright() as p:
    b = p.chromium.launch()
    for nom, w, h in (("téléphone", 360, 740), ("ordinateur", 1280, 900)):
        for role in ("etudiant", "professeur"):
            pg = b.new_page(viewport={"width": w, "height": h}, service_workers="block")
            err = []
            pg.on("pageerror", lambda e: err.append(str(e)))
            pg.add_init_script("window.__HORLOGE_ESSAI='2026-12-29T07:00:00Z';" + FAUSSE + ";try{localStorage.setItem('gstf-visite-etudiant','1');localStorage.setItem('gstf-visite-enseignant','1')}catch{}")
            pg.route("**/*", lambda r: r.continue_() if r.request.url.startswith(URL) else r.fulfill(status=204, body=""))
            pg.goto(URL + "/index.html", wait_until="domcontentloaded")
            pg.wait_for_timeout(1800)
            I = pg.evaluate(DONNEES, role)
            pg.wait_for_timeout(2500)
            faute = lambda t: pb.append(f"[{nom}, {role}] {t}")
            if CAP:
                pg.screenshot(path=os.path.join(CAP, f"{role}-{w}.png"))
            if role == "etudiant":
                t = pg.inner_text("#stuApp")
                if "22 décembre" in t:
                    faute("une date limite dépassée est encore affichée")
                if "dès que possible" not in t:
                    faute("« Premiers pas » ou la carte incomplète ne s’affiche pas")
                pg.click("[data-cloche-ouvrir]")
                c = pg.inner_text("[data-cloche-panneau]")
                for a in ("Nouveau devoir : Commentaire", "Nouveau document : Chapitre 2", "Attestation de scolarité prête"):
                    if a not in c:
                        faute(f"cloche : « {a} » absent")
                if "utre classe" in c or "Fiche ancienne" in c:
                    faute("cloche : devoir ou document d’une autre classe, ou ancien")
                if CAP:
                    pg.screenshot(path=os.path.join(CAP, f"cloche-{w}.png"))
                pg.click("[data-cloche-ouvrir]")
                R = pg.evaluate("[...document.querySelectorAll('#stuRaccourcis [data-rac]')].filter(b => !b.hidden).map(b => b.dataset.rac)")
                if not {"#gradesBody", "#stuTtBody", "#stuDevoirs", "#stuTpCases", "#stuDonnees"} <= set(R) or "#stuAbsences" in R:
                    faute(f"« Aller à » : boutons {R}")
                for s, titre in (("#gradesBody", "Notes"), ("#stuTtBody", "Emploi du temps"), ("#stuDevoirs", "Mes devoirs")):
                    pg.evaluate("s => document.querySelector(`[data-rac='${s}']`).click()", s)
                    pg.wait_for_timeout(1500)
                    y = pg.evaluate("""t => { const h = [...document.querySelectorAll('#stuApp h2')].find(x => x.textContent.trim() === t);
                      return [h.getBoundingClientRect().top - document.querySelector('header').getBoundingClientRect().bottom, innerHeight]; }""", titre)
                    if not -1 <= y[0] <= y[1] * .5:
                        faute(f"« Aller à » {titre} : titre à {y[0]:.0f} px de l’en-tête")
            else:
                s = pg.evaluate("$('#sessionDate').value")
                if not s or s > "2026-12-29":
                    faute(f"séance proposée à venir : {s}")
                if pg.evaluate("[...document.querySelectorAll('#rosterBody .pres-abs')].some(x => x.disabled) || !document.querySelector('#rosterBody .pres-abs')"):
                    faute("les boutons « Absent » sont bloqués à l’ouverture")
                t = pg.evaluate("document.querySelector('#profAFaire').textContent")
                for a in ("à enregistrer", "1 copie à corriger", "1 travail pratique à noter", "Prochain cours"):
                    if a not in t:
                        faute(f"« À faire » : « {a} » absent : {t[:200]}")
                x = pg.evaluate("async () => (await profAFaireCharger(state.profil)).L.find(x => x.go === 'notes' && x.c === '%s')" % I["id"])
                if not x or x["d"] != I["jours"][2]:
                    faute(f"« À faire » : premier appel attendu le {I['jours'][2]}, lu {x}")
                pg.evaluate("""id => { const L = [...document.querySelectorAll('#profAFaire [data-paf]')]; L.find(b => b.textContent.includes(C[id].nom) && b.textContent.includes('à enregistrer')).click(); }""", I["id"])
                pg.wait_for_timeout(1200)
                v = pg.evaluate("[$('#courseSelect').value, $('#sessionDate').value, $('#sessionChoix').value, $('#profApp').dataset.onglet]")
                if v != [I["id"], I["jours"][2], I["jours"][2], "notes"]:
                    faute(f"« À faire » : la ligne mène à {v}")
                pg.evaluate("[...document.querySelectorAll('#profAFaire [data-paf]')].find(b => /copie/.test(b.textContent)).click()")
                pg.wait_for_timeout(1000)
                if pg.evaluate("$('#profApp').dataset.onglet") != "devoirs":
                    faute("« À faire » : la copie ne mène pas aux devoirs")
                # une lecture refusée est dite, jamais remplacée par « rien à faire »
                t = pg.evaluate("""async () => { const f = sb.from; sb.from = t => t === 'seances' ? {select: () => ({in: () => ({gte: () => Promise.resolve({data: null, error: {message: 'essai'}})})})} : f.call(sb, t);
                  try { await renderProfAFaire(); return document.querySelector('#profAFaire').textContent; } finally { sb.from = f; } }""")
                if "incomplète" not in t or "Aucun appel" in t:
                    faute("« À faire » : lecture refusée non signalée")
            if pg.evaluate("document.documentElement.scrollWidth > innerWidth + 1"):
                faute("la page déborde en largeur")
            if err:
                faute("erreurs : " + " | ".join(err[:3]))
            pg.close()
    b.close()
if pb:
    print("❌ Portails :\n - " + "\n - ".join(pb))
    sys.exit(1)
print("✅ Portails : dates passées retirées, cloche complète, « Aller à », séance du jour ou passée, « À faire » du professeur (téléphone et ordinateur)")
