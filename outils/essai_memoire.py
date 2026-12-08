#!/usr/bin/env python3
"""GSTF · Garde-fou : H3, la mémoire du poste (v856).

Le site est servi en local avec la FAUSSE base (fausse_base_essai.js) : rien n'est lu ni écrit dans la vraie.
Les cinq fonctions du fichier SQL 272 sont imitées dans le navigateur, avec les mêmes règles :
brouillon lu par le Père Préfet seul, réponse validée lue par l'administration.
Vérifie, sur téléphone (380 px) et sur ordinateur :
  - le bouton « 🧠 Mémoire du poste » n'apparaît que pour le Père Préfet (ni visiteur, ni étudiant, ni secrétariat) ;
  - sans le fichier 272, un message clair et aucune erreur ;
  - trois questions de la semaine, tirées des questions de la secrétaire ; le compteur part de 0 % ;
  - « Garder en brouillon » enregistre sans valider ; « Valider » refuse une réponse vide, puis valide ;
    le compteur monte ; la réponse validée devient une réponse de l'Aide pour le secrétariat, jamais un brouillon ;
  - « Regarde comment je fais » garde les noms d'onglets et de boutons, jamais un libellé avec un chiffre
    ou un nom en capitales, jamais une saisie ; « Arrêter » ouvre une réponse avec ces étapes ;
  - aucune erreur JavaScript, rien qui déborde en largeur.
Usage : python3 outils/essai_memoire.py [dossier du dépôt]"""
import functools, http.server, os, sys, threading
from playwright.sync_api import sync_playwright

RACINE = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
FAUSSE = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "fausse_base_essai.js"), encoding="utf-8").read()

# Imitation des fonctions du fichier 272 (mêmes règles de droits), posée par-dessus la fausse base.
IMITATION = r"""
(() => {
  const M = window.__MEM = [];
  window.__MEM_SQL = true;
  const role = () => { try { return state.profil && state.profil.role; } catch (e) { return null; } };
  const refus = () => ({ data: null, error: { message: 'Réservé au Père Préfet', code: '42501' } });
  const absent = n => ({ data: null, error: { message: 'Could not find the function public.' + n, code: 'PGRST202' } });
  const brancher = () => {
    if (typeof sb === 'undefined' || !sb || !sb.rpc) return setTimeout(brancher, 50);
    if (sb.__mem) return;
    const rpc = sb.rpc.bind(sb); sb.__mem = true;
    sb.rpc = (n, a) => {
      if (!n.startsWith('memoire_')) return rpc(n, a);
      window.__appels.push({ rpc: n, a });
      if (!window.__MEM_SQL) return Promise.resolve(absent(n));
      const p = role() === 'prefet', adm = ['prefet', 'recteur', 'secretariat'].includes(role());
      if (n === 'memoire_fiches') return Promise.resolve({ data: adm ? M.filter(r => r.statut === 'validee').map(r => ({ ...r })) : [], error: null });
      if (!p) return Promise.resolve(refus());
      if (n === 'memoire_lire') return Promise.resolve({ data: M.map(r => ({ ...r })), error: null });
      if (n === 'memoire_enregistrer') {
        let r = M.find(x => x.cle === a.p_cle);
        if (!r) { r = { cle: a.p_cle, source: a.p_source }; M.push(r); }
        Object.assign(r, { question: a.p_question, reponse: a.p_reponse || '', etapes: a.p_etapes || [], statut: 'brouillon', valide_le: null });
        return Promise.resolve({ data: M.length, error: null });
      }
      if (n === 'memoire_valider') {
        const r = M.find(x => x.cle === a.p_cle && ((x.reponse || '').trim() || (x.etapes || []).length));
        if (r) { r.statut = 'validee'; r.valide_le = new Date().toISOString(); }
        return Promise.resolve({ data: !!r, error: null });
      }
      return Promise.resolve(absent(n));
    };
  };
  brancher();
})();
"""


class Silence(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Silence, directory=RACINE))
PORT = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
pb = []
PREFET = "{type:'enseignant',role:'prefet',id:'p1',email:'essai.prefet@gstf-faliarivo.ovh',nom:'ESSAI',prenoms:'Préfet'}"
SECR = "{type:'enseignant',role:'secretariat',id:'s1',email:'essai.secr@gstf-faliarivo.ovh',nom:'ESSAI',prenoms:'Secrétaire'}"
ETU = "{type:'etudiant',id:7,annee:2,email:'etu@exemple.mg',nom:'ESSAI',prenoms:'Étudiant'}"


