#!/usr/bin/env python3
"""GSTF · Garde-fou : les fiches ajoutées le 9 décembre 2026 (v894 et suivantes).

Le site est servi en local avec la FAUSSE base (des séminaristes et des travaux inventés) ; rien n'est lu ni écrit
dans la vraie base. Vérifie, sur téléphone et sur ordinateur, sans erreur JavaScript :
  1. (v894, v902) Administration › Année › Travaux pratiques : « Fiche de notes d’un directeur ». On choisit le directeur,
     la classe et le travail, on coche ses étudiants : le directeur est enregistré sur leur relevé (travaux_tp), ils sont
     cochés la fois suivante, et décocher le retire. La fiche ne liste que ses étudiants, avec son nom et sa signature,
     traits du tableau imposés ; notes vides, ou celles du relevé.
  1 bis. (v907) Suivi des travaux pratiques : une ligne par étudiant de la classe, une colonne par travail, l’état de
     chaque case (rien, sans directeur, directeur, sujet, déposé, noté, validé, à refaire), chiffres par travail, filtres.
  1 ter. (v909) Consignes des travaux : enregistrées pour l’année, reprises par la fiche du directeur, montrées à l’étudiant ;
     un dépôt après la date limite est signalé « en retard » dans le suivi.
  1 quater. (v910) « Saisir les notes de ses étudiants » : seuls les étudiants du directeur pour ce travail ; une note hors
     de 0 à 20 est refusée ; la note s’enregistre sur le relevé, validé ou à refaire selon le seuil.
  1 quinquies. (v911) Portail Professeur › « Mes étudiants de travaux pratiques » : les seuls travaux dont il est le directeur
     (fonction tp_mes_etudiants imitée), à noter, en retard, pas encore déposé ; une note hors de 0 à 20 n’est pas envoyée ;
     tp_noter reçoit la bonne note.
  1 sexies. (v912) Répartition par cours : classement des cours proposé (non validé signalé) ; le cours donne le directeur
     (professeur du cours) et la catégorie ; un seul TP par professeur pour un étudiant ; 12 au plus par professeur et
     par classe ; impression par cours ; le secrétariat ne change pas un directeur déjà donné.
  1 septies. (v913) Demandes de directeur : l’étudiant choisit un cours (enseignant déjà fait grisé avec « va voir le Père
     Préfet », cours complet grisé, plus de choix direct du directeur) ; la demande attend ; le secrétariat la voit sans la
     valider ; les demandes sont rangées par professeur puis par année ; la validation du Préfet donne le directeur.
  1 octies. (v916) Lire une feuille de répartition : cours reconnus dans l’en-tête (même coupé), noms rapprochés des
     étudiants (numéro, prénoms, deux homonymes « à vérifier »), lecture en lignes (Excel, Word, CSV) et par positions
     (PDF, photo) ; un CSV lu de bout en bout remplit la répartition sans rien enregistrer.
  1 octies bis. (v939) Toutes les formes de feuilles : en-tête par cours ou par directeur (« P. DESIRE », « Père Hervé »,
     « RALISON »), en colonnes, en lignes, en liste ou une ligne par étudiant ; « 60 – Sidoni », « Sidoni (60) », « 70 ? »
     à vérifier ; nom coupé recollé ; classe écrite sur la feuille ; photo couchée tournée toute seule ; une colonne par menu.
  1 nonies. (v917) « À faire » en tête du Portail Étudiant : devoirs non remis (et en retard), TP de l’année avec leur
     date limite, examens dans les 15 jours, livres à rendre ; le plus urgent en tête, rien de remis ni de lointain.
  1 decies. (v918) Cloche « Nouveau pour moi » : notes publiées, devoir corrigé, rendez-vous, convocation ; la première
     fois, l’ancien est déjà « vu » ; une ligne touchée est gardée dans cloche_vus et le compte baisse.
  1 undecies. (v920) « J’ai lu » : bouton sous une convocation seulement, lecture gardée dans annonces_lues ;
     « Qui a lu ? » compte les lectures et liste les étudiants visés qui n’ont pas lu.
  1 duodecies. (v922) « Ce téléphone n’est pas à moi » : case à la connexion, session en sessionStorage, aucune copie
     personnelle (profil, carte), tout effacé à la déconnexion.
  1 terdecies. (v923) « Premiers pas » : seulement en 1re année ; photo et carte lues dans la fiche ; « C’est déjà fait »
     gardé dans cloche_vus ; le cadre disparaît quand tout est fait.
  1 quaterdecies. (v926) Signes de décrochage : l’étudiant voit ses deux chiffres et leurs seuils ; la liste du Préfet
     n’apparaît que pour le Préfet.
  2. (v895) Économat › « Factures émises » (table economat_documents imitée, avec les règles du SQL 279 : numéro donné
     par la base dans l’ordre, jamais redonné ; un document émis ne se modifie plus). Remplissage par les pensions
     d’un diocèse (versements déjà reçus déduits), total et montant en toutes lettres, refus d’un total nul ou d’une
     ligne sans prix, impression ; « Payée » et « Annuler » (motif obligatoire) ; facture vierge ; montants en lettres
     (quatre-vingts, cent, mille, millions). Sans droit d’écriture, pas de bouton « Nouvelle facture ».
  3. (v896) Économat › « Bons de commande » : numéros BC-2026-0001… à part de ceux des factures, « Livré » avec la date,
     annulation, mention de l’accord du Père Recteur au-dessus du seuil des accords, bon vierge.
  4. (v897) Relevés › Tableau récapitulatif › « Procès-verbal de délibération » : rang, moyenne, mention (aucune sous 10),
     notes sous le seuil, statistiques de la classe ; décision vide, ou proposée seulement si on la demande
     (« Admis(e) », « À examiner », « À revoir » s’il manque une note).
  5. (v898) Portail Éducateurs › « Permission de sortie » : le cadre s’affiche (pas pour l’économe), recherche d’un nom,
     champs obligatoires et retour après la sortie, souche et permission sur la même feuille, permission vierge.
Usage : python3 outils/essai_fiches_nouvelles.py [dossier du dépôt]"""
import functools, http.server, os, re, sys, threading
from playwright.sync_api import sync_playwright

RACINE = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
FAUSSE = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "fausse_base_essai.js"), encoding="utf-8").read()
pb = []

DONNEES = r"""() => {
  window.__DB.etudiants = [
    {id: 701, nom: 'RAKOTO', prenoms: 'Jean', annee: 1, actif: true, numero: 4},
    {id: 702, nom: 'ANDRIA', prenoms: 'Marc', annee: 1, actif: true, numero: 2},
    {id: 703, nom: 'RABE', prenoms: 'Paul', annee: 2, actif: true, numero: 9},
    {id: 704, nom: 'ZOKY', prenoms: 'Luc', annee: 1, actif: false, numero: 7}];
  window.__DB.travaux_tp = [
    {id: 1, etudiant_id: 701, annee: 1, annee_academique: '2026-2027', case_tp: 'cr', numero: null, sujet: 'Ouvrage d’essai sur la grâce', directeur: 'P. ESSAI', note: 14.5, etat: 'valide'},
    {id: 2, etudiant_id: 702, annee: 1, annee_academique: '2026-2027', case_tp: 'symposium', numero: null, sujet: null, note: 12, etat: 'valide'},
    {id: 3, etudiant_id: 703, annee: 2, annee_academique: '2026-2027', case_tp: 'matiere', numero: 4, matiere: 'dogmatique', sujet: 'La Trinité', directeur: 'P. DOGME', note: 8, etat: 'a_refaire'}];
  window.__DB.reglages = (window.__DB.reglages || []).filter((r) => r.cle !== 'tp_reglages');
  TPD.reg = null;
  window.printPages = (h) => { window.__IMPR = (window.__IMPR || []).concat([h]); };
}"""


class Silence(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Silence, directory=RACINE))
PORT = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
PREFET = "{type:'enseignant',role:'prefet',id:1,email:'prefet@exemple.invalid',nom:'ESSAI',prenoms:'Préfet'}"


def lignes_impr(pg):
    return pg.evaluate("""(() => { const h = (window.__IMPR || []).slice(-1)[0] || ''; const d = document.createElement('div'); d.innerHTML = h;
        return {titre: (d.querySelector('h1') || {}).textContent || '', l: [...d.querySelectorAll('tbody tr')].map(t => [...t.cells].map(c => c.textContent.trim())).filter(l => l.some(Boolean)),
                texte: d.textContent}; })()""")


def essai_tp(pg, nom):
    pg.evaluate("async (p) => { state.profil = eval('(' + p + ')'); await chargerEspace(); }", PREFET)
    pg.evaluate("tpFicheNotesDlg()")
    pg.wait_for_timeout(700)
    if not pg.evaluate("!!document.querySelector('dialog [data-tpf=\"dir\"]')"):
        pb.append(f"[{nom}] TP : la fenêtre « Fiche de notes d’un directeur » ne s’ouvre pas")
        return
    k = pg.evaluate("document.querySelector('dialog [data-tpf=\"dir\"] option:nth-child(2)').value")
    knom = pg.evaluate("(k) => PROFS[k].n", k)
    opts = pg.evaluate("[...document.querySelectorAll('dialog [data-tpf=\"tr\"] option')].map(o => o.textContent)")
    if opts[:2] != ["Symposium", "Compte rendu de lecture"]:
        pb.append(f"[{nom}] TP : travaux proposés en L1 faux : {opts}")
    # L1, TP de matière n° 1 : personne n’est coché ; on choisit le directeur et on coche ANDRIA et RAKOTO
    pg.evaluate("""(k) => { const s = (n, v) => { const x = document.querySelector(`dialog [data-tpf="${n}"]`); x.value = v; x.dispatchEvent(new Event('change')); };
        s('tr', '2'); s('dir', k); s('mat', 'dogmatique'); }""", k)
    noms = pg.evaluate("[...document.querySelectorAll('dialog [data-tpe]')].map(l => l.querySelector('b').textContent)")
    if noms != ["ANDRIA", "RAKOTO"]:
        pb.append(f"[{nom}] TP : étudiants proposés faux (classe, ordre, retirés) : {noms}")
    if pg.evaluate("document.querySelectorAll('dialog [data-tpe] input:checked').length"):
        pb.append(f"[{nom}] TP : des étudiants sont cochés sans être déclarés avec ce directeur")
    if "n° 2" not in pg.evaluate("document.querySelector('dialog [data-tpe=\"702\"]').textContent"):
        pb.append(f"[{nom}] TP : le numéro de l’étudiant n’est pas affiché dans la liste")
    pg.evaluate("() => { document.querySelector('dialog [data-tpf=\"nums\"]').value = '4, 9-10'; document.querySelector('dialog [data-tpf=\"cocher\"]').click(); }")
    if pg.evaluate("[...document.querySelectorAll('dialog [data-tpe] input:checked')].map(c => c.value).join(',')") != "701":
        pb.append(f"[{nom}] TP : « Cocher par numéros » faux")
    pg.evaluate("() => document.querySelectorAll('dialog [data-tpe] input').forEach(c => c.checked = false)")
    pg.evaluate("() => { window.__IMPR = []; document.querySelector('dialog [data-tpf=\"imp\"]').click(); }")
    pg.wait_for_timeout(300)
    if pg.evaluate("window.__IMPR.length"):
        pb.append(f"[{nom}] TP : une fiche sans étudiant coché a été imprimée")
    pg.evaluate("() => { document.querySelector('dialog [data-tpf=\"pages\"]').value = '15 à 20'; document.querySelector('dialog [data-tpf=\"limite\"]').value = '2027-01-15'; document.querySelectorAll('dialog [data-tpe] input').forEach(c => c.checked = true); document.querySelector('dialog [data-tpf=\"imp\"]').click(); }")
    pg.wait_for_timeout(800)
    rows = pg.evaluate("(window.__DB.travaux_tp || []).filter(r => r.case_tp === 'matiere' && r.numero === 1).map(r => [r.etudiant_id, r.directeur_id, r.directeur, r.matiere, r.annee])")
    if sorted(rows) != sorted([[701, k, knom, "dogmatique", 1], [702, k, knom, "dogmatique", 1]]):
        pb.append(f"[{nom}] TP : directeur mal enregistré sur les relevés : {rows}")
    r = lignes_impr(pg)
    if [l[1] for l in r["l"]] != ["ANDRIA Marc", "RAKOTO Jean"] or knom not in r["texte"] or "TP N° 1 · DOGMATIQUE" not in r["titre"] or "Signature de l’étudiant à la remise" not in r["texte"] or "Nombre de pages demandé : 15 à 20" not in r["texte"] or "Remise au plus tard le : 15 janvier 2027" not in r["texte"] or "Le directeur" not in r["texte"] or r["texte"].count(knom) != 1 or r["texte"].index(knom) < r["texte"].index("Le directeur"):
        pb.append(f"[{nom}] TP : fiche du directeur fausse : {r['titre']} {r['l']}")
    if 'border:.6pt solid #000' not in pg.evaluate("window.__IMPR[0]"):
        pb.append(f"[{nom}] TP : les traits du tableau ne sont pas imposés à l’impression")
    # la fois suivante : déjà cochés ; décocher un étudiant lui retire ce directeur
    # (la fausse base donne le même identifiant à deux ajouts faits dans la même milliseconde : la vraie base, non)
    pg.evaluate("window.__DB.travaux_tp.forEach((r, i) => { if (typeof r.id === 'string') r.id = 1000 + i; })")
    pg.evaluate("() => { const s = document.querySelector('dialog [data-tpf=\"tr\"]'); s.dispatchEvent(new Event('change')); }")
    if pg.evaluate("document.querySelectorAll('dialog [data-tpe] input:checked').length") != 2:
        pb.append(f"[{nom}] TP : les étudiants enregistrés ne sont pas cochés la fois suivante")
    pg.evaluate("() => { document.querySelector('dialog [data-tpe=\"701\"] input').checked = false; window.__IMPR = []; document.querySelector('dialog [data-tpf=\"imp\"]').click(); }")
    pg.wait_for_timeout(800)
    rows = pg.evaluate("(window.__DB.travaux_tp || []).filter(r => r.case_tp === 'matiere' && r.numero === 1).map(r => [r.etudiant_id, r.directeur_id])")
    if sorted(rows) != sorted([[701, None], [702, k]]):
        pb.append(f"[{nom}] TP : décocher n’a pas retiré le directeur : {rows}")
    # v910 : saisie groupée des notes de ce directeur (702 seul lui reste pour le TP n° 1)
    pg.evaluate("() => { const s = document.querySelector('dialog [data-tpf=\"tr\"]'); s.value = '2'; s.dispatchEvent(new Event('change')); document.querySelector('dialog [data-tpf=\"saisir\"]').click(); }")
    pg.wait_for_timeout(400)
    ids = pg.evaluate("[...document.querySelectorAll('dialog [data-tpn]')].map(t => t.textContent.includes('ANDRIA'))")
    if ids != [True]:
        pb.append(f"[{nom}] notes : la saisie ne propose pas les seuls étudiants du directeur : {ids}")
    else:
        pg.evaluate("() => { const i = document.querySelector('dialog [data-tpn] input'); i.value = '25'; document.querySelector('dialog [data-tpn-ok]').click(); }")
        pg.wait_for_timeout(300)
        if pg.evaluate("window.__DB.travaux_tp.some(r => r.etudiant_id === 702 && r.case_tp === 'matiere' && r.numero === 1 && r.note != null)"):
            pb.append(f"[{nom}] notes : une note de 25/20 a été enregistrée")
        pg.evaluate("() => { const i = document.querySelector('dialog [data-tpn] input'); i.value = '12,5'; document.querySelector('dialog [data-tpn-ok]').click(); }")
        pg.wait_for_timeout(600)
        r = pg.evaluate("window.__DB.travaux_tp.filter(r => r.etudiant_id === 702 && r.case_tp === 'matiere' && r.numero === 1).map(r => [r.note, r.etat])")
        if r != [[12.5, "valide"]]:
            pb.append(f"[{nom}] notes : saisie groupée fausse : {r}")
    # compte rendu déjà déclaré avec une note : notes saisies
    pg.evaluate("""(k) => { const x = window.__DB.travaux_tp.find(r => r.case_tp === 'cr'); x.directeur_id = k; TPD.parEtu[701] = window.__DB.travaux_tp.filter(r => r.etudiant_id === 701);
        const s = document.querySelector('dialog [data-tpf="tr"]'); s.value = '1'; s.dispatchEvent(new Event('change'));
        document.querySelector('dialog input[name="tpfv"][value="0"]').checked = true; window.__IMPR = []; document.querySelector('dialog [data-tpf="imp"]').click(); }""", k)
    pg.wait_for_timeout(800)
    r = lignes_impr(pg)
    if r["l"] != [["4", "RAKOTO Jean", "Ouvrage d’essai sur la grâce", "", "", "14,5"]]:
        pb.append(f"[{nom}] TP : fiche du compte rendu avec les notes fausse : {r['l']}")
    pg.evaluate("document.querySelector('dialog [data-tpf=\"fermer\"]').click()")


