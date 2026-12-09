#!/usr/bin/env python3
"""GSTF · Garde-fou : les fiches ajoutées le 9 décembre 2026 (v894 et suivantes).

Le site est servi en local avec la FAUSSE base (des séminaristes et des travaux inventés) ; rien n'est lu ni écrit
dans la vraie base. Vérifie, sur téléphone et sur ordinateur, sans erreur JavaScript :
  1. (v894) Administration › Année › Travaux pratiques : « Fiche de notes d’un travail ». Pour une classe et un travail
     (symposium, compte rendu de lecture, TP de matière), la liste des étudiants de la classe seulement, dans l’ordre
     de la feuille, avec le sujet et le directeur déclarés ; « à remplir » n’imprime aucune note, « avec les notes »
     imprime celles du relevé et la moyenne ; le compte rendu est proposé aux classes qui le font cette année (réglage des TP).
Usage : python3 outils/essai_fiches_nouvelles.py [dossier du dépôt]"""
import functools, http.server, os, sys, threading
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
        return {titre: (d.querySelector('h1') || {}).textContent || '', l: [...d.querySelectorAll('tbody tr')].map(t => [...t.cells].map(c => c.textContent.trim())),
                texte: d.textContent}; })()""")


def essai_tp(pg, nom):
    pg.evaluate("async (p) => { state.profil = eval('(' + p + ')'); await chargerEspace(); }", PREFET)
    pg.evaluate("tpFicheNotesDlg()")
    pg.wait_for_timeout(700)
    if not pg.evaluate("!!document.querySelector('dialog [data-tpf=\"tr\"]')"):
        pb.append(f"[{nom}] TP : la fenêtre « Fiche de notes d’un travail » ne s’ouvre pas")
        return
    opts = pg.evaluate("[...document.querySelectorAll('dialog [data-tpf=\"tr\"] option')].map(o => o.textContent)")
    if opts[:2] != ["Symposium", "Compte rendu de lecture"] or len(opts) != 4:
        pb.append(f"[{nom}] TP : travaux proposés en L1 faux : {opts}")
    # L1, compte rendu, à remplir
    pg.evaluate("""() => { const s = document.querySelector('dialog [data-tpf="tr"]'); s.value = '1'; s.dispatchEvent(new Event('change'));
        document.querySelector('dialog [data-tpf="resp"]').value = 'P. RESPONSABLE'; document.querySelector('dialog [data-tpf="imp"]').click(); }""")
    pg.wait_for_timeout(300)
    r = lignes_impr(pg)
    noms = [l[1] for l in r["l"]]
    if noms != ["ANDRIA Marc", "RAKOTO Jean"]:
        pb.append(f"[{nom}] TP : étudiants de la fiche L1 faux (classe, ordre, retirés) : {noms}")
    if "COMPTE RENDU DE LECTURE" not in r["titre"] or "FICHE DE NOTES" not in r["titre"]:
        pb.append(f"[{nom}] TP : titre faux : {r['titre']}")
    if any(l[4] for l in r["l"]):
        pb.append(f"[{nom}] TP : la fiche « à remplir » imprime des notes : {r['l']}")
    if not any("Ouvrage d’essai sur la grâce" in l[2] and l[3] == "P. ESSAI" for l in r["l"]) or "P. RESPONSABLE" not in r["texte"]:
        pb.append(f"[{nom}] TP : sujet, directeur ou responsable absents : {r['l']}")
    # avec les notes
    pg.evaluate("""() => { document.querySelector('dialog input[name="tpfv"][value="0"]').checked = true; document.querySelector('dialog [data-tpf="imp"]').click(); }""")
    pg.wait_for_timeout(300)
    r = lignes_impr(pg)
    if [l[4] for l in r["l"]] != ["—", "14,5"] or "moyenne 14,5" not in r["texte"]:
        pb.append(f"[{nom}] TP : notes du compte rendu fausses : {[l[4] for l in r['l']]}")
    # L2 : pas de compte rendu ; TP de matière n° 4 avec la note sous le minimum
    pg.evaluate("""() => { const a = document.querySelector('dialog [data-tpf="an"]'); a.value = '2'; a.dispatchEvent(new Event('change')); }""")
    opts = pg.evaluate("[...document.querySelectorAll('dialog [data-tpf=\"tr\"] option')].map(o => o.textContent)")
    if "Compte rendu de lecture" not in opts:  # en 2026-2027, toutes les classes font le compte rendu (réglage cr_tous)
        pb.append(f"[{nom}] TP : le compte rendu n’est pas proposé en L2 en 2026-2027 : {opts}")
    i = next((k for k, o in enumerate(opts) if o == "TP de matière n° 4"), None)
    if i is None:
        pb.append(f"[{nom}] TP : « TP de matière n° 4 » absent en L2 : {opts}")
    else:
        pg.evaluate(f"""() => {{ const s = document.querySelector('dialog [data-tpf="tr"]'); s.value = '{i}'; s.dispatchEvent(new Event('change'));
            document.querySelector('dialog [data-tpf="imp"]').click(); }}""")
        pg.wait_for_timeout(300)
        r = lignes_impr(pg)
        if len(r["l"]) != 1 or r["l"][0][2] != "Dogmatique : La Trinité" or r["l"][0][4] != "8" or "sous 10 : 1" not in r["texte"]:
            pb.append(f"[{nom}] TP de matière : ligne fausse : {r['l']}")
    pg.evaluate("document.querySelector('dialog [data-tpf=\"fermer\"]').click()")


def essai(largeur, nom):
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_context(viewport={"width": largeur, "height": 900}, service_workers="block").new_page()
        err = []
        pg.on("pageerror", lambda e: err.append(str(e)))
        pg.on("dialog", lambda d: d.dismiss())
        pg.add_init_script(FAUSSE)
        pg.route("**/*", lambda r: r.continue_() if r.request.url.startswith(f"http://127.0.0.1:{PORT}") else r.fulfill(status=204, body=""))
        pg.goto(f"http://127.0.0.1:{PORT}/index.html", wait_until="domcontentloaded")
        pg.wait_for_timeout(1800)
        pg.evaluate("async (p) => { state.profil = eval('(' + p + ')'); await chargerMorceau('membre'); }", PREFET)
        pg.evaluate(DONNEES)
        essai_tp(pg, nom)
        for x in err:
            pb.append(f"[{nom}] erreur JavaScript : {x[:160]}")
        b.close()


try:
    essai(380, "telephone")
    essai(1280, "ordinateur")
finally:
    srv.shutdown()
lignes = ["## Fiches ajoutées le 9 décembre", ""]
lignes.append("- ✅ fiche de notes d’un travail pratique (classe, travail, sujets, directeurs, notes ou à remplir) (téléphone et ordinateur)." if not pb else f"- ❌ {len(pb)} problème(s) :")
lignes += [f"  - {x}" for x in pb]
texte = "\n".join(lignes)
print(texte)
if os.environ.get("GITHUB_STEP_SUMMARY"):
    open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8").write(texte + "\n")
sys.exit(1 if pb else 0)