def connecter(pg, profil, roles):
    pg.evaluate(f"() => {{ state.profil = {profil}; window.__R = {roles}; window.aideRoles = () => new Set(window.__R); }}")


def ouvrir_aide(pg):
    pg.evaluate("() => { AIDE_PERSO_CLE = '__essai__'; const p = document.querySelector('#aidePanel'); p.hidden = true; return aideOuvrir(); }")
    pg.wait_for_timeout(900)


def essai(largeur, nom):
    with sync_playwright() as p:
        b = p.chromium.launch()
        c = b.new_context(viewport={"width": largeur, "height": 860}, service_workers="block")
        pg = c.new_page()
        err = []
        pg.on("pageerror", lambda e: err.append(str(e)))
        pg.add_init_script(FAUSSE)
        pg.add_init_script(IMITATION)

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

        # 1. visiteur, étudiant, secrétariat : pas de bouton
        ouvrir_aide(pg)
        for prof, roles, qui in ((ETU, "['tous','etudiant']", "un étudiant"), (SECR, "['tous','admin','prof']", "le secrétariat")):
            connecter(pg, prof, roles)
            ouvrir_aide(pg)
            if pg.locator("#aideMemoire").count():
                pb.append(f"[{nom}] {qui} voit « Mémoire du poste »")

        # 2. Père Préfet sans le fichier 272 : message clair
        connecter(pg, PREFET, "['tous','admin','prof']")
        pg.evaluate("window.__MEM_SQL = false")
        ouvrir_aide(pg)
        if not pg.locator("#aideMemoire").count():
            pb.append(f"[{nom}] le Père Préfet ne voit pas « Mémoire du poste »")
            b.close()
            return
        pg.click("#aideMemoire")
        pg.wait_for_timeout(400)
        if "fichier 272" not in pg.inner_text("#aideRes"):
            pb.append(f"[{nom}] sans le fichier 272, pas de message clair")
        pg.evaluate("window.__MEM_SQL = true")

        # 3. avec le fichier 272 : trois questions, compteur à 0 %
        pg.evaluate("memoireOuvrir()")
        pg.wait_for_timeout(400)
        t = pg.inner_text("#aideRes")
        n = pg.locator("#aideRes li[data-mem]").count()
        if n != 3 or "0\u00a0% écrite" not in t:
            pb.append(f"[{nom}] attendu 3 questions et 0 % ; trouvé {n} question(s)")
        q0 = pg.evaluate("MEMOIRE_QUESTIONS[0].q")
        if q0 not in t:
            pb.append(f"[{nom}] la première question de la secrétaire n'est pas proposée")
        w = pg.evaluate("document.querySelector('#aideRes').scrollWidth > document.querySelector('#aideRes').clientWidth + 2")
        if w:
            pb.append(f"[{nom}] la mémoire du poste déborde en largeur")

        # 3 bis. « À faire aujourd'hui » du Père Préfet : la ligne de la mémoire du poste
        ligne = pg.evaluate("""async () => { const d = document.createElement('div'); document.body.appendChild(d);
            await aFaireCarte(d, true); await new Promise(r => setTimeout(r, 300)); const t = d.innerText; d.remove(); return t; }""")
        if "Mémoire du poste" not in ligne:
            pb.append(f"[{nom}] « À faire aujourd’hui » du Père Préfet sans la ligne de la mémoire du poste")

        # 4. valider vide : refusé ; brouillon ; valider
        li = "#aideRes li[data-mem]:first-of-type"
        pg.click(f"{li} [data-mem-valider]")
        pg.wait_for_timeout(200)
        if "avant de valider" not in pg.inner_text(f"{li} [data-mem-res]"):
            pb.append(f"[{nom}] une réponse vide n'est pas refusée")
        pg.fill(f"{li} [data-mem-rep]", "Regarder État du site ; si un voyant est rouge, prévenir l’informaticien.")
        pg.click(f"{li} [data-mem-brouillon]")
        pg.wait_for_timeout(500)
        st = pg.evaluate("__MEM.map(r => r.statut)")
        if st != ["brouillon"]:
            pb.append(f"[{nom}] brouillon non enregistré ({st})")
        connecter(pg, SECR, "['tous','admin','prof']")
        f = pg.evaluate("sb.rpc('memoire_fiches').then(r => r.data.length)")
        if f:
            pb.append(f"[{nom}] le secrétariat voit un brouillon du Père Préfet")
        connecter(pg, PREFET, "['tous','admin','prof']")
        pg.evaluate("memoireOuvrir()")
        pg.wait_for_timeout(400)
        pg.click(f"{li} [data-mem-valider]")
        pg.wait_for_timeout(700)
        t = pg.inner_text("#aideRes")
        st = pg.evaluate("__MEM.map(r => r.statut)")
        if st != ["validee"] or "3\u00a0% écrite" not in t:
            pb.append(f"[{nom}] validation : statut {st}, compteur attendu 3 %")

        # 5. la réponse validée devient une réponse de l'Aide pour le secrétariat, pas pour un étudiant
        connecter(pg, SECR, "['tous','admin','prof']")
        ouvrir_aide(pg)
        vu = pg.evaluate(f"AIDE.some(a => a.memoire && a.q === MEMOIRE_QUESTIONS[0].q)")
        if not vu:
            pb.append(f"[{nom}] la réponse validée n'est pas une réponse de l'Aide pour le secrétariat")
        connecter(pg, ETU, "['tous','etudiant']")
        ouvrir_aide(pg)
        if pg.evaluate("AIDE.some(a => a.memoire)"):
            pb.append(f"[{nom}] un étudiant reçoit une réponse de la mémoire du poste")

        # 6. « Regarde comment je fais »
        connecter(pg, PREFET, "['tous','admin','prof']")
        ouvrir_aide(pg)
        pg.evaluate("memoireOuvrir()")
        pg.wait_for_timeout(400)
        pg.click("#aideRes [data-mem-gestes]")
        pg.wait_for_timeout(300)
        if not pg.locator("#gestesBarre").count():
            pb.append(f"[{nom}] la barre d'enregistrement n'apparaît pas")
        pg.evaluate("""() => { const z = document.createElement('div'); z.id = 'zoneEssaiGestes'; z.style.cssText = 'position:fixed;top:90px;left:8px;z-index:70;background:#fff;padding:4px';
            z.innerHTML = '<button type="button" id="gOk">Imprimer la liste</button><button type="button" id="gNom">RAKOTO Jean</button>'
              + '<button type="button" id="gNum">Relevé 2026</button><input id="gSaisie" value="secret"><table><tr><td><button type="button" id="gTab">Ouvrir</button></td></tr></table>';
            document.body.appendChild(z); }""")
        for i in ("#gOk", "#gNom", "#gNum", "#gSaisie", "#gTab"):
            pg.click(i)
        pg.fill("#gSaisie", "mot tapé")
        e = pg.evaluate("gestesLire().e")
        if len(e) != 1 or "Imprimer la liste" not in e[0]:
            pb.append(f"[{nom}] gestes enregistrés inattendus : {e}")
        if any(x in " ".join(e) for x in ("RAKOTO", "2026", "secret", "mot tapé", "Ouvrir")):
            pb.append(f"[{nom}] un nom, un chiffre, une saisie ou une ligne de tableau a été enregistré")
        pg.click("#gestesBarre [data-g-stop]")
        pg.wait_for_timeout(1200)
        et = pg.evaluate("(document.querySelector('#aideRes [data-mem-nouveau] [data-mem-etapes]') || {}).value || ''")
        if "Imprimer la liste" not in et or pg.locator("#gestesBarre").count():
            pb.append(f"[{nom}] « Arrêter » n'ouvre pas une réponse avec les étapes enregistrées")
        pg.fill("#aideRes [data-mem-nouveau] [data-mem-titre]", "Comment imprimer la liste ?")
        pg.click("#aideRes [data-mem-nouveau] [data-mem-brouillon]")
        pg.wait_for_timeout(500)
        g = pg.evaluate("__MEM.filter(r => r.source === 'geste').map(r => [r.statut, r.etapes.length])")
        if g != [["brouillon", 1]]:
            pb.append(f"[{nom}] les gestes ne sont pas gardés en brouillon ({g})")

        for x in err:
            pb.append(f"[{nom}] erreur JavaScript : {x[:160]}")
        b.close()


try:
    essai(380, "telephone")
    essai(1280, "ordinateur")
finally:
    srv.shutdown()
lignes = ["## Mémoire du poste (H3)", ""]
lignes.append("- ✅ Père Préfet seul ; message sans le fichier 272 ; 3 questions et compteur ; brouillon invisible des autres ; validation ; réponse de l’Aide pour le secrétariat ; gestes sans nom, chiffre ni saisie (téléphone et ordinateur)." if not pb else f"- ❌ {len(pb)} problème(s) :")
lignes += [f"  - {x}" for x in pb]
texte = "\n".join(lignes)
print(texte)
if os.environ.get("GITHUB_STEP_SUMMARY"):
    open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8").write(texte + "\n")
sys.exit(1 if pb else 0)