def essai_suivi(pg, nom):
    pg.evaluate("""() => { const D = window.__DB.travaux_tp;
        D.push({id: 2001, etudiant_id: 702, annee: 1, annee_academique: '2026-2027', case_tp: 'cr', directeur: 'P. LIVRE', sujet: 'Un livre', fichier: 'tp/x.pdf', etat: 'rendu'});
        D.push({id: 2002, etudiant_id: 701, annee: 1, annee_academique: '2026-2027', case_tp: 'symposium', directeur: null, etat: 'en_cours'});
        D.push({id: 2003, etudiant_id: 702, annee: 1, annee_academique: '2026-2027', case_tp: 'matiere', numero: 2, directeur: 'P. LIVRE', note: 7, etat: 'a_refaire'}); TPD.parEtu = {}; }""")
    pg.evaluate("tpSuiviDlg()")
    pg.wait_for_timeout(800)
    if not pg.evaluate("!!document.querySelector('dialog [data-tps=\"grille\"] table')"):
        pb.append(f"[{nom}] suivi : le tableau ne s’affiche pas")
        return
    g = pg.evaluate("Object.fromEntries([...document.querySelectorAll('dialog [data-tps-e]')].map(t => [t.dataset.tpsE, [...t.querySelectorAll('[data-tps-c]')].map(c => c.dataset.tpsC)]))")
    cols = pg.evaluate("[...document.querySelectorAll('dialog [data-tps=\"grille\"] thead th')].slice(2).map(t => t.textContent)")
    if sorted(g) != ["701", "702"] or cols[:2] != ["Symposium", "Compte rendu"]:
        pb.append(f"[{nom}] suivi : lignes ou colonnes fausses : {sorted(g)} {cols}")
    else:
        if g["701"][0] != "sansdir" or g["701"][1] != "valide" or g["702"][1] != "depose" or g["702"][3] != "refaire":
            pb.append(f"[{nom}] suivi : états faux : {g}")
    # v1055 : le travail déposé s’ouvre et se télécharge depuis le tableau, sous un nom lisible
    f = pg.evaluate("""() => { const o0 = window.ouvrirTravail, t0 = window.tpTelecharger, v = [];
        window.ouvrirTravail = x => v.push(['ouvrir', x]); window.tpTelecharger = (x, n) => v.push(['dl', x, n]);
        try { const b = [...document.querySelectorAll('dialog [data-tps-ouvrir]')], d = [...document.querySelectorAll('dialog [data-tps-dl]')];
          b[0] && b[0].click(); d[0] && d[0].click(); return {n: b.length, nd: d.length, v, cell: b[0] ? b[0].closest('tr').dataset.tpsE : ''}; }
        finally { window.ouvrirTravail = o0; window.tpTelecharger = t0; } }""")
    if f["n"] != 1 or f["nd"] != 1 or f["cell"] != "702" or len(f["v"]) != 2 or f["v"][0] != ["ouvrir", "tp/x.pdf"] or f["v"][1][1] != "tp/x.pdf" or not re.search(r"^(n° \d+ )?[A-Z].* - Compte rendu\.pdf$", f["v"][1][2] or ""):
        pb.append(f"[{nom}] suivi : « 📄 Ouvrir » / « ⬇ Télécharger » faux : {f}")
    st = pg.evaluate("document.querySelector('dialog [data-tps=\"stats\"]').textContent")
    if "Compte rendu : 0 sans directeur · 1 déposé(s) · 1 noté(s)" not in st:
        pb.append(f"[{nom}] suivi : chiffres faux : {st[:200]}")
    pg.evaluate("() => { const s = document.querySelector('dialog [data-tps=\"etat\"]'); s.value = 'refaire'; s.dispatchEvent(new Event('change')); }")
    if pg.evaluate("[...document.querySelectorAll('dialog [data-tps-e]')].map(t => t.dataset.tpsE).join()") != "702":
        pb.append(f"[{nom}] suivi : filtre par état faux")
    # v908 : sans directeur, charge des directeurs, et la fiche ouverte sur le bon travail
    sansd = pg.evaluate("document.querySelector('dialog [data-tps=\"sans\"]').textContent")
    if "Symposium : 2 étudiant(s)" not in sansd or "n° 2 ANDRIA" not in sansd:
        pb.append(f"[{nom}] suivi : liste « sans directeur » fausse : {sansd[:160]}")
    ch = pg.evaluate("Object.fromEntries([...document.querySelectorAll('dialog [data-tps=\"charge\"] tbody tr')].map(t => [t.cells[0].textContent, [...t.cells].slice(1).map(c => c.textContent)]))")
    if ch.get("P. LIVRE") != ["2", "2", "0", "0", "1"]:
        pb.append(f"[{nom}] suivi : charge des directeurs fausse : {ch}")
    pg.evaluate("document.querySelector('dialog [data-tps-fiche=\"0\"]').click()")
    pg.wait_for_timeout(900)
    v = pg.evaluate("[document.querySelector('dialog [data-tpf=\"an\"]').value, document.querySelector('dialog [data-tpf=\"tr\"] option:checked').textContent]")
    if v != ["1", "Symposium"]:
        pb.append(f"[{nom}] suivi : « Choisir leur directeur » n’ouvre pas la fiche sur le bon travail : {v}")
    pg.evaluate("document.querySelector('dialog [data-tpf=\"fermer\"]').click()")


def essai_consignes(pg, nom):
    pg.evaluate("tpConsignesDlg()")
    pg.wait_for_timeout(700)
    if not pg.evaluate("!!document.querySelector('dialog [data-tpc=\"1:cr\"]')"):
        pb.append(f"[{nom}] consignes : la fenêtre ne s’ouvre pas, ou sans le compte rendu de 1re année")
        return
    pg.evaluate("""() => { const r = document.querySelector('dialog [data-tpc="1:cr"]'); r.querySelector('[data-c="pages"]').value = '10 à 12'; r.querySelector('[data-c="limite"]').value = '2026-12-15';
        document.querySelector('dialog [data-tpc-ok]').click(); }""")
    pg.wait_for_timeout(600)
    v = pg.evaluate("(window.__DB.reglages || []).find(r => r.cle === 'tp_consignes_' + ANNEE)")
    if not v or v["valeur"] != {"1:cr": {"pages": "10 à 12", "limite": "2026-12-15"}}:
        pb.append(f"[{nom}] consignes : mal enregistrées : {v}")
    # la fiche du directeur les reprend
    pg.evaluate("tpFicheNotesDlg({an: 1, tr: 1})")
    pg.wait_for_timeout(900)
    f = pg.evaluate("[document.querySelector('dialog [data-tpf=\"pages\"]').value, document.querySelector('dialog [data-tpf=\"limite\"]').value]")
    if f != ["10 à 12", "2026-12-15"]:
        pb.append(f"[{nom}] consignes : la fiche du directeur ne les reprend pas : {f}")
    pg.evaluate("document.querySelector('dialog [data-tpf=\"fermer\"]').click()")
    # le suivi signale le dépôt en retard
    pg.evaluate("() => { const r = window.__DB.travaux_tp.find(x => x.id === 2001); r.remis_le = '2026-12-20'; TPD.parEtu = {}; }")
    pg.evaluate("tpSuiviDlg()")
    pg.wait_for_timeout(900)
    st = pg.evaluate("document.querySelector('dialog [data-tps=\"stats\"]').textContent")
    if "1 en retard" not in st or "remise au plus tard le 15 décembre" not in st or not pg.evaluate("!!document.querySelector('dialog [data-tps-e=\"702\"] [title=\"Déposé après la date limite\"]')"):
        pb.append(f"[{nom}] consignes : le retard n’est pas signalé dans le suivi : {st[:160]}")
    pg.evaluate("document.querySelector('dialog [data-tps=\"fermer\"]').click()")
    # l’étudiant voit la consigne
    pg.evaluate("async () => { const p0 = state.profil; state.profil = {type: 'etudiant', id: 701, annee: 1, nom: 'RAKOTO', prenoms: 'Jean'}; const z = document.createElement('div'); z.id = 'zTpEtu'; document.body.appendChild(z); try { await chargerMorceau('portail'); await renderStuTpCases(z); } finally { state.profil = p0; } }")
    pg.wait_for_timeout(600)
    tx = pg.evaluate("(document.querySelector('#zTpEtu') || {}).textContent || ''")
    if "10 à 12 pages · à remettre au plus tard le 15 décembre 2026" not in tx:
        pb.append(f"[{nom}] consignes : l’étudiant ne voit pas la consigne dans « Mes travaux pratiques »")
    pg.evaluate("document.querySelector('#zTpEtu') && document.querySelector('#zTpEtu').remove()")

def essai_recu(pg, nom):
    """v1054 : accusé de réception : sous chaque travail déposé, la date et « 👁 Revoir le fichier déposé » ; sinon « 📭 Pas encore déposé »."""
    r = pg.evaluate("""async () => { const D = window.__DB, p0 = state.profil, o0 = window.ouvrirTravail;
        D.travaux_tp = D.travaux_tp.filter(x => x.etudiant_id !== 795).concat([
          {id: 9501, etudiant_id: 795, annee: 1, annee_academique: ANNEE, case_tp: 'symposium', numero: null, sujet: 'Essai reçu', fichier: 'tp/795/123.pdf', remis_le: '2026-12-12', note: null, etat: 'rendu'},
          {id: 9502, etudiant_id: 795, annee: 1, annee_academique: ANNEE, case_tp: 'cr', numero: null, sujet: 'Essai pas reçu', fichier: null, remis_le: null, note: null, etat: 'en_cours'}]);
        TPD.parEtu = {}; state.profil = {type: 'etudiant', id: 795, annee: 1, nom: 'RECU', prenoms: 'Essai'};
        const z = document.createElement('div'); z.id = 'zTpRecu'; document.body.appendChild(z); window.__OUV = [];
        try { await chargerMorceau('portail'); await renderStuTpCases(z); window.ouvrirTravail = (f) => window.__OUV.push(f);
          const recu = [...z.querySelectorAll('[data-stp-recu]')].map(x => x.textContent), pas = [...z.querySelectorAll('[data-stp-pasrecu]')].map(x => x.closest('li').querySelector('b').textContent);
          const b = z.querySelector('[data-stp-voir]'); b && b.click(); return {recu, pas, ouv: window.__OUV}; }
        finally { state.profil = p0; window.ouvrirTravail = o0; z.remove(); D.travaux_tp = D.travaux_tp.filter(x => x.etudiant_id !== 795); TPD.parEtu = {}; } }""")
    if len(r["recu"]) != 1 or "Bien reçu par le site : déposé le 12 décembre 2026" not in r["recu"][0] or "Revoir le fichier déposé" not in r["recu"][0]:
        pb.append(f"[{nom}] accusé de réception : la ligne « ✅ Bien reçu » est fausse : {r['recu']}")
    if r["ouv"] != ["tp/795/123.pdf"]:
        pb.append(f"[{nom}] accusé de réception : « 👁 Revoir le fichier déposé » n’ouvre pas le bon fichier : {r['ouv']}")
    if not any("Compte rendu" in x for x in r["pas"]) or any("Symposium" in x for x in r["pas"]):
        pb.append(f"[{nom}] accusé de réception : « 📭 Pas encore déposé » mal placé : {r['pas']}")

def essai_directeur(pg, nom):
    pg.evaluate("""() => { window.__TPN = []; const r0 = sb.rpc.bind(sb); window.__rpc0 = r0;
        window.__TPM = [{id: 31, etudiant_id: 701, annee: 1, case_tp: 'matiere', numero: 1, sujet: 'La grâce', fichier: 'tp/701/a.pdf', remis_le: '2026-12-20', note: null, etat: 'rendu', nom: 'RAKOTO', prenoms: 'Jean', numero_etudiant: 4},
                        {id: 32, etudiant_id: 702, annee: 1, case_tp: 'matiere', numero: 1, sujet: null, fichier: null, remis_le: null, note: null, etat: 'en_cours', nom: 'ANDRIA', prenoms: 'Marc', numero_etudiant: 2}];
        sb.rpc = (n, a) => n === 'tp_mes_etudiants' ? Promise.resolve({data: window.__TPM, error: null})
          : n === 'tp_noter' ? (window.__TPN.push(a), window.__TPM.find(r => r.id === a.p_id).note = a.p_note, Promise.resolve({data: {}, error: null})) : r0(n, a);
        window.__DB.reglages = (window.__DB.reglages || []).filter(r => r.cle !== 'tp_consignes_' + ANNEE).concat([{cle: 'tp_consignes_' + ANNEE, valeur: {'1:m1': {pages: '15', limite: '2026-12-15'}}}]);
        state.profil = {type: 'enseignant', role: 'enseignant', id: 'rafidison', email: 'p@exemple.invalid', nom: 'RAFIDISON', prenoms: 'Abdon'}; }""")
    pg.evaluate("async () => { await renderProfTp(document.querySelector('#profTp')); }")
    pg.wait_for_timeout(500)
    tx = pg.evaluate("document.querySelector('#profTp').textContent")
    if "Mes étudiants de travaux pratiques · 2 · 1 à noter" not in tx or "TP n° 1" not in tx or "⏰ en retard" not in tx or "pas encore déposé" not in tx:
        pb.append(f"[{nom}] directeur : la liste du Portail Professeur est fausse : {tx[:200]}")
        return
    pg.evaluate("() => { const t = document.querySelector('#profTp [data-ptp=\"31\"]'); t.querySelector('input').value = '21'; t.querySelector('[data-ptp-ok]').click(); }")
    pg.wait_for_timeout(300)
    if pg.evaluate("window.__TPN.length"):
        pb.append(f"[{nom}] directeur : une note de 21/20 a été envoyée")
    pg.evaluate("() => { const t = document.querySelector('#profTp [data-ptp=\"31\"]'); t.querySelector('input').value = '14,5'; t.querySelector('[data-ptp-ok]').click(); }")
    pg.wait_for_timeout(600)
    if pg.evaluate("JSON.stringify(window.__TPN)") != '[{"p_id":31,"p_note":14.5}]':
        pb.append(f"[{nom}] directeur : note mal envoyée : {pg.evaluate('JSON.stringify(window.__TPN)')}")
    if "1 à noter" in pg.evaluate("document.querySelector('#profTp').textContent"):
        pb.append(f"[{nom}] directeur : la liste n’est pas mise à jour après la note")
    pg.evaluate("() => { sb.rpc = window.__rpc0; document.querySelector('#profTp').innerHTML = ''; }")

def essai_repart(pg, nom):
    p = pg.evaluate("['Pentateuque', 'Trinité', 'Latin', 'Patrologie II', 'Théologie de saint Marc'].map(n => tprProposer({nom: n}))")
    if p != ["ecriture", "dogmatique", "aucun", "autre", "ecriture"]:
        pb.append(f"[{nom}] répartition : classement proposé faux : {p}")
    pg.evaluate("""() => { const E = window.__DB.etudiants; [[711, 'ALPHA', 3, 1], [712, 'BETA', 3, 2], [713, 'GAMMA', 3, 3]].forEach(([id, n, a, k]) => E.push({id, nom: n, prenoms: 'Essai', annee: a, actif: true, numero: k}));
        const D = window.__DB.travaux_tp; D.push({id: 3001, etudiant_id: 712, annee: 2, annee_academique: '2025-2026', case_tp: 'matiere', numero: 1, directeur_id: 'ralison', directeur: 'P. Jean Désiré RALISON', etat: 'valide', note: 13});
        for (let i = 0; i < 12; i++) { E.push({id: 900 + i, nom: 'PLEIN' + i, prenoms: 'X', annee: 3, actif: true, numero: 50 + i}); D.push({id: 3100 + i, etudiant_id: 900 + i, annee: 3, annee_academique: ANNEE, case_tp: 'matiere', numero: 8, directeur_id: 'solo', directeur: 'P. Soloniaina RAKOTONDRAMANANA', matiere: 'ecriture', matiere_nom: 'Théologie de saint Marc', etat: 'en_cours'}); }
        TPD.parEtu = {}; }""")
    pg.evaluate("tpRepartDlg()")
    pg.wait_for_timeout(900)
    if not pg.evaluate("!!document.querySelector('dialog [data-tpr=\"liste\"]')"):
        pb.append(f"[{nom}] répartition : la fenêtre ne s’ouvre pas")
        return
    if "pas encore validé" not in pg.evaluate("document.querySelector('dialog [data-tpr=\"clas\"]').textContent"):
        pb.append(f"[{nom}] répartition : le classement non validé n’est pas signalé")
    pg.evaluate("() => { const s = document.querySelector('dialog [data-tpr=\"an\"]'); s.value = '3'; s.dispatchEvent(new Event('change')); }")
    pg.wait_for_timeout(300)
    opts = pg.evaluate("[...document.querySelectorAll('dialog [data-tpr=\"tr\"] option')].map(o => o.textContent)")
    if not opts or not all(o.startswith("TP n°") for o in opts):
        pb.append(f"[{nom}] répartition : travaux proposés faux (TP de matière seulement) : {opts}")
    choix = pg.evaluate("[...document.querySelector('dialog [data-tpr-e=\"711\"] [data-tpr-c]').options].map(o => o.textContent).filter(Boolean)")
    if any(o.startswith("Latin") for o in choix) or not any(o.startswith("Pneumatologie · Dogmatique") for o in choix):
        pb.append(f"[{nom}] répartition : liste des cours fausse (cours sans TP, catégorie) : {choix[:4]}")
    # v945 : le site propose sans bloquer. 711 → Pneumatologie ; 712 → Pneumatologie enregistré, avec « à vérifier » (déjà un TP de matière avec ce professeur) ; 713 → saint Marc enregistré (13e), avec avertissement
    pg.evaluate("""() => { const v = (id, c) => { const s = document.querySelector(`dialog [data-tpr-e="${id}"] [data-tpr-c]`); s.value = c; }; v(711, '3PNE'); v(712, '3PNE'); document.querySelector('dialog [data-tpr="ok"]').click(); }""")
    pg.wait_for_timeout(800)
    r = pg.evaluate("window.__DB.travaux_tp.filter(r => [711, 712].includes(r.etudiant_id) && r.case_tp === 'matiere' && r.annee_academique === ANNEE).map(r => [r.etudiant_id, r.directeur_id, r.matiere, r.matiere_nom])")
    if sorted(r) != [[711, "ralison", "dogmatique", "Pneumatologie"], [712, "ralison", "dogmatique", "Pneumatologie"]]:
        pb.append(f"[{nom}] répartition : enregistrement faux (directeur = professeur du cours ; v945 : on enregistre, sans bloquer) : {r}")
    if "déjà un TP de matière avec ce professeur" not in pg.evaluate("document.querySelector('dialog [data-tpr-e=\"712\"]').textContent"):
        pb.append(f"[{nom}] répartition : le TP déjà fait avec ce professeur n’est pas signalé « à vérifier » sur la ligne")
    pg.evaluate("""() => { const s = document.querySelector('dialog [data-tpr-e="713"] [data-tpr-c]'); s.value = '3MC'; document.querySelector('dialog [data-tpr="ok"]').click(); }""")
    pg.wait_for_timeout(600)
    if not pg.evaluate("window.__DB.travaux_tp.some(r => r.etudiant_id === 713)"):
        pb.append(f"[{nom}] répartition : le 13e TP du même professeur a été bloqué (v945 : enregistrer, puis avertir)")
    if "À vérifier" not in pg.evaluate("document.body.textContent"):
        pb.append(f"[{nom}] répartition : le dépassement (13e TP) n’est pas signalé après l’enregistrement")
    pg.evaluate("() => { const D = window.__DB.travaux_tp; for (let i = D.length - 1; i >= 0; i--) if (D[i].etudiant_id === 713 && D[i].annee_academique === ANNEE) D.splice(i, 1); TPD.parEtu[713] = []; }")
    # impression : une colonne par cours, numéros et noms
    pg.evaluate("() => { window.__IMPR = []; document.querySelector('dialog [data-tpr=\"imp\"]').click(); }")
    pg.wait_for_timeout(300)
    h = pg.evaluate("window.__IMPR[0] || ''")
    if "TRAVAUX PRATIQUES · 3E ANNÉE" not in h or "Pneumatologie" not in h or "1. <b>ALPHA</b>" not in h:
        pb.append(f"[{nom}] répartition : impression fausse")
    # le secrétariat ne change pas un directeur déjà donné
    pg.evaluate("document.querySelector('dialog [data-tpr=\"fermer\"]').click()")
    pg.evaluate("() => { state.profil = {type: 'enseignant', role: 'secretariat', id: 4, email: 's@exemple.invalid', nom: 'ESSAI', prenoms: 'Secrétaire'}; tpRepartDlg(); }")
    pg.wait_for_timeout(900)
    pg.evaluate("() => { const s = document.querySelector('dialog [data-tpr=\"an\"]'); s.value = '3'; s.dispatchEvent(new Event('change')); }")
    if not pg.evaluate("document.querySelector('dialog [data-tpr-e=\"711\"] [data-tpr-c]').disabled"):
        pb.append(f"[{nom}] répartition : le secrétariat peut changer un directeur déjà donné")
    pg.evaluate("document.querySelector('dialog [data-tpr=\"fermer\"]').click()")

