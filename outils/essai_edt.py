#!/usr/bin/env python3
"""GSTF · Essai de l'onglet « Emploi du temps » (v766 à v775), dans un vrai navigateur.

Le site est servi en local avec la FAUSSE base (fausse_base_essai.js) : rien n'est lu ni
écrit dans Supabase. Vérifie, sur ordinateur et sur téléphone :
  - l'onglet s'ouvre sans erreur JavaScript et montre la semaine ;
  - visiteur : 1re année ; étudiant de 2e année : sa classe ; professeur : « Mes cours » ;
  - les séances affichées pour une semaine connue sont celles de DATA.EDT ;
  - la navigation d'une semaine à l'autre ;
  - administration, base absente : « Exécutez d'abord le fichier 229 » ;
  - (v767) base installée, simulée : cours annulé barré, déplacé aux deux dates, changements,
    gestes de l'administration ; comparaison base / site identique sur le prévu.
Usage : python3 outils/essai_edt.py .
"""
import functools, http.server, os, sys, threading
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
        if "Semaine du" not in t or "1re" not in t and "1ère" not in t and "année" not in t:
            problemes.append(f"[{nom}] visiteur : semaine non affichée ({t[:120]!r})")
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
            await renderEdtOnglet(); return document.querySelector('#edtApp').innerText; }""")
        if "Mes cours" not in t or "Langue hébraïque biblique" not in t or "Mariologie" in t:
            problemes.append(f"[{nom}] professeur : « Mes cours » ne montre pas seulement ses cours")
        t = pg.evaluate("""async () => { state.profil = {type:'enseignant', role:'prefet', id:'rodolphe'}; EDT_VUE = null; EDT_ETAT = null;
            await renderEdtOnglet(); return document.querySelector('#edtApp').innerText; }""")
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
                  {gravite:'bloquant', regle:'professeur_double', message:'P. Abdon RAFIDISON : deux cours au même moment', jour:'2026-12-16', classe:1},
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
            return [box.innerText, box.querySelectorAll('.edt-l [data-ok]').length, box.querySelectorAll('#edtMOk').length,
                    [...box.querySelectorAll('.edt-l span[style*=line-through]')].length];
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
        t2 = pg.evaluate("""async () => { document.querySelector('[data-voir="2026-12-16"]').click(); await new Promise(r => setTimeout(r, 400)); return EDT_SEM; }""")
        if t2 != "2026-12-14":
            problemes.append(f"[{nom}] v768 : le lien de l’état n’ouvre pas la bonne semaine ({t2})")
        t3 = pg.evaluate("""async () => { const d = document.querySelector('#edtHeures'); if (!d) return 'volet absent';
            d.open = true; d.dispatchEvent(new Event('toggle')); for (let i = 0; i < 30 && /Chargement/.test(document.querySelector('#edtHeuresCorps').innerText); i++) await new Promise(r => setTimeout(r, 100));
            return document.querySelector('#edtHeuresCorps').innerText; }""")
        if "Livres historiques" not in t3 or "TONGAMANA" not in t3 or "sans appel" not in t3:
            problemes.append(f"[{nom}] v769 : le volet « Heures et volume horaire » est incomplet : {t3[:160]!r}")
        t4 = pg.evaluate("""async () => { const d = document.querySelector('#edtExam'); if (!d) return 'volet absent';
            d.open = true; d.dispatchEvent(new Event('toggle')); for (let i = 0; i < 30 && /Chargement/.test(document.querySelector('#edtExamCorps').innerText); i++) await new Promise(r => setTimeout(r, 100));
            return document.querySelector('#edtExamCorps').innerText + ' | ' + document.querySelectorAll('#edtExamCorps [data-plan]').length; }""")
        if "Livres historiques" not in t4 or "aucun" not in t4 or not t4.endswith("| 1"):
            problemes.append(f"[{nom}] v771 : le volet « Examens » de l'administration est incomplet : {t4[:160]!r}")
        t5 = pg.evaluate("""async () => { const d = document.querySelector('#edtSujets'); if (!d) return 'volet absent';
            d.open = true; d.dispatchEvent(new Event('toggle')); for (let i = 0; i < 30 && /Chargement/.test(document.querySelector('#edtSujetsCorps').innerText); i++) await new Promise(r => setTimeout(r, 100));
            return document.querySelector('#edtSujetsCorps').innerText + ' | ' + document.querySelectorAll('#edtSujetsCorps [data-dep]').length; }""")
        if "pas encore déposé" not in t5 or not t5.endswith("| 1"):
            problemes.append(f"[{nom}] v772 : le volet « Sujets d’examen » est incomplet : {t5[:160]!r}")
        t6 = pg.evaluate("""async () => { const d = document.querySelector('#edtPrep'); if (!d) return 'volet absent';
            d.open = true; d.dispatchEvent(new Event('toggle')); for (let i = 0; i < 30 && /Chargement/.test(document.querySelector('#edtPrepCorps').innerText); i++) await new Promise(r => setTimeout(r, 100));
            return document.querySelector('#edtPrepCorps').innerText + ' | ' + document.querySelectorAll('#edtPrepCorps [data-pub]').length; }""")
        t9 = pg.evaluate("""async () => { const s = document.querySelector('#edtPrepCorps [data-stc]'); if (!s) return 'éditeur absent';
            s.value = '1'; s.dispatchEvent(new Event('change')); for (let i = 0; i < 30 && !document.querySelector('#edtPrepCorps [data-l]'); i++) await new Promise(r => setTimeout(r, 100));
            return document.querySelector('#edtPrepCorps').innerText; }""")
        if "Préparer l’année" not in t9 or "Livres historiques" not in t9 or "Ajouter" not in t9:
            problemes.append(f"[{nom}] v775 : année suivante ou éditeur de semaine type absents : {t9[-200:]!r}")
        if "Fin du semestre" not in t6 or not t6.endswith("| 1"):
            problemes.append(f"[{nom}] v773 : le volet « Préparer l’emploi du temps » est incomplet : {t6[:160]!r}")
        t7 = pg.evaluate("""async () => { const d = document.querySelector('#edtCal'); if (!d) return 'volet absent';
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
