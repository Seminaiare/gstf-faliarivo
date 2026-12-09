#!/usr/bin/env python3
"""GSTF · Garde-fou : « Ce qui manque » à la carte d’étudiant, palier 1 (v886).

Le site est servi en local avec la FAUSSE base : rien n’est lu ni écrit dans la vraie.
Vérifie, sur téléphone et sur ordinateur :
  1. Administration › Étudiants : la colonne « Ce qui manque (carte) » n’est vue que par le Préfet, le secrétariat
     et le Recteur ; un autre administrateur ne la voit pas.
  2. Une seule règle : photo, date de naissance, lieu de naissance, matricule ; « 🎉 Tout est en ordre » sinon ;
     les étudiants retirés (partis, en stage) ne comptent pas dans « X sur Y ».
  3. Le filtre « Seulement les cartes incomplètes ».
  4. La liste Word : seulement les concernés, la date limite du 22 décembre 2026 en tête, « Tout est en ordre : X sur Y »
     en bas, et la consigne de ne jamais l’afficher ni la lire en classe.
  5. La fiche d’examen Word : l’étudiant non autorisé est retiré de la feuille ; il est seul sur la liste à part
     « Non autorisés à l’examen », avec le motif.
  6. (v887) L’étudiant voit sa carte : ce qui lui manque, ou « 🎉 Félicitations, tout est en ordre ! » ; et, dans Mes absences,
     l’alerte quand il ne reste qu’une séance (2 h) avant la limite d’absences pour l’examen.
  7. (v892) L’enseignant marque une absence « excusée » (motif obligatoire, trace : qui et quand) ; elle ne compte plus
     dans la limite d’absences pour l’examen.
La bibliothèque docx vient du réseau (comme sur le site) ; DOCX_LOCAL=<fichier> la sert depuis l’ordinateur.
Usage : python3 outils/essai_ce_qui_manque.py [dossier du dépôt]"""
import functools, http.server, io, os, sys, threading, zipfile
from playwright.sync_api import sync_playwright

RACINE = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
FAUSSE = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "fausse_base_essai.js"), encoding="utf-8").read()
DOCX_LOCAL = os.environ.get("DOCX_LOCAL")
pb = []

ETU = """[
 {id:9101,nom:'ESSAI',prenoms:'Complet',annee:1,origine:'Antsirabe',actif:true,photo:'p/1.jpg',date_naissance:'2000-01-01',lieu_naissance:'Antsirabe',matricule:'M-1',numero:1,carte_code:'a'},
 {id:9102,nom:'ESSAI',prenoms:'Sansphoto',annee:1,origine:'Antsirabe',actif:true,photo:null,date_naissance:'2000-01-02',lieu_naissance:'Ambanja',matricule:'M-2',numero:2,carte_code:'b'},
 {id:9103,nom:'ESSAI',prenoms:'Sanslieu',annee:1,origine:'Mahajanga',actif:true,photo:'p/3.jpg',date_naissance:'2000-01-03',lieu_naissance:'',matricule:null,numero:null,carte_code:'c'},
 {id:9104,nom:'ESSAI',prenoms:'Parti',annee:1,origine:'Mahajanga',actif:false,photo:null,date_naissance:null,lieu_naissance:null,matricule:null,numero:4,carte_code:'d'}]"""

# 3 séances de 2 h d’absence pour « Sansphoto » : 6 h > 4 h permises sur 30 → non autorisé
BASE = """() => { const q = d => { const o = {eq: () => o, neq: () => o, order: () => o, then: (r, j) => Promise.resolve({data: d, error: null}).then(r, j)}; return o; };
  const f = sb.from.bind(sb); sb.from = t => t === 'presences' ? {select: () => q([{etudiant_id: 9102, date_seance: '2026-10-01'}, {etudiant_id: 9102, date_seance: '2026-10-08'}, {etudiant_id: 9102, date_seance: '2026-10-15'}])}
    : t === 'seances' ? {select: () => q([{date_seance: '2026-10-01', duree: 2}, {date_seance: '2026-10-08', duree: 2}, {date_seance: '2026-10-15', duree: 2}])} : f(t); }"""


def texte_docx(chemin):
    with zipfile.ZipFile(chemin) as z:
        x = z.read("word/document.xml").decode("utf-8")
    import re
    return re.sub(r"<[^>]+>", "", x.replace("</w:p>", "\n"))


class Silence(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Silence, directory=RACINE))
PORT = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()