def essai_demandes(pg, nom):
    # l’étudiant 713 (3e année) : un TP de matière déjà fait avec P. Henri (v944 : le symposium et le compte rendu ne comptent plus) ; saint Marc (P. Solo) a déjà 12 TP en 3e année
    pg.evaluate("""() => { window.__DB.travaux_tp.push({id: 3501, etudiant_id: 713, annee: 2, annee_academique: '2025-2026', case_tp: 'matiere', numero: 1, directeur_id: 'henri', directeur: 'P. Henri Joseph RAMASIHARISON', etat: 'en_cours'});
        const r0 = window.__rpc0 || sb.rpc.bind(sb); window.__rpcD = r0; sb.rpc = (n, a) => n === 'tp_places' ? Promise.resolve({data: {solo: {'3': 12}, ralison: {'3': 1}}, error: null}) : r0(n, a); TPD.parEtu = {}; }""")
    pg.evaluate("async () => { const p0 = state.profil; window.__P0 = p0; state.profil = {type: 'etudiant', id: 713, annee: 3, nom: 'GAMMA', prenoms: 'Essai'}; const z = document.createElement('div'); z.id = 'zDem'; document.body.appendChild(z); await chargerMorceau('portail'); await renderStuTpCases(z); }")
    pg.wait_for_timeout(700)
    o = pg.evaluate("[...document.querySelectorAll('#zDem [data-stp^=\"m\"] [data-stp-choix] option')].map(o => [o.value, o.disabled, o.textContent])")
    d = {v: (dis, tx) for v, dis, tx in o if v}
    if not d:
        pb.append(f"[{nom}] demandes : l’étudiant n’a pas de choix de cours pour son TP de matière")
    else:
        if d.get("3PNE", (True, ""))[0]:
            pb.append(f"[{nom}] demandes : Pneumatologie n’est pas proposée à l’étudiant")
        if not d.get("3MC", (False, ""))[0] or "complet" not in d.get("3MC", (False, ""))[1]:
            pb.append(f"[{nom}] demandes : le cours complet (12) n’est pas grisé avec son message : {d.get('3MC')}")
        pat = d.get("3PAT") or d.get("2PAT")
        if not pat or not pat[0] or "tu as déjà fait un TP avec cet enseignant : va voir le Père Préfet" not in pat[1]:
            pb.append(f"[{nom}] demandes : l’enseignant déjà fait n’est pas grisé avec le message (option 2) : {pat}")
        if pg.evaluate("!!document.querySelector('#zDem [data-f=\"directeur_id\"]')"):
            pb.append(f"[{nom}] demandes : l’étudiant peut encore choisir son directeur lui-même")
        pg.evaluate("() => { const b = document.querySelector('#zDem [data-stp^=\"m\"]'); b.querySelector('[data-stp-choix]').value = '3PNE'; b.querySelector('[data-stp-dem]').click(); }")
        pg.wait_for_timeout(700)
        r = pg.evaluate("window.__DB.travaux_tp.filter(r => r.etudiant_id === 713 && r.case_tp === 'matiere' && r.annee_academique === ANNEE).map(r => [r.demande_directeur, r.demande_cours, r.directeur_id || null])")
        if r != [["ralison", "3PNE", None]]:
            pb.append(f"[{nom}] demandes : la demande de l’étudiant est mal enregistrée : {r}")
        if "en attente de la validation du Père Préfet" not in pg.evaluate("document.querySelector('#zDem').textContent"):
            pb.append(f"[{nom}] demandes : l’étudiant ne voit pas que sa demande attend le Père Préfet")
    pg.evaluate("() => { state.profil = window.__P0; document.querySelector('#zDem').remove(); TPD.parEtu = {}; }")
    # le secrétariat voit la demande, sans pouvoir la valider
    pg.evaluate("() => { state.profil = {type: 'enseignant', role: 'secretariat', id: 4, email: 's@exemple.invalid', nom: 'ESSAI', prenoms: 'Secrétaire'}; tpDemandesDlg(); }")
    pg.wait_for_timeout(900)
    if not pg.evaluate("!!document.querySelector('dialog [data-tpd]')") or pg.evaluate("!!document.querySelector('dialog [data-tpd-ok]')"):
        pb.append(f"[{nom}] demandes : le secrétariat ne voit pas la demande, ou peut la valider")
    pg.evaluate("document.querySelector('dialog [data-tpd-f]').click()")
    # le Préfet valide : le directeur est donné, la demande s’efface
    pg.evaluate("() => { state.profil = {type: 'enseignant', role: 'prefet', id: 1, email: 'prefet@exemple.invalid', nom: 'ESSAI', prenoms: 'Préfet'}; tpDemandesDlg(); }")
    pg.wait_for_timeout(900)
    tx = pg.evaluate("(() => { const d = [...document.querySelectorAll('dialog')].pop(); return d ? d.textContent : ''; })()")
    if "P. Jean Désiré RALISON" not in tx or "3e année" not in tx:
        pb.append(f"[{nom}] demandes : demandes mal rangées (professeur, année) : {tx[:160]}")
    pg.evaluate("document.querySelector('dialog [data-tpd-ok]').click()")
    pg.wait_for_timeout(800)
    r = pg.evaluate("window.__DB.travaux_tp.filter(r => r.etudiant_id === 713 && r.case_tp === 'matiere' && r.annee_academique === ANNEE).map(r => [r.directeur_id, r.matiere, r.matiere_nom, r.demande_directeur])")
    if r != [["ralison", "dogmatique", "Pneumatologie", None]]:
        pb.append(f"[{nom}] demandes : la validation du Préfet est fausse : {r}")
    pg.evaluate("() => { const d = document.querySelector('dialog [data-tpd-f]'); d && d.click(); sb.rpc = window.__rpcD; }")

def essai_feuille(pg, nom):
    r = pg.evaluate("""() => { const C = (COURS || []).filter(c => !/latin|grec|hebra/i.test(c.nom));
        return ['Patrologie', 'Synoptique', 'Epitre Catholique', 'Saint Marc', 'Dogmatique spéciale', 'Trinité', 'Patrologi', 'A rendre le 10 Décembre 2026'].map(h => (tprTrouverCours(h, C, 3) || {}).nom || null); }""")
    if r != ["Patrologie II", "Évangiles synoptiques", "Épîtres catholiques et Hébreux", "Théologie de saint Marc", "Dogmatique spéciale", "Trinité", "Patrologie II", None]:
        pb.append(f"[{nom}] feuille : cours reconnus faux : {r}")
    E = """[{id: 1, nom: 'RAKOTO', prenoms: 'Toky Jean', numero: 5}, {id: 2, nom: 'RANDRIA', prenoms: 'Jean Claude', numero: 20}, {id: 3, nom: 'RABE', prenoms: 'Jean Claude', numero: 37},
             {id: 4, nom: 'RAZAFY', prenoms: 'Dominique', numero: 8}, {id: 5, nom: 'RANDRIA', prenoms: 'Dominique Paul', numero: 9}, {id: 6, nom: 'SOA', prenoms: 'Jean de la Croix', numero: 11}]"""
    r = pg.evaluate("(L) => ['Toky', 'J.Claude(N°20)', 'J.Claude(n°37)', 'Dominique', 'Jean de la Croix', 'Inconnu'].map(t => { const x = tprTrouverEtu(t, L); return [x.etat, x.e ? x.e.id : null]; })", pg.evaluate("() => " + E))
    if r != [["ok", 1], ["ok", 2], ["ok", 3], ["doute", None], ["ok", 6], ["absent", None]]:
        pb.append(f"[{nom}] feuille : noms reconnus faux : {r}")
    # tableau en lignes (Excel, Word, CSV)
    r = pg.evaluate("""() => { const C = (COURS || []).filter(c => !/latin/i.test(c.nom));
        const rows = [['TRAVAUX PRATIQUES AIII', '', ''], ['Patrologie', 'Trinité', 'Saint Marc'], ['Toky', 'Gabriel', 'Nestor'], ['Rolland', '', 'Fano'], ['A rendre le 10 Décembre 2026', '', '']];
        return tprGrilleLignes(rows, C, 3).map(x => x.cours.nom + ' : ' + x.txt); }""")
    if r != ["Patrologie II : Toky", "Trinité : Gabriel", "Théologie de saint Marc : Nestor", "Patrologie II : Rolland", "Théologie de saint Marc : Fano"]:
        pb.append(f"[{nom}] feuille : lecture en lignes fausse : {r}")
    # mots placés (PDF, photo) : en-tête coupé (« Patrologi » « e »), noms en deux mots, colonnes rapprochées
    r = pg.evaluate("""() => { const C = (COURS || []).filter(c => !/latin/i.test(c.nom)), m = (t, x, y) => ({t, x, y, w: t.length * 6, h: 10});
        const it = [m('TRAVAUX', 150, 5), m('PRATIQUES', 210, 5), m('Patrologi', 10, 30), m('e', 10, 42), m('Trinité', 120, 30), m('Saint', 230, 30), m('Marc', 266, 30),
          m('Toky', 12, 60), m('Gabriel', 121, 60), m('Nestor', 232, 60), m('Jean', 12, 80), m('de', 42, 80), m('la', 56, 80), m('Croix', 70, 80), m('J.Claude(n°64)', 230, 80), m('A', 100, 200), m('rendre', 110, 200)];
        return tprGrillePlacee(it, C, 3).map(x => x.cours.nom + ' : ' + x.txt); }""")
    if r != ["Patrologie II : Toky", "Patrologie II : Jean de la Croix", "Trinité : Gabriel", "Théologie de saint Marc : Nestor", "Théologie de saint Marc : J.Claude(n°64)"]:
        pb.append(f"[{nom}] feuille : lecture par positions fausse : {r}")
    # de bout en bout : un fichier CSV lu dans la répartition, vérifié, puis placé dans la liste (sans enregistrer)
    pg.evaluate("() => { const E = window.__DB.etudiants; E.push({id: 741, nom: 'RAKOTONIRINA', prenoms: 'Toky', annee: 3, actif: true, numero: 31}, {id: 742, nom: 'RAZAKA', prenoms: 'Gabriel', annee: 3, actif: true, numero: 32}); TPD.parEtu = {}; }")
    pg.evaluate("tpRepartDlg()")
    pg.wait_for_timeout(900)
    pg.evaluate("() => { const s = document.querySelector('dialog [data-tpr=\"an\"]'); s.value = '3'; s.dispatchEvent(new Event('change')); }")
    pg.set_input_files("dialog [data-tpr='lire']", files=[{"name": "repartition.csv", "mimeType": "text/csv", "buffer": "Patrologie;Trinité\nToky;Gabriel\nPersonne;\n".encode("utf-8")}])
    pg.wait_for_timeout(900)
    tx = pg.evaluate("(() => { const d = [...document.querySelectorAll('dialog')].pop(); return d.textContent; })()")
    if "2 sûr(s)" not in tx or "1 non trouvé(s)" not in tx:
        pb.append(f"[{nom}] feuille : vérification de la lecture fausse : {tx[:200]}")
    pg.evaluate("[...document.querySelectorAll('dialog')].pop().querySelector('[data-tl=\"ok\"]').click()")
    pg.wait_for_timeout(400)
    v = pg.evaluate("[document.querySelector('dialog [data-tpr-e=\"741\"] [data-tpr-c]').value, document.querySelector('dialog [data-tpr-e=\"742\"] [data-tpr-c]').value]")
    if v != ["3PAT", "2TRI"]:
        pb.append(f"[{nom}] feuille : les choix lus ne sont pas placés dans la répartition : {v}")
    if pg.evaluate("window.__DB.travaux_tp.some(r => r.etudiant_id === 741)"):
        pb.append(f"[{nom}] feuille : la lecture a enregistré sans « Enregistrer »")
    pg.evaluate("document.querySelector('dialog [data-tpr=\"fermer\"]').click()")

