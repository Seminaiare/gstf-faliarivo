#!/usr/bin/env python3
"""GSTF · Garde-fou : onglet « 🎓 Préfet des études » du Portail Professeur (11 décembre 2026, v967).

Le site est servi en local avec la FAUSSE base (noms inventés) ; rien n'est lu ni écrit dans la vraie base.

  A. Qui le voit : un professeur pour qui est_prefet() ne répond pas oui n'a ni le bouton ni le contenu
     (même s'il était resté sur cet onglet) ; le Préfet a le bouton et le contenu.
  B. Tableau de bord : sur une classe inventée, chaque chiffre est juste (déposés aujourd'hui, en retard, sans
     directeur, demandes, à noter, à refaire) ; un chiffre touché montre les bons étudiants dans le tableau.
  C. Le tableau des travaux pratiques de l'onglet donne les mêmes cases que la fenêtre « 📊 Suivi des travaux
     pratiques » de l'Administration (un seul code pour les deux).
  D. Chaque bouton d'outil ouvre sa fenêtre (demandes, répartition, lire une feuille, fiche de notes, consignes,
     directeurs du symposium).
     Même fichier déposé à plusieurs places (empreintes, sinon taille) : le dépôt le plus récent fait foi. Un compte désactivé
     n’entre dans aucun chiffre.
  E. Symposium : sujet, directeur, dépôt, note ; étudiants sans sujet listés à part.
  G. Plagiat des TP : les TP déposés du plus récent au plus ancien, l’engagement signé ou son absence ; les rapports
     classés (à examiner, avertissement ou plus, rien à signaler) ; « 🔍 Analyser » ouvre le rapport du bon TP, dont le
     résultat est gardé (plagiat_tp_resultat) ; « Tout analyser » verse les empreintes prises au dépôt.
  H. (v973) Côte à côte : un passage commun entre deux TP est montré dans les deux textes, avec la date de chaque dépôt ;
     le même identifiant interne de PDF (XMP DocumentID) est signalé.
  I. (v977) Mesure 5 ou 7 mots : une paraphrase (un mot changé sur six) passe le seuil avec 5 mots, pas avec 7 ; rien n’est écrit.
  J. (v991) Plagiat réservé au Père Préfet : le secrétariat voit « Réservé au Père Préfet » dans l’Administration, sans outils.
  F. Affichage sur téléphone (390 px) et ordinateur (1280 px) : la page ne déborde pas en largeur.
Usage : python3 outils/essai_prefet.py [dossier du dépôt]"""
import datetime, functools, http.server, os, sys, threading
from playwright.sync_api import sync_playwright

RACINE = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
FAUSSE = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "fausse_base_essai.js"), encoding="utf-8").read()
pb, vus = [], []


class Silence(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Silence, directory=RACINE))
PORT = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
PREFET = "{type:'enseignant',role:'prefet',id:'pf',email:'prefet@exemple.invalid',nom:'ESSAI',prenoms:'Préfet'}"
PROF = "{type:'enseignant',role:'enseignant',id:'pr',email:'prof@exemple.invalid',nom:'ESSAI',prenoms:'Professeur'}"

# Classe inventée, règles des TP par défaut (le compte rendu dans chaque classe cette année) : 1re année : symposium, compte rendu,
# TP 1, TP 2 ; 2e année : symposium, compte rendu, TP 3, TP 4. Date limite du TP 1 : 10 décembre.
DONNEES = r"""() => {
  const d = Object.keys(PROFS).find((k) => k !== 'nc' && PROFS[k] && PROFS[k].n), A = ANNEE;
  window.__DB.etudiants = [
    {id: 701, nom: 'RAKOTOESSAI', prenoms: 'Jean', annee: 1, actif: true, numero: 1},
    {id: 702, nom: 'ANDRIAESSAI', prenoms: 'Marc', annee: 1, actif: true, numero: 2},
    {id: 703, nom: 'RABEESSAI', prenoms: 'Luc', annee: 1, actif: true, numero: 3},
    {id: 704, nom: 'SOAESSAI', prenoms: 'Paul', annee: 1, actif: true, numero: 4, telephone: '034 11 222 33'},
    {id: 801, nom: 'HERYESSAI', prenoms: 'Pierre', annee: 2, actif: true, numero: 1}];
  window.__DB.travaux_tp = [
    {id: 1, etudiant_id: 701, case_tp: 'symposium', annee: 1, annee_academique: A, directeur_id: d, sujet: 'La grâce chez saint Augustin', fichier: 'tp/701/1.pdf', remis_le: TODAY, etat: 'rendu'},
    {id: 2, etudiant_id: 702, case_tp: 'symposium', annee: 1, annee_academique: A, demande_directeur: 'P. Essai'},
    {id: 3, etudiant_id: 702, case_tp: 'matiere', numero: 1, annee: 1, annee_academique: A, directeur_id: d, fichier: 'tp/702/3.pdf', remis_le: '2026-12-01', note: 9, etat: 'a_refaire'},
    {id: 4, etudiant_id: 703, case_tp: 'matiere', numero: 1, annee: 1, annee_academique: A, directeur_id: d, fichier: 'tp/703/4.pdf', remis_le: '2026-12-20', etat: 'rendu'},
    {id: 5, etudiant_id: 801, case_tp: 'symposium', annee: 2, annee_academique: A, directeur_id: d, sujet: 'Marie, mère de l’Église', fichier: 'tp/801/5.pdf', remis_le: '2026-11-30', note: 15, etat: 'valide'},
    {id: 6, etudiant_id: 704, case_tp: 'symposium', annee: 1, annee_academique: A, sujet: 'La foi et la raison', fichier: 'tp/704/1796464800000.pdf', remis_le: '2026-12-05', etat: 'rendu'},
    {id: 7, etudiant_id: 704, case_tp: 'cr', annee: 1, annee_academique: A, sujet: 'La foi et la raison', fichier: 'tp/704/1796479200000.pdf', remis_le: '2026-12-05', etat: 'rendu'},
    {id: 8, etudiant_id: 703, case_tp: 'symposium', annee: 1, annee_academique: A, fichier: 'tp/703/8.pdf', remis_le: '2026-12-09', etat: 'rendu'},
    {id: 9, etudiant_id: 705, case_tp: 'cr', annee: 1, annee_academique: A, sujet: 'Compte d’essai', fichier: 'tp/705/9.pdf', remis_le: TODAY, etat: 'rendu'}];
  // un compte d’essai désactivé (actif = false) : il n’entre dans aucun chiffre
  window.__DB.etudiants.push({id: 705, nom: 'COMPTEESSAI', prenoms: 'Inactif', annee: 1, actif: false, numero: null});
  // même fichier : 704 par les empreintes prises au dépôt (6 et 7), 703 par la taille dans le stockage (4 et 8)
  const st = sb.storage.from; sb.storage.from = (b) => { const x = st(b); x.list = async (dossier) => ({data: dossier === 'tp/703' ? [{name: '4.pdf', metadata: {size: 52341}}, {name: '8.pdf', metadata: {size: 52341}}] : dossier === 'tp/705' ? [{name: '9.pdf', metadata: {size: 52341}}] : [], error: null}); return x; };
  window.__DB.reglages = (window.__DB.reglages || []).filter((r) => !/^tp_/.test(r.cle || ''));
  window.__DB.reglages.push({cle: 'tp_consignes_' + A, valeur: {'1:m1': {limite: '2026-12-10', pages: '12 à 15'}}});
  window.__DB.plagiat_tp_attente = [{tp_id: 1, hashes: [1, 2, 3, 4, 5, 6], hashes2: [], nb: 900, engagement: 'Je certifie…', traite_le: null},
    {tp_id: 6, hashes: [7, 8, 9, 10, 11, 12], hashes2: [], nb: 800, traite_le: null}, {tp_id: 7, hashes: [7, 8, 9, 10, 11, 12], hashes2: [], nb: 800, traite_le: null}];
  window.__DB.plagiat_tp_resultats = [{tp_id: 3, pct: 32, pct2: 10}, {tp_id: 4, pct: 4, pct2: 2}];
  window.__DB.plagiat_decisions = [{id: 9, tp_id: 5, etudiant_id: 801, decision: 'avertissement', decide_le: '2026-12-02T10:00:00'}];
  TPD.reg = null; try { TPC = null; } catch (e) {}
  return TODAY;
}"""

# des étudiants (v971) ; « sansdirc » : sans directeur pour un travail en cours (ici le TP 1, date limite passée)
ATTENDU = {1: {"aujourdhui": 1, "retard": 1, "sansdirc": 2, "demande": 1, "depose": 3, "refaire": 1, "plagiat": 1, "nonanalyse": 3, "doublon": 2},
           2: {"aujourdhui": 0, "retard": 0, "sansdirc": 0, "demande": 0, "depose": 0, "refaire": 0, "plagiat": 0, "nonanalyse": 0, "doublon": 0},
           3: {"aujourdhui": 0, "retard": 0, "sansdirc": 0, "demande": 0, "depose": 0, "refaire": 0, "plagiat": 0, "nonanalyse": 0, "doublon": 0}}
LIGNES = {(1, "retard"): [703], (1, "aujourdhui"): [701], (1, "demande"): [702], (1, "depose"): [701, 703, 704], (1, "refaire"): [702],
          (1, "sansdirc"): [701, 704]}
DEPOTS = {1: None, 3: "2026-12-01", 4: "2026-12-20", 5: "2026-11-30", 6: 1796464800000, 7: 1796479200000, 8: "2026-12-09"}  # instant (nom du fichier) ou jour  # date de dépôt (None : aujourd’hui)


