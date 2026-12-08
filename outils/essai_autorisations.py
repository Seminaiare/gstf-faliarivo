#!/usr/bin/env python3
"""GSTF · Garde-fou : règles du Père Préfet du 8 décembre 2026 (documents, écran, journal ; fichier SQL 276).

Le site est servi en local avec la FAUSSE base (fausse_base_essai.js) : rien n'est lu ni écrit dans la vraie.
Vérifie, sur téléphone (380 px) et sur ordinateur :
  - un étudiant, un professeur ou le Recteur qui veut imprimer ou télécharger un document de son portail,
    de l'emploi du temps ou de l'Administration doit d'abord avoir l'autorisation (doc_autorise) ;
    sinon le bouton ne fait rien et propose « Demander l'autorisation » (doc_demander) ;
  - avec l'autorisation, le bouton marche, une fois ; le Père Préfet et le secrétariat n'en ont pas besoin ;
  - un professeur autorisé qui exporte des notes donne la raison du journal, puis le document sort une fois ;
  - un relevé ou une attestation garde sa propre validation (pas de nouvelle demande) ;
  - un visiteur voit l'emploi du temps mais ne l'imprime pas ;
  - le Père Préfet et le secrétariat voient les demandes dans « À faire aujourd'hui » et les accordent (doc_decider) ;
  - l'écran d'un portail : filigrane au nom de la personne, copie refusée, Ctrl+P refusé ; rien de cela pour le Père Préfet ;
  - le journal des exports : lu par le Préfet, le Recteur et le secrétariat ; personne ne l'efface ;
    le Préfet et le secrétariat peuvent seulement y ajouter une ligne de correction ;
  - aucune erreur JavaScript.
Usage : python3 outils/essai_autorisations.py [dossier du dépôt]"""
import functools, http.server, os, sys, threading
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

P = lambda role, typ="enseignant", pre="Essai": "{type:'%s',role:'%s',id:'%s1',email:'x@gstf-faliarivo.ovh',nom:'TESTEUR',prenoms:'%s'}" % (typ, role, role or typ, pre)
PREFET, SECR, RECTEUR, PROF = P("prefet"), P("secretariat"), P("recteur"), P("", pre="Professeur")
ETU = "{type:'etudiant',id:7,annee:2,email:'etu@exemple.mg',nom:'TESTEUR',prenoms:'Etudiant'}"

AJOUT = """(zid, id, txt) => { const z = document.getElementById(zid); const o = document.getElementById(id); o && o.remove();
    const b = document.createElement('button'); b.type = 'button'; b.id = id; b.textContent = txt;
    b.onclick = () => { window.__fait = (window.__fait || 0) + 1; }; z.prepend(b); }"""


def nb(pg, n):
    return pg.evaluate(f"window.__appels.filter(a => a.rpc === '{n}').length")


def cliquer(pg, id):
    pg.evaluate(f"() => {{ window.__fait = 0; document.getElementById('{id}').click(); }}")
    pg.wait_for_timeout(450)
    return pg.evaluate("window.__fait"), pg.locator("#docDlg").count()


def fermer(pg):
    pg.evaluate("() => { const d = document.getElementById('docDlg'); d && d.remove(); }")