def essai_toutes_feuilles(pg, nom):
    """v939 : toutes les formes de feuilles (en-têtes par directeur, lignes, liste, une ligne par étudiant ; numéros ; recollage ; classe lue ; rotation)."""
    r = pg.evaluate("""() => { const C = (COURS || []).filter(c => c.prof && PROFS[c.prof]), f = (t, an) => { const e = tprTrouverEntete(t, C, an || 2); return e ? [e.c.prof, e.sur] : null; };
        return {desire: f('P. DESIRE'), herve: f('Père Hervé'), nom: f('RALISON'), point: f('P.HERVE'), virgule: f('P, CESARE'), etu: f('37 – Frédéric'), titre: f('TP TAONA FAHAROA'), prenom: f('Frédéric'), cours: f('Trinité')}; }""")
    att = {"desire": ["ralison", True], "herve": ["herve", True], "nom": ["ralison", True], "point": ["herve", True], "virgule": ["bussechi", True], "etu": None, "titre": None, "prenom": None}
    for k, v in att.items():
        if (r.get(k) or None) != v and not (k in ("desire", "herve", "nom", "point", "virgule") and r.get(k) and r[k][0] == v[0]):
            pb.append(f"[{nom}] toutes feuilles : en-tête « {k} » mal reconnu : {r.get(k)} (attendu {v})")
    if not r.get("cours"):
        pb.append(f"[{nom}] toutes feuilles : le cours « Trinité » n’est plus reconnu")
    L = """[{id: 1, nom: 'ESSAI', prenoms: 'Sidoni', numero: 60}, {id: 2, nom: 'ESSAI', prenoms: 'Faly', numero: 70}, {id: 3, nom: 'ESSAI', prenoms: 'Tjiosoa Jean Michel', numero: 49},
             {id: 4, nom: 'ESSAI', prenoms: 'Jean Michel', numero: 39}, {id: 5, nom: 'ESSAI', prenoms: 'Olivier', numero: 61}, {id: 6, nom: 'ESSAI', prenoms: 'Fulgence', numero: 53}]"""
    r = pg.evaluate("(L) => ['60 – Sidoni', '70 ? – Faly', 'Sidoni (60)', 'Faly 70', '61', 'Etienne 36-', '60 – Faly', 'n° 49', 'Bertrand*'].map(t => { const x = tprTrouverEtu(t, L); return [x.etat, x.e ? x.e.id : null]; })", pg.evaluate("() => " + L))
    if r != [["ok", 1], ["doute", 2], ["ok", 1], ["ok", 2], ["ok", 5], ["absent", None], ["doute", 1], ["ok", 3], ["absent", None]]:
        pb.append(f"[{nom}] toutes feuilles : numéros mal lus : {r}")
    # v944 : directeurs du symposium et du compte rendu d’après la règle du 10 décembre 2026
    r = pg.evaluate("() => { const g = {sympo_limite: {2: 40}}; return [tpDirDesigne(g, 3, 5, 'symposium'), tpDirDesigne(g, 2, 40, 'symposium'), tpDirDesigne(g, 2, 41, 'symposium'), tpDirDesigne(g, 1, 2, 'symposium'), tpDirDesigne(g, 2, null, 'symposium'), tpDirDesigne({}, 2, 3, 'symposium'), tpDirDesigne(g, 3, 1, 'cr'), tpDirDesigne(g, 2, 1, 'matiere')]; }")
    if r != ["rafidison", "rafidison", "rodolphe", "rodolphe", None, None, "rodolphe", None]:
        pb.append(f"[{nom}] directeurs du symposium et du compte rendu mal donnés : {r}")
    # v946 : le numéro et un seul mot juste (nom ou prénom) suffisent pour « sûr » ; « 60 – Faly » (Faly n’est pas le n° 60) reste « à vérifier »
    r = pg.evaluate("(L) => ['Tjiosoa Jan Michl 49', '49 – Mikel Tjiosoa', 'N°53 Fulgense', '60 – Faly'].map(t => { const x = tprTrouverEtu(t, L); return [x.etat, x.e ? x.e.id : null]; })", pg.evaluate("() => " + L))
    if r[:3] != [["ok", 3], ["ok", 3], ["ok", 6]] or r[3][0] != "doute":
        pb.append(f"[{nom}] toutes feuilles : numéro + un mot juste ne suffit pas pour « sûr » : {r}")
    # v943 : un seul mot qui n’est que le début d’un prénom (« Thie » pour Thierry) reste « à vérifier » ; un prénom entier reste « sûr »
    r = pg.evaluate("(L) => ['Fulg', 'Olivier', 'Fulgence'].map(t => { const x = tprTrouverEtu(t, L); return [x.etat, x.e ? x.e.id : null]; })", pg.evaluate("() => " + L))
    if r != [["doute", 6], ["ok", 5], ["ok", 6]]:
        pb.append(f"[{nom}] toutes feuilles : début de prénom seul mal classé : {r}")
    r = pg.evaluate("(L) => tprRecoller(['49 – Tjiosoa Jean', 'Michel', '61 – Olivier', 'Fulgence', 'To] 1', '|'].map(t => ({cours: {id: 'X'}, ent: {lu: 'P. ESSAI'}, txt: t})), L).map(x => x.txt)", pg.evaluate("() => " + L))
    if r != ["49 – Tjiosoa Jean Michel", "61 – Olivier", "Fulgence"]:
        pb.append(f"[{nom}] toutes feuilles : recollage faux : {r}")
    r = pg.evaluate("['TP TAONA FAHAROA', 'TRAVAUX PRATIQUES AIII', 'Répartition 1re année', 'Classe L2', 'Liste des TP'].map(tprClasseLue)")
    if r != [2, 3, 1, 2, 0]:
        pb.append(f"[{nom}] toutes feuilles : classe lue fausse : {r}")
    r = pg.evaluate("""() => { const C = (COURS || []).filter(c => c.prof && PROFS[c.prof]), v = (rows) => tprGrilleLignes(rows, C, 2).map(x => (x.cours ? PROFS[x.cours.prof].n.split(' ').pop() : '?') + ' : ' + x.txt);
        return {lignes: v([['P. Hervé', '1 – Toky', '2 – Gabriel'], ['RALISON', '3 – Nestor']]), liste: v([['TP n° 3'], ['P. Hervé'], ['Toky'], ['Gabriel'], [''], ['RALISON'], ['Nestor']]),
          paires: v([['N°', 'Nom', 'Directeur'], ['1', 'Toky', 'P. Hervé'], ['2', 'Gabriel', 'RALISON']]), colonnes: v([['P. Hervé', 'Colonne inconnue', 'RALISON'], ['Toky', 'Paul', 'Gabriel']])}; }""")
    att = {"lignes": ["SOLOFOARIMANANA : 1 – Toky", "SOLOFOARIMANANA : 2 – Gabriel", "RALISON : 3 – Nestor"], "liste": ["SOLOFOARIMANANA : Toky", "SOLOFOARIMANANA : Gabriel", "RALISON : Nestor"],
           "paires": ["SOLOFOARIMANANA : 1 Toky", "RALISON : 2 Gabriel"], "colonnes": ["SOLOFOARIMANANA : Toky", "? : Paul", "RALISON : Gabriel"]}
    for k, v in att.items():
        if r[k] != v:
            pb.append(f"[{nom}] toutes feuilles : forme « {k} » mal lue : {r[k]}")
    # photo : en-têtes « P. » plus petits que le nom, une colonne non reconnue, traits du tableau, numéros
    r = pg.evaluate("""() => { const C = (COURS || []).filter(c => c.prof && PROFS[c.prof]), m = (t, x, y, h) => ({t, x, y, w: t.length * 7, h: h || 12});
        const it = [m('TP', 300, 10), m('TAONA', 320, 10), m('FAHAROA', 370, 10), m('P.', 20, 52, 10), m('DESIRE', 36, 44, 22), m('|', 140, 40, 40), m('P.', 220, 50), m('HERVE', 236, 50), m('Xyzw', 420, 50),
          m('60', 20, 80), m('–', 38, 80), m('Sidoni', 48, 80), m('34', 220, 80), m('–', 238, 80), m('Toky', 248, 80), m('7', 420, 80), m('Paul', 436, 80), m('49', 20, 100), m('Tjiosoa', 40, 100), m('Jean', 95, 100), m('Michel', 40, 116)];
        return tprGrillePlacee(it, C, 2).map(x => (x.cours ? PROFS[x.cours.prof].n.split(' ').pop() : '?') + ' : ' + x.txt); }""")
    if r != ["RALISON : 60 Sidoni", "RALISON : 49 Tjiosoa Jean", "RALISON : Michel", "SOLOFOARIMANANA : 34 Toky", "? : 7 Paul"]:
        pb.append(f"[{nom}] toutes feuilles : photo mal lue : {r}")
    # en-têtes serrés lus en une case, un en-tête illisible (colonne « sans titre lu »), une lettre mal lue (« Frinité »)
    r = pg.evaluate("""() => { const C = (COURS || []).filter(c => !/latin/i.test(c.nom)), m = (t, x, y) => ({t, x, y, w: t.length * 6, h: 10});
        const it = [m('Patrologi', 10, 30), m('Eucharisti', 70, 30), m('Pneumatologi', 135, 30), m('Mariologie', 300, 30), m('Pentateuque', 500, 30), m('Synoptique', 600, 30),
          m('Toky', 12, 60), m('Sassa', 72, 60), m('Fabien', 137, 60), m('Jean', 302, 60), m('Gabriel', 420, 60), m('Harijaona', 502, 60), m('Ihaja', 602, 60)];
        return [tprGrillePlacee(it, C, 3).map(x => (x.cours ? x.cours.nom : x.ent.lu) + ' : ' + x.txt), (tprTrouverCours('Frinité', C, 3) || {}).nom]; }""")
    if r[0] != ["Patrologie II : Toky", "Eucharistie : Sassa", "Pneumatologie : Fabien", "Mariologie : Jean", "colonne sans titre lu : Gabriel", "Pentateuque : Harijaona", "Évangiles synoptiques : Ihaja"] or r[1] != "Trinité":
        pb.append(f"[{nom}] toutes feuilles : en-têtes serrés ou illisibles mal lus : {r}")
    # de bout en bout : photo couchée (rien à 0°, lue au quart de tour), classe écrite différente, colonnes à vérifier, rien d’enregistré
    pg.evaluate("""() => { const m = (t, x, y) => ({t, x, y, w: t.length * 7, h: 12});
        window.__ROTS = []; window.__tprOcr0 = window.tprOcrMots;
        window.tprOcrMots = async (src, rot) => { window.__ROTS.push(rot); return rot === 270 ? [m('TP', 100, 5), m('1re', 120, 5), m('année', 145, 5), m('RALISON', 10, 30), m('P.', 200, 30), m('Hervé', 216, 30), m('31', 10, 60), m('–', 26, 60), m('Toky', 36, 60), m('Gabriel', 200, 60), m('32', 260, 60)] : [m('xx', 5, 5)]; }; TPD.parEtu = {}; }""")
    pg.evaluate("tpRepartDlg()")
    pg.wait_for_timeout(900)
    pg.evaluate("() => { const s = document.querySelector('dialog [data-tpr=\"an\"]'); s.value = '3'; s.dispatchEvent(new Event('change')); }")
    pg.set_input_files("dialog [data-tpr='lire']", files=[{"name": "feuille.jpg", "mimeType": "image/jpeg", "buffer": b"\xff\xd8\xff\xd9"}])
    pg.wait_for_timeout(500)
    pg.evaluate("[...document.querySelectorAll('dialog')].pop().querySelector('[data-tl=\"go\"]').click()")
    pg.wait_for_timeout(1200)
    r = pg.evaluate("""(() => { const d = [...document.querySelectorAll('dialog')].pop(); return {rots: window.__ROTS, alerte: (d.querySelector('[role=alert]') || {}).textContent || '', cols: [...d.querySelectorAll('[data-tl-col]')].map(s => s.selectedOptions[0].textContent),
        lignes: [...d.querySelectorAll('[data-tl-l]')].map(tr => tr.querySelector('select').value)}; })()""")
    if r["rots"] != [0, 270]:
        pb.append(f"[{nom}] toutes feuilles : la photo couchée n’est pas tournée toute seule : {r['rots']}")
    if "1re année" not in r["alerte"]:
        pb.append(f"[{nom}] toutes feuilles : pas d’alerte pour une feuille d’une autre classe : {r['alerte'][:80]!r}")
    if len(r["cols"]) != 2 or "RALISON" not in r["cols"][0] or "SOLOFOARIMANANA" not in r["cols"][1] or r["lignes"] != ["741", "742"]:
        pb.append(f"[{nom}] toutes feuilles : colonnes ou étudiants mal proposés : {r}")
    pg.evaluate("() => { const d = [...document.querySelectorAll('dialog')].pop(); d.querySelector('[data-tl-col=\"1\"]').value = ''; d.querySelector('[data-tl=\"ok\"]').click(); }")
    pg.wait_for_timeout(400)
    v = pg.evaluate("[document.querySelector('dialog [data-tpr-e=\"741\"] [data-tpr-c]').value, document.querySelector('dialog [data-tpr-e=\"742\"] [data-tpr-c]').value]")
    if not v[0] or v[1]:
        pb.append(f"[{nom}] toutes feuilles : une colonne « ne pas placer » a quand même été placée, ou l’autre non : {v}")
    if pg.evaluate("window.__DB.travaux_tp.some(r => r.etudiant_id === 741 && r.annee_academique === ANNEE && r.case_tp === 'matiere')"):
        pb.append(f"[{nom}] toutes feuilles : la lecture a enregistré sans « Enregistrer »")
    pg.evaluate("() => { window.tprOcrMots = window.__tprOcr0; document.querySelector('dialog [data-tpr=\"fermer\"]').click(); }")
    # listes : un titre par cours, puis un tableau « Noms et prénoms | Numéros » ; nom coupé en morceaux ; nom de famille d’un professeur
    r = pg.evaluate("""() => { const C = (COURS || []).filter(c => c.prof && PROFS[c.prof]), L = [{id: 1, nom: 'RAFANOMEZANTSOA', prenoms: 'Jean José', numero: 25}, {id: 2, nom: 'ANDRY', prenoms: 'Lovatiana Jean Romain', numero: 5},
          {id: 3, nom: 'RAKOTO', prenoms: 'Toky', numero: 1}, {id: 4, nom: 'RABE', prenoms: 'Gabriel', numero: 9}];
        TPR_NOMS_CLASSE = new Set(L.map(e => tprN(e.nom)));
        try { const rows = [['T. P sur la Patrologie'], ['Noms et prénoms', 'Numéros'], ['Rakoto Toky', '1'], ['Rafanomezantsoa', 'Jean José', '25'], ['T. P (Trinité)'], ['Noms et Prénoms', 'Numéros'], ['Andry Lovatiana', 'Jean Romain', '5'], ['Toky'], ['Rabe Gabriel']];
          const g = tprGrilleLignes(rows, C, 3);
          return [g.map(x => x.cours.nom + ' : ' + x.txt), tprRecoller(g, L).map(x => x.cours.nom + ' : ' + x.txt), (tprTrouverEntete('Rakotoarimanana Christian', C, 3) || {}).lu || null]; }
        finally { TPR_NOMS_CLASSE = new Set(); } }""")
    if r[0] != ["Patrologie II : Rakoto Toky 1", "Patrologie II : Rafanomezantsoa", "Patrologie II : Jean José", "Patrologie II : 25", "Trinité : Andry Lovatiana", "Trinité : Jean Romain", "Trinité : 5", "Trinité : Toky", "Trinité : Rabe Gabriel"]:
        pb.append(f"[{nom}] toutes feuilles : listes sous un titre mal lues : {r[0]}")
    if r[1] != ["Patrologie II : Rakoto Toky 1", "Patrologie II : Rafanomezantsoa Jean José 25", "Trinité : Andry Lovatiana Jean Romain 5", "Trinité : Toky", "Trinité : Rabe Gabriel"]:
        pb.append(f"[{nom}] toutes feuilles : morceaux de noms mal réunis : {r[1]}")
    if r[2]:
        pb.append(f"[{nom}] toutes feuilles : un nom d’étudiant pris pour un cours : {r[2]}")
    # plusieurs photos : une liste continue sur la page suivante, une page envoyée deux fois est ignorée
    pg.evaluate("""() => { const m = (t, x, y) => ({t, x, y, w: t.length * 7, h: 12}), P1 = [m('T.', 10, 10), m('P', 26, 10), m('sur', 40, 10), m('la', 66, 10), m('Patrologie', 84, 10),
          m('Noms', 10, 40), m('et', 48, 40), m('prénoms', 66, 40), m('Numéros', 300, 40), m('Rakotonirina', 10, 70), m('Toky', 104, 70), m('31', 300, 70),
          m('Liste', 10, 200), m('établie', 50, 200), m('secrétariat', 110, 200), m('général', 200, 200), m('séminaire', 260, 200)],
          P2 = [m('Razaka', 10, 10), m('Gabriel', 64, 10), m('32', 300, 10), m('T.', 10, 50), m('P', 26, 50), m('(Trinité)', 40, 50)];
        window.__ROTS = []; window.__tprOcr0 = window.tprOcrMots; window.tprOcrMots = async (src, rot) => { window.__ROTS.push(src.name + ':' + rot); return src.name === 'p2.jpg' ? P2 : P1; }; TPD.parEtu = {}; }""")
    pg.evaluate("tpRepartDlg()")
    pg.wait_for_timeout(900)
    pg.evaluate("() => { const s = document.querySelector('dialog [data-tpr=\"an\"]'); s.value = '3'; s.dispatchEvent(new Event('change')); }")
    pg.set_input_files("dialog [data-tpr='lire']", files=[{"name": n, "mimeType": "image/jpeg", "buffer": b"\xff\xd8\xff\xd9"} for n in ("p1.jpg", "p2.jpg", "p1-bis.jpg")])
    pg.wait_for_timeout(500)
    pg.evaluate("[...document.querySelectorAll('dialog')].pop().querySelector('[data-tl=\"go\"]').click()")
    pg.wait_for_timeout(1200)
    r = pg.evaluate("""(() => { const d = [...document.querySelectorAll('dialog')].pop(); return {rots: window.__ROTS, tx: d.querySelector('[data-tl=\"corps\"]').textContent.replace(/\\s+/g, ' ').slice(0, 300),
        cols: [...d.querySelectorAll('[data-tl-col]')].map(s => s.selectedOptions[0].textContent.split(' · ')[0]), lignes: [...d.querySelectorAll('[data-tl-l]')].map(tr => tr.children[0].textContent + '|' + tr.querySelector('select').value)}; })()""")
    if r["rots"] != ["p1.jpg:0", "p2.jpg:0", "p1-bis.jpg:0"] or "1 page(s) en double ignorée(s)" not in r["tx"]:
        pb.append(f"[{nom}] toutes feuilles : pages lues ou page en double mal traitées : {r['rots']} {r['tx'][:120]!r}")
    if r["cols"] != ["Patrologie II"] or r["lignes"] != ["T. P sur la Patrologie|741", "T. P sur la Patrologie|742"]:
        pb.append(f"[{nom}] toutes feuilles : la liste ne continue pas sur la page suivante : {r['cols']} {r['lignes']}")
    pg.evaluate("() => { window.tprOcrMots = window.__tprOcr0; [...document.querySelectorAll('dialog')].pop().querySelector('[data-tl=\"f\"]').click(); document.querySelector('dialog [data-tpr=\"fermer\"]').click(); }")

def essai_liste_ens(pg, nom):
    """v948 : Administration › Enseignants › « 📄 Liste des enseignants (Word) » : actifs seulement, ordre du nom de famille, matières (classe)."""
    pg.evaluate("""() => { window.__ENS = null; window.__cmDocx0 = window.cmDocx; window.__cmWordDoc0 = window.cmWordDoc; window.__tel0 = window.telecharger;
        window.cmDocx = async () => ({Packer: {toBlob: async () => new Blob(['x'])}}); window.cmWordDoc = (D, o) => { window.__ENS = o; return {}; }; window.telecharger = (n) => { window.__ENSF = n; };
        state.adminProfs = [{id: 'ralison', nom: 'P. Jean Désiré RALISON', role: 'enseignant', email: 'r@gstf-faliarivo.ovh', email_perso: 'jd@exemple.invalid', telephone: '034', actif: true},
          {id: 'herve', nom: 'P. Hervé SOLOFOARIMANANA', role: 'enseignant', email: 'h@gstf-faliarivo.ovh', actif: true}, {id: 'zz', nom: 'Mme Ancienne RETIREE', role: 'enseignant', actif: false},
          {id: 'sec', nom: 'Mme Secrétaire ESSAI', role: 'secretariat', actif: true}]; }""")
    if not pg.evaluate("!!document.querySelector('#ensWord')"):
        pb.append(f"[{nom}] liste des enseignants (Word) : le bouton manque dans Administration › Enseignants")
    pg.evaluate("async () => { await ensListeWord(); }")
    r = pg.evaluate("window.__ENS ? {r: window.__ENS.rangs.map(x => [x[1], x[2], x[3]]), f: window.__ENSF} : null")
    pg.evaluate("() => { window.cmDocx = window.__cmDocx0; window.cmWordDoc = window.__cmWordDoc0; window.telecharger = window.__tel0; try { state.adminProfs = null; } catch (e) { window.__ENSLOC = location.href; } }")
    if pg.evaluate("window.__ENSLOC || ''"):
        pb.append(f"[{nom}] liste des enseignants (Word) : la page a été rechargée ({pg.evaluate('window.__ENSLOC')})")
    if not r or [x[0] for x in r["r"]] != ["P. Jean Désiré RALISON", "P. Hervé SOLOFOARIMANANA"] or "(2e année)" not in r["r"][0][1] or r["r"][0][2] != "jd@exemple.invalid" or not str(r["f"]).endswith(".docx"):
        pb.append(f"[{nom}] liste des enseignants (Word) fausse : {r}")