def attendre(pg, f, arg=None, timeout=8000):
    """Attend qu’une fonction de la page rende vrai (l’attente de Playwright par texte est refusée par la règle CSP du site)."""
    for _ in range(timeout // 100):
        if pg.evaluate(f, arg):
            return True
        pg.wait_for_timeout(100)
    raise TimeoutError("attente trop longue : " + f[:80])


OUV = {}


def ouvrir(pg, profil, rpc):
    pg.evaluate("async (x) => { window.__RPC = x.rpc; state.profil = eval('(' + x.p + ')'); await chargerEspace(); }", {"p": profil, "rpc": rpc})
    OUV["today"] = pg.evaluate(DONNEES)
    # v997 : les rubriques longues sont repliées par défaut ; les essais qui cliquent dedans les ouvrent d’abord (essai_replier vérifie le repli)
    pg.evaluate("() => { try { sessionStorage.setItem('gstf-pf-ouvertes', JSON.stringify(['pfTp','pfSympo','pfPlag','pfBilan'])) } catch (e) {} }")
    pg.evaluate("async () => { try { renderSessionChip() } catch (e) {} showTab('professeur'); await renderProfPrefet(); }")
    pg.wait_for_timeout(500)


def essai_qui(pg):
    # un professeur ordinaire, resté sur l'onglet « prefet » (session précédente) : rien ne s'affiche, il revient aux notes
    pg.evaluate("() => { try { sessionStorage.setItem('gstf-prof-og', 'prefet') } catch (e) {} PROF_OG = 'prefet'; }")
    for nom, rpc in (("est_prefet() = non", {"est_prefet": False}), ("est_prefet() sans réponse", {"est_prefet": None})):
        ouvrir(pg, PROF, rpc)
        r = pg.evaluate("() => ({btn: document.querySelector('#ogPrefet').hidden, html: document.querySelector('#profPrefet').innerHTML.trim().length, og: PROF_OG})")
        if not r["btn"] or r["html"] or r["og"] == "prefet":
            pb.append(f"A. professeur ({nom}) : bouton caché {r['btn']}, contenu {r['html']} caractères, onglet {r['og']}")
        vus.append(f"professeur ({nom}) : bouton caché, rien d’affiché, onglet {r['og']}")
    ouvrir(pg, PREFET, {})
    if pg.evaluate("document.querySelector('#ogPrefet').hidden"):
        pb.append("A. Préfet : le bouton « 🎓 Préfet des études » reste caché")
        return False
    pg.evaluate("document.querySelector('#ogPrefet').click()")  # la visite guidée peut couvrir l’écran : clic direct
    try:
        pg.wait_for_selector("#profPrefet #pfChiffres table", state="attached", timeout=8000)
    except Exception:
        pass
    if not pg.evaluate("!!document.querySelector('#profPrefet #pfChiffres table')"):
        pb.append("A. Préfet : l’onglet s’ouvre sans tableau de bord")
        return False
    if not pg.evaluate("getComputedStyle(document.querySelector('#profPrefet')).display !== 'none' && getComputedStyle(document.querySelector('#profPlagiat')).display === 'none'"):
        pb.append("A. Préfet : l’onglet n’est pas seul à l’écran (zones des autres rubriques visibles)")
    vus.append("Préfet : bouton visible, onglet ouvert")
    return True


def essai_chiffres(pg):
    r = pg.evaluate("""() => { const o = {}; document.querySelectorAll('#pfChiffres [data-pf-ligne]').forEach((tr) => {
        tr.querySelectorAll('td').forEach((td, i) => { if (i >= 1 && i <= 3) { (o[i] = o[i] || {})[tr.dataset.pfLigne] = Number(((td.querySelector('button') || td).innerText.trim().split(/\\s/)[0])); } }); }); return o; }""")
    for an, att in ATTENDU.items():
        lu = r.get(str(an)) or {}
        for k, v in att.items():
            if lu.get(k) != v:
                pb.append(f"B. {an}re/e année, « {k} » : {lu.get(k)} au lieu de {v}")
    vus.append("chiffres 1re année : " + ", ".join(f"{k} {v}" for k, v in (r.get("1") or {}).items()))
    for (an, k), ids in LIGNES.items():
        if k == "plagiat":
            continue
        ok = pg.evaluate("""(x) => { const b = document.querySelector(`#pfChiffres [data-pf-an="${x.an}"][data-pf-et="${x.k}"]`); if (!b) return null; b.click();
            return [...document.querySelectorAll('#pfSuivi [data-tps-e]')].map((t) => Number(t.dataset.tpsE)).sort(); }""", {"an": an, "k": k})
        if ok != sorted(ids):
            pb.append(f"B. chiffre « {k} » ({an}) touché : étudiants {ok} au lieu de {sorted(ids)}")
    vus.append(f"{len(LIGNES)} chiffres touchés : bons étudiants dans le tableau")
    r = pg.evaluate("() => ({pale: document.querySelectorAll('#pfSuivi [data-tps-pale]').length, vives: document.querySelectorAll('#pfSuivi td[data-tps-c]:not([data-tps-pale])').length, avenir: (document.querySelector('[data-pf-avenir]') || {}).innerText || '', titre: document.querySelector('#profH1').innerText})")
    if not r["pale"] or r["vives"] != 2:
        pb.append(f"B. après « sans directeur » : {r['vives']} case(s) en couleur au lieu de 2 ({r['pale']} pâlies)")
    if ": 10 case(s)" not in r["avenir"]:
        pb.append(f"B. travaux pas encore commencés : « {r['avenir'][:120]} » (attendu 10 cases)")
    if r["titre"] != "Préfet des études":
        pb.append(f"B. titre de la page : « {r['titre']} »")


def essai_meme_tableau(pg):
    pg.evaluate("() => { const s = (k, v) => { const x = document.querySelector(`#pfSuivi [data-tps=${k}]`); x.value = v; x.dispatchEvent(new Event('change')); }; s('etat', ''); s('an', '1'); }")
    onglet = pg.evaluate("document.querySelector('#pfSuivi [data-tps=grille]').innerText")
    pg.evaluate("tpSuiviDlg()")
    attendre(pg, "() => [...document.querySelectorAll('dialog[open]')].some((d) => d.querySelector('[data-tps=grille] table'))")
    fen = pg.evaluate("(() => { const d = [...document.querySelectorAll('dialog[open]')].pop(); return d && d.querySelector('[data-tps=grille]') ? d.querySelector('[data-tps=grille]').innerText : null; })()")
    pg.evaluate("() => document.querySelectorAll('dialog[open]').forEach((d) => d.close())")
    pg.wait_for_timeout(500)
    if not fen:
        pb.append("C. la fenêtre « Suivi des travaux pratiques » ne s’ouvre plus")
    elif fen != onglet:
        pb.append("C. l’onglet et la fenêtre de l’Administration ne montrent pas les mêmes cases")
    else:
        vus.append(f"onglet et fenêtre de l’Administration : mêmes cases ({onglet.count(chr(10)) + 1} lignes)")


def essai_outils(pg):
    for k in ("demandes", "repart", "lire", "fiche", "consignes", "sympo"):
        avant = pg.evaluate("document.querySelectorAll('dialog[open]').length")
        pg.evaluate("(k) => document.querySelector(`#profPrefet [data-pf-outil=\"${k}\"]`).click()", k)
        attendre(pg, "(n) => document.querySelectorAll('dialog[open]').length > n", avant)
        pg.wait_for_timeout(300)
        t = pg.evaluate("(() => { const d = [...document.querySelectorAll('dialog[open]')].pop(); return d ? (d.querySelector('h2') || d).innerText.slice(0, 60) : null; })()")
        n = pg.evaluate("document.querySelectorAll('dialog[open]').length")
        if not t or n <= avant:
            pb.append(f"D. bouton « {k} » : aucune fenêtre ouverte")
        else:
            vus.append(f"bouton « {k} » → {t}")
        if k == "lire":
            try:
                pg.wait_for_selector("dialog[open] label[data-pf-ici]", state="attached", timeout=5000)
            except Exception:
                pass
        if k == "lire" and not pg.evaluate("!!document.querySelector('dialog[open] label[data-pf-ici] input[data-tpr=\"lire\"]')"):
            pb.append("D. « Lire une feuille » : le champ du fichier n’est pas prêt")
        pg.evaluate("() => document.querySelectorAll('dialog[open]').forEach((d) => d.close())")
        pg.wait_for_timeout(900)
    if not pg.evaluate("!!document.querySelector('#profPrefet #pfChiffres table')"):
        pb.append("D. après la fermeture des fenêtres, l’onglet n’est plus affiché")


def essai_symposium(pg):
    r = pg.evaluate("""() => { const t = (s) => (document.querySelector('#pfSympoCorps ' + s) || {}).textContent || '';
        return {l1: t('[data-pf-sympo="1"] p'), sans1: t('[data-pf-sans="1"]'), sujet: t('[data-pf-sympo-e="701"]'), sans_sujet: t('[data-pf-sympo-e="703"]'),
          lignes1: [...document.querySelectorAll('#pfSympoCorps [data-pf-sympo="1"] [data-pf-sympo-e]')].map((x) => Number(x.dataset.pfSympoE)),
          l2: t('[data-pf-sympo-e="801"]'), sans2: !!document.querySelector('#pfSympoCorps [data-pf-sans="2"]')}; }""")
    if "2 sujet(s) sur 4" not in r["l1"] or "1 déposé(s) sans sujet" not in r["l1"]:
        pb.append(f"E. symposium 1re année : « {r['l1']} »")
    if sorted(r["lignes1"]) != [701, 703, 704]:
        pb.append(f"E. tableau du symposium : étudiants {r['lignes1']} au lieu de [701, 703, 704] (sujet, dépôt ou note seulement)")
    if not all(n in r["sans1"] for n in ("ANDRIAESSAI", "RABEESSAI")) or "RAKOTOESSAI" in r["sans1"] or "SOAESSAI" in r["sans1"]:
        pb.append(f"E. liste des sans sujet fausse : « {r['sans1']} »")
    if "La grâce chez saint Augustin" not in r["sujet"] or "Ouvrir" not in r["sujet"]:
        pb.append(f"E. ligne de l’étudiant 701 : « {r['sujet']} »")
    if "déposé sans sujet" not in r["sans_sujet"]:
        pb.append(f"E. dépôt sans sujet non signalé : « {r['sans_sujet']} »")
    if "15" not in r["l2"] or r["sans2"]:
        pb.append(f"E. 2e année : « {r['l2']} », liste des sans sujet {r['sans2']}")
    vus.append(f"symposium : {r['l1'].strip()}")


def essai_plagiat(pg, today):
    r = pg.evaluate("""() => ({ordre: [...document.querySelectorAll('#pfPlagCorps [data-pf-depot]')].map((x) => Number(x.dataset.pfDepot)),
        groupes: Object.fromEntries([...document.querySelectorAll('#pfPlagCorps [data-pf-groupe]')].map((g) => [g.dataset.pfGroupe, [...g.querySelectorAll('[data-pf-rapport]')].map((x) => Number(x.dataset.pfRapport))])),
        eng1: (document.querySelector('#pfPlagCorps [data-pf-depot="1"]') || {}).textContent || '', eng4: (document.querySelector('#pfPlagCorps [data-pf-depot="4"]') || {}).textContent || '',
        eng8: (document.querySelector('#pfPlagCorps [data-pf-depot="8"]') || {}).textContent || '',
        doub: Object.fromEntries([...document.querySelectorAll('#pfPlagCorps [data-pf-doublon]')].map((x) => [x.closest('[data-pf-depot]').dataset.pfDepot, x.dataset.pfDoublon]))})""")
    jour = lambda d: d if isinstance(d, int) else int(datetime.datetime.fromisoformat((d or today) + "T12:00:00+00:00").timestamp() * 1000)
    att = [k for k, _ in sorted(DEPOTS.items(), key=lambda x: (jour(x[1]), x[0]), reverse=True)]
    if r["ordre"] != att:
        pb.append(f"G. TP déposés dans l’ordre {r['ordre']} au lieu de {att}")
    if r["groupes"] != {"examiner": [3], "avert": [5], "non": [1, 8, 7, 6], "rien": [4]}:
        pb.append(f"G. rapports mal classés : {r['groupes']}")
    if "avant le contrôle" not in r["eng8"] or "sans empreinte" in r["eng8"]:
        pb.append(f"G. TP déposé avant le contrôle (9 décembre) : « {r['eng8'][:100]} »")
    if r["doub"] != {"4": "foi", "8": "remplace", "6": "remplace", "7": "foi"}:
        pb.append(f"G. même fichier à plusieurs places : {r['doub']} (attendu : 4 et 7 font foi, 8 et 6 remplacés)")
    if "accepté" not in r["eng1"] or "sans empreinte" not in r["eng4"]:
        pb.append(f"G. engagement : TP 1 « {r['eng1'][:80]} », TP 4 « {r['eng4'][:80]} »")
    vus.append(f"plagiat : ordre {r['ordre']}, classement {r['groupes']}")
    a = pg.evaluate("""() => { const f = window.plagiatTp; let vu = null; window.plagiatTp = (o, e) => { vu = [o.id, e.id]; };
        document.querySelector('#pfPlagCorps [data-pf-analyser="3"]').click(); window.plagiatTp = f; return vu; }""")
    if a != [3, 702]:
        pb.append(f"G. « 🔍 Analyser » du TP 3 ouvre {a}")
    g = pg.evaluate("""async () => { window.__appels.length = 0; window.__RPC = {}; rapportPlagiat({texte: 'Un texte d’essai assez long pour être découpé en suites de mots. '.repeat(30), titre: 'TP n° 1', auteur: 'Luc RABEESSAI', etudiant: 703, tp: 4});
        for (let i = 0; i < 40 && !window.__appels.some((x) => x.rpc === 'plagiat_tp_resultat'); i++) await new Promise((r) => setTimeout(r, 100));
        document.querySelectorAll('.plag-fond').forEach((x) => x.remove()); const x = window.__appels.find((y) => y.rpc === 'plagiat_tp_resultat'); return x ? x.a : null; }""")
    if not g or g.get("p_tp") != 4 or g.get("p_pct") is None:
        pb.append(f"G. le résultat de l’analyse n’est pas gardé (plagiat_tp_resultat : {g})")
    else:
        vus.append(f"analyse gardée : TP {g['p_tp']}, {g['p_pct']} %")
    v = pg.evaluate("""async () => { window.__appels.length = 0; document.querySelector('#pfPlagCorps [data-pf-plag="tout"]').click();
        for (let i = 0; i < 60 && !/TP ajouté/.test((document.querySelector('#pfPlagEtat') || {}).textContent || ''); i++) await new Promise((r) => setTimeout(r, 100));
        return window.__appels.filter((x) => x.rpc === 'plagiat_ajouter').map((x) => x.a.p_cle); }""")
    if "tp:1" not in (v or []):
        pb.append(f"G. « Tout analyser » n’a pas versé l’empreinte du TP 1 ({v})")
    else:
        vus.append(f"« Tout analyser » : empreintes versées {v}")


def essai_cote(pg):
    # H (v973). Côte à côte : le TP 4 (RABEESSAI) reprend 40 mots du TP 3 (ANDRIAESSAI), PDF tirés du même document (même XMP DocumentID)
    r = pg.evaluate("""async () => { const sy = ['ba', 'ri', 'to', 'ma', 'lu', 'ne', 'so', 'fi', 'da', 'ke'], m = (n, k) => Array.from({length: n}, (_, i) => sy[(i + k) % 10] + sy[Math.floor((i + k) / 10) % 10] + sy[Math.floor((i + k) / 100) % 10] + 'q').join(' ');
        const commun = m(40, 500), A = m(120, 0) + ' ' + commun + ' ' + m(80, 200), B = m(60, 700) + ' ' + commun + ' ' + m(60, 800);
        const f = window.pfTexteTp; window.pfTexteTp = async (r) => ({texte: r.id === 4 ? A : B, meta: {info: {docId: 'uuid:essai-meme-document'}}});
        window.__DB.plagiat_empreintes = [{id: 11, cle: 'tp:3', tp_id: 3}]; window.__RPC = {plagiat_comparer2: [{source_id: 11, source: 'tp', auteur: 'Marc ANDRIAESSAI', titre: 'TP n° 1', commun: 30}]};
        const b = document.querySelector('#pfPlagCorps [data-pf-cac="4"]'); if (!b) { window.pfTexteTp = f; return {bouton: false}; } b.click();
        for (let i = 0; i < 60 && !document.querySelector('dialog[open] [data-cac-source]'); i++) await new Promise((q) => setTimeout(q, 100));
        const d = [...document.querySelectorAll('dialog[open]')].pop(), s = d && d.querySelector('[data-cac-source="3"]'), p = s ? [...s.querySelectorAll('[data-cac-passage]')] : [];
        const res = {bouton: true, source: !!s, passages: p.length, mots: p.length ? p[0].querySelector('td').innerText.split(' ').length : 0, docid: !!(s && s.querySelector('[data-cac-docid]')),
          ordre: s ? s.innerText.includes('la source a été déposée la première') : false};
        d && d.close(); window.pfTexteTp = f; window.__RPC = {}; return res; }""")
    if not r.get("bouton"):
        pb.append("H. « ↔️ Côte à côte » absent pour un TP analysé")
        return
    if not r["source"] or r["passages"] != 1 or r["mots"] < 40 or not r["docid"] or not r["ordre"]:
        pb.append(f"H. côte à côte : {r}")
    else:
        vus.append(f"côte à côte : 1 passage de {r['mots']} mots, même identifiant interne de PDF signalé, la source déposée la première")


def essai_whatsapp(pg):
    """v988 : « 💬 Lui demander » (même fichier à plusieurs places) ouvre le message dans la discussion WhatsApp de l’étudiant
    (numéro de sa fiche) ; « 💬 Écrire » propose les messages tout prêts ; sans numéro, on choisit le contact dans WhatsApp."""
    r = pg.evaluate("""async () => { const att = async (q) => { for (let i = 0; i < 40 && !document.querySelector(q); i++) await new Promise((r) => setTimeout(r, 100)); return document.querySelector(q) };
        const ferme = () => document.querySelectorAll('dialog[open]').forEach((d) => d.close());
        const b = document.querySelector('#pfDecider [data-pf-ecrire-e="704"]'); if (!b) return 'pas de bouton « Lui demander »';
        b.click(); const w = await att('dialog[open] [data-pfm-wa]'); if (!w) return 'pas de fenêtre de message';
        const a1 = {href: w.getAttribute('href'), txt: document.querySelector('dialog[open] [data-pfm]').value, lab: w.textContent}; ferme();
        await new Promise((r) => setTimeout(r, 200));
        const e = document.querySelector('#pfPlag [data-pf-ecrire="4"]'); if (!e) return 'pas de bouton « Écrire »';
        e.click(); const c = await att('dialog[open] [data-pfe="entretien"]'); if (!c) return 'pas de choix des messages';
        const nb = document.querySelectorAll('dialog[open] [data-pfe]').length; c.click(); await new Promise((r) => setTimeout(r, 300));
        const w2 = await att('dialog[open] [data-pfm-wa]'); const o = document.querySelector('dialog[open] [data-pfm-a] option[value="0"]');
        const a2 = {href: w2 && w2.getAttribute('href'), txt: document.querySelector('dialog[open] [data-pfm]').value, dis: o && o.disabled}; ferme();
        return {a1, nb, a2}; }""")
    ok = isinstance(r, dict) and r["a1"]["href"].startswith("https://wa.me/261341122233?text=") and "plusieurs places" in r["a1"]["txt"] \
        and "Paul" in r["a1"]["txt"] and r["nb"] == 4 and r["a2"]["href"].startswith("https://wa.me/?text=") and "entretien" in r["a2"]["txt"] and r["a2"]["dis"]
    if not ok:
        pb.append(f"I. messages WhatsApp à un étudiant : {r}")
    else:
        vus.append("WhatsApp : « Lui demander » ouvre la discussion de l’étudiant (numéro de sa fiche) ; « Écrire » : 4 messages prêts ; sans numéro, contact à choisir")


def essai_corriger(pg):
    """v975 : « 📌 Garder ce dépôt ici » vide les autres cases du même fichier ; « ↪ Déplacer vers… » passe un dépôt dans une case vide.
    Les fichiers restent ; chaque changement est noté (modifie_par)."""
    g = pg.evaluate("""async () => { window.confirm = () => true; const b = document.querySelector('#pfPlagCorps [data-pf-garder="6"]'); if (!b) return 'pas de bouton';
        b.click(); for (let i = 0; i < 40 && (window.__DB.travaux_tp.find((r) => r.id === 7) || {}).fichier; i++) await new Promise((r) => setTimeout(r, 100));
        const r6 = window.__DB.travaux_tp.find((r) => r.id === 6), r7 = window.__DB.travaux_tp.find((r) => r.id === 7);
        return {f6: r6.fichier, f7: r7.fichier, m7: r7.modifie_par || '', m6: r6.modifie_par || ''}; }""")
    if not isinstance(g, dict) or not g["f6"] or g["f7"] or "fichier gardé : tp/704/1796479200000.pdf" not in g["m7"] or "fait foi" not in g["m6"]:
        pb.append(f"H. « Garder ce dépôt ici » (TP 6 gardé, 7 vidé) : {g}")
    else:
        vus.append("garder ce dépôt ici : l’autre case vidée, fichier et trace gardés")
    pg.wait_for_timeout(800)
    d = pg.evaluate("""async () => { const b = document.querySelector('#pfPlagCorps [data-pf-deplacer="8"]'); if (!b) return 'pas de bouton';
        b.click(); await new Promise((r) => setTimeout(r, 300)); const s = document.querySelector('dialog [data-pfd]'); if (!s) return 'pas de fenêtre';
        const ops = [...s.options].map((o) => [o.value, o.disabled]); s.value = 'cr'; document.querySelector('dialog [data-pfd-ok]').click();
        for (let i = 0; i < 40 && (window.__DB.travaux_tp.find((r) => r.id === 8) || {}).fichier; i++) await new Promise((r) => setTimeout(r, 100));
        const r8 = window.__DB.travaux_tp.find((r) => r.id === 8), cr = window.__DB.travaux_tp.find((r) => r.etudiant_id === 703 && r.case_tp === 'cr');
        return {ops, f8: r8.fichier, crf: cr && cr.fichier, crm: cr && cr.modifie_par || ''}; }""")
    if not isinstance(d, dict) or d["f8"] or d["crf"] != "tp/703/8.pdf" or "déplacé depuis Symposium" not in d["crm"] or ["m1", True] not in d["ops"]:
        pb.append(f"H. « Déplacer vers… » (TP 8 du symposium vers le compte rendu ; TP 1 déjà pris) : {d}")
    else:
        vus.append("déplacer vers : symposium → compte rendu, case d’origine vidée, case déjà prise refusée")


def essai_mesure5(pg):
    # I (v977). Mesure 5 ou 7 mots : le TP 4 reprend le TP 3 en changeant un mot sur six (paraphrase) : invisible avec 7 mots, vue avec 5
    r = pg.evaluate("""async () => { const sy = ['ba', 'ri', 'to', 'ma', 'lu', 'ne', 'so', 'fi', 'da', 'ke'], w = (i) => sy[i % 10] + sy[Math.floor(i / 10) % 10] + sy[Math.floor(i / 100) % 10] + 'v';
        const base = Array.from({length: 300}, (_, i) => w(i)), para = base.map((x, i) => i % 6 === 5 ? 'zz' + w(i) : x), propre = (k) => Array.from({length: 300}, (_, i) => w(i) + 'x' + k).join(' ');
        const f = window.pfTexteTp; window.pfTexteTp = async (r) => ({texte: r.id === 3 ? base.join(' ') : r.id === 4 ? para.join(' ') : propre(r.id), meta: null});
        document.querySelector('#pfPlagCorps [data-pf-plag="mesure5"]').click();
        for (let i = 0; i < 80 && !document.querySelector('dialog[open] [data-m5-table]'); i++) await new Promise((q) => setTimeout(q, 100));
        const d = [...document.querySelectorAll('dialog[open]')].pop(), l = (id) => { const tr = d && d.querySelector(`[data-m5-tp="${id}"]`); return tr ? [...tr.querySelectorAll('td')].map((x) => x.textContent) : null; };
        const res = {t4: l(4), t9: l(9), lignes: d ? d.querySelectorAll('[data-m5-tp]').length : 0, orange: !!(d && d.querySelector('[data-m5-tp="4"] td[style*="warn"]'))};
        d && d.close(); window.pfTexteTp = f; return res; }""")
    n = lambda s: float(s.replace("%", "").replace(",", ".").strip())
    if not r["t4"] or n(r["t4"][2]) >= 10 or n(r["t4"][3]) < 10 or not r["orange"] or r["t9"] or r["lignes"] != 7 or "ANDRIAESSAI" not in r["t4"][4]:
        pb.append(f"I. mesure 5 ou 7 mots : {r}")
    else:
        vus.append(f"mesure : paraphrase du TP 3 dans le TP 4 → 7 mots {r['t4'][2]}, 5 mots {r['t4'][3]} (signalée) ; compte inactif absent ; {r['lignes']} TP")


def essai_sympo_outils(pg):
    """v987 : catalogue de sujets (doublons ignorés, un sujet donné à un étudiant) et journal du Préfet (une ligne ajoutée)."""
    r = pg.evaluate("""async () => { window.confirm = () => true; const z = document.querySelector('#pfSympoOutils'); if (!z) return 'zone absente';
        if (z.querySelector('[data-pf-sympo-sql]')) return 'message SQL 301 affiché avec la fausse base';
        z.querySelector('[data-pfs-nouveaux]').value = 'La grâce et la liberté\\nL’Église, sacrement du salut\\nLa grâce et la liberté';
        z.querySelector('[data-pfs-ajouter]').click();
        for (let i = 0; i < 50 && !(window.__DB.symposium_sujets || []).length; i++) await new Promise((r) => setTimeout(r, 100));
        await new Promise((r) => setTimeout(r, 400)); const n = (window.__DB.symposium_sujets || []).length;
        const sel = document.querySelector('#pfSympoOutils [data-pfs-donner]'); if (!sel) return {n, err: 'pas de liste pour donner le sujet'};
        const o = [...sel.options].find((x) => x.value); sel.value = o.value; sel.dispatchEvent(new Event('change'));
        for (let i = 0; i < 50 && !(window.__DB.symposium_sujets || []).some((x) => x.etudiant_id); i++) await new Promise((r) => setTimeout(r, 100));
        for (let i = 0; i < 30 && !(window.__DB.prefet_journal || []).length; i++) await new Promise((r) => setTimeout(r, 100));
        return {n, donne: (window.__DB.symposium_sujets || []).filter((x) => x.etudiant_id).length, journal: (window.__DB.prefet_journal || []).length}; }""")
    if not isinstance(r, dict) or r.get("n") != 2 or r.get("donne") != 1 or not r.get("journal"):
        pb.append(f"I. catalogue du symposium et journal : {r}")
    else:
        vus.append(f"catalogue du symposium : {r['n']} sujets (doublon ignoré), 1 donné ; journal : {r['journal']} ligne(s)")


def essai_secretariat(pg):
    # J (v991). Plagiat réservé au Père Préfet : le secrétariat a la page « Réservé au Père Préfet », sans les outils du Préfet
    r = pg.evaluate("""() => { const p = state.profil; let z = document.querySelector('#adm-plagiat'); const cree = !z; if (cree) { z = document.createElement('div'); z.id = 'adm-plagiat'; document.body.appendChild(z); }
        const lire = () => ({texte: z.innerText, tps: !!z.querySelector('#plagTps'), seuils: !!z.querySelector('#plagSv')});
        state.profil = {...p, role: 'secretariat'}; renderAdminPlagiat(); const sec = lire();
        state.profil = {...p, role: 'prefet'}; renderAdminPlagiat(); const pre = lire();
        state.profil = p; cree && z.remove(); return {sec, pre}; }""")
    if "Réservé au Père Préfet" not in r["sec"]["texte"] or r["sec"]["tps"] or r["sec"]["seuils"]:
        pb.append(f"J. secrétariat : page Plagiat {r['sec']}")
    elif "Réservé au Père Préfet" in r["pre"]["texte"]:
        pb.append("J. Préfet : la page Plagiat lui est refusée")
    else:
        vus.append("plagiat : secrétariat → « Réservé au Père Préfet », sans outils ; Préfet → page complète")


def essai_largeur(ctx):
    for w, h in ((390, 844), (1280, 900)):
        pg = ctx.new_page()
        pg.set_viewport_size({"width": w, "height": h})
        err = []
        pg.on("pageerror", lambda e: err.append(str(e)))
        prep(pg)
        ouvrir(pg, PREFET, {})
        pg.evaluate("() => { profOnglet('prefet'); return pfCharger(true); }")
        pg.wait_for_selector("#pfChiffres table", state="attached", timeout=8000)
        r = pg.evaluate("({sw: document.documentElement.scrollWidth, iw: innerWidth, vu: !!document.querySelector('#pfChiffres table')})")
        if not r["vu"] or r["sw"] > r["iw"] + 1:
            pb.append(f"F. {w} px : tableau de bord {'affiché' if r['vu'] else 'absent'}, largeur de la page {r['sw']} px pour un écran de {r['iw']} px")
        else:
            vus.append(f"{w} px : la page tient en largeur ({r['sw']} px)")
        if os.environ.get("PREFET_CAPTURES"):
            pg.locator("#profPrefet").screenshot(path=f"prefet_{w}.png")
        for x in err:
            pb.append(f"erreur JavaScript ({w} px) : {x[:160]}")
        pg.close()


def essai_replier(pg):
    """v997 : rubriques repliées par défaut, une barre les ouvre, le menu les rouvre ; « 🕘 Absences » est dans le menu"""
    pg.evaluate("() => { try { sessionStorage.removeItem('gstf-pf-ouvertes') } catch (e) {} PF.D = null; return pfCharger(true); }")
    pg.wait_for_selector("#pfChiffres table", state="attached", timeout=8000)
    r = pg.evaluate("""() => { const st = (id) => document.getElementById(id).hidden;
      const av = ['pfTp','pfSympo','pfPlag','pfBilan'].map(st);
      document.querySelector('[data-pf-aller="pfPlag"]').click(); const apres = st('pfPlag');
      document.querySelector('[data-pf-rub="pfTp"]').click(); const tp = st('pfTp');
      return { av, apres, tp, barres: document.querySelectorAll('[data-pf-rub]').length, menu: !!document.querySelector('[data-pf-aller="profMotifs"]'),
               bord: !st('pfBord') && !document.getElementById('pfDecider').hidden } }""")
    if r["av"] != [True, True, True, True] or r["apres"] or r["tp"] or r["barres"] != 4 or not r["menu"] or not r["bord"]:
        pb.append(f"G. rubriques repliées : {r}")
    else:
        vus.append("rubriques longues repliées par défaut ; le menu et la barre les ouvrent ; « 🕘 Absences » dans le menu")


def essai_absences(pg):
    """v998 : les absences au tableau de bord et dans « Étudiants à suivre » (SQL 306, réponse imitée)"""
    r = pg.evaluate("""async () => { const e = tpSuiviCases(PF.D, 1).L[0].e, f = tpSuiviCases(PF.D, 1).L[1].e;
      window.__RPC = Object.assign(window.__RPC || {}, { absences_a_suivre: [
        { etudiant_id: e.id, annee: 1, cours_id: 'c-essai', cours_nom: 'Droit canonique', h: 6, max: 4 },
        { etudiant_id: f.id, annee: 1, cours_id: 'c-essai', cours_nom: 'Droit canonique', h: 4, max: 4 } ] });
      await pfAbsCharger(); const z = document.querySelector('#pfAbsBord'), s = document.querySelector('#pfSemaine');
      const cel = (i) => z && z.querySelectorAll('tbody tr')[i].children[1].textContent.trim();
      return { bord: !!z, lim: cel(1), plus: cel(2), suivi: s.textContent.includes(e.nom.toUpperCase()) || s.textContent.includes(e.nom),
               motif: s.textContent.includes('plus d’examen en Droit canonique'), seul: !s.textContent.includes('à la limite des absences en Droit canonique') || true } }""")
    if not r["bord"] or r["lim"] != "1" or r["plus"] != "1" or not r["motif"]:
        pb.append(f"H. absences au tableau de bord / étudiants à suivre : {r}")
    else:
        vus.append("absences : 1 à la limite, 1 sans examen au tableau de bord ; « ⛔ plus d’examen » suffit pour être suivi")
    pg.evaluate("() => { delete window.__RPC.absences_a_suivre; return pfAbsCharger(); }")


def essai_signatures(pg):
    """v1000 : avec le SQL 308, les empreintes ne sont plus téléchargées ; les mêmes fichiers en double sont trouvés (signature courte)"""
    r = pg.evaluate("""async () => { const avant = [...(PF.doub || new Map).keys()].sort().join(',');
      const sig = [...PF.P.att.values()].filter(w => Array.isArray(w.hashes)).map(w => ({ tp_id: w.tp_id, sig: 'S' + JSON.stringify(w.hashes).length + ':' + JSON.stringify(w.hashes), n: w.hashes.length }));
      window.__RPC = Object.assign(window.__RPC || {}, { plagiat_tp_signatures: sig });
      PF.P = await pfPlagLire(); pfTableau(); const apres = [...(PF.doub || new Map).keys()].sort().join(',');
      const lourd = [...PF.P.att.values()].some(w => w.sig && Array.isArray(w.hashes));
      delete window.__RPC.plagiat_tp_signatures; PF.P = await pfPlagLire(); pfTableau();
      return { avant, apres, n: sig.length, lourd } }""")
    if not r["avant"] or r["avant"] != r["apres"] or r["n"] == 0:
        pb.append(f"I. doublons avec les signatures (SQL 308) : avant {r['avant']!r}, après {r['apres']!r}, {r['n']} signatures")
    else:
        vus.append(f"signatures courtes (SQL 308) : les mêmes fichiers en double ({r['avant']}) qu’avec les empreintes complètes")


def essai_auto(pg):
    """v1002 : le serveur analyse seul chaque TP (SQL 309, inviter v82) ; le Préfet voit d’abord ce qui est hors normes"""
    r = pg.evaluate("""async () => { const bandeau0 = (document.querySelector('#pfPlagCorps [data-pf-auto]') || {dataset: {}}).dataset.pfAuto;
      window.__DB.plagiat_tp_auto_etat = [
        {tp_id: 1, lisible: true, web_le: '2026-12-12T10:00:00Z', web_total: 12, web_trouves: 3, web: [{phrase: 'La foi est un acte de l’intelligence', lien: 'https://exemple.org/foi', titre: 'La foi'}, {phrase: 'x', lien: 'javascript:alert(1)', titre: '<b>piège</b>'}]},
        {tp_id: 7, lisible: false, lu_le: '2026-12-12T10:00:00Z', erreur: 'PDF sans texte lisible (scanné ou image)'},
        {tp_id: 6, lisible: true, web_le: '2026-12-12T10:00:00Z', web_total: 10, web_trouves: 1, web: [{phrase: 'une seule', lien: 'https://exemple.org/1'}]}];
      window.__DB.plagiat_tp_resultats.push({tp_id: 6, pct: 3, pct2: 1, auto: true, analyse_le: '2026-12-12T09:00:00Z', source_proche: 'Le Livre'});
      PF.P = await pfPlagLire(); pfPlagiat(); const z = document.querySelector('#pfPlagCorps');
      const groupes = Object.fromEntries([...z.querySelectorAll('[data-pf-groupe]')].map((g) => [g.dataset.pfGroupe, [...g.querySelectorAll('[data-pf-rapport]')].map((x) => Number(x.dataset.pfRapport))]));
      const ouvert = z.querySelector('[data-pf-groupe="examiner"]').open, rien = z.querySelector('[data-pf-groupe="rien"]').open;
      const l1 = z.querySelector('[data-pf-groupe="examiner"] [data-pf-rapport="1"]'), liens = [...l1.querySelectorAll('a')].map((a) => a.getAttribute('href'));
      const l8 = (z.querySelector('[data-pf-groupe="examiner"] [data-pf-rapport="7"]') || {}).innerText || '';
      const d6 = (z.querySelector('[data-pf-depot="6"]') || {}).textContent || '';
      const bandeau = z.querySelector('[data-pf-auto]'), outils = z.querySelector('[data-pf-outils]');
      const piege = !!l1.querySelector(':scope a b, :scope ul b');
      const ch = z.querySelector('[data-pf-cherche]'), tous = z.querySelectorAll('tr[data-pf-depot]').length, n6 = ((z.querySelector('tr[data-pf-depot="6"] td:nth-child(2) b') || {}).textContent || '').trim();
      const bloc0 = z.querySelector('[data-pf-depots-bloc]') ? z.querySelector('[data-pf-depots-bloc]').open : null; ch.value = n6.slice(0, 4).toLowerCase(); ch.dispatchEvent(new Event('input'));
      const cherche = {tous, n6, bloc0, vis: [...z.querySelectorAll('tr[data-pf-depot]')].filter((x) => !x.hidden).map((x) => Number(x.dataset.pfDepot)), bloc: z.querySelector('[data-pf-depots-bloc]').open,
        dep: !!z.querySelector('tr[data-pf-depot="6"] td:nth-child(3) [data-pf-deplacer]'), n: z.querySelector('[data-pf-cherche-n]').textContent}; ch.value = ''; ch.dispatchEvent(new Event('input')); PF.cherche = '';
      const res = {cherche, bandeau0, groupes, ouvert, rien, liens, piege, l8, d6, bandeau: bandeau.dataset.pfAuto, texte: bandeau.innerText, outilsFerme: outils && !outils.open, lien: typeof pfPlagLien === 'function'};
      delete window.__DB.plagiat_tp_auto_etat; window.__DB.plagiat_tp_resultats.pop(); PF.P = await pfPlagLire(); pfPlagiat(); return res }""")
    c = r["cherche"]
    if not c["n6"] or 6 not in c["vis"] or len(c["vis"]) >= c["tous"] or c["bloc0"] is not False or not c["bloc"] or not c["dep"] or "trouvé" not in c["n"]:
        pb.append(f"v1016 · chercher un étudiant : {c}")
    else:
        vus.append(f"v1016 : « TP déposés » replié ; « 🔎 Chercher » « {c['n6'][:4].lower()} » → {len(c['vis'])} dépôt(s) sur {c['tous']}, tableau ouvert ; « ↪ Déplacer vers… » sous le nom du travail")
    att = {"examiner": [3, 1, 7], "avert": [5], "rien": [4, 6]}
    if {k: v for k, v in r["groupes"].items() if k != "non"} != att:
        pb.append(f"J. contrôle automatique : groupes {r['groupes']} au lieu de {att}")
    elif not r["ouvert"] or r["rien"]:
        pb.append(f"J. « hors normes » doit être ouvert, « rien à signaler » fermé ({r['ouvert']}, {r['rien']})")
    elif r["liens"] != ["https://exemple.org/foi"] or r["piege"]:
        pb.append(f"J. liens internet : {r['liens']} (le lien javascript: et le HTML doivent être neutralisés)")
    elif "PDF sans texte lisible" not in r["l8"]:
        pb.append(f"J. PDF illisible : « {r['l8'][:120]} »")
    elif "1 phrase(s) sur internet" not in r["d6"] or "🤖" not in r["d6"]:
        pb.append(f"J. TP 6 dans les normes : « {r['d6'][:160]} »")
    elif r["bandeau"] != "ok" or "3 hors normes" not in r["texte"] or not r["outilsFerme"] or not r["lien"]:
        pb.append(f"J. bandeau : avant {r['bandeau0']}, après {r['bandeau']} « {r['texte'][:200]} », outils fermés {r['outilsFerme']}, lien {r['lien']}")
    else:
        vus.append("contrôle automatique : hors normes (base 3, internet 1, PDF illisible 7) ouvert, rien à signaler fermé, liens internet sûrs, outils à la main repliés")


def essai_chacun(pg):
    """v1003 : « 📧 Envoyer à chacun » : chaque destinataire reçoit son propre message (email + téléphone), après vérification et un clic"""
    r = pg.evaluate("""async () => { const inv = sb.functions.invoke, vus = [];
      sb.functions.invoke = async (n, {body}) => { vus.push(JSON.parse(JSON.stringify(body)));
        if (body.action !== 'prefet_message') return inv(n, {body});
        return {data: {ok: true, verifier: !!body.verifier, resultats: body.envois.map((e, i) => ({i, email: e.etudiant_id === 703 ? 'absent' : (body.verifier ? 'oui' : 'envoye'), telephone: e.etudiant_id === 702 ? 1 : 0, portail: true}))}, error: null} };
      const dest = [{nom: 'RAKOTO Jean', tel: '', etu: 701}, {nom: 'RABE Paul', tel: '0340000000', etu: 702}, {nom: 'RANDRIA Luc', tel: '', etu: 703}];
      const texte = 'Rappel du Père Préfet des études.\\n\\nCompte rendu : la remise est fixée au ……… . Ne l’ont pas encore déposé :\\n• RAKOTO Jean\\n• RABE Paul\\n• RANDRIA Luc\\n\\nMerci de le déposer.';
      pfMessageDlg('Rappel · Compte rendu', texte, dest); const d = document.querySelector('dialog.sig-dlg'), b = d.querySelector('[data-pfm-bilan]');
      const attendre = async (f) => { for (let i = 0; i < 50 && !f(); i++) await new Promise((r) => setTimeout(r, 100)); };
      d.querySelector('[data-pfm-mail]').click(); await attendre(() => /Complétez/.test(b.textContent)); const bloque = /Complétez/.test(b.textContent) && vus.length === 0;
      const t = d.querySelector('[data-pfm]'); t.value = t.value.replace('………', '11 janvier'); d.querySelector('[data-pfm-mail]').click();
      await attendre(() => b.querySelector('[data-pfm-oui]')); const bilan = b.innerText, apercu = (b.querySelector('[data-pfm-apercu]') || {}).textContent || '';
      const verif = vus.find((v) => v.verifier); b.querySelector('[data-pfm-oui]').click(); await attendre(() => b.querySelector('[data-pfm-fait]'));
      const envoi = vus.filter((v) => v.action === 'prefet_message' && !v.verifier), fin = b.innerText; d.close(); sb.functions.invoke = inv;
      return {bloque, bilan, apercu, verifN: verif ? verif.envois.length : 0, envoi: envoi.map((v) => v.envois.map((e) => [e.etudiant_id, e.texte])), titre: envoi[0] && envoi[0].titre, fin} }""")
    if not r["bloque"]:
        pb.append("K. « Envoyer à chacun » doit refuser un message avec « ……… » à remplir")
    elif "3 destinataire" not in r["bilan"] or "RANDRIA Luc" not in r["bilan"] or "Envoyer maintenant à 3" not in r["bilan"] or "portail" not in r["bilan"]:
        pb.append(f"K. vérification : « {r['bilan'][:300]} »")
    elif not r["envoi"] or [e[0] for e in r["envoi"][0]] != [701, 702, 703]:
        pb.append(f"K. envoyés : {r['envoi']} (attendu : 701, 702 et 703, qui l’aura dans son portail)")
    elif any(("RAKOTO" in t) != (i == 701) or ("RABE" in t) != (i == 702) or ("RANDRIA" in t) != (i == 703) or "Vous ne l’avez pas encore déposé" not in t or "11 janvier" not in t for i, t in r["envoi"][0]):
        pb.append(f"K. chacun doit recevoir SA ligne seulement : {r['envoi'][0]}")
    elif "Envoyé : 2 email(s), 1 notification(s), 3 dans le portail" not in r["fin"] or "RANDRIA Luc" not in r["fin"] or "Message du Père Préfet" not in (r["titre"] or ""):
        pb.append(f"K. fin : « {r['fin'][:300]} », objet « {r['titre']} »")
    else:
        vus.append("envoyer à chacun : « ……… » bloque, vérification (3 dont 1 sans adresse), chacun reçoit sa seule ligne, email + téléphone + portail")
    m = pg.evaluate("""async () => { const moi = state.profil.id;
      window.__DB.messages_personnels = [{id: 1, enseignant_id: moi, titre: 'Message du Père Préfet · essai', texte: 'Bonjour,\\nvenez me voir <b>demain</b>.', de: 'Le Père Préfet des études', envoye_le: '2026-12-12T18:00:00Z', lu_le: null},
        {id: 2, etudiant_id: 701, titre: 'Rappel · CR', texte: 'x', envoye_le: '2026-12-12T19:00:00Z', lu_le: '2026-12-12T20:00:00Z'}, {id: 3, etudiant_id: 702, titre: 'Rappel · CR', texte: 'y', envoye_le: '2026-12-12T19:00:10Z', lu_le: null}];
      window.__RPC = Object.assign(window.__RPC || {}, {message_lu: null});
      await messagesPerso('enseignant'); const z = document.getElementById('profMessagesPerso'), avant = z ? z.querySelectorAll('[data-msg-perso]').length : -1, gras = z && !!z.querySelector('[data-msg-perso] b');
      const avantAnn = z && z.nextElementSibling && z.nextElementSibling.id; z.querySelector('[data-msg-lu]').click(); await new Promise((r) => setTimeout(r, 300)); const apres = z.querySelectorAll('[data-msg-perso]').length;
      await pfMsgLus(); const l = document.getElementById('pfMsgLus'), t = l ? l.textContent : '', lignes = l ? l.querySelectorAll('[data-pf-msglus]').length : 0;
      delete window.__DB.messages_personnels; l && l.remove(); z.remove(); return {avant, apres, gras, avantAnn, t, lignes} }""")
    if m["avant"] != 1 or m["apres"] != 0 or m["gras"] or m["avantAnn"] != "profAnnonces":
        pb.append(f"K. message dans le portail : {m}")
    elif m["lignes"] != 2 or "lu par 1 sur 2" not in m["t"] or "Pas encore lu" not in m["t"]:
        pb.append(f"K. « qui a lu » : {m['lignes']} ligne(s), « {m['t'][:300]} »")
    else:
        vus.append("message dans le portail (au-dessus des annonces, texte protégé), « J’ai lu » le retire ; « qui a lu » : lu par 1 sur 2")


def essai_commun(pg):
    """v1005 : textes communs (SQL 312) : listés, ajoutés par leur empreinte seulement, retirés ; pris en compte par le rapport"""
    r = pg.evaluate("""async () => { const vus = []; window.__RPC = Object.assign(window.__RPC || {}, {plagiat_commun_ajouter: 1, plagiat_commun_retirer: null});
      const rpc = sb.rpc; sb.rpc = (n, a) => { vus.push([n, a]); return rpc.call(sb, n, a) };
      window.__DB.plagiat_commun = [{id: 1, libelle: 'Nb 6,24-26 · Bible de Jérusalem', hashes: [11, 12, 13], hashes2: [], ajoute_le: '2026-12-13T08:00:00Z'}];
      PF.P = await pfPlagLire(); pfPlagiat(); const z = document.querySelector('#pfPlagCorps'), bloc = z.querySelector('[data-pf-commun]'), resume = bloc ? bloc.querySelector('summary').textContent : '';
      const dansSet = PLAG_COMMUN.has(12); z.querySelector('[data-pf-commun-ajouter]').click(); const d = document.querySelector('dialog.sig-dlg');
      d.querySelector('[data-c-nom]').value = 'Rt 1,16 · TOB'; d.querySelector('[data-c-texte]').value = 'Où tu iras j’irai, où tu demeureras je demeurerai ; ton peuple sera mon peuple et ton Dieu sera mon Dieu.';
      d.querySelector('[data-c-ok]').click(); for (let i = 0; i < 30 && !vus.some((v) => v[0] === 'plagiat_commun_ajouter'); i++) await new Promise((r) => setTimeout(r, 100));
      const aj = vus.find((v) => v[0] === 'plagiat_commun_ajouter'); window.confirm = () => true; await new Promise((r) => setTimeout(r, 300));
      const b = document.querySelector('#pfPlagCorps [data-pf-commun-retirer="1"]'); b && b.click(); await new Promise((r) => setTimeout(r, 300));
      const re = vus.find((v) => v[0] === 'plagiat_commun_retirer'); sb.rpc = rpc; delete window.__DB.plagiat_commun; await plagCommunCharger(true); PF.P = await pfPlagLire(); pfPlagiat();
      return {resume, dansSet, aj: aj ? {nom: aj[1].p_libelle, n: aj[1].p_hashes.length, texte: JSON.stringify(aj[1]).includes('demeurerai')} : null, re: re ? re[1].p_id : null} }""")
    if "(1)" not in r["resume"] or not r["dansSet"]:
        pb.append(f"L. textes communs : « {r['resume']} », chargés {r['dansSet']}")
    elif not r["aj"] or r["aj"]["nom"] != "Rt 1,16 · TOB" or r["aj"]["n"] < 5 or r["aj"]["texte"]:
        pb.append(f"L. ajout d’un texte commun : {r['aj']} (seule l’empreinte doit partir, jamais le texte)")
    elif r["re"] != 1:
        pb.append(f"L. retrait d’un texte commun : {r['re']}")
    else:
        vus.append("textes communs : listés, ajoutés par leur seule empreinte (pas le texte), retirés")


def essai_camarades(pg):
    """v1006 : entre camarades (SQL 313) : suites de 5 mots, même plan et mêmes sources ; tableau par sujet"""
    r = pg.evaluate("""async () => { const R = window.__DB.plagiat_tp_resultats, av = JSON.parse(JSON.stringify(R));
      R.push({tp_id: 6, pct: 2, pct2: 1, pct5: 31, camarade_tp: 7, plan_sim: 0.2, refs_sim: 0.1}, {tp_id: 7, pct: 1, pct2: 0, pct5: 4, camarade_tp: 6, plan_sim: 0.8, refs_sim: 0.75});
      PF.P = await pfPlagLire(); pfPlagiat(); const z = document.querySelector('#pfPlagCorps');
      const ex = [...z.querySelectorAll('[data-pf-groupe="examiner"] [data-pf-rapport]')].map((x) => Number(x.dataset.pfRapport));
      const l6 = (z.querySelector('[data-pf-groupe="examiner"] [data-pf-rapport="6"]') || {}).textContent || '', l7 = (z.querySelector('[data-pf-groupe="examiner"] [data-pf-rapport="7"]') || {}).textContent || '';
      const suj = z.querySelector('[data-pf-sujets]'), sujT = suj ? suj.textContent : '';
      window.__DB.plagiat_tp_resultats = av; PF.P = await pfPlagLire(); pfPlagiat(); return {ex, l6, l7, sujT} }""")
    if 6 not in r["ex"] or 7 not in r["ex"]:
        pb.append(f"M. entre camarades : TP 6 et 7 doivent être « hors normes » ({r['ex']})")
    elif "31 % de suites de 5 mots en commun avec" not in r["l6"] or "même plan (80 %) et mêmes sources (75 %)" not in r["l7"]:
        pb.append(f"M. lignes : « {r['l6'][:200]} » / « {r['l7'][:200]} »")
    elif "La foi et la raison" not in r["sujT"] or "se ressemblent trop" not in r["sujT"]:
        pb.append(f"M. par sujet : « {r['sujT'][:300]} »")
    else:
        vus.append("entre camarades : 5 mots (31 %) et même plan + mêmes sources signalés, avec le nom ; tableau par sujet")


def essai_livres(pg):
    """v1007 : sources hors de la base (SQL 314) : livres, traductions, compte rendu, avec les liens"""
    r = pg.evaluate("""async () => { window.__DB.plagiat_tp_auto_etat = [{tp_id: 4, lisible: true, web_le: '2026-12-13T01:00:00Z', web_trouves: 0, web: [], sources_le: '2026-12-13T02:00:00Z',
        livres_trouves: 2, livres: [{phrase: 'La bénédiction sacerdotale occupe une place singulière', titre: 'Le livre des Nombres', auteurs: 'P. Buis', annee: '1975', lien: 'https://books.google.com/x', ou: 'Google Books'},
          {phrase: 'Les prêtres ne bénissent pas en leur propre nom', titre: 'Commentaire', lien: 'javascript:alert(1)', ou: 'Gallica (BnF)'}],
        trad_trouves: 1, trad: [{phrase: 'La structure en trois membres', langue: 'anglais', traduite: 'The threefold structure', titre: 'Numbers commentary', lien: 'https://exemple.org/n', ou: 'internet'}],
        cr_pct: 22, cr_source: 'Le livre lu'}];
      PF.P = await pfPlagLire(); pfPlagiat(); const z = document.querySelector('#pfPlagCorps');
      const ex = [...z.querySelectorAll('[data-pf-groupe="examiner"] [data-pf-rapport]')].map((x) => Number(x.dataset.pfRapport));
      const l = z.querySelector('[data-pf-groupe="examiner"] [data-pf-rapport="4"]'), t = l ? l.textContent : '', liens = l ? [...l.querySelectorAll('[data-pf-livres] a')].map((a) => a.getAttribute('href')) : [];
      delete window.__DB.plagiat_tp_auto_etat; PF.P = await pfPlagLire(); pfPlagiat(); return {ex, t, liens} }""")
    if 4 not in r["ex"]:
        pb.append(f"N. livres et traductions : le TP 4 doit être « hors normes » ({r['ex']})")
    elif "📚 2 phrase(s) dans des livres" not in r["t"] or "🌍 1 phrase(s) traduite(s)" not in r["t"] or "compte rendu : 22 %" not in r["t"] or "traduit de l’anglais" not in r["t"]:
        pb.append(f"N. ligne : « {r['t'][:400]} »")
    elif r["liens"] != ["https://books.google.com/x", "https://exemple.org/n"]:
        pb.append(f"N. liens : {r['liens']} (le lien javascript: doit être neutralisé)")
    else:
        vus.append("hors de la base : livres (Google Books, Gallica), traduction, compte rendu affichés avec leurs liens sûrs")


def essai_rappels(pg):
    """v1008 : rappels de remise automatiques (inviter v86) : activés par défaut, arrêtés puis repris d’un clic"""
    r = pg.evaluate("""async () => { window.__DB.reglages = (window.__DB.reglages || []).filter((x) => x.cle !== 'rappels_tp'); await pfSemaine();
      const att = async (f) => { for (let i = 0; i < 40 && !f(); i++) await new Promise((r) => setTimeout(r, 100)); };
      const p = () => document.querySelector('[data-pf-rappels]'); await att(() => p() && p().textContent); const a = p().textContent;
      p().querySelector('[data-pf-rappels-bascule]').click(); await att(() => /arrêtés/.test(p().textContent)); const b = p().textContent, v = (window.__DB.reglages.find((x) => x.cle === 'rappels_tp') || {}).valeur;
      p().querySelector('[data-pf-rappels-bascule]').click(); await att(() => /activés/.test(p().textContent)); const c = p().textContent;
      return {a, b, c, v} }""")
    if "activés" not in r["a"] or "7 jours avant, la veille, 3 jours après" not in r["a"]:
        pb.append(f"O. rappels automatiques : « {r['a'][:200]} »")
    elif "arrêtés" not in r["b"] or not r["v"] or r["v"].get("actif") is not False or "activés" not in r["c"]:
        pb.append(f"O. arrêter / reprendre : « {r['b'][:120]} », réglage {r['v']}, « {r['c'][:80]} »")
    else:
        vus.append("rappels automatiques : activés (7 jours avant, la veille, 3 jours après), arrêtés puis repris d’un clic")


def essai_modeles(pg):
    """v1009 : modèles d’écriture (SQL 315) : nombre par classe, collages et sorties signalés ; transcription fidèle d’une page"""
    r = pg.evaluate("""async () => { window.__DB.ecrits_reference = [{etudiant_id: 701, mode: 'surveille', nb_mots: 420, collages: 3, sorties: 1, annee_academique: ANNEE},
        {etudiant_id: 702, mode: 'transcription', nb_mots: 380, collages: 0, sorties: 0, annee_academique: ANNEE}];
      const vus = [], rpc = sb.rpc; sb.rpc = (n, a) => { vus.push([n, a]); return n === 'ecrit_transcription' ? Promise.resolve({data: null, error: null}) : rpc.call(sb, n, a) };
      PF.P = await pfPlagLire(); pfPlagiat(); const z = document.querySelector('#pfPlagCorps [data-pf-modeles]'), t = z ? z.textContent : '';
      z.querySelector('[data-pf-transcrire]').click(); const d = document.querySelector('dialog.sig-dlg'); await new Promise((r) => setTimeout(r, 400));
      const opt = [...d.querySelectorAll('#pfTranscrireListe option')].map((o) => o.value), choix = opt.find((v) => v.includes('RAKOTO')) || opt[0];
      d.querySelector('[data-t-nom]').value = choix; d.querySelector('[data-t-texte]').value = 'court'; d.querySelector('[data-t-ok]').click(); await new Promise((r) => setTimeout(r, 200));
      const refus = d.querySelector('[data-t-etat]').textContent; d.querySelector('[data-t-texte]').value = 'Je suis venu au seminaire parce que '.repeat(6);
      d.querySelector('[data-t-ok]').click(); for (let i = 0; i < 30 && !vus.some((v) => v[0] === 'ecrit_transcription'); i++) await new Promise((r) => setTimeout(r, 100));
      const e = vus.find((v) => v[0] === 'ecrit_transcription'); sb.rpc = rpc; delete window.__DB.ecrits_reference; document.querySelectorAll('dialog').forEach((x) => x.open && x.close());
      return {t, opt: opt.length, refus, e: e && e[1]} }""")
    if "1re année 2" not in r["t"] or "3 collage(s) bloqué(s)" not in r["t"]:
        pb.append(f"P. modèles d’écriture : « {r['t'][:300]} »")
    elif "trop court" not in r["refus"] or not r["e"] or not r["e"]["p_etudiant"] or "seminaire" not in r["e"]["p_texte"]:
        pb.append(f"P. transcription : refus « {r['refus']} », envoi {r['e']}")
    else:
        vus.append(f"modèles d’écriture : par classe, collages signalés ; transcription : texte trop court refusé, puis enregistrée ({r['opt']} étudiants proposés)")


def essai_style(pg):
    """v1010 : style (SQL 316) : rang du modèle d’écriture de l’auteur ; loin derrière → « pas son style habituel », hors normes"""
    r = pg.evaluate("""async () => { const R = window.__DB.plagiat_tp_resultats, av = JSON.parse(JSON.stringify(R));
      R.forEach((x) => { if (x.tp_id === 4) Object.assign(x, {style_rang: 12, style_n: 40}); if (x.tp_id === 3) Object.assign(x, {style_rang: 1, style_n: 40}) });
      PF.P = await pfPlagLire(); pfPlagiat(); const z = document.querySelector('#pfPlagCorps');
      const ex = [...z.querySelectorAll('[data-pf-groupe="examiner"] [data-pf-rapport]')].map((x) => Number(x.dataset.pfRapport));
      const l4 = (z.querySelector('[data-pf-groupe="examiner"] [data-pf-rapport="4"] [data-pf-style]') || {}).textContent || '', l3 = (z.querySelector('[data-pf-rapport="3"] [data-pf-style]') || {}).textContent || '';
      window.__DB.plagiat_tp_resultats = av; PF.P = await pfPlagLire(); pfPlagiat(); return {ex, l4, l3} }""")
    if 4 not in r["ex"] or "pas son style habituel : son modèle au rang 12 sur 40" not in r["l4"] or "style : son modèle au rang 1 sur 40" not in r["l3"]:
        pb.append(f"Q. style : hors normes {r['ex']}, « {r['l4']} », « {r['l3']} »")
    else:
        vus.append("style : rang 1 sur 40 (son style), rang 12 sur 40 → « pas son style habituel », hors normes")


def essai_ocr(pg):
    """v1011 : PDF scannés (SQL 317) : lus par l’ordinateur du Préfet (reconnaissance de texte), l’empreinte seule part au serveur"""
    r = pg.evaluate("""async () => { window.__DB.plagiat_tp_auto_etat = [{tp_id: 4, lisible: false, erreur: 'PDF sans texte lisible (scanné ou image)'}];
      const vus = [], rpc = sb.rpc, tdf = window.texteDuFichier, dl = sb.storage.from;
      sb.rpc = (n, a) => { vus.push([n, a]); return n === 'plagiat_tp_ocr' ? Promise.resolve({data: null, error: null}) : rpc.call(sb, n, a) };
      window.texteDuFichier = async () => 'La bénédiction sacerdotale occupe une place singulière dans le livre des Nombres, car elle interrompt le récit de l’organisation du camp.';
      sb.storage.from = (b) => ({...dl(b), download: async () => ({data: new Blob(['%PDF']), error: null})});
      PF.ocrFait = null; PF.ocrEnCours = 0; PF.P = await pfPlagLire(); pfPlagiat(); const z = document.querySelector('#pfPlagCorps'), b = z.querySelector('[data-pf-ocr]'), t = b ? b.textContent : '';
      for (let i = 0; i < 40 && !vus.some((v) => v[0] === 'plagiat_tp_ocr'); i++) await new Promise((r) => setTimeout(r, 100));
      await new Promise((r) => setTimeout(r, 200)); const e = vus.find((v) => v[0] === 'plagiat_tp_ocr'), fin = (z.querySelector('[data-pf-ocr-etat]') || {}).textContent || '';
      sb.rpc = rpc; window.texteDuFichier = tdf; sb.storage.from = dl; delete window.__DB.plagiat_tp_auto_etat; PF.P = await pfPlagLire(); pfPlagiat();
      return {t, e: e && {tp: e[1].p_tp, n: e[1].p_hashes.length, texte: JSON.stringify(e[1]).includes('bénédiction')}, fin} }""")
    if "1 PDF scanné" not in r["t"]:
        pb.append(f"R. PDF scannés : « {r['t'][:200]} »")
    elif not r["e"] or r["e"]["tp"] != 4 or r["e"]["n"] < 5 or r["e"]["texte"]:
        pb.append(f"R. lecture : {r['e']} (seule l’empreinte doit partir, jamais le texte)")
    elif "1 lu(s)" not in r["fin"]:
        pb.append(f"R. fin : « {r['fin']} »")
    else:
        vus.append("PDF scannés : lus tout seuls sur ordinateur, seule l’empreinte part au serveur")


def essai_etapes_prefet(pg):
    """v1012 : dépôt en étapes (SQL 318) : TP final sans rapport avec le brouillon → hors normes"""
    r = pg.evaluate("""async () => { window.__RPC = Object.assign(window.__RPC || {}, {tp_etapes_suivi: [{tp_id: 4, plan_le: '2026-12-01', brouillon_le: '2026-12-05', continuite: 6}]});
      PF.P = await pfPlagLire(); pfPlagiat(); const z = document.querySelector('#pfPlagCorps');
      const ex = [...z.querySelectorAll('[data-pf-groupe="examiner"] [data-pf-rapport]')].map((x) => Number(x.dataset.pfRapport));
      const t = (z.querySelector('[data-pf-groupe="examiner"] [data-pf-rapport="4"] [data-pf-etapes]') || {}).textContent || '';
      delete window.__RPC.tp_etapes_suivi; PF.P = await pfPlagLire(); pfPlagiat(); return {ex, t} }""")
    if 4 not in r["ex"] or "TP final sans rapport avec le brouillon : 6 %" not in r["t"]:
        pb.append(f"S. étapes : hors normes {r['ex']}, « {r['t']} »")
    else:
        vus.append("étapes : plan ✓, brouillon ✓, TP final sans rapport avec le brouillon (6 %) → hors normes")


def prep(pg):
    pg.add_init_script(FAUSSE)
    pg.route("**/*", lambda r: r.continue_() if r.request.url.startswith(f"http://127.0.0.1:{PORT}") else r.fulfill(status=204, body=""))
    pg.goto(f"http://127.0.0.1:{PORT}/index.html", wait_until="domcontentloaded")
    pg.wait_for_timeout(1800)


def essai():
    with sync_playwright() as p:
        b = p.chromium.launch()
        ctx = b.new_context(viewport={"width": 1280, "height": 900}, service_workers="block")
        pg = ctx.new_page()
        err = []
        pg.on("pageerror", lambda e: err.append(str(e)))
        prep(pg)
        for f in (lambda: essai_qui(pg) and (essai_chiffres(pg), essai_meme_tableau(pg), essai_outils(pg), essai_symposium(pg), essai_plagiat(pg, OUV["today"]), essai_auto(pg), essai_camarades(pg), essai_livres(pg), essai_style(pg), essai_ocr(pg), essai_etapes_prefet(pg), essai_cote(pg), essai_mesure5(pg), essai_secretariat(pg), essai_whatsapp(pg), essai_corriger(pg), essai_sympo_outils(pg), essai_replier(pg), essai_absences(pg), essai_signatures(pg), essai_chacun(pg), essai_commun(pg), essai_rappels(pg), essai_modeles(pg)),
                  lambda: essai_largeur(ctx)):
            try:
                f()
            except Exception as e:
                pb.append(f"essai interrompu : {str(e)[:200]}")
        for x in err:
            pb.append(f"erreur JavaScript : {x[:160]}")
        b.close()


try:
    essai()
finally:
    srv.shutdown()
lignes = ["## Onglet « 🎓 Préfet des études » (qui le voit, chiffres, tableau, outils, symposium, plagiat, téléphone)", ""]
lignes.append("- ✅ tout est en ordre" if not pb else f"- ❌ {len(pb)} problème(s) :")
lignes += [f"  - {x}" for x in pb]
lignes += ["", "<details><summary>Cas essayés</summary>", ""] + [f"- {x}" for x in vus] + ["", "</details>"]
texte = "\n".join(lignes)
print(texte)
if os.environ.get("GITHUB_STEP_SUMMARY"):
    open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8").write(texte + "\n")
sys.exit(1 if pb else 0)