def route(r):
    u = r.request.url
    if u.startswith(f"http://127.0.0.1:{PORT}"):
        return r.continue_()
    if "docx@8.5.0" in u:
        if DOCX_LOCAL:
            return r.fulfill(status=200, body=open(DOCX_LOCAL, "rb").read(), headers={"content-type": "application/javascript", "access-control-allow-origin": "*"})
        return r.continue_()
    return r.fulfill(status=204, body="")


def essai(largeur, nom):
    with sync_playwright() as p:
        b = p.chromium.launch()
        c = b.new_context(viewport={"width": largeur, "height": 900}, service_workers="block", accept_downloads=True)
        pg = c.new_page()
        err = []
        pg.on("pageerror", lambda e: err.append(str(e)))
        pg.on("dialog", lambda d: d.dismiss())
        pg.add_init_script(FAUSSE)
        pg.route("**/*", route)
        pg.goto(f"http://127.0.0.1:{PORT}/index.html", wait_until="domcontentloaded")
        pg.wait_for_timeout(1800)
        pg.evaluate("() => { window.__ETU = " + ETU + "; }")
        voir = lambda: pg.evaluate("!!document.querySelector('#admStuBody') && !!document.querySelector('#admStuBody').closest('table').querySelector('th[data-cm]')")

        # 1. qui voit la colonne
        for qui, profil, attendu in (
                ("Préfet", {"type": "enseignant", "role": "prefet", "id": 1, "email": "prefet@exemple.invalid", "nom": "ESSAI", "prenoms": "Préfet"}, True),
                ("Recteur", {"type": "enseignant", "role": "recteur", "id": 2, "email": "recteur@exemple.invalid", "nom": "ESSAI", "prenoms": "Recteur"}, True),
                ("Économe", {"type": "enseignant", "role": "econome", "id": 3, "email": "econome@exemple.invalid", "nom": "ESSAI", "prenoms": "Économe"}, False),
                ("Secrétariat", {"type": "enseignant", "role": "secretariat", "id": 4, "email": "secr@exemple.invalid", "nom": "ESSAI", "prenoms": "Secrétaire"}, True)):
            pg.evaluate("p => { state.profil = p; }", profil)
            pg.evaluate("async () => { if (typeof chargerEspace == 'function') await chargerEspace(); }")
            pg.evaluate("() => { state.adminStudents = JSON.parse(JSON.stringify(window.__ETU)); document.querySelector('#adm-etudiants').hidden = false; "
                        "document.querySelector('#admYear').value = '0'; document.querySelector('#admSearch').value = ''; CM.seul = false; renderAdminStudents(); }")
            pg.wait_for_timeout(300)
            v = voir()
            barre = pg.evaluate("!!document.querySelector('#cmBarre')")
            if v != attendu or barre != attendu:
                pb.append(f"[{nom}] {qui} : colonne « Ce qui manque » {'absente' if attendu else 'visible'} (attendu : {'visible' if attendu else 'cachée'})")

        # 2. la règle et le compte (profil Secrétariat, le dernier)
        lignes = pg.evaluate("[...document.querySelectorAll('#admStuBody tr')].map(t => t.innerText.replace(/\\s+/g, ' '))")
        tout = " | ".join(lignes)
        if "Manque : photo" not in tout:
            pb.append(f"[{nom}] la photo manquante n’est pas dite")
        if "Manque : lieu de naissance, matricule" not in tout:
            pb.append(f"[{nom}] le lieu de naissance et le matricule manquants ne sont pas dits")
        if "Tout est en ordre" not in tout:
            pb.append(f"[{nom}] pas de « 🎉 Tout est en ordre » pour la carte complète")
        compte = pg.evaluate("(document.querySelector('#cmCompte') || {}).innerText || ''")
        if "1 sur 3" not in compte or "22 décembre 2026" not in compte:
            pb.append(f"[{nom}] compte « Cartes en ordre » faux (le retiré compte-t-il ?) : {compte!r}")

        # 3. le filtre
        pg.evaluate("document.querySelector('#cmSeul').click()")
        pg.wait_for_timeout(200)
        n = pg.evaluate("document.querySelectorAll('#admStuBody tr[data-sid]').length")
        if n != 2:
            pb.append(f"[{nom}] le filtre « Seulement les cartes incomplètes » montre {n} ligne(s) (attendu : 2)")
        pg.evaluate("document.querySelector('#cmSeul').click()")

        # 4. la liste Word
        try:
            with pg.expect_download(timeout=30000) as d:
                pg.evaluate("document.querySelector('#cmWord').click()")
            t = texte_docx(d.value.path())
            for attendu in ("22 décembre 2026", "Tout est en ordre : 1 sur 3", "Sansphoto", "Sanslieu", "Ne pas afficher ni lire en classe"):
                if attendu not in t:
                    pb.append(f"[{nom}] liste Word des cartes : « {attendu} » absent")
            for interdit in ("Complet", "Parti"):
                if interdit in t:
                    pb.append(f"[{nom}] liste Word des cartes : « {interdit} » ne devrait pas y être")
        except Exception as e:
            pb.append(f"[{nom}] liste Word des cartes non produite : {str(e)[:120]}")

        # 5. la fiche d’examen
        pg.evaluate(BASE)
        try:
            pg.evaluate("document.querySelector('#cmExamen').click()")
            pg.wait_for_timeout(300)
            pg.select_option("#cmxSem", "1")
            pg.select_option("#cmxCours", "1METH")
            fichiers = []
            pg.on("download", lambda dl: fichiers.append(dl))
            pg.click("#cmxFaire")
            pg.wait_for_timeout(6000)
            noms = {f.suggested_filename: f for f in fichiers}
            fiche = [f for k, f in noms.items() if not k.endswith("_non_autorises.docx")]
            non = [f for k, f in noms.items() if k.endswith("_non_autorises.docx")]
            if not fiche or not non:
                pb.append(f"[{nom}] fiche d’examen : fichiers reçus {sorted(noms)} (attendu : la fiche et la liste à part)")
            else:
                tf, tn = texte_docx(fiche[0].path()), texte_docx(non[0].path())
                if "Sansphoto" in tf:
                    pb.append(f"[{nom}] fiche d’examen : l’étudiant non autorisé est encore sur la feuille")
                for a in ("Complet", "Sanslieu", "Note /20", "Signature", "Observation", "25 janvier 2027"):
                    if a not in tf:
                        pb.append(f"[{nom}] fiche d’examen : « {a} » absent")
                if "Parti" in tf:
                    pb.append(f"[{nom}] fiche d’examen : un étudiant retiré est sur la feuille")
                if "Sansphoto" not in tn or "Complet" in tn or "Non autorisé" not in tn:
                    pb.append(f"[{nom}] liste « Non autorisés à l’examen » fausse")
        except Exception as e:
            pb.append(f"[{nom}] fiche d’examen non produite : {str(e)[:160]}")

        # 6. v887 : l’étudiant voit son propre bloc (carte) et l’alerte d’examen à une séance de la limite
        for prenom, fiche, attendu in (("Complet", "{id:9101,photo:'p/1.jpg',date_naissance:'2000-01-01',lieu_naissance:'Antsirabe',matricule:'M-1',numero:1}", "Félicitations, tout est en ordre"),
                                       ("Sansphoto", "{id:9102,photo:null,date_naissance:'2000-01-02',lieu_naissance:'Ambanja',matricule:'M-2',numero:2}", "il manque votre photo")):
            pg.evaluate("""([f]) => { const fiche = eval('(' + f + ')'); state.profil = {type: 'etudiant', id: fiche.id, email: 'e@exemple.invalid', nom: 'ESSAI', prenoms: 'Étudiant', annee: 1};
              const q = d => { const o = {eq: () => o, select: () => o, maybeSingle: () => Promise.resolve({data: d, error: null})}; return o; };
              if (!sb.__f0) sb.__f0 = sb.from.bind(sb); sb.from = t => t === 'etudiants' ? q(fiche) : sb.__f0(t);
              if (!sb.__r0) sb.__r0 = sb.rpc.bind(sb); sb.rpc = (n, a) => n === 'mes_heures_absence' ? Promise.resolve({data: [{cours_id: '1METH', heures_absence: 2, heures_faites: 10}, {cours_id: '1LH', heures_absence: 0, heures_faites: 10}], error: null}) : sb.__r0(n, a); }""", [fiche])
            pg.evaluate("async () => { await chargerMorceau('portail'); const a = document.querySelector('#stuAbsences'); await renderMesAbsences(); await renderMaCarte(); }")
            pg.wait_for_timeout(300)
            bloc = pg.evaluate("(document.querySelector('#stuCarteOk') || {}).textContent || ''")
            if attendu not in bloc:
                pb.append(f"[{nom}] bloc de l’étudiant {prenom} : « {attendu} » absent ({bloc[:80]!r})")
            abs_ = pg.evaluate("(document.querySelector('#stuAbsences') || {}).textContent || ''")
            if "Attention à l’examen" not in abs_ or "Méthodologie" not in abs_ or "Livres historiques : encore" in abs_:
                pb.append(f"[{nom}] alerte d’examen fausse (2 h d’absence sur 4 permises en Méthodologie) : {abs_[:120]!r}")

        # 7. v892 : l’enseignant marque une absence « excusée », avec motif et trace ; elle ne compte plus pour l’examen
        pg.evaluate("""() => { state.profil = {type: 'enseignant', role: 'enseignant', id: 7, email: 'prof@exemple.invalid', nom: 'ESSAI', prenoms: 'Professeur'};
          state.roster = [{id: 9102, nom: 'ESSAI', prenoms: 'Sansphoto', numero: 2}];
          const P = window.__PRES = [{etudiant_id: 9102, statut: 'A', date_seance: '2026-10-01', observation: null}, {etudiant_id: 9102, statut: 'A', date_seance: '2026-10-08', observation: null}];
          const q = (fin) => { const o = {f: [], eq(k, v) { o.f.push([k, v]); return o; }, in() { return o; }, order() { return o; }, select() { return o; }, then(r, j) { return Promise.resolve(fin(o)).then(r, j); }}; return o; };
          if (!sb.__f1) sb.__f1 = sb.from.bind(sb);
          sb.from = t => t !== 'presences' ? sb.__f1(t) : {
            select: () => q(() => ({data: P.filter(x => x.statut === 'A' || x.statut === 'E').map(x => ({...x})), error: null})),
            update: (v) => q((o) => { P.filter(x => o.f.every(([k, w]) => k === 'cours_id' || x[k] === w)).forEach(x => Object.assign(x, v)); return {data: null, error: null}; }) };
          const s = document.querySelector('#courseSelect'); if (s && ![...s.options].some(o => o.value === '1METH')) s.insertAdjacentHTML('beforeend', '<option value="1METH">Méthodologie</option>'); if (s) s.value = '1METH';
          window.prompt = () => 'Certificat médical'; }""")
        pg.evaluate("async () => { if (typeof chargerEspace == 'function') await chargerEspace(); }")
        if not pg.evaluate("typeof excuseBouton == 'function' && !!document.querySelector('#exBtn')"):
            pb.append(f"[{nom}] pas de bouton « Absences excusées » dans le Portail Professeur")
        pg.evaluate("async () => { await excuseDialogue(); }")
        pg.wait_for_timeout(400)
        pg.evaluate("() => document.querySelector('dialog [data-ex-excuser]').click()")
        pg.wait_for_timeout(800)
        P = pg.evaluate("window.__PRES")
        e = [x for x in P if x["statut"] == "E"]
        if len(e) != 1 or not e[0]["observation"].startswith("Excusée : Certificat médical (Professeur ESSAI"):
            pb.append(f"[{nom}] absence excusée mal enregistrée (motif et trace) : {P}")
        pg.evaluate("document.querySelectorAll('dialog[open]').forEach(d => d.close())")
        # elle ne compte plus pour l’examen (une seule absence « A » de 2 h reste)
        R = pg.evaluate("""async () => { const P = window.__PRES; const q = d => { const o = {eq: () => o, neq: () => o, order: () => o, then: (r, j) => Promise.resolve({data: d, error: null}).then(r, j)}; return o; };
          const f = sb.from; sb.from = t => t === 'presences' ? {select: () => ({eq: () => ({eq: () => q(P.filter(x => x.statut === 'A'))})})} : t === 'seances' ? {select: () => q([{date_seance: '2026-10-01', duree: 2}, {date_seance: '2026-10-08', duree: 2}])} : f(t);
          state.adminStudents = JSON.parse(JSON.stringify(window.__ETU)); const r = await cmExamenDonnees(C['1METH']); sb.from = f; return r.oui.concat(r.non).filter(x => x.t.id === 9102).map(x => x.h); }""")
        if R != [2]:
            pb.append(f"[{nom}] l’absence excusée compte encore pour l’examen (heures comptées : {R})")

        if err:
            pb.append(f"[{nom}] erreur JavaScript : {err[0][:200]}")
        b.close()


try:
    essai(1240, "ordinateur")
    essai(390, "telephone")
finally:
    srv.shutdown()

texte = "## « Ce qui manque » à la carte d’étudiant (palier 1)\n\n" + ("\n".join(f"- ❌ {x}" for x in pb) if pb else
        "- ✅ Colonne vue par le Préfet, le secrétariat et le Recteur seulement ; règle unique ; retirés exclus ; filtre ; "
        "liste Word (date limite, X sur Y, consigne de discrétion) ; fiche d’examen sans les non-autorisés et leur liste à part ; bloc de l’étudiant (carte, félicitations) et alerte d’examen à une séance de la limite ; absence excusée par l’enseignant (motif, trace), hors de la limite.")
print(texte)
if os.environ.get("GITHUB_STEP_SUMMARY"):
    with open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8") as f:
        f.write(texte + "\n")
sys.exit(1 if pb else 0)
