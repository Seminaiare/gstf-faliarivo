#!/usr/bin/env python3
"""GSTF · Essai de l'onglet « Emploi du temps » (v766 à v775, EDT1 et EDT4), dans un vrai navigateur.

Le site est servi en local avec la FAUSSE base (fausse_base_essai.js) : rien n'est lu ni
écrit dans Supabase. Vérifie, sur ordinateur et sur téléphone :
  - l'onglet s'ouvre sans erreur JavaScript et montre la semaine ;
  - visiteur : 1re année ; étudiant de 2e année : sa classe ; professeur : « Mes cours » ;
  - les séances affichées pour une semaine connue sont celles de DATA.EDT ;
  - la navigation d'une semaine à l'autre ;
  - administration, base absente : « Exécutez d'abord le fichier 229 » ;
  - (EDT1) administration et visiteur : les trois classes ; le samedi et le dimanche, la semaine
    suivante ; sur téléphone, un seul jour affiché à la fois, et les pastilles changent de jour ;
    volets de gestion rangés dans un seul encadré ; plus de texte technique ;
  - (EDT4) un conflit passé n'est plus bloquant ; « À régler » en tête avec « Régler » ;
  - (EDT2, 3, 5, 6, 7) « Aujourd’hui », cartes et créneaux libres, heures qui manquent, examens et
    jours sans cours dans la grille, écran du couloir ;
  - (v767) base installée, simulée : cours annulé barré, déplacé aux deux dates, changements,
    gestes de l'administration ; comparaison base / site identique sur le prévu.
Usage : python3 outils/essai_edt.py .
"""
import datetime, functools, http.server, os, sys, threading
# v1057 : conflit à venir, 21 jours après le jour de l'horloge des essais (fausse_base_essai.js, HORLOGE_ESSAI)
import re as _re
_HE = _re.search(r'HORLOGE_ESSAI="(\d{4}-\d\d-\d\d)', open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "fausse_base_essai.js"), encoding="utf-8").read()).group(1)
_CF = datetime.date.fromisoformat(_HE) + datetime.timedelta(days=21)
CONFLIT_J, CONFLIT_LUNDI = _CF.isoformat(), (_CF - datetime.timedelta(days=_CF.weekday())).isoformat()
from playwright.sync_api import sync_playwright

RACINE = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
FAUSSE = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "fausse_base_essai.js"), encoding="utf-8").read()
problemes, bons = [], []