def essai_aide_doc(pg0, nom):
    """Page neuve (les essais précédents de la même page laissent un état qui peut la recharger).
v949 : l’Aide (administration) et un document pour une personne nommée : choix si plusieurs portent ce nom,
    « pas un étudiant » pour un professeur, archives pour un ancien, fiche de notes du directeur déjà choisi."""
    _ctx = pg0.context.browser.new_context(viewport=pg0.viewport_size, service_workers="block")
    pg = _ctx.new_page()
    pg.add_init_script(FAUSSE)
    pg.route("**/*", lambda r: r.continue_() if r.request.url.startswith(f"http://127.0.0.1:{PORT}") else r.fulfill(status=204, body=""))
    pg.goto(f"http://127.0.0.1:{PORT}/index.html", wait_until="domcontentloaded")
    pg.wait_for_timeout(1800)
    pg.evaluate(DONNEES)
    pg.evaluate("async (p) => { state.profil = eval('(' + p + ')'); await chargerEspace(); }", PREFET)
    pg.evaluate("""()=>{window.__DB.etudiants.push({id:9901,nom:'RAZAFINIARIVO',prenoms:'Onjaniaina',annee:1,actif:true,numero:12});
      (window.__DB.archives_bulletins=window.__DB.archives_bulletins||[]).push({id:99,etudiant_id:8801,nom:'RAKOTOVAO',prenoms:'Ancien Désiré',annee:3,annee_academique:'2024-2025',donnees:{}});state.adminStudents=null;
      document.querySelectorAll('.visite-fond').forEach(x=>x.remove());const b=document.querySelector('#aideBtn');b&&b.click()}""")

    def q(t):
        for _ in range(3):
            if pg.evaluate("!!document.querySelector('#aideQ')"):
                break
            pg.evaluate("()=>{document.querySelectorAll('.visite-fond').forEach(x=>x.remove());window.scrollTo(0,0)}")
            try:
                pg.click("#aideBtn", force=True, timeout=5000)
            except Exception:
                pass
            pg.wait_for_timeout(2500)
        if not pg.evaluate("!!document.querySelector('#aideQ')"):
            pb.append(f"[{nom}] Aide, document pour une personne : la fenêtre de l’Aide ne s’ouvre pas")
            return ''
        pg.evaluate("(q)=>{const p=document.querySelector('#aidePanel');p&&(p.hidden=false);document.querySelector('#aideQ').value=q;document.querySelector('#aideForm').requestSubmit()}", t)
        pg.wait_for_timeout(1500)
        return pg.evaluate("([...document.querySelectorAll('#aideRes [data-aide-agir]')].pop()||{}).innerText||''")
    x = q("envoie-moi ici le bulletin de notes de Razafiniarivo Onjaniaina")
    if "de laquelle" not in x or "RAZAFINIARIVO Onjaniaina" not in x or "Préfet des études" not in x:
        pb.append(f"[{nom}] Aide, document pour une personne : pas de choix entre l’étudiant et le Préfet : {x[:160]!r}")
    pg.evaluate("()=>{const b=[...document.querySelectorAll('#aideRes [data-aide-dp]')].find(x=>/étudiant/.test(x.textContent));b&&b.click()}")
    pg.wait_for_timeout(2500)
    if pg.evaluate("(document.querySelector('#rlCherEtu')||{}).value||''") != "RAZAFINIARIVO":
        pb.append(f"[{nom}] Aide, document pour une personne : le relevé de l’étudiant choisi ne s’ouvre pas")
    x = q("envoie-moi le bulletin de P. Rodolphe")
    if "n’est pas un étudiant" not in x:
        pb.append(f"[{nom}] Aide, document pour une personne : un professeur n’est pas dit « pas un étudiant » : {x[:120]!r}")
    x = q("bulletin de Rakotovao")
    pg.wait_for_timeout(1500)
    if "Bulletins archivés de RAKOTOVAO" not in x or pg.evaluate("(document.querySelector('#arcSearch')||{}).value||''") != "RAKOTOVAO":
        pb.append(f"[{nom}] Aide, document pour une personne : l’ancien n’est pas cherché dans les archives : {x[:120]!r}")
    x = q("fais ici une fiche de TP pour P. Jean Désiré")
    pg.wait_for_timeout(2500)
    if pg.evaluate("(()=>{const s=document.querySelector('dialog [data-tpf=\"dir\"]');return s?s.value:''})()") != "ralison":
        pb.append(f"[{nom}] Aide, document pour une personne : la fiche de notes ne s’ouvre pas avec le directeur choisi : {x[:120]!r}")
    _ctx.close()

def essai_repart_tous(pg, nom):
    """v951 : répartition, « Toutes les classes » : chaque étudiant avec sa classe et son TP manquant ; enregistré dans le bon TP et la bonne classe."""
    # deux Richard : le n° 78 en L1, le n° 34 en L3 ; ces numéros existent aussi dans l’autre classe
    r = pg.evaluate("""() => { const L = [{id: 11, nom: 'RAKOTO', prenoms: 'Richard', numero: 78, annee: 1}, {id: 12, nom: 'RABE', prenoms: 'Richard', numero: 34, annee: 3},
          {id: 13, nom: 'RANDRIA', prenoms: 'Paul', numero: 34, annee: 1}, {id: 14, nom: 'RAZAKA', prenoms: 'Jean', numero: 78, annee: 3}];
        return ['78 – Richard', '34 – Richard', 'Richard', '34 – Paul'].map(t => { const x = tprTrouverEtu(t, L); return [x.etat, x.e ? x.e.id : null]; }); }""")
    if r[:2] != [["ok", 11], ["ok", 12]] or r[2][0] != "doute" or r[3] != ["ok", 13]:
        pb.append(f"[{nom}] répartition, toutes les classes : deux Richard mal distingués par leur numéro : {r}")
    pg.evaluate("""() => { const E = window.__DB.etudiants, T = window.__DB.travaux_tp;
        [[761, 'DELTA', 1, 41], [762, 'EPSILON', 2, 42], [763, 'ZETA', 2, 43], [764, 'ETA', 3, 44], [765, 'THETA', 3, 45]].forEach(([id, n, a, k]) => E.push({id, nom: n, prenoms: 'Essai', annee: a, actif: true, numero: k}));
        T.push({id: 3761, etudiant_id: 763, annee: 2, annee_academique: ANNEE, case_tp: 'matiere', numero: 3, directeur_id: 'ralison', directeur: 'P. Jean Désiré RALISON', matiere: 'dogmatique', matiere_nom: 'Trinité', etat: 'en_cours'},
          {id: 3762, etudiant_id: 764, annee: 3, annee_academique: ANNEE, case_tp: 'matiere', numero: 5, directeur_id: 'ralison', directeur: 'P. Jean Désiré RALISON', matiere: 'dogmatique', matiere_nom: 'Pneumatologie', etat: 'en_cours'},
          {id: 3763, etudiant_id: 765, annee: 1, annee_academique: '2025-2026', case_tp: 'matiere', numero: 2, directeur_id: 'herve', directeur: 'P. Hervé', matiere: 'ecriture', matiere_nom: 'X', etat: 'a_refaire'},
          {id: 3764, etudiant_id: 765, annee: 3, annee_academique: ANNEE, case_tp: 'matiere', numero: 5, directeur_id: 'ralison', directeur: 'P. Jean Désiré RALISON', matiere: 'dogmatique', matiere_nom: 'Pneumatologie', etat: 'en_cours'});
        TPD.parEtu = {}; }""")
    pg.evaluate("tpRepartDlg()")
    pg.wait_for_timeout(1000)
    pg.evaluate("() => { const s = document.querySelector('dialog [data-tpr=\"an\"]'); s.value = '0'; s.dispatchEvent(new Event('change')); }")
    pg.wait_for_timeout(500)
    r = pg.evaluate("""(() => { const t = id => { const tr = document.querySelector(`dialog [data-tpr-e="${id}"], dialog [data-tpr-sans="${id}"]`); return tr ? tr.innerText.replace(/\\s+/g, ' ') : null; };
        return {d: t(761), e: t(762), z: t(763), h: t(764), th: t(765), tr: document.querySelector('dialog [data-tpr="tr"]').disabled}; })()""")
    att = {"d": "1re année · TP n° 1", "e": "2e année · TP n° 3", "z": "2e année · TP n° 4", "h": "Tous ses TP de matière ont déjà un directeur", "th": "TP n° 2 (en retard)"}
    for k, v in att.items():
        if not r.get(k) or v not in r[k]:
            pb.append(f"[{nom}] répartition, toutes les classes : ligne « {k} » fausse : {r.get(k)!r} (attendu {v!r})")
    if not r["tr"]:
        pb.append(f"[{nom}] répartition, toutes les classes : le menu « Travail » devrait être remplacé par le TP manquant de chacun")
    pg.evaluate("""() => { ['761', '762'].forEach(id => { const s = document.querySelector(`dialog [data-tpr-e="${id}"] [data-tpr-c]`); s.value = [...s.options].find(o => o.value).value; });
        document.querySelector('dialog [data-tpr="ok"]').click(); }""")
    pg.wait_for_timeout(1000)
    r = pg.evaluate("window.__DB.travaux_tp.filter(r => [761, 762].includes(r.etudiant_id) && r.case_tp === 'matiere').map(r => [r.etudiant_id, r.numero, r.annee]).sort()")
    if r != [[761, 1, 1], [762, 3, 2]]:
        pb.append(f"[{nom}] répartition, toutes les classes : enregistrement dans le mauvais TP ou la mauvaise classe : {r}")
    pg.evaluate("""() => { document.querySelector('dialog [data-tpr="fermer"]').click(); window.__DB.etudiants = window.__DB.etudiants.filter(e => !(e.id >= 761 && e.id <= 765));
        window.__DB.travaux_tp = window.__DB.travaux_tp.filter(r => !(r.etudiant_id >= 761 && r.etudiant_id <= 765)); TPD.parEtu = {}; }""")

def essai_repart_limite(pg, nom):
    """v953 : la limite de 12 ne joue qu’au moment où l’on donne un TP : 13 TP déjà enregistrés chez un professeur ne sont plus signalés ;
    un nouveau choix au-delà l’est, une fois."""
    cid = pg.evaluate("async () => { const K = await tprClassement(); const c = (COURS || []).find(c => Number(c.an) === 1 && c.prof && PROFS[c.prof] && K.C[c.id] && K.C[c.id] !== 'aucun'); return c ? String(c.id) : null; }")
    if not cid:
        pb.append(f"[{nom}] répartition, limite de 12 : pas de cours à choisir en 1re année")
        return
    pg.evaluate("""(cid) => { const c = COURS.find(x => String(x.id) === cid), E = window.__DB.etudiants, T = window.__DB.travaux_tp;
        for (let i = 0; i < 14; i++) { E.push({id: 781 + i, nom: 'LIMITE' + i, prenoms: 'Essai', annee: 1, actif: true, numero: 60 + i});
          i < 13 && T.push({id: 3781 + i, etudiant_id: 781 + i, annee: 1, annee_academique: ANNEE, case_tp: 'matiere', numero: 1, directeur_id: c.prof, directeur: profName(c.prof), matiere: 'dogmatique', matiere_nom: c.nom, etat: 'en_cours'}); }
        TPD.parEtu = {}; }""", cid)
    pg.evaluate("tpRepartDlg()")
    pg.wait_for_timeout(1000)
    pg.evaluate("() => { const s = document.querySelector('dialog [data-tpr=\"an\"]'); s.value = '1'; s.dispatchEvent(new Event('change')); }")
    pg.wait_for_timeout(500)
    a = pg.evaluate("document.querySelector('dialog [data-tpr=\"info\"]').textContent")
    if "12" in a and "au-delà" in a or "Plus de" in a:
        pb.append(f"[{nom}] répartition, limite de 12 : les TP déjà enregistrés (acceptés) sont encore signalés : {a[:120]!r}")
    pg.evaluate("(cid) => { const s = document.querySelector('dialog [data-tpr-e=\"794\"] [data-tpr-c]'); s.value = cid; s.dispatchEvent(new Event('change', {bubbles: true})); }", cid)
    pg.wait_for_timeout(300)
    a = pg.evaluate("document.querySelector('dialog [data-tpr=\"info\"]').textContent")
    if "Nouveaux choix au-delà de 12" not in a or "(14 avec ce choix)" not in a:
        pb.append(f"[{nom}] répartition, limite de 12 : un nouveau choix au-delà n’est pas signalé : {a[:160]!r}")
    pg.evaluate("""() => { document.querySelector('dialog [data-tpr="fermer"]').click(); window.__DB.etudiants = window.__DB.etudiants.filter(e => !(e.id >= 781 && e.id <= 794));
        window.__DB.travaux_tp = window.__DB.travaux_tp.filter(r => !(r.etudiant_id >= 781 && r.etudiant_id <= 794)); TPD.parEtu = {}; }""")

def essai_remarques(pg, nom):
    """v954 : les remarques de « Lire une feuille », comme sur les transcriptions faites à la main."""
    r = pg.evaluate("""() => { const E = [{id: 1, nom: 'RAKOTO', prenoms: 'Lala Herman', numero: 77, annee: 2}, {id: 2, nom: 'RABE', prenoms: 'Willbert', numero: 78, annee: 2},
          {id: 3, nom: 'RANDRIA', prenoms: 'Rolland Paul', numero: 29, annee: 2}, {id: 4, nom: 'RAZAKA', prenoms: 'Faly', numero: 70, annee: 2}, {id: 5, nom: 'RAMANA', prenoms: 'Bertrand', numero: 74, annee: 2},
          {id: 6, nom: 'RASOA', prenoms: 'Absent', numero: 5, annee: 2}];
        const cols = [{lu: 'P. DESIRE'}, {lu: 'P. HERVE'}, {lu: 'P. CESARE'}], L = [{txt: '77 – Rakoto Lala Herman', col: 0, e: E[0]}, {txt: '77 – Rabe Willbert', col: 1, e: E[1]},
          {txt: '29 – Randria Rolland P.', col: 0, e: E[2]}, {txt: '29 – Randria Rolland', col: 2, e: E[2]}, {txt: '70 ? – Razaka Faly', col: 0, e: E[3]}, {txt: '74 – Ramana Bertrand*', col: 1, e: E[4]}, {txt: '12 – Faly', col: 2, e: E[3]}];
        const C = tprRemarques(L, cols, E); return {rem: L.map(x => x.rem.join(' / ')), lignes: C.lignes}; }""")
    att = [("Numéro 77 deux fois", 0), ("Le n° 77 est celui de RAKOTO", 1), ("Inscrit deux fois : « Randria Rolland P. » (P. DESIRE) et « Randria Rolland » (P. CESARE)", 2),
           ("Numéro douteux", 4), ("Astérisque sur la feuille", 5), ("Aucun étudiant n° 12", 6), ("Prénom seul sur la feuille (« Faly »)", 6)]
    for t, i in att:
        if t not in r["rem"][i]:
            pb.append(f"[{nom}] remarques de lecture : « {t} » manque sur la ligne {i} : {r['rem'][i][:160]!r}")
    if not any("Numéros lus deux fois : 77" in l for l in r["lignes"]) or not any("absents de la feuille (1) : 5 · RASOA Absent" in l for l in r["lignes"]):
        pb.append(f"[{nom}] remarques de lecture : contrôles faux : {r['lignes']}")

def essai_repart_prop(pg, nom):
    """v955 : « 🪄 Proposer une répartition » : un cours pour chaque étudiant sans cours, sans professeur déjà vu, catégories respectées,
    12 au plus par professeur et par classe, rien d’enregistré avant « Enregistrer »."""
    info = pg.evaluate("""async () => { const K = await tprClassement(); const c1 = (COURS || []).filter(c => Number(c.an) === 1 && c.prof && PROFS[c.prof] && K.C[c.id] && K.C[c.id] !== 'aucun');
        const dog = c1.filter(c => K.C[c.id] === 'dogmatique'), E = window.__DB.etudiants, T = window.__DB.travaux_tp;
        for (let i = 0; i < 14; i++) E.push({id: 801 + i, nom: 'PROP' + i, prenoms: 'Essai', annee: 1, actif: true, numero: 80 + i});
        const p0 = c1[0];
        T.push({id: 3801, etudiant_id: 801, annee: 1, annee_academique: '2025-2026', case_tp: 'matiere', numero: 9, directeur_id: p0.prof, directeur: profName(p0.prof), matiere: K.C[p0.id], matiere_nom: p0.nom, etat: 'valide'});
        T.push({id: 3802, etudiant_id: 802, annee: 1, annee_academique: '2025-2026', case_tp: 'matiere', numero: 8, directeur_id: 'zz1', directeur: 'X', matiere: 'dogmatique', matiere_nom: 'X', etat: 'valide'},
               {id: 3803, etudiant_id: 802, annee: 1, annee_academique: '2025-2026', case_tp: 'matiere', numero: 7, directeur_id: 'zz2', directeur: 'Y', matiere: 'dogmatique', matiere_nom: 'Y', etat: 'valide'});
        TPD.parEtu = {}; const n0 = T.length; return {p0: p0.prof, n0, cats: Object.fromEntries(c1.map(c => [c.id, K.C[c.id]])), profs: Object.fromEntries(c1.map(c => [c.id, c.prof]))}; }""")
    pg.evaluate("tpRepartDlg()")
    pg.wait_for_timeout(1000)
    pg.evaluate("() => { const s = document.querySelector('dialog [data-tpr=\"an\"]'); s.value = '1'; s.dispatchEvent(new Event('change')); }")
    pg.wait_for_timeout(500)
    pg.evaluate("document.querySelector('dialog [data-tpr=\"prop\"]').click()")
    pg.wait_for_timeout(500)
    r = pg.evaluate("Object.fromEntries([...document.querySelectorAll('dialog [data-tpr-e]')].filter(tr => Number(tr.dataset.tprE) >= 801 && Number(tr.dataset.tprE) <= 814).map(tr => [tr.dataset.tprE, tr.querySelector('[data-tpr-c]').value]))")
    vides = [k for k, v in r.items() if not v]
    if len(r) != 14 or vides:
        pb.append(f"[{nom}] proposition de répartition : des étudiants restent sans cours : {vides} (sur {len(r)})")
    cid801 = r.get("801")
    if cid801 and info["profs"].get(cid801) == info["p0"]:
        pb.append(f"[{nom}] proposition de répartition : un étudiant retrouve un professeur avec qui il a déjà un TP")
    if r.get("802") and info["cats"].get(r["802"]) == "dogmatique":
        pb.append(f"[{nom}] proposition de répartition : un 3e TP de dogmatique est proposé")
    from collections import Counter
    trop = [p for p, k in Counter(info["profs"].get(v) for v in r.values() if v).items() if k > 12]
    if trop:
        pb.append(f"[{nom}] proposition de répartition : plus de 12 étudiants proposés pour {trop}")
    if pg.evaluate("window.__DB.travaux_tp.length") != info["n0"]:
        pb.append(f"[{nom}] proposition de répartition : quelque chose a été enregistré sans « Enregistrer »")
    pg.evaluate("""() => { document.querySelector('dialog [data-tpr="fermer"]').click(); window.__DB.etudiants = window.__DB.etudiants.filter(e => !(e.id >= 801 && e.id <= 814));
        window.__DB.travaux_tp = window.__DB.travaux_tp.filter(r => !(r.etudiant_id >= 801 && r.etudiant_id <= 814)); TPD.parEtu = {}; }""")