def essai(largeur, nom):
    with sync_playwright() as p:
        b = p.chromium.launch()
        c = b.new_context(viewport={"width": largeur, "height": 860}, service_workers="block")
        pg = c.new_page()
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
        aj = lambda z, i, t: pg.evaluate(f"({AJOUT})('{z}', '{i}', '{t}')")
        aj("panel-etudiant", "eDoc", "🖨 Imprimer mes absences")
        aj("panel-etudiant", "eRel", "Imprimer le relevé")
        aj("panel-professeur", "pPres", "Imprimer la fiche de présence")
        aj("panel-emploi", "edtImp", "🖨 Imprimer la semaine")
        aj("panel-admin", "aXls", "📥 Excel")

        # 1. étudiant sans autorisation : rien ne sort, la demande part
        pg.evaluate(f"() => {{ state.profil = {ETU}; window.__DOC_REFUS = true; }}")
        fait, dlg = cliquer(pg, "eDoc")
        if fait or not dlg:
            pb.append(f"[{nom}] étudiant sans autorisation : document sorti ({fait}) ou pas de demande proposée")
        else:
            avant = nb(pg, "doc_demander")
            pg.click('#docDlg [data-doc="oui"]')
            pg.wait_for_timeout(400)
            a = pg.evaluate("window.__appels.filter(a => a.rpc === 'doc_demander').pop()")
            if nb(pg, "doc_demander") != avant + 1 or not a or not a["a"]["p_doc"].startswith("etudiant:"):
                pb.append(f"[{nom}] « Demander l'autorisation » n'envoie pas la demande ({a})")
        fermer(pg)
        # une demande en attente : on le dit, sans seconde demande
        pg.evaluate("() => { window.__DOC_MES = [{doc: 'edt', statut: 'attente', demande_le: new Date().toISOString(), motif: ''}]; state.profil = " + PROF + "; }")
        fait, dlg = cliquer(pg, "edtImp")
        if fait or not dlg or "attend" not in pg.inner_text("#docDlg") or pg.locator('#docDlg [data-doc="oui"]').count():
            pb.append(f"[{nom}] une demande en attente n'est pas signalée (ou peut être refaite)")
        fermer(pg)
        pg.evaluate("window.__DOC_MES = []")
        # 2. avec l'autorisation : le bouton marche une fois
        pg.evaluate(f"() => {{ state.profil = {ETU}; window.__DOC_REFUS = false; }}")
        fait, dlg = cliquer(pg, "eDoc")
        if fait != 1 or dlg:
            pb.append(f"[{nom}] étudiant autorisé : document sorti {fait} fois (attendu 1)")
        # 2 bis. un professeur autorisé qui exporte des notes : l'autorisation, puis la raison du journal, puis le document, une fois
        pg.evaluate(f"() => {{ state.profil = {PROF}; window.__DOC_REFUS = false; }}")
        aj("panel-professeur", "pNotes", "📥 Excel des notes")
        pg.evaluate("() => { window.__fait = 0; document.getElementById('pNotes').click(); }")
        pg.wait_for_timeout(600)
        if not pg.locator("#confDlg").count():
            pb.append(f"[{nom}] professeur autorisé : la raison du journal n'est pas demandée")
        else:
            pg.fill("#confDlg textarea", "Conseil des formateurs")
            pg.click('#confDlg [data-conf="oui"]')
            pg.wait_for_timeout(700)
            if pg.evaluate("window.__fait") != 1:
                pb.append(f"[{nom}] professeur autorisé : après la raison, le document sort {pg.evaluate('window.__fait')} fois (attendu 1)")
        pg.evaluate("() => { const d = document.getElementById('confDlg'); d && d.remove(); }")
        pg.evaluate(f"() => {{ state.profil = {ETU}; }}")
        # 3. un relevé garde sa propre validation
        pg.evaluate("window.__DOC_REFUS = true")
        avant = nb(pg, "doc_autorise")
        fait, dlg = cliquer(pg, "eRel")
        if fait != 1 or dlg or nb(pg, "doc_autorise") != avant:
            pb.append(f"[{nom}] le relevé passe par une nouvelle autorisation")
        # 4. le Recteur dans l'Administration : autorisation demandée ; le Préfet et le secrétariat : jamais
        pg.evaluate(f"() => {{ state.profil = {RECTEUR}; }}")
        fait, dlg = cliquer(pg, "aXls")
        if fait or not dlg:
            pb.append(f"[{nom}] le Recteur exporte sans autorisation")
        fermer(pg)
        for prof, qui in ((PREFET, "le Père Préfet"), (SECR, "le secrétariat")):
            pg.evaluate(f"() => {{ state.profil = {prof}; }}")
            fait, dlg = cliquer(pg, "aXls")
            if fait != 1 or dlg:
                pb.append(f"[{nom}] {qui} doit demander une autorisation")
            fermer(pg)
        # 5. professeur : fiche de présence (clé « presence ») ; visiteur : emploi du temps refusé
        pg.evaluate(f"() => {{ state.profil = {PROF}; }}")
        cliquer(pg, "pPres")
        pg.click('#docDlg [data-doc="oui"]')
        pg.wait_for_timeout(400)
        a = pg.evaluate("window.__appels.filter(a => a.rpc === 'doc_demander').pop()")
        if not a or a["a"]["p_doc"] != "presence":
            pb.append(f"[{nom}] la fiche de présence n'est pas demandée sous la clé « presence » ({a and a['a']})")
        fermer(pg)
        pg.evaluate("() => { state.profil = null; }")
        fait, dlg = cliquer(pg, "edtImp")
        if fait or dlg:
            pb.append(f"[{nom}] un visiteur imprime l'emploi du temps (ou reçoit une demande impossible)")
        # 6. « À faire aujourd'hui » : les demandes, et « Accorder »
        pg.evaluate("""() => { window.__DOC_ATTENTE = [{id: 41, demandeur_nom: 'Etudiant TESTEUR', demandeur_type: 'etudiant', doc: 'edt',
            libelle: 'Emploi du temps · Imprimer la semaine', ecran: 'Emploi du temps', demande_le: new Date().toISOString()}]; }""")
        for prof, qui, doit in ((SECR, "le secrétariat", True), (RECTEUR, "le Recteur", False)):
            pg.evaluate(f"() => {{ state.profil = {prof}; }}")
            t = pg.evaluate("""async () => { const d = document.createElement('div'); d.id = 'essCarte'; document.body.appendChild(d);
                await aFaireCarte(d, true); await new Promise(r => setTimeout(r, 500)); return d.innerText; }""")
            if doit and "Autorisation demandée" not in t:
                pb.append(f"[{nom}] {qui} ne voit pas la demande d'autorisation")
            if not doit and "Autorisation demandée" in t:
                pb.append(f"[{nom}] {qui} voit les demandes d'autorisation (réservé au Préfet et au secrétariat)")
            if doit and "Autorisation demandée" in t:
                avant = nb(pg, "doc_decider")
                pg.evaluate("document.querySelector('#essCarte [data-doc-oui]').click()")
                pg.wait_for_timeout(400)
                a = pg.evaluate("window.__appels.filter(a => a.rpc === 'doc_decider').pop()")
                if nb(pg, "doc_decider") != avant + 1 or not a["a"]["p_accorder"] or a["a"]["p_id"] != 41:
                    pb.append(f"[{nom}] « Accorder » n'envoie pas la décision ({a})")
            pg.evaluate("document.getElementById('essCarte').remove()")
        pg.evaluate("window.__DOC_ATTENTE = []")
        # 7. l'écran d'un portail
        pg.evaluate(f"() => {{ state.profil = {ETU}; DOC_PERMIS_JUSQU = 0; showTab('etudiant'); }}")
        pg.wait_for_timeout(1300)
        fil = pg.evaluate("(document.getElementById('gstfFiligrane') || {}).textContent || ''")
        if "Etudiant TESTEUR" not in fil:
            pb.append(f"[{nom}] pas de filigrane au nom de l'étudiant")
        bloque = pg.evaluate("""() => { const e = new Event('copy', {bubbles: true, cancelable: true}); document.querySelector('#panel-etudiant').dispatchEvent(e);
            const k = new KeyboardEvent('keydown', {key: 'p', ctrlKey: true, bubbles: true, cancelable: true}); document.dispatchEvent(k);
            return [e.defaultPrevented, k.defaultPrevented, document.body.classList.contains('gstf-noprint')]; }""")
        if bloque != [True, True, True]:
            pb.append(f"[{nom}] copie, Ctrl+P ou impression du navigateur non bloqués pour un étudiant ({bloque})")
        pg.evaluate(f"() => {{ state.profil = {PREFET}; }}")
        pg.wait_for_timeout(1300)
        if pg.locator("#gstfFiligrane").count() or pg.evaluate("document.body.classList.contains('gstf-protege') || document.body.classList.contains('gstf-noprint')"):
            pb.append(f"[{nom}] l'écran du Père Préfet est protégé comme celui des autres")
        # 8. le journal : lu par les trois, jamais effacé ; correction par le Préfet et le secrétariat
        pg.evaluate("() => { AIDE_PERSO_CLE = '__essai__'; return aideOuvrir(); }")
        pg.wait_for_timeout(1200)
        pg.evaluate("""() => { if (sb.__cj) return; const rpc = sb.rpc.bind(sb); sb.__cj = true;
            sb.rpc = (n, a) => n === 'conf_lire' ? (window.__appels.push({rpc: n, a}), Promise.resolve({data: [{id: 5, le: new Date().toISOString(), role: 'secretariat',
              ecran: 'Étudiants à suivre', geste: 'Excel', raison: 'Conseil des formateurs'}], error: null})) : rpc(n, a); }""")
        for prof, qui, corr in ((PREFET, "le Père Préfet", True), (SECR, "le secrétariat", True), (RECTEUR, "le Recteur", False)):
            pg.evaluate(f"() => {{ state.profil = {prof}; return confJournalOuvrir(); }}")
            pg.wait_for_timeout(300)
            t = pg.inner_text("#aideRes")
            if "Conseil des formateurs" not in t:
                pb.append(f"[{nom}] {qui} ne lit pas le journal")
            if "Effacer" in t or "Annoter" in t:
                pb.append(f"[{nom}] {qui} peut effacer ou modifier le journal")
            if corr != bool(pg.locator("#aideRes [data-cj-corr]").count()):
                pb.append(f"[{nom}] {qui} : bouton « Ajouter une correction » {'absent' if corr else 'présent'}")
        for x in err:
            pb.append(f"[{nom}] erreur JavaScript : {x[:160]}")
        b.close()


try:
    essai(380, "telephone")
    essai(1280, "ordinateur")
finally:
    srv.shutdown()
lignes = ["## Documents, écran et journal (règles du 8 décembre 2026)", ""]
lignes.append("- ✅ autorisation avant d’imprimer ou de télécharger (étudiant, professeur, Recteur ; pas le Préfet ni le secrétariat) ; relevés à part ; visiteur sans impression ; demandes accordées dans « À faire » ; filigrane, copie et Ctrl+P bloqués ; journal jamais effacé, corrections seulement (téléphone et ordinateur)." if not pb else f"- ❌ {len(pb)} problème(s) :")
lignes += [f"  - {x}" for x in pb]
print("\n".join(lignes))
sys.exit(1 if pb else 0)