class Silence(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


srv = http.server.ThreadingHTTPServer(("127.0.0.1", 8766), functools.partial(Silence, directory=RACINE))
threading.Thread(target=srv.serve_forever, daemon=True).start()

VUE = """async (profil) => {
  state.profil = profil; EDT_VUE = null; EDT_SEM = null; EDT_ETAT = null;
  showTab('emploi');
  for (let i = 0; i < 40 && !(document.querySelector('#edtApp') || {}).innerText; i++) await new Promise(r => setTimeout(r, 100));
  for (let i = 0; i < 40 && typeof renderEdtOnglet !== 'function'; i++) await new Promise(r => setTimeout(r, 100));
  await renderEdtOnglet();
  return document.querySelector('#edtApp').innerText;
}"""


def essai(largeur, nom):
    with sync_playwright() as p:
        b = p.chromium.launch()
        c = b.new_context(viewport={"width": largeur, "height": 900}, service_workers="block")
        pg = c.new_page()
        err = []
        pg.on("pageerror", lambda e: err.append(str(e)))
        pg.add_init_script(FAUSSE)

        def route(r):
            u = r.request.url
            if "supabase" in u and u.endswith(".js"):
                return r.fulfill(status=404, body="")
            if not u.startswith("http://127.0.0.1"):
                return r.fulfill(status=204, body="")
            return r.continue_()

        pg.route("**/*", route)
        pg.goto("http://127.0.0.1:8766/index.html", wait_until="domcontentloaded")
        pg.wait_for_timeout(2500)
        if not pg.query_selector("#tab-emploi"):
            problemes.append(f"[{nom}] bouton « Emploi du temps » absent du menu")
        t = pg.evaluate(VUE, None)
        if "Semaine du" not in t or "Toutes les classes" not in t:
            problemes.append(f"[{nom}] visiteur : la grille des trois classes n'est pas affichée ({t[:120]!r})")
        t = pg.evaluate("() => [edtSemaineDefaut('2026-12-06'), edtSemaineDefaut('2026-12-05'), edtSemaineDefaut('2026-12-04')]")
        if t != ["2026-12-07", "2026-12-07", "2026-11-30"]:
            problemes.append(f"[{nom}] EDT1 : semaine par défaut fausse le week-end ({t})")
        t = pg.evaluate("""async () => { state.profil = {type:'enseignant', role:'prefet', id:'rodolphe'}; EDT_VUE = null; EDT_SEM = '2026-10-05'; EDT_JOUR = null;
            await renderEdtOnglet(); const f = document.querySelector('#edtFeuille');
            const vis = [...f.querySelectorAll('.edt-jour .edt-jlbl')].filter(d => d.getBoundingClientRect().height > 0).length;
            const p = f.querySelectorAll('.edt-pas')[2]; if (p) p.click();
            const vis2 = [...f.querySelectorAll('.edt-jour')].filter(d => d.querySelector('.edt-jlbl').getBoundingClientRect().height > 0).map(d => d.dataset.j);
            return [f.innerText.slice(0, 40), vis, vis2, document.querySelector('#edtApp').innerText.includes('source affichée'), document.querySelectorAll('#edtApp > details#edtGestion').length,
                    [...f.querySelectorAll('.edt-tete span')].map(s => s.textContent).join('|')]; }""")
        if "Toutes les classes" not in t[0]:
            problemes.append(f"[{nom}] EDT1 : l'administration ne voit pas d'abord les trois classes ({t[0]!r})")
        if largeur < 640 and (t[1] != 1 or t[2] != ["2026-10-07"]):
            problemes.append(f"[{nom}] EDT1 : sur téléphone, un seul jour ne s'affiche pas, ou la pastille ne change pas de jour ({t[1]}, {t[2]})")
        if largeur >= 640 and (t[1] < 6 or "1re" not in t[5] and "année" not in t[5]):
            problemes.append(f"[{nom}] EDT1 : sur ordinateur, la grille de la semaine n'est pas complète ({t[1]} jours, en-têtes {t[5]!r})")
        if t[3]:
            problemes.append(f"[{nom}] EDT1 : le texte technique « source affichée » est encore visible")
        # Semaine connue : 5 octobre 2026, 2e année = 10 séances dans DATA.EDT
        t = pg.evaluate("""async () => { state.profil = {type:'etudiant', annee:2}; EDT_VUE = null; EDT_SEM = '2026-10-05';
            await renderEdtOnglet(); return [document.querySelectorAll('#edtFeuille li').length, document.querySelector('#edtApp').innerText,
              ['2026-10-05','2026-10-06','2026-10-07','2026-10-08','2026-10-09','2026-10-10'].reduce((n,j)=>n+(EDT[j]?EDT[j].y[2].filter(Boolean).length+(EDT[j].ev?1:0):0),0)]; }""")
        if t[0] != t[2]:
            problemes.append(f"[{nom}] étudiant de 2e année : {t[0]} lignes au lieu de {t[2]} (DATA.EDT)")
        if "Mariologie" not in t[1]:
            problemes.append(f"[{nom}] étudiant de 2e année : « Mariologie » absent de la semaine du 5 octobre")
        t = pg.evaluate("""async () => { document.querySelector('#edtSuiv').click(); await new Promise(r => setTimeout(r, 300));
            return EDT_SEM; }""")
        if t != "2026-10-12":
            problemes.append(f"[{nom}] semaine suivante : {t} au lieu de 2026-10-12")
        t = pg.evaluate("""async () => { state.profil = {type:'enseignant', role:'enseignant', id:'luca'}; EDT_VUE = null; EDT_SEM = '2026-10-19';
            await renderEdtOnglet(); return document.querySelector('#edtApp').textContent; }""")
        if "Mes cours" not in t or "Langue hébraïque biblique" not in t or "Mariologie" in t:
            problemes.append(f"[{nom}] professeur : « Mes cours » ne montre pas seulement ses cours")
        t = pg.evaluate("""async () => { state.profil = {type:'enseignant', role:'prefet', id:'rodolphe'}; EDT_VUE = null; EDT_ETAT = null;
            await renderEdtOnglet(); return document.querySelector('#edtApp').textContent; }""")
        if "fichier 229" not in t:
            problemes.append(f"[{nom}] administration : l'état de la base n'est pas indiqué")
        # v767 : base installée (réponses simulées), semaine du 7 décembre 2026, 1re année
        t = pg.evaluate("""async () => {
            const S = (id, cle, j, k, st, extra) => Object.assign({seance_id:id, classe:1, creneau:k, cours_id:cle, intitule:C[cle].nom,
              enseignant_id:C[cle].prof, enseignant_nom:null, statut:st, origine:'import', motif:null, change_le:null, exceptions:[],
              jour:j, debut:j+'T'+['08:00','10:00','14:30'][k-1]+':00', fin:j+'T'+['10:00','12:00','16:30'][k-1]+':00',
              prevu_debut:j+'T'+['08:00','10:00','14:30'][k-1]+':00', prevu_fin:j+'T'+['10:00','12:00','16:30'][k-1]+':00'}, extra||{});
            const lignes = [];
            ['2026-12-07','2026-12-08','2026-12-09','2026-12-11','2026-12-12'].forEach(j => EDT[j].y[1].forEach((v,i) => { if (v && !v.startsWith('~')) lignes.push(S(lignes.length+1, v, j, i+1, 'prevue')); }));
            lignes[0] = Object.assign(lignes[0], {statut:'annulee', motif:'Professeur malade', change_le:'2026-12-05T10:00:00+00:00', exceptions:['annule']});
            Object.assign(lignes[1], {statut:'deplacee', motif:'Visite', jour:'2026-12-08', debut:'2026-12-08T14:30:00', fin:'2026-12-08T16:30:00', exceptions:['deplace']});
            EDT_CTRL = null;
            window.__DB.edt_volume_horaire = [{cours_id:'1LH', intitule:'Livres historiques', classe:1, programme_h:30, placees_h:30, donnees_h:12, restantes_h:18}];
            window.__DB.edt_heures_professeurs = [{enseignant_id:'tongamana', nom:'P. Raymond TONGAMANA', mois:'2026-10-01', heures_payables:8, seances_payables:4, a_regulariser:0}];
            window.__DB.examens_calendrier = [{id:7, annee_academique:ANNEE, classe:1, cours_id:'1LH', intitule:null, jour:'2027-01-25', heure_debut:'08:00:00', heure_fin:'10:00:00', nature:'ecrit', salle:'Salle A'}];
            window.__DB.edt_surveillances = [];
            window.__DB.edt_semaines_types = [{id:1, libelle:'Semaine type S1'}];
            window.__DB.edt_periodes = []; window.__DB.edt_semaine_type_lignes = [{id:1, semaine_type_id:1, jour_semaine:1, creneau:1, classe:1, cours_id:'1LH', enseignant_id:'tongamana'}];
            sb.rpc = async (n) => n==='edt_etat_base' ? {data:{etape:9, seances:914, jours_compares:3, ecarts_14_jours:0, data_edt_retire:false}, error:null}
              : n==='edt_semaine' ? {data:lignes, error:null}
              : n==='edt_mes_changements' ? {data:[{id:1, titre:'Cours annulé', message:'Livres historiques du 07/12 — Professeur malade', classe:1, du_jour:false}], error:null}
              : n==='edt_etat' ? {data:{bloquants:1, avertissements:1, rattrapages_a_placer:2, lignes:[
                  {gravite:'bloquant', regle:'professeur_double', message:'P. Abdon RAFIDISON : deux cours au même moment', jour:'""" + CONFLIT_J + """', classe:1},
                  {gravite:'bloquant', regle:'professeur_double', message:'P. Abdon RAFIDISON : conflit déjà passé', jour:'2026-10-17', classe:1},
                  {gravite:'avertissement', regle:'volume_insuffisant', message:'Catéchèse (3e) : 24 h placées pour 30 h', jour:null, classe:3}]}, error:null}
              : n==='edt_a_verifier' ? {data:[{type:'sans_appel', cours_id:'1LH', intitule:'Livres historiques', classe:1, jour:'2026-10-12', message:'Séance prévue sans appel : cours fait sans appel ?'}], error:null}
              : n==='edt_sujets_attendus' ? {data:[{examen_id:7, intitule:'Livres historiques', classe:1, jour:'2027-01-25', date_limite:'2027-01-18', depose:false, etudiants:3}], error:null}
              : n==='edt_brouillons_annees' ? {data:[{id:9, libelle:'Fin du semestre', annee_id:'2026-2027', seances:42, du:'2027-01-18', au:'2027-01-29'}], error:null}
              : n==='edt_brouillons' ? {data:[{id:9, libelle:'Fin du semestre', seances:42, du:'2027-01-18', au:'2027-01-29'}], error:null}
              : n==='edt_exceptions_semaine' ? {data:[{id:1, type:'annule', motif:'Professeur malade', intitule:'Livres historiques', classe:1, prevu_debut:'2026-12-07T08:00:00', auteur_nom:'Essai', retiree:false}], error:null}
              : {data:null, error:null};
            state.profil = {type:'enseignant', role:'prefet', id:'rodolphe'}; EDT_VUE = {classe:1}; EDT_SEM = '2026-12-07'; EDT_ETAT = null;
            await renderEdtOnglet();
            const box = document.querySelector('#edtApp');
            return [box.textContent, box.querySelectorAll('.edt-l [data-ok]').length, box.querySelectorAll('#edtMOk').length,
                    [...box.querySelectorAll('.edt-l span[style*=line-through]')].length, (document.querySelector('#edtARegler') || {}).innerText || ''];
        }""")
        if "annulé" not in t[0] or "Professeur malade" not in t[0]:
            problemes.append(f"[{nom}] v767 : le cours annulé et son motif ne s'affichent pas")
        if "déplacé au" not in t[0] or "déplacé (prévu" not in t[0]:
            problemes.append(f"[{nom}] v767 : le cours déplacé n'apparaît pas aux deux dates")
        if t[3] < 2:
            problemes.append(f"[{nom}] v767 : annulé et ancienne date non barrés ({t[3]})")
        if "Changements" not in t[0] or t[1] < 5 or t[2] != 1:
            problemes.append(f"[{nom}] v767 : encadré des changements ou gestes de l'administration absents")
        if "État de l’emploi du temps" not in t[0] or "1 bloquant(s)" not in t[0] or "RAFIDISON" not in t[0]:
            problemes.append(f"[{nom}] v768 : le tableau « État de l’emploi du temps » ne s’affiche pas")
        if "1 déjà passé" not in t[0] or "conflit déjà passé" in t[4] or "Régler" not in t[4] or str(int(CONFLIT_J[8:])) not in t[4]:
            problemes.append(f"[{nom}] EDT4 : conflits passés encore bloquants, ou « À régler » absent en tête ({t[4][:120]!r})")
        # EDT2, EDT3, EDT5, EDT6, EDT7 : cartes, créneaux libres, heures qui manquent, examens et jours sans cours, écran du couloir
        tn = pg.evaluate("""async () => {
            const R = {};
            window.__DB.edt_volume_horaire = [{cours_id:'1LH', intitule:'Livres historiques', classe:1, programme_h:30, placees_h:30, donnees_h:12, restantes_h:18},
              {cours_id:'1JN', intitule:'Quatrième Évangile', classe:1, programme_h:30, placees_h:2, donnees_h:2, restantes_h:28}];
            window.__DB.edt_examens = [{examen_id:1, classe:1, cours_id:'1LH', intitule:'Livres historiques', jour:'2026-12-09', debut:'2026-12-09T14:30:00', fin:'2026-12-09T16:30:00', nature:'ecrit', salle:'Salle A'}];
            window.__DB.edt_jours_sans_cours = [{id:1, date:'2026-12-10', moment:'journee', motif:'Récollection du séminaire', categorie:'interne', statut:'valide'}];
            EDT_VOL = null; EDT_SEM = '2026-12-07'; await renderEdtOnglet();
            const box = document.querySelector('#edtApp');
            R.manque = box.textContent.includes('il manque 28 h');
            R.barres = !!box.querySelector('#edtBarres .edt-barre');
            R.examen = box.textContent.includes('📝 Examen');
            R.sans = box.textContent.includes('Récollection du séminaire');
            R.cartes = box.querySelectorAll('.edt-carte details summary .edt-nom').length;
            R.court = edtProfCourt('P. Raymond TONGAMANA') + '|' + edtProfCourt('Sr. Marie Claire RAZAFY');
            R.creneaux = box.querySelectorAll('.edt-jour[data-j="2026-12-07"] .edt-cr').length;
            const rpc0 = sb.rpc; sb.rpc = async (n, a) => n === 'edt_creneaux_libres' ? {data:[{jour:'2026-12-15', creneau:2}], error:null} : rpc0(n, a);
            const li = box.querySelector('.edt-l[data-id]:not([data-id=""])'); li.querySelector('details').open = true;
            li.querySelector('[data-libres]').click(); for (let i = 0; i < 20 && !li.querySelector('[data-pose]'); i++) await new Promise(r => setTimeout(r, 50));
            const pose = li.querySelector('[data-pose]'); if (pose) pose.click();
            R.libre = (li.querySelector('[data-d]') || {}).value + '|' + (li.querySelector('[data-k]') || {}).value;
            sb.rpc = rpc0;
            const a = await edtAujourdhui([{j:TODAY, h:'00:00–23:59', a:1, nom:'Cours de test', prof:'P. Raymond TONGAMANA', statut:'prevue', id:5}]);
            R.auj = a.includes('En ce moment') && a.includes('P. TONGAMANA');
            R.ecarts = box.textContent.includes('Écarts d’heures') && box.textContent.includes('1 en manque');
            const cb = document.querySelector('#edtCouloirBtn'); R.bouton = !!cb;
            if (cb) cb.click(); const info = document.querySelector('#edtCouloirInfo'); R.adresse = !!info && info.textContent.includes('?ecran=couloir') && info.textContent.includes('sans vous connecter');
            const ap = info && info.querySelector('[data-apercu]'); if (ap) ap.click();
            for (let i = 0; i < 20 && !document.querySelector('#edtCouloir h2'); i++) await new Promise(r => setTimeout(r, 50));
            R.couloir = document.querySelectorAll('#edtCouloir h2').length;
            const f = document.querySelector('#edtCouloir [data-fermer]'); if (f) f.click(); R.ferme = !document.querySelector('#edtCouloir');
            await edtCouloir({kiosque:true}); const k = document.querySelector('#edtCouloir');
            R.kiosque = !!k && !k.querySelector('[data-fermer]') && !!k.querySelector('[data-plein]') && k.textContent.includes('connecté à un compte');
            k.remove();
            /* conflit examen / cours de la même classe ; jour sans cours vu de tous ; lecture en échec dite */
            const rpc1 = sb.rpc; sb.rpc = async (n, a) => n === 'edt_sans_cours' ? {data: a.p_jour === '2026-12-11', error:null} : rpc1(n, a);
            window.__DB.edt_examens = [{examen_id:2, classe:1, cours_id:'1XX', intitule:'Examen de test', jour:'2026-12-07', debut:'2026-12-07T08:00:00', fin:'2026-12-07T10:00:00', nature:'ecrit', salle:'Salle A'}];
            await renderEdtOnglet();
            R.conflit = document.querySelectorAll('#edtApp .edt-badge').length && [...document.querySelectorAll('#edtApp .edt-badge')].filter(b => b.textContent.includes('conflit')).length;
            R.confirmer = [...document.querySelectorAll('#edtApp .edt-badge')].filter(b => b.textContent.includes('à confirmer')).length;
            const from0 = sb.from; sb.from = t => t === 'edt_examens' ? {select(){return this}, gte(){return this}, lte(){return Promise.resolve({data:null, error:{message:'Failed to fetch'}})}} : from0.call(sb, t);
            await renderEdtOnglet(); R.avis = document.querySelector('#edtApp').textContent.includes('Les examens n’ont pas pu être lus (pas de réseau)') && !!document.querySelector('[data-edt-relire]');
            sb.from = from0; sb.rpc = rpc1;
            return R; }""")
        print("TN", tn) if os.environ.get("EDT_DEBUG") else None
        if not (tn["manque"] and tn["barres"] and tn["ecarts"]):
            problemes.append(f"[{nom}] EDT5 : écarts d’heures ou barres des heures absents ({tn})")
        if not (tn["conflit"] and tn["conflit"] >= 2 and tn["confirmer"] >= 1 and tn["avis"]):
            problemes.append(f"[{nom}] conflit examen/cours, « à confirmer » ou message d’échec absents ({tn})")
        if not (tn["examen"] and tn["sans"]):
            problemes.append(f"[{nom}] EDT6 : examen ou raison du jour sans cours absents de la grille ({tn})")
        if tn["cartes"] < 5 or tn["court"] != "P. TONGAMANA|Sr. RAZAFY" or tn["creneaux"] < 2:
            problemes.append(f"[{nom}] EDT1 : cartes, nom court ou lignes par créneau incorrects ({tn})")
        if tn["libre"] != "2026-12-15|2":
            problemes.append(f"[{nom}] EDT3 : le créneau libre choisi ne remplit pas le formulaire ({tn['libre']})")
        if not tn["auj"]:
            problemes.append(f"[{nom}] EDT2 : l’encadré « Aujourd’hui » ne montre pas le cours en cours")
        if not (tn["bouton"] and tn["adresse"] and tn["couloir"] == 3 and tn["ferme"] and tn["kiosque"]):
            problemes.append(f"[{nom}] EDT7 : écran du couloir (adresse sans compte, aperçu, mode public) incorrect ({tn})")
        t2 = pg.evaluate("""async () => { document.querySelector('#edtARegler [data-voir=\"""" + CONFLIT_J + """\"]').click(); await new Promise(r => setTimeout(r, 400)); return EDT_SEM; }""")
        if t2 != CONFLIT_LUNDI:
            problemes.append(f"[{nom}] v768 : le lien de l’état n’ouvre pas la bonne semaine ({t2})")
        t3 = pg.evaluate("""async () => { const g0 = document.querySelector('#edtGestion'); if (g0) g0.open = true; const d = document.querySelector('#edtHeures'); if (!d) return 'volet absent';
            d.open = true; d.dispatchEvent(new Event('toggle')); for (let i = 0; i < 30 && /Chargement/.test(document.querySelector('#edtHeuresCorps').innerText); i++) await new Promise(r => setTimeout(r, 100));
            return document.querySelector('#edtHeuresCorps').innerText; }""")
        if "Livres historiques" not in t3 or "TONGAMANA" not in t3 or "sans appel" not in t3:
            problemes.append(f"[{nom}] v769 : le volet « Heures et volume horaire » est incomplet : {t3[:160]!r}")
        t4 = pg.evaluate("""async () => { const g0 = document.querySelector('#edtGestion'); if (g0) g0.open = true; const d = document.querySelector('#edtExam'); if (!d) return 'volet absent';
            d.open = true; d.dispatchEvent(new Event('toggle')); for (let i = 0; i < 30 && /Chargement/.test(document.querySelector('#edtExamCorps').innerText); i++) await new Promise(r => setTimeout(r, 100));
            return document.querySelector('#edtExamCorps').innerText + ' | ' + document.querySelectorAll('#edtExamCorps [data-plan]').length; }""")
        if "Livres historiques" not in t4 or "aucun" not in t4 or not t4.endswith("| 1"):
            problemes.append(f"[{nom}] v771 : le volet « Examens » de l'administration est incomplet : {t4[:160]!r}")
        t5 = pg.evaluate("""async () => { const g0 = document.querySelector('#edtGestion'); if (g0) g0.open = true; const d = document.querySelector('#edtSujets'); if (!d) return 'volet absent';
            d.open = true; d.dispatchEvent(new Event('toggle')); for (let i = 0; i < 30 && /Chargement/.test(document.querySelector('#edtSujetsCorps').innerText); i++) await new Promise(r => setTimeout(r, 100));
            return document.querySelector('#edtSujetsCorps').innerText + ' | ' + document.querySelectorAll('#edtSujetsCorps [data-dep]').length; }""")
        if "pas encore déposé" not in t5 or not t5.endswith("| 1"):
            problemes.append(f"[{nom}] v772 : le volet « Sujets d’examen » est incomplet : {t5[:160]!r}")
        t6 = pg.evaluate("""async () => { const g0 = document.querySelector('#edtGestion'); if (g0) g0.open = true; const d = document.querySelector('#edtPrep'); if (!d) return 'volet absent';
            d.open = true; d.dispatchEvent(new Event('toggle')); for (let i = 0; i < 30 && /Chargement/.test(document.querySelector('#edtPrepCorps').innerText); i++) await new Promise(r => setTimeout(r, 100));
            return document.querySelector('#edtPrepCorps').innerText + ' | ' + document.querySelectorAll('#edtPrepCorps [data-pub]').length; }""")
        t9 = pg.evaluate("""async () => { const s = document.querySelector('#edtPrepCorps [data-stc]'); if (!s) return 'éditeur absent';
            s.value = '1'; s.dispatchEvent(new Event('change')); for (let i = 0; i < 30 && !document.querySelector('#edtPrepCorps [data-l]'); i++) await new Promise(r => setTimeout(r, 100));
            return document.querySelector('#edtPrepCorps').innerText; }""")
        if "Préparer l’année" not in t9 or "Livres historiques" not in t9 or "Ajouter" not in t9:
            problemes.append(f"[{nom}] v775 : année suivante ou éditeur de semaine type absents : {t9[-200:]!r}")
        if "Fin du semestre" not in t6 or not t6.endswith("| 1"):
            problemes.append(f"[{nom}] v773 : le volet « Préparer l’emploi du temps » est incomplet : {t6[:160]!r}")
        t7 = pg.evaluate("""async () => { const g0 = document.querySelector('#edtGestion'); if (g0) g0.open = true; const d = document.querySelector('#edtCal'); if (!d) return 'volet absent';
            d.open = true; d.dispatchEvent(new Event('toggle')); for (let i = 0; i < 30 && /Chargement/.test(document.querySelector('#edtCalCorps').innerText); i++) await new Promise(r => setTimeout(r, 100));
            return document.querySelector('#edtCalCorps').innerText; }""")
        if "Télécharger le calendrier" not in t7:
            problemes.append(f"[{nom}] v774 : le volet « Calendrier du téléphone » est incomplet : {t7[:160]!r}")
        t8 = pg.evaluate("""async () => { EDT_SEM = '2026-12-07'; EDT_VUE = {classe:1}; EDT_ETAT = null; await renderEdtOnglet(); const r0 = sb.rpc; sb.rpc = async (n) => n==='edt_semaine' ? {data:null, error:{message:'hors connexion'}} : r0(n);
            EDT_ETAT = null; await renderEdtOnglet(); sb.rpc = r0; return document.querySelector('#edtMsg').innerText + ' | ' + document.querySelectorAll('#edtFeuille .edt-l').length; }""")
        if "Hors connexion" not in t8 or t8.endswith("| 0"):
            problemes.append(f"[{nom}] v774 : sans réseau, la semaine gardée sur l’appareil ne s’affiche pas : {t8[:160]!r}")
        if "identique" not in t[0]:
            problemes.append(f"[{nom}] v767 : la comparaison base / site (prévu) n'est pas identique")
        t = pg.evaluate("""async () => { state.profil = {type:'etudiant', annee:1}; EDT_VUE = null; await renderEdtOnglet();
            return [document.querySelectorAll('#edtApp [data-ok]').length, document.querySelectorAll('#edtMOk').length]; }""")
        if t != [0, 0]:
            problemes.append(f"[{nom}] v767 : un étudiant voit les gestes de l'administration")
        pg.screenshot(path=os.path.join(RACINE, f"edt_{nom}.png") if os.environ.get("EDT_CAPTURES") else "/dev/null")
        if err:
            problemes.append(f"[{nom}] erreur(s) JavaScript : " + " | ".join(err[:3]))
        else:
            bons.append(f"{nom} : onglet ouvert, semaine juste, sans erreur")
        b.close()


def secours(nom, init, attendu):
    """v770 : l'emploi du temps vient de la base ; sans le fichier 234, ou sans rien, aucune erreur."""
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_context(viewport={"width": 390, "height": 900}, service_workers="block").new_page()
        err = []
        pg.on("pageerror", lambda e: err.append(str(e)))
        pg.add_init_script(init)
        pg.add_init_script(FAUSSE)
        pg.route("**/*", lambda r: r.fulfill(status=404, body="") if "supabase" in r.request.url and r.request.url.endswith(".js")
                 else r.fulfill(status=204, body="") if not r.request.url.startswith("http://127.0.0.1") else r.continue_())
        pg.goto("http://127.0.0.1:8766/index.html", wait_until="domcontentloaded")
        pg.wait_for_timeout(3000)
        t = pg.evaluate("() => JSON.stringify(EDT['2026-10-05'] ? EDT['2026-10-05'].y[2] : null)")
        if t != attendu:
            problemes.append(f"[{nom}] emploi du temps du 5 octobre, 2e année : {t} au lieu de {attendu}")
        t = pg.evaluate(VUE, None)
        if "Semaine du" not in t:
            problemes.append(f"[{nom}] l'onglet ne s'ouvre pas")
        if err:
            problemes.append(f"[{nom}] erreur(s) JavaScript : " + " | ".join(err[:3]))
        else:
            bons.append(f"{nom} : sans erreur")
        b.close()


essai(1280, "ordinateur")
essai(390, "telephone")
secours("base sans le fichier 234 (séances de la base remises en grille)", "window.__EDT_SANS_EXPORT=1", '["2MAR","~Langue hébraïque",null]')
secours("base injoignable, première visite (emploi du temps vide)", "window.__EDT_SANS_EXPORT=1;window.__EDT_VIDE=1", "null")
srv.shutdown()
print("## Emploi du temps (v766 à v775)\n")
for x in bons:
    print("- ✅ " + x)
for x in problemes:
    print("- ❌ " + x)
sys.exit(1 if problemes else 0)