def essai_exn_prop(pg, nom):
    """v956 : calendrier d’examens proposé : jours ouvrés, un examen par classe et par jour, jamais un professeur à deux endroits,
    cours déjà au calendrier laissés, ce qui ne rentre pas rendu à part ; la fenêtre calcule et n’enregistre rien sans « Enregistrer »."""
    r = pg.evaluate("""() => { const J = exnJours('2027-01-08', '2027-01-12', false, ['2027-01-11']);
        const cr = exnCreneaux('8h-10h, 10:30-12:30; 14h30-16h30');
        const L = [1,2,3].flatMap(a => Array.from({length: 4}, (_, i) => ({id: 'Z' + a + i, nom: 'Cours ' + a + i, an: a, h: 30, prof: i < 2 ? 'pA' : 'pB'})));
        const deja = [{classe: 1, cours_id: 'Z10', jour: '2027-01-08', heure_debut: '08:00:00', intitule: 'Cours 10'}];
        const R = exnProposer(L, deja, {du: '2027-01-04', au: '2027-01-15', creneaux: cr, parJour: 1});
        const serre = exnProposer(L, [], {du: '2027-01-04', au: '2027-01-05', creneaux: [['08:00', '10:00']], parJour: 1});
        const conf = exnConflits([{classe: 1, jour: '2027-01-04', heure_debut: '08:00', prof: 'pA', intitule: 'A'}, {classe: 2, jour: '2027-01-04', heure_debut: '08:00', prof: 'pA', intitule: 'B'}], 1);
        return {J, cr, R, serre: {n: serre.props.length, r: serre.reste.length}, conf}; }""")
    if r["J"] != ["2027-01-08", "2027-01-12"]:
        pb.append(f"[{nom}] calendrier d’examens : jours ouvrés faux {r['J']}")
    if r["cr"] != [["08:00", "10:00"], ["10:30", "12:30"], ["14:30", "16:30"]]:
        pb.append(f"[{nom}] calendrier d’examens : créneaux mal lus {r['cr']}")
    P = r["R"]["props"]
    if len(P) != 11 or r["R"]["reste"] or any(x["cours_id"] == "Z10" for x in P):
        pb.append(f"[{nom}] calendrier d’examens : {len(P)} proposés (11 attendus), restes {len(r['R']['reste'])}, ou un cours déjà au calendrier reproposé")
    from collections import Counter
    if any(k > 1 for k in Counter((x["classe"], x["jour"]) for x in P).values()) or any((x["classe"], x["jour"]) == (1, "2027-01-08") for x in P):
        pb.append(f"[{nom}] calendrier d’examens : deux examens le même jour pour une classe")
    if any(k > 1 for k in Counter((x["prof"], x["jour"], x["heure_debut"]) for x in P).values()):
        pb.append(f"[{nom}] calendrier d’examens : un professeur à deux examens au même moment")
    if any(x["jour"] in ("2027-01-09", "2027-01-10") for x in P):
        pb.append(f"[{nom}] calendrier d’examens : examen proposé un samedi ou un dimanche")
    if r["serre"] != {"n": 4, "r": 8}:  # 2 jours × 1 créneau × 2 professeurs
        pb.append(f"[{nom}] calendrier d’examens : période trop courte mal rendue {r['serre']}")
    if len(r["conf"]) != 1:
        pb.append(f"[{nom}] calendrier d’examens : conflit de professeur non signalé {r['conf']}")
    pg.evaluate("exnPropDlg([], [])")
    pg.wait_for_timeout(400)
    pg.evaluate("""() => { const d = [...document.querySelectorAll('dialog')].find(x => x.querySelector('[data-xp]')); const q = k => d.querySelector('[data-xp="' + k + '"]');
        q('du').value = '2027-01-04'; q('au').value = '2027-01-29'; q('calc').click(); }""")
    pg.wait_for_timeout(300)
    n = pg.evaluate("document.querySelectorAll('dialog [data-xp-i]').length")
    al = pg.evaluate("(document.querySelector('dialog [data-xp-al]') || {}).textContent || ''")
    if n < 1 or "Aucun conflit" not in al:
        pb.append(f"[{nom}] calendrier d’examens : la fenêtre ne propose rien ({n}) ou signale un conflit : {al[:200]}")
    pg.evaluate("document.querySelector('dialog [data-xp=\"fermer\"]').click()")

def essai_exn_admission(pg, nom):
    """v958 : admission aux examens d’après l’appel : plus de 4 h d’absence sur 30 h, pas d’examen ; 4 h, à la limite ;
    une absence excusée (E) ne compte pas."""
    r = pg.evaluate("""async () => { const c = COURS.find(x => Number(x.an) === 1 && Number(x.sem) === 1 && !/^dogmatique sp/i.test(x.nom));
        const old = state.adminStudents; state.adminStudents = [{id: 901, nom: 'ADMA', prenoms: 'Un', annee: 1, numero: 1, actif: true}, {id: 902, nom: 'ADMB', prenoms: 'Deux', annee: 1, numero: 2, actif: true}, {id: 903, nom: 'ADMC', prenoms: 'Trois', annee: 1, numero: 3, actif: true}];
        const D = window.__DB; D.seances = (D.seances || []).concat(['2026-11-02', '2026-11-03', '2026-11-04'].map(j => ({cours_id: c.id, date_seance: j, duree: 2})));
        D.presences = (D.presences || []).concat([['2026-11-02', 901, 'A'], ['2026-11-03', 901, 'A'], ['2026-11-04', 901, 'A'], ['2026-11-02', 902, 'A'], ['2026-11-03', 902, 'A'], ['2026-11-02', 903, 'E'], ['2026-11-03', 903, 'E'], ['2026-11-04', 903, 'E']].map(([j, e, st]) => ({cours_id: c.id, date_seance: j, etudiant_id: e, statut: st})));
        const R = await exnAdmissionCalc([c]), E = exnAdmissionParEtu(R);
        state.adminStudents = old; return {err: R[0].err || '', E: E.map(x => [x.t.id, x.non.length, x.lim.length])}; }""")
    if r["err"] or r["E"] != [[901, 1, 0], [902, 0, 1]]:
        pb.append(f"[{nom}] admission aux examens : résultat faux {r}")
    pg.evaluate("exnAdmissionDlg([])")
    pg.wait_for_timeout(500)
    pg.evaluate("""() => { const d = [...document.querySelectorAll('dialog')].find(x => x.querySelector('[data-xa]')); d.querySelector('[data-xa="calc"]').click(); }""")
    pg.wait_for_timeout(1500)
    t = pg.evaluate("""() => { const d = [...document.querySelectorAll('dialog')].find(x => x.querySelector('[data-xa]')); const t = d.querySelector('[data-xa="res"]').textContent; d.querySelector('[data-xa="fermer"]').click(); return t; }""")
    if "cours lus" not in t:
        pb.append(f"[{nom}] admission aux examens : la fenêtre ne calcule pas : {t[:200]}")

def essai_ens_charge(pg, nom):
    """v959 : charge des professeurs : heures par semestre, TP dirigés, cours sans professeur, professeur à deux endroits."""
    r = pg.evaluate("""() => { const p = Object.keys(PROFS)[0], j = new Date(parseIso(TODAY).getTime() + 3 * 864e5).toISOString().slice(0, 10);
        const L = [{id: 'K1', nom: 'Un', an: 1, sem: 1, h: 30, prof: p}, {id: 'K2', nom: 'Deux', an: 2, sem: 2, h: 20, prof: p}, {id: 'K3', nom: 'Trois', an: 3, sem: 1, h: 30, prof: ''}];
        L.forEach(c => C[c.id] = c); const old = EDT[j]; EDT[j] = {y: {1: ['K1'], 2: ['K2'], 3: []}};
        const R = ensChargeCalc(L, [{directeur_id: p}, {directeur_id: p}], {K1: true, K2: false, K3: false});
        old ? EDT[j] = old : delete EDT[j]; ['K1', 'K2', 'K3'].forEach(k => delete C[k]);
        const x = R.P[0]; return {autres: R.conf.filter(c => c.j !== j).map(c => c.j + ' ' + c.i + ' ' + c.l.map(y => y.c.id + '@' + y.a).join('+')), s1: x.s1, s2: x.s2, tp: x.tp, syl: x.sansSyl.map(c => c.id), sans: R.sans.map(c => c.id), conf: R.conf.filter(c => c.j === j).length, msg: ensChargeMessage(x)}; }""")
    if (r["s1"], r["s2"], r["tp"], r["syl"], r["sans"], r["conf"]) != (30, 20, 2, ["K2"], ["K3"], 1) or "Deux" not in r["msg"]:
        pb.append(f"[{nom}] charge des professeurs : résultat faux {r}")

def essai_afaire(pg, nom):
    """v917 : « À faire » réunit devoirs non remis, TP (date limite), demande en attente, examens à 15 jours, livres."""
    r = pg.evaluate("""async () => { const D = window.__DB, j = n => iso(new Date(Date.now() + n * 864e5));
        (D.devoirs = D.devoirs || []).push({id: 9101, titre: 'Dissertation Trinité', date_limite: j(4) + 'T12:00:00', type: 'devoir'}, {id: 9102, titre: 'Fiche de lecture', date_limite: j(-2) + 'T12:00:00', type: 'devoir'}, {id: 9103, titre: 'Déjà remis', date_limite: j(6) + 'T12:00:00', type: 'devoir'});
        (D.remises = D.remises || []).push({id: 9201, devoir_id: 9103, etudiant_id: 790});
        (D.examens_calendrier = D.examens_calendrier || []).push({id: 9301, annee_academique: ANNEE, classe: 1, jour: j(7), intitule: 'Examen de latin'}, {id: 9302, annee_academique: ANNEE, classe: 1, jour: j(40), intitule: 'Examen lointain'});
        window.__RPC = {mes_prets: [{titre: 'Confessions', retour_prevu: j(-1), rendu_le: null}, {titre: 'Rendu', retour_prevu: j(-5), rendu_le: j(-4)}]};
        const p0 = state.profil; state.profil = {type: 'etudiant', id: 790, annee: 1, nom: 'AFAIRE', prenoms: 'Essai'};
        // les consignes de TP laissées par essai_consignes (limite fixe au 15/12/2026) ne doivent pas changer ce compte selon le jour de l’essai
        const cs = (D.reglages || []).filter(r => r.cle === 'tp_consignes_' + ANNEE); D.reglages = (D.reglages || []).filter(r => r.cle !== 'tp_consignes_' + ANNEE);
        const z = document.querySelector('#stuAFaire');
        try { await chargerMorceau('portail'); await renderStuAFaire(); return [...z.querySelectorAll('[data-afaire]')].map(b => b.textContent.replace(/\\s+/g, ' ').trim()); }
        finally { state.profil = p0; delete window.__RPC; D.reglages = D.reglages.concat(cs); } }""")
    t = " | ".join(r)
    for x in ["Dissertation Trinité", "Fiche de lecture", "Examen de latin", "Confessions"]:
        if x not in t:
            pb.append(f"[{nom}] à faire : « {x} » manque : {t[:300]}")
    for x in ["Déjà remis", "Examen lointain", "Rendu"]:
        if x in t:
            pb.append(f"[{nom}] à faire : « {x} » ne devrait pas y être")
    if r and "Fiche de lecture" not in r[0] and "Confessions" not in r[0]:
        pb.append(f"[{nom}] à faire : le plus urgent (en retard) n’est pas en tête : {r[0][:80]}")
    if "date dépassée" not in t or "en retard depuis" not in t:
        pb.append(f"[{nom}] à faire : le retard n’est pas signalé : {t[:300]}")
    tx = pg.evaluate("document.querySelector('#stuAFaire').textContent")
    if "2 en retard" not in tx:
        pb.append(f"[{nom}] à faire : le compte des retards est faux : {tx[:120]}")
    pg.evaluate("document.querySelector('#stuAFaire').innerHTML = ''")

def essai_cloche(pg, nom):
    """v918 : cloche « Nouveau pour moi » (récent seulement la première fois ; une ligne touchée passe dans « Déjà vu »)."""
    r = pg.evaluate("""async () => { const D = window.__DB, j = n => iso(new Date(Date.now() + n * 864e5));
        D.cloche_vus = []; CLOCHE.ouvert = false;
        D.notes_publication = [{annee_academique: ANNEE, semestre: 1, publier_le: j(0)}, {annee_academique: ANNEE, semestre: 2, publier_le: j(90)}];
        (D.devoirs = D.devoirs || []).push({id: 9401, titre: 'Exégèse de Jean 1', date_limite: j(-5) + 'T12:00:00'}, {id: 9402, titre: 'Vieux devoir', date_limite: j(-40) + 'T12:00:00'});
        (D.remises = D.remises || []).push({id: 9501, devoir_id: 9401, etudiant_id: 791, corrige_le: j(-1) + 'T09:00:00', note: 14, commentaire: 'Copie à reprendre au 2e point'}, {id: 9502, devoir_id: 9402, etudiant_id: 791, corrige_le: j(-20) + 'T09:00:00', note: 12});
        window.__RPC = {mes_entretiens: [{id: 77, jour: j(2), creneau: '10:00-10:30', cree_le: j(0)}]};
        const A0 = ANNONCES.slice(); ANNONCES.push({id: 9601, titre: 'Convocation au conseil de classe', texte: '', cible: 'etudiants', publie_le: j(0)});
        const p0 = state.profil; state.profil = {type: 'etudiant', id: 791, annee: 1, nom: 'CLOCHE', prenoms: 'Essai'};
        const z = document.querySelector('#stuCloche'), lire = () => [...z.querySelectorAll('[data-cloche-panneau] ul')].map(u => u.textContent.replace(/\\s+/g, ' ').trim());
        try { await chargerMorceau('portail'); await renderStuCloche();
          const b1 = z.querySelector('[data-cloche-ouvrir]').textContent.replace(/\\s+/g, ' ').trim();
          z.querySelector('[data-cloche-ouvrir]').click(); const l1 = lire(); const pr = z.querySelector('[data-cloche-panneau]').getBoundingClientRect(), ecran = pr.width ? [Math.round(pr.left), Math.round(pr.right), innerWidth] : null;
          const x = [...z.querySelectorAll('[data-cloche]')].find(b => b.textContent.includes('Exégèse')); x && x.click();
          await new Promise(r => setTimeout(r, 300)); const vus = D.cloche_vus.map(v => v.cle);
          const dlg = document.querySelector('dialog [data-correction]'); const cor = dlg ? dlg.textContent.replace(/\\s+/g, ' ') : ''; dlg && dlg.closest('dialog').close();
          const dz = z.querySelector('[data-dimanche="non"]'); dz && dz.click(); await new Promise(r => setTimeout(r, 300)); const dim = [!!dz, D.cloche_vus.some(v => v.cle === 'point-dimanche:non'), !!z.querySelector('[data-dimanche="oui"]')];
          await renderStuCloche(); const b2 = z.querySelector('[data-cloche-ouvrir]').textContent.replace(/\\s+/g, ' ').trim();
          return {b1, l1, vus, b2, cor, dim, ecran}; }
        finally { state.profil = p0; delete window.__RPC; ANNONCES.length = 0; ANNONCES.push(...A0); z.innerHTML = ''; CLOCHE.ouvert = false; } }""")
    neuf = (r["l1"] or [""])[0]
    for x in ["Notes du semestre 1", "Exégèse de Jean 1", "Rendez-vous avec le Père Préfet", "Convocation au conseil"]:
        if x not in neuf:
            pb.append(f"[{nom}] cloche : « {x} » manque parmi les nouveautés : {neuf[:300]}")
    for x in ["Vieux devoir", "semestre 2"]:
        if x in neuf:
            pb.append(f"[{nom}] cloche : « {x} » ne devrait pas être nouveau")
    if "4" not in r["b1"]:
        pb.append(f"[{nom}] cloche : le compte devrait être 4 : {r['b1']!r}")
    if not any(v.startswith("corrige:9502") for v in r["vus"]) or not any(v.startswith("corrige:9501") for v in r["vus"]):
        pb.append(f"[{nom}] cloche : ce qui est vu n’est pas gardé dans cloche_vus : {r['vus']}")
    if "14" not in r["cor"] or "Commentaire" not in r["cor"] or "Copie à reprendre" not in r["cor"]:
        pb.append(f"[{nom}] cloche : « Voir la correction » ne montre pas la note et le commentaire : {r['cor'][:200]!r}")
    if r.get("ecran") and (r["ecran"][0] < 0 or r["ecran"][1] > r["ecran"][2] + 1):
        pb.append(f"[{nom}] cloche (v1092) : le panneau sort de l’écran : gauche, droite, largeur = {r['ecran']}")
    if r["dim"] != [True, True, True]:
        pb.append(f"[{nom}] cloche : « Point du dimanche » ne se désactive pas : {r['dim']}")
    if "3" not in r["b2"] or "4" in r["b2"]:
        pb.append(f"[{nom}] cloche : après une ligne touchée, le compte devrait être 3 : {r['b2']!r}")

def essai_jailu(pg, nom):
    """v920 : « J’ai lu » sous la convocation (pas sous une annonce ordinaire) ; « Qui a lu ? » liste ceux qui n’ont pas lu."""
    r = pg.evaluate("""async () => { const D = window.__DB; D.annonces_lues = [];
        D.etudiants = [{id: 792, nom: 'LECTEUR', prenoms: 'Paul', annee: 1, actif: true, email: 'l@ex.mg'}, {id: 793, nom: 'RETARD', prenoms: 'Jean', annee: 1, actif: true, email: 'r@ex.mg'}, {id: 794, nom: 'AUTRE', prenoms: 'Luc', annee: 2, actif: true}];
        const A0 = ANNONCES.slice(); ANNONCES.length = 0;
        ANNONCES.push({id: 9701, titre: 'Convocation des 1re année', texte: '', cible: 'annee1', publie_le: new Date().toISOString()}, {id: 9702, titre: 'Fête du foyer', texte: '', cible: 'etudiants', publie_le: new Date().toISOString()});
        const p0 = state.profil; state.profil = {type: 'etudiant', id: 792, annee: 1, nom: 'LECTEUR', prenoms: 'Paul'};
        const z = document.querySelector('#stuAnnonces'), o = {};
        try { await chargerMorceau('portail'); renderAnnoncesBox(z, annoncesPour('etudiant')); await annoncesJaiLu(z);
          const arts = [...z.querySelectorAll('article')]; o.n = arts.length;
          o.boutons = arts.map(a => !!a.querySelector('[data-jailu] button'));
          const b = z.querySelector('[data-jailu] button'); b && b.click(); await new Promise(r => setTimeout(r, 300));
          o.lu = (z.querySelector('[data-jailu]') || {}).textContent || ''; o.lignes = D.annonces_lues.map(x => x.annonce_id + ':' + x.etudiant_id);
          state.profil = p0; const t = document.createElement('div'); t.innerHTML = '<span></span>'; document.body.appendChild(t);
          await anLecteurs(ANNONCES[0], t); await new Promise(r => setTimeout(r, 200)); o.qui = t.textContent.replace(/\\s+/g, ' '); t.remove(); return o; }
        finally { state.profil = p0; ANNONCES.length = 0; ANNONCES.push(...A0); z.innerHTML = ''; } }""")
    if r["boutons"] != [True, False]:
        pb.append(f"[{nom}] j’ai lu : le bouton doit être sous la convocation seulement : {r}")
    if "Lu le" not in r["lu"] or r["lignes"] != ["9701:792"]:
        pb.append(f"[{nom}] j’ai lu : la lecture n’est pas gardée : {r}")
    q = r["qui"]
    if "1 sur 2 ont lu" not in q or "RETARD" not in q or "LECTEUR" in q or "AUTRE" in q:
        pb.append(f"[{nom}] qui a lu : liste fausse : {q[:300]}")

def essai_pas_a_moi(pg, nom):
    """v922 : appareil prêté : session dans sessionStorage, pas de copie du profil, tout effacé à la déconnexion."""
    r = pg.evaluate("""() => { const o = {};
        o.case = !!document.querySelector('#loginTpl').content.querySelector('.lg-pret');
        sessionStorage.setItem('gstf-pas-a-moi', '1');
        GSTF_STOCK.setItem('gstf-essai-session', 'x'); o.session = [sessionStorage.getItem('gstf-essai-session'), localStorage.getItem('gstf-essai-session')];
        localStorage.removeItem('gstf-profil-hl'); hlProfilGarder('u-essai', {type: 'etudiant', nom: 'PRETE'}); o.profil = localStorage.getItem('gstf-profil-hl');
        localStorage.setItem('gstf-ma-carte', '{}'); localStorage.setItem('gstf-cloche-791', '[]'); localStorage.setItem('gstf-hl-u1-notes', '{}');
        const PERSO = ['gstf-aide-perso-admin,prof,tous', 'gstf-lecteur', 'gstf-former-p@gstf-faliarivo.ovh', 'gstf-docs-recents-p@gstf-faliarivo.ovh', 'gstf-c3-p@gstf-faliarivo.ovh-etudiants', 'gstf-articles-lus', 'gstf_tel', 'gstf-transcriptions'];
        PERSO.forEach(k => localStorage.setItem(k, '1')); localStorage.setItem('gstf-roster-attente', '[1]');
        oublierAppareil(); o.reste = ['gstf-ma-carte', 'gstf-cloche-791', 'gstf-hl-u1-notes', ...PERSO].filter(k => localStorage.getItem(k) != null); o.drapeau = sessionStorage.getItem('gstf-pas-a-moi');
        o.notes = localStorage.getItem('gstf-roster-attente'); localStorage.removeItem('gstf-roster-attente');
        /* v956 : sur son propre appareil, la déconnexion efface les fiches réservées de l’Aide mais garde les réglages du compte */
        localStorage.setItem('gstf-aide-perso-admin', '1'); localStorage.setItem('gstf-former-p@gstf-faliarivo.ovh', '1');
        oublierAppareil(); o.propre = [localStorage.getItem('gstf-aide-perso-admin'), localStorage.getItem('gstf-former-p@gstf-faliarivo.ovh')];
        localStorage.removeItem('gstf-former-p@gstf-faliarivo.ovh');
        GSTF_STOCK.removeItem('gstf-essai-session'); return o; }""")
    if r["notes"] != "[1]":
        pb.append(f"[{nom}] appareil prêté : des notes en attente d’envoi ont été effacées sans confirmation")
    if r["propre"] != [None, "1"]:
        pb.append(f"[{nom}] propre appareil : la déconnexion doit effacer les fiches réservées et garder les réglages : {r['propre']}")
    if not r["case"]:
        pb.append(f"[{nom}] appareil prêté : la case manque sur l’écran de connexion")
    if r["session"] != ["x", None]:
        pb.append(f"[{nom}] appareil prêté : la session n’est pas dans sessionStorage : {r['session']}")
    if r["profil"]:
        pb.append(f"[{nom}] appareil prêté : le profil a été copié sur l’appareil")
    if r["reste"] or r["drapeau"]:
        pb.append(f"[{nom}] appareil prêté : la déconnexion laisse {r['reste']} {r['drapeau']}")

def essai_premiers_pas(pg, nom):
    """v923 : « Premiers pas » d’un nouveau (1re année seulement)."""
    r = pg.evaluate("""async () => { const D = window.__DB; D.cloche_vus = []; CLOCHE.vus = new Set; CLOCHE.L = [];
        D.etudiants = [{id: 795, nom: 'NOUVEAU', prenoms: 'Marc', annee: 1, photo: 'p.webp', date_naissance: null, lieu_naissance: null}, {id: 796, nom: 'ANCIEN', annee: 2}];
        const p0 = state.profil, z = document.querySelector('#stuPremiers'), o = {}, txt = () => z.textContent.replace(/\\s+/g, ' ');
        try { await chargerMorceau('portail');
          state.profil = {type: 'etudiant', id: 796, annee: 2, nom: 'ANCIEN'}; await renderStuPremiersPas(); o.ancien = txt();
          state.profil = {type: 'etudiant', id: 795, annee: 1, nom: 'NOUVEAU'}; await renderStuPremiersPas(); o.t1 = txt();
          z.querySelector('[data-pas-deja="mdp"]').click(); await new Promise(r => setTimeout(r, 300)); o.t2 = txt(); o.vus = D.cloche_vus.map(v => v.cle);
          for (const k of ['notif']) { const b = z.querySelector('[data-pas-deja="' + k + '"]'); b && b.click(); await new Promise(r => setTimeout(r, 300)); }
          D.etudiants[0].date_naissance = '2000-01-01'; D.etudiants[0].lieu_naissance = 'Antsirabe'; D.cloche_vus.push({cle: 'pas:reglement'}); CLOCHE.vus.add('pas:reglement');
          await renderStuPremiersPas(); o.fin = txt(); return o; }
        finally { state.profil = p0; z.innerHTML = ''; } }""")
    if r["ancien"].strip():
        pb.append(f"[{nom}] premiers pas : affiché en 2e année")
    if "1 sur 5" not in r["t1"] or "Premiers pas" not in r["t1"]:
        pb.append(f"[{nom}] premiers pas : la photo devrait être la seule étape faite : {r['t1'][:200]}")
    if "2 sur 5" not in r["t2"] or "pas:mdp" not in r["vus"]:
        pb.append(f"[{nom}] premiers pas : « C’est déjà fait » n’est pas gardé : {r['t2'][:120]} {r['vus']}")
    if r["fin"].strip():
        pb.append(f"[{nom}] premiers pas : le cadre reste quand tout est fait : {r['fin'][:200]}")

def essai_decrochage(pg, nom):
    """v926 : « Ce que voit le Père Préfet » (étudiant) et la liste des signes (Préfet seul)."""
    r = pg.evaluate("""async () => { const o = {}, p0 = state.profil, z = document.querySelector('#stuSignaux'), y = document.querySelector('#entDecrochage');
        window.__RPC = {decrochage_mes_signaux: {absences: 4, devoirs: 0, seuils: {absences: 3, devoirs: 2, jours: 30}, transmis: true},
                        decrochage_liste: [{etudiant_id: 1, nom: 'RETARD', prenoms: 'Jean', annee: 2, absences: 4, devoirs: 0, signaux: ['4 absence(s) non excusée(s)']}], est_prefet: true};
        try { await chargerMorceau('portail');
          state.profil = {type: 'etudiant', id: 797, annee: 1, nom: 'SIGNAUX'}; await renderStuSignaux(); o.etu = z.textContent.replace(/\\s+/g, ' ');
          state.profil = {type: 'enseignant', role: 'prefet', id: 1, nom: 'PREFET'}; await renderDecrochage(); o.pre = y.textContent.replace(/\\s+/g, ' ');
          window.__RPC.est_prefet = false; state.profil = {type: 'enseignant', role: 'secretariat', id: 6, nom: 'SEC'}; await renderDecrochage(); o.sec = y.textContent.trim();
          return o; } finally { state.profil = p0; delete window.__RPC; z.innerHTML = ''; y.innerHTML = ''; } }""")
    if "un seuil est dépassé" not in r["etu"] or "4" not in r["etu"] or "seuil : 3" not in r["etu"]:
        pb.append(f"[{nom}] décrochage : l’étudiant ne voit pas ce qui est transmis : {r['etu'][:200]}")
    if "RETARD" not in r["pre"] or "4 absence" not in r["pre"]:
        pb.append(f"[{nom}] décrochage : la liste du Préfet est fausse : {r['pre'][:200]}")
    if r["sec"]:
        pb.append(f"[{nom}] décrochage : la liste est visible hors du Préfet : {r['sec'][:120]}")

DOCS = r"""() => { const T = window.__DOCS = {rangs: [], cpt: {}, id: 0};
  const q = () => { const o = {f: [], eq(k, v) { o.f.push([k, v]); return o; }, order() { return o; }, select() { return o; },
      then(r, j) { const d = T.rangs.filter((x) => o.f.every(([k, v]) => x[k] === v)).sort((a, b) => b.numero - a.numero); return Promise.resolve({data: d, error: null}).then(r, j); }}; return o; };
  const f0 = sb.from.bind(sb), r0 = sb.rpc.bind(sb);
  sb.rpc = (n, a) => n === 'economat_pensions' ? Promise.resolve({data: [{origine: 'Antsirabe', nb: 3, tarif: 400000, du: 1200000, paye: 300000}, {origine: 'Congrégation d’essai', nb: 1, du: 400000, paye: 0}], error: null})
    : n === 'economat_acces' ? Promise.resolve({data: 'ecriture', error: null}) : r0(n, a);
  sb.from = (t) => t !== 'economat_documents' ? f0(t) : {
    select: () => q(),
    insert: (r) => { const an = Number(r.date_doc.slice(0, 4)), k = r.genre + an; T.cpt[k] = (T.cpt[k] || 0) + 1; const n = T.cpt[k];
      const x = {...r, id: ++T.id, annee: an, numero: n, identifiant: (r.genre === 'facture' ? 'FAC' : 'BC') + '-' + an + '-' + String(n).padStart(4, '0'),
        total: r.lignes.reduce((a, l) => a + l.q * l.p, 0), etat: r.genre === 'facture' ? 'emise' : 'envoyee'}; T.rangs.push(x);
      return {select: () => ({single: () => Promise.resolve({data: x, error: null})})}; },
    update: (v) => ({eq: (k, id) => { const x = T.rangs.find((y) => y.id === id); const libres = ['etat', 'motif', 'paye_le'];
      if (Object.keys(v).some((c) => !libres.includes(c))) return Promise.resolve({error: {message: 'Un document émis ne se modifie plus'}});
      if (v.etat === 'annulee' && !(v.motif || '').trim()) return Promise.resolve({error: {message: 'motif'}});
      Object.assign(x, v); return Promise.resolve({data: null, error: null}); }}),
    delete: () => { T.efface = true; return {eq: () => Promise.resolve({error: {message: 'interdit'}})}; },
  };
  Object.assign(ECO, {acces: 'ecriture', charge: true, v70: true, cats: [], ops: [], clos: [], dem: [], onglet: 'emises', seuil: 500000});
}"""


def essai_factures(pg, nom, invites):
    pg.evaluate(DOCS)
    pg.evaluate("async () => { document.querySelector('#ecoApp').closest('section, div').hidden = false; dessinerEconomat(); }")
    try:
        pg.wait_for_function("!!document.querySelector('#ecoOnglets [data-ong=\"emises\"]')", timeout=4000)
    except Exception:
        pass
    if not pg.evaluate("!!document.querySelector('#ecoOnglets [data-ong=\"emises\"]')"):
        pb.append(f"[{nom}] factures : pas d’onglet « Factures émises » dans l’économat")
        return
    if not pg.evaluate("!!document.querySelector('[data-emi=\"nouveau\"]')"):
        pb.append(f"[{nom}] factures : pas de bouton « Nouvelle facture » pour l’économe")
        return
    # montants en lettres
    L = pg.evaluate("[80, 81, 100, 200, 1000, 2000, 71, 1200000, 300080, 21].map(enLettresFr)")
    if L != ["quatre-vingts", "quatre-vingt-un", "cent", "deux-cents", "mille", "deux-mille", "soixante-et-onze", "un-million-deux-cent-mille", "trois-cent-mille-quatre-vingts", "vingt-et-un"]:
        pb.append(f"[{nom}] factures : montants en lettres faux : {L}")
    pg.evaluate("document.querySelector('[data-emi=\"nouveau\"]').click()")
    pg.wait_for_timeout(400)
    # refus : lignes vides
    pg.evaluate("""() => { const f = (k, v) => { document.querySelector(`dialog [data-f="${k}"]`).value = v; }; f('destinataire', 'Antsirabe'); f('objet', 'Essai'); document.querySelector('dialog [data-emi-ok]').click(); }""")
    pg.wait_for_timeout(300)
    if pg.evaluate("window.__DOCS.rangs.length"):
        pb.append(f"[{nom}] factures : une facture sans ligne a été enregistrée")
    # pensions du diocèse
    pg.evaluate("""() => { document.querySelector('dialog [data-f="objet"]').value = ''; document.querySelector('dialog [data-f="destinataire"]').value = 'antsirabe'; document.querySelector('dialog [data-emi-pen]').click(); }""")
    pg.wait_for_timeout(300)
    tot = pg.evaluate("document.querySelector('dialog [data-emi-tot]').textContent")
    if "900 000" not in tot.replace("\u202f", " ").replace("\xa0", " ") or "neuf-cent-mille ariary" not in tot:
        pb.append(f"[{nom}] factures : total des pensions faux : {tot}")
    pg.evaluate("document.querySelector('dialog [data-emi-ok]').click()")
    pg.wait_for_timeout(700)
    r = pg.evaluate("window.__DOCS.rangs.map(x => [x.identifiant, x.destinataire, x.objet, x.lignes.length, x.total])")
    if len(r) != 1 or r[0][0] != "FAC-2026-0001" or r[0][1] != "Antsirabe" or "Pension" not in r[0][2] or r[0][3] != 2 or r[0][4] != 900000:
        pb.append(f"[{nom}] factures : facture enregistrée fausse : {r}")
    h = pg.evaluate("(window.__IMPR || []).slice(-1)[0] || ''")
    if "FACTURE N° FAC-2026-0001" not in h or "neuf-cent-mille ariary" not in h or "Antsirabe" not in h:
        pb.append(f"[{nom}] factures : impression de la facture fausse")
    # une deuxième, puis annulation de la première : le numéro n’est pas redonné
    pg.evaluate("document.querySelector('[data-emi=\"nouveau\"]').click()")
    pg.wait_for_timeout(300)
    pg.evaluate("""() => { const f = (k, v) => { document.querySelector(`dialog [data-f="${k}"]`).value = v; }; f('destinataire', 'Paroisse d’essai'); f('objet', 'Hébergement d’un groupe');
        const r = document.querySelector('dialog [data-emi-l]'); r.querySelector('[data-l="d"]').value = 'Nuitée'; r.querySelector('[data-l="q"]').value = '0'; r.querySelector('[data-l="p"]').value = '15000';
        document.querySelector('dialog [data-emi-ok]').click(); }""")
    pg.wait_for_timeout(300)
    if pg.evaluate("window.__DOCS.rangs.length") != 1:
        pb.append(f"[{nom}] factures : une facture à 0 Ar a été enregistrée")
    pg.evaluate("""() => { const r = document.querySelector('dialog [data-emi-l]'); r.querySelector('[data-l="q"]').value = '12'; document.querySelector('dialog [data-emi-ok]').click(); }""")
    pg.wait_for_timeout(700)
    invites.append("ANNULER")
    pg.evaluate("document.querySelector('tr[data-emi-id=\"1\"] [data-emi-etat=\"annulee\"]').click()")
    pg.wait_for_timeout(500)
    invites.append("2026-12-20")
    pg.evaluate("document.querySelector('tr[data-emi-id=\"2\"] [data-emi-etat=\"payee\"]').click()")
    pg.wait_for_timeout(500)
    r = pg.evaluate("window.__DOCS.rangs.map(x => [x.identifiant, x.etat, x.motif || '', x.paye_le || ''])")
    if r != [["FAC-2026-0001", "annulee", "Erreur de destinataire", ""], ["FAC-2026-0002", "payee", "", "2026-12-20"]]:
        pb.append(f"[{nom}] factures : annulation ou paiement faux : {r}")
    if pg.evaluate("!!document.querySelector('tr[data-emi-id=\"1\"] [data-emi-etat]')"):
        pb.append(f"[{nom}] factures : une facture annulée garde ses boutons")
    pg.evaluate("() => { window.__IMPR = []; document.querySelector('tr[data-emi-id=\"1\"] [data-emi-imp]').click(); document.querySelector('[data-emi=\"vierge\"]').click(); }")
    im = pg.evaluate("window.__IMPR")
    if len(im) != 2 or "ANNULÉE" not in im[0] or "Erreur de destinataire" not in im[0] or "FAC-" in im[1]:
        pb.append(f"[{nom}] factures : impression d’une facture annulée ou de la facture vierge fausse")
    # lecture seule
    pg.evaluate("ECO.acces = 'lecture'; emiDessiner()")
    if pg.evaluate("!!document.querySelector('[data-emi=\"nouveau\"], [data-emi-etat]')"):
        pb.append(f"[{nom}] factures : un accès en lecture voit les boutons d’écriture")


def essai_commandes(pg, nom, invites):
    pg.evaluate("ECO.acces = 'ecriture'; ECO.onglet = 'commandes'; dessinerEconomat()")
    pg.wait_for_timeout(700)
    if not pg.evaluate("!!document.querySelector('[data-emi=\"nouveau\"]')") or "Bons de commande" not in pg.evaluate("document.querySelector('#ecoOnglets').textContent"):
        pb.append(f"[{nom}] commandes : pas d’onglet « Bons de commande » ou pas de bouton « Nouveau bon de commande »")
        return
    for fournisseur, q, p in (("Librairie d’essai", "40", "15000"), ("Quincaillerie d’essai", "2", "50000")):
        pg.evaluate("document.querySelector('[data-emi=\"nouveau\"]').click()")
        pg.wait_for_timeout(300)
        if pg.evaluate("!!document.querySelector('dialog [data-emi-pen]')"):
            pb.append(f"[{nom}] commandes : le bouton des pensions apparaît sur un bon de commande")
        pg.evaluate("""([fo, q, p]) => { const f = (k, v) => { document.querySelector(`dialog [data-f="${k}"]`).value = v; }; f('destinataire', fo); f('objet', 'Fournitures');
            const r = document.querySelector('dialog [data-emi-l]'); r.querySelector('[data-l="d"]').value = 'Article'; r.querySelector('[data-l="q"]').value = q; r.querySelector('[data-l="p"]').value = p;
            document.querySelector('dialog [data-emi-ok]').click(); }""", [fournisseur, q, p])
        pg.wait_for_timeout(700)
    r = pg.evaluate("window.__DOCS.rangs.filter(x => x.genre === 'commande').map(x => [x.identifiant, x.total, x.etat])")
    if r != [["BC-2026-0001", 600000, "envoyee"], ["BC-2026-0002", 100000, "envoyee"]]:
        pb.append(f"[{nom}] commandes : bons enregistrés faux (numéros à part des factures) : {r}")
    im = pg.evaluate("window.__IMPR.slice(-2)")
    if len(im) != 2 or "BON DE COMMANDE N° BC-2026-0001" not in im[0] or "Accord du Père Recteur requis" not in im[0] or "Accord du Père Recteur requis" in im[1] or "Bon pour accord" not in im[0]:
        pb.append(f"[{nom}] commandes : impression du bon fausse (titre, accord au-dessus du seuil)")
    invites.append("2026-12-18")
    i = pg.evaluate("window.__DOCS.rangs.find(x => x.identifiant === 'BC-2026-0001').id")
    pg.evaluate(f"document.querySelector('tr[data-emi-id=\"{i}\"] [data-emi-etat=\"livree\"]').click()")
    pg.wait_for_timeout(500)
    if pg.evaluate(f"[window.__DOCS.rangs.find(x => x.id === {i})].map(x => x.etat + ' ' + x.paye_le)[0]") != "livree 2026-12-18":
        pb.append(f"[{nom}] commandes : « Livré » mal enregistré")
    pg.evaluate("() => { window.__IMPR = []; document.querySelector('[data-emi=\"vierge\"]').click(); }")
    if "BON DE COMMANDE" not in (pg.evaluate("window.__IMPR[0] || ''")):
        pb.append(f"[{nom}] commandes : bon de commande vierge absent")


PV = r"""() => { const s = (id, nom, prenoms, numero) => ({s: {id, nom, prenoms, numero}});
  window.__PVR = [
    {d: s(1, 'RAKOTO', 'Jean', 4), notes: [14, 12], total: 26, moy: 13, complet: true, rang: 1},
    {d: s(2, 'ANDRIA', 'Marc', 2), notes: [8, 10], total: 18, moy: 9, complet: true, rang: 3},
    {d: s(3, 'RABE', 'Paul', 9), notes: [13, null], total: 13, moy: 13, complet: false, rang: 1},
    {d: s(4, 'ZOKY', 'Luc', 7), notes: [16, 9], total: 25, moy: 12.5, complet: true, rang: 4}];
}"""


def essai_pv(pg, nom):
    if not pg.evaluate("afficherRecap.toString().includes('rcPv') && afficherRecap.toString().includes('pvDelibDlg')"):
        pb.append(f"[{nom}] PV : pas de bouton « Procès-verbal de délibération » dans le tableau récapitulatif")
    pg.evaluate(PV)
    lignes = []
    for proposer in (False, True):
        pg.evaluate("() => { window.__IMPR = []; window.avertirManquants = async () => true; pvDelibDlg(window.__PVR, ['Dogmatique', 'Liturgie'], '2', []); }")
        pg.wait_for_timeout(300)
        pg.evaluate("""(p) => { const q = (k) => document.querySelector(`dialog [data-pv="${k}"]`); q('president').value = 'le Père Recteur'; q('date').value = '2027-06-18';
            q('proposer').checked = p; q('imp').click(); }""", proposer)
        pg.wait_for_timeout(400)
        lignes.append(pg.evaluate("""(() => { const d = document.createElement('div'); d.innerHTML = (window.__IMPR || [])[0] || ''; return {t: d.textContent, l: [...d.querySelectorAll('tbody tr')].map(t => [...t.cells].map(c => c.textContent.trim()))}; })()"""))
        pg.evaluate("document.querySelector('dialog [data-pv=\"fermer\"]') && document.querySelector('dialog [data-pv=\"fermer\"]').click()")
    a, b = lignes
    if not a["l"] or "PROCÈS-VERBAL DE DÉLIBÉRATION" not in a["t"] or "2e année" not in a["t"] or "le Père Recteur" not in a["t"] or "18 juin 2027" not in a["t"]:
        pb.append(f"[{nom}] PV : en-tête faux : {a['t'][:200]}")
    else:
        noms = [l[2] for l in a["l"]]
        if noms != ["RABE Paul", "RAKOTO Jean", "ANDRIA Marc", "ZOKY Luc"]:
            pb.append(f"[{nom}] PV : ordre des étudiants faux : {noms}")
        if any(l[6] for l in a["l"]):
            pb.append(f"[{nom}] PV : une décision est écrite sans qu’on l’ait demandée")
        m = {l[2]: l for l in a["l"]}
        if m["ANDRIA Marc"][4] != "—" or m["RABE Paul"][4] != "provisoire" or m["ZOKY Luc"][5] != "2" or m["ANDRIA Marc"][5] != "1":
            pb.append(f"[{nom}] PV : mention ou notes sous le seuil fausses : {a['l']}")
        if "Effectif : 4" not in a["t"] or "moyenne d’au moins 10,00 : 3" not in a["t"] or "en dessous : 1" not in a["t"]:
            pb.append(f"[{nom}] PV : statistiques de la classe fausses")
        d = {l[2]: l[6] for l in b["l"]}
        if d != {"RABE Paul": "À revoir (notes manquantes)", "RAKOTO Jean": "Admis(e)", "ANDRIA Marc": "À examiner", "ZOKY Luc": "À examiner"}:
            pb.append(f"[{nom}] PV : décisions proposées fausses : {d}")


def essai_sortie(pg, nom):
    src = pg.evaluate("renderEduPanel.toString()")
    i, j = src.find("eduSortieRendre()"), src.find('e.economat==="econome"')
    if i < 0 or j < 0 or i < j:
        pb.append(f"[{nom}] sortie : le cadre n’est pas affiché dans le Portail Éducateurs, ou il l’est pour l’économe")
    pg.evaluate("() => { window.__DB.etudiants = [{id: 801, nom: 'RAKOTO', prenoms: 'Jean', annee: 2, actif: true, numero: 4, origine: 'Diocèse d’essai'}, {id: 802, nom: 'ANDRIA', prenoms: 'Marc', annee: 1, actif: true, numero: 2, origine: 'Congrégation d’essai'}]; state.profil = {type: 'enseignant', role: 'educateur', id: 9, nom: 'EDUC', prenoms: 'Essai'}; const z = document.querySelector('#eduSortie'); z.removeAttribute('data-ok'); eduSortieRendre(); }")
    if not pg.evaluate("!!document.querySelector('#eduSortie [data-sortie=\"nouvelle\"]')"):
        pb.append(f"[{nom}] sortie : pas de bouton « Imprimer une permission de sortie »")
        return
    pg.evaluate("() => { window.__IMPR = []; sortieDlg(); }")
    pg.wait_for_timeout(500)
    pg.evaluate("""() => { const q = (k) => document.querySelector(`dialog [data-s="${k}"]`); q('cherche').value = 'rak'; q('cherche').dispatchEvent(new Event('input')); }""")
    vis = pg.evaluate("[...document.querySelectorAll('dialog [data-s=\"etu\"] option')].filter(o => !o.hidden).map(o => o.textContent)")
    if len(vis) != 1 or not vis[0].startswith("RAKOTO Jean"):
        pb.append(f"[{nom}] sortie : recherche du séminariste fausse : {vis}")
    pg.evaluate("""() => { const q = (k) => document.querySelector(`dialog [data-s="${k}"]`); q('etu').value = '801'; q('imp').click(); }""")
    pg.wait_for_timeout(200)
    if pg.evaluate("window.__IMPR.length"):
        pb.append(f"[{nom}] sortie : une permission sans destination a été imprimée")
    pg.evaluate("""() => { const q = (k) => document.querySelector(`dialog [data-s="${k}"]`); q('destination').value = 'Antsirabe'; q('depart').value = '2026-12-20'; q('retour').value = '2026-12-19'; q('imp').click(); }""")
    pg.wait_for_timeout(200)
    if pg.evaluate("window.__IMPR.length"):
        pb.append(f"[{nom}] sortie : un retour avant la sortie a été accepté")
    pg.evaluate("""() => { const q = (k) => document.querySelector(`dialog [data-s="${k}"]`); q('retour').value = '2026-12-27'; q('motif').value = 'Visite à la famille'; q('precision').value = 'Noël'; q('imp').click(); }""")
    pg.wait_for_timeout(300)
    h = pg.evaluate("window.__IMPR[0] || ''")
    for x in ("Souche · reste au Séminaire", "Permission · gardée par le séminariste", "RAKOTO Jean", "2e année", "Antsirabe", "Visite à la famille : Noël", "Retour effectif le", "Essai EDUC", "27 décembre 2026 à 18 h 00"):
        if x not in h:
            pb.append(f"[{nom}] sortie : « {x} » absent de la permission imprimée")
    if h.count("PERMISSION DE SORTIE") != 2:
        pb.append(f"[{nom}] sortie : la feuille n’a pas ses deux parties")
    pg.evaluate("document.querySelector('dialog [data-s=\"fermer\"]').click()")
    pg.evaluate("() => { window.__IMPR = []; document.querySelector('#eduSortie [data-sortie=\"vierge\"]').dataset.docok = '1'; document.querySelector('#eduSortie [data-sortie=\"vierge\"]').click(); }")
    pg.wait_for_timeout(300)
    h = pg.evaluate("window.__IMPR[0] || ''")
    if h.count("PERMISSION DE SORTIE") != 2 or "RAKOTO" in h:
        pb.append(f"[{nom}] sortie : permission vierge fausse")


def essai(largeur, nom):
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_context(viewport={"width": largeur, "height": 900}, service_workers="block").new_page()
        err = []
        pg.on("pageerror", lambda e: err.append(str(e)))
        invites = []
        pg.on("dialog", lambda d: d.accept() if "n’auront plus" in d.message else (d.accept("Erreur de destinataire") if d.type == "prompt" and invites and invites[-1] == "ANNULER" else d.accept(invites[-1]) if d.type == "prompt" and invites else d.dismiss()))
        pg.add_init_script(FAUSSE)
        pg.route("**/*", lambda r: r.continue_() if r.request.url.startswith(f"http://127.0.0.1:{PORT}") else r.fulfill(status=204, body=""))
        pg.goto(f"http://127.0.0.1:{PORT}/index.html", wait_until="domcontentloaded")
        pg.wait_for_timeout(1800)
        pg.evaluate("async (p) => { state.profil = eval('(' + p + ')'); await chargerMorceau('membre'); }", PREFET)
        pg.evaluate(DONNEES)
        essai_tp(pg, nom)
        essai_suivi(pg, nom)
        essai_consignes(pg, nom)
        essai_recu(pg, nom)
        essai_afaire(pg, nom)
        essai_cloche(pg, nom)
        essai_jailu(pg, nom)
        essai_pas_a_moi(pg, nom)
        essai_premiers_pas(pg, nom)
        essai_decrochage(pg, nom)
        essai_directeur(pg, nom)
        pg.evaluate("async (p) => { state.profil = eval('(' + p + ')'); }", PREFET)
        essai_repart(pg, nom)
        essai_demandes(pg, nom)
        pg.evaluate("async (p) => { state.profil = eval('(' + p + ')'); }", PREFET)
        essai_feuille(pg, nom)
        essai_toutes_feuilles(pg, nom)
        essai_repart_tous(pg, nom)
        essai_repart_limite(pg, nom)
        essai_remarques(pg, nom)
        essai_repart_prop(pg, nom)
        essai_exn_prop(pg, nom)
        essai_exn_admission(pg, nom)
        essai_ens_charge(pg, nom)
        essai_liste_ens(pg, nom)
        pg.evaluate("async (p) => { state.profil = eval('(' + p + ')'); }", PREFET)
        pg.evaluate("async (p) => { state.profil = eval('(' + p + ')'); }", PREFET)
        essai_factures(pg, nom, invites)
        essai_commandes(pg, nom, invites)
        essai_pv(pg, nom)
        essai_sortie(pg, nom)
        # en dernier : une autre page au premier plan fait masquer l’écran de l’administration (la page principale se vide)
        essai_aide_doc(pg, nom)
        for x in err:
            pb.append(f"[{nom}] erreur JavaScript : {x[:160]}")
        b.close()


try:
    essai(380, "telephone")
    essai(1280, "ordinateur")
finally:
    srv.shutdown()
lignes = ["## Fiches ajoutées le 9 décembre", ""]
lignes.append("- ✅ fiche de notes d’un directeur (ses étudiants cochés, enregistrés sur le relevé, notes ou à remplir) ; suivi des TP (états, chiffres, filtres, sans directeur, charge des directeurs) ; consignes (fiche, étudiant, retard) ; accusé de réception du TP (« ✅ Bien reçu », revoir le fichier, pas encore déposé) ; saisie groupée des notes (seuls ses étudiants, 0 à 20, validé ou à refaire) ; le directeur note dans son portail ; répartition par cours (directeur, catégorie, 12 au plus, un TP par professeur) ; demandes des étudiants validées par le Préfet seul ; lecture d’une feuille (photo, PDF, Word, Excel) ; factures émises (numéros jamais redonnés, pensions, montant en lettres, payée, annulée avec motif, vierge, lecture seule) ; bons de commande (numéros à part, livré, accord du Recteur au-dessus du seuil, vierge) ; procès-verbal de délibération (rang, mentions, statistiques, décision vide ou proposée) ; permission de sortie (souche et permission, contrôles, vierge) (téléphone et ordinateur)." if not pb else f"- ❌ {len(pb)} problème(s) :")
lignes += [f"  - {x}" for x in pb]
texte = "\n".join(lignes)
print(texte)
if os.environ.get("GITHUB_STEP_SUMMARY"):
    open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8").write(texte + "\n")
sys.exit(1 if pb else 0)
