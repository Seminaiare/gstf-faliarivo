#!/usr/bin/env python3
"""GSTF · Garde-fou : H6 (liste des accès, sans secret) et J1 (dossier de passation du mois) (v859).

Le site est servi en local avec la FAUSSE base (fausse_base_essai.js) : rien n'est lu ni écrit dans la vraie.
Les fonctions du fichier SQL 273 sont imitées dans le navigateur, avec les mêmes règles :
lecture par le Père Préfet, le Père Recteur et le secrétariat ; écriture par le Père Préfet et le secrétariat (règle du 8 décembre 2026, fichier 276).
Vérifie, sur téléphone (380 px) et sur ordinateur :
  - les boutons « Passation des accès » et « Dossier de passation du mois » : Préfet, Recteur et secrétariat ; pas un professeur ;
  - sans le fichier 273, un message clair ;
  - la liste s'affiche ; le Recteur la lit sans pouvoir la modifier ; le Préfet note « vérifié » et l'enveloppe ;
  - un texte qui ressemble à un mot de passe ou à une clé est refusé avant tout envoi ;
  - « À faire aujourd'hui » du Préfet rappelle l'enveloppe quand elle a plus d'un an ;
  - le dossier du mois contient les accès, les décisions et la mémoire du poste, et aucun secret ;
  - aucune erreur JavaScript.
Usage : python3 outils/essai_passation.py [dossier du dépôt]"""
import functools, http.server, os, sys, threading
from playwright.sync_api import sync_playwright

RACINE = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
FAUSSE = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "fausse_base_essai.js"), encoding="utf-8").read()

IMITATION = r"""
(() => {
  window.__ACC = { comptes: [
      { id: 1, ordre: 10, compte: 'OVH (nom de domaine)', sert_a: 'le site', se_transmet: 'identifiant client', a_changer: 'titulaire du contrat', verifie_le: null },
      { id: 2, ordre: 20, compte: 'Supabase', sert_a: 'la base', se_transmet: 'ajout comme propriétaire', a_changer: 'retirer l’ancien', verifie_le: null } ],
    enveloppe: { id: 1, refaite_le: '2025-01-10', gardee_par: 'le Père Recteur' } };
  window.__ACC_SQL = true;
  const role = () => { try { return state.profil && state.profil.role; } catch (e) { return null; } };
  const brancher = () => {
    if (typeof sb === 'undefined' || !sb || !sb.rpc) return setTimeout(brancher, 50);
    if (sb.__acc) return;
    const rpc = sb.rpc.bind(sb); sb.__acc = true;
    sb.rpc = (n, a) => {
      if (n === 'chercher_decisions') { window.__appels.push({ rpc: n, a }); return Promise.resolve({ data: [{ le: '2026-11-02', sujet: 'Rattrapage de morale', decision: 'Accordé, 15 jours' }], error: null }); }
      if (!n.startsWith('acces_')) return rpc(n, a);
      window.__appels.push({ rpc: n, a });
      if (!window.__ACC_SQL) return Promise.resolve({ data: null, error: { message: 'Could not find the function public.' + n, code: 'PGRST202' } });
      const p = role() === 'prefet' || role() === 'secretariat', r = p || role() === 'recteur';
      if (n === 'acces_lire') return Promise.resolve(r ? { data: JSON.parse(JSON.stringify(__ACC)), error: null } : { data: null, error: { message: 'Réservé', code: '42501' } });
      if (!p) return Promise.resolve({ data: null, error: { message: 'Réservé au Père Préfet', code: '42501' } });
      if (n === 'acces_verifie') { const c = __ACC.comptes.find(x => x.id === a.p_id); c && (c.verifie_le = TODAY); return Promise.resolve({ data: !!c, error: null }); }
      if (n === 'acces_enveloppe_refaite') { __ACC.enveloppe.refaite_le = a.p_le; return Promise.resolve({ data: true, error: null }); }
      if (n === 'acces_enregistrer') { __ACC.comptes.push({ id: 3, ordre: 120, compte: a.p_compte, sert_a: a.p_sert_a, se_transmet: a.p_se_transmet, a_changer: a.p_a_changer }); return Promise.resolve({ data: 3, error: null }); }
      return Promise.resolve({ data: null, error: { message: 'inconnue', code: 'PGRST202' } });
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
PREFET = "{type:'enseignant',role:'prefet',id:'p1',email:'p@gstf-faliarivo.ovh',nom:'ESSAI',prenoms:'Préfet'}"
RECTEUR = "{type:'enseignant',role:'recteur',id:'r1',email:'r@gstf-faliarivo.ovh',nom:'ESSAI',prenoms:'Recteur'}"
PROF = "{type:'enseignant',role:'',id:'p1',email:'p@gstf-faliarivo.ovh',nom:'ESSAI',prenoms:'Professeur'}"
SECR = "{type:'enseignant',role:'secretariat',id:'s1',email:'s@gstf-faliarivo.ovh',nom:'ESSAI',prenoms:'Secrétaire'}"


def connecter(pg, profil):
    pg.evaluate(f"() => {{ state.profil = {profil}; window.aideRoles = () => new Set(['tous','admin','prof']); }}")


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
        pg.add_init_script("""window.__IMP = ''; window.open = () => ({ document: { write: x => { window.__IMP += x; }, open() { window.__IMP = ''; }, close() {} }, focus() {}, print() {} });""")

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

        connecter(pg, PROF)
        ouvrir_aide(pg)
        if pg.locator("#aidePassation").count():
            pb.append(f"[{nom}] un professeur voit « Passation des accès »")

        # secrétariat : lit et modifie (règle du 8 décembre 2026)
        pg.evaluate("window.__ACC_SQL = true")
        connecter(pg, SECR)
        ouvrir_aide(pg)
        if not pg.locator("#aidePassation").count():
            pb.append(f"[{nom}] le secrétariat ne voit pas « Passation des accès »")
        else:
            pg.click("#aidePassation")
            pg.wait_for_timeout(400)
            if "OVH" not in pg.inner_text("#aideRes") or not pg.locator("#aideRes [data-acc-ok]").count():
                pb.append(f"[{nom}] secrétariat : liste absente, ou boutons de modification absents")

        # Recteur : lit sans modifier
        connecter(pg, RECTEUR)
        ouvrir_aide(pg)
        if not pg.locator("#aidePassation").count():
            pb.append(f"[{nom}] le Recteur ne voit pas « Passation des accès »")
        else:
            pg.click("#aidePassation")
            pg.wait_for_timeout(400)
            t = pg.inner_text("#aideRes")
            if "OVH" not in t or pg.locator("#aideRes [data-acc-ok]").count():
                pb.append(f"[{nom}] Recteur : liste absente, ou boutons de modification visibles")

        # Préfet : sans le fichier 273, puis avec
        connecter(pg, PREFET)
        pg.evaluate("window.__ACC_SQL = false")
        ouvrir_aide(pg)
        pg.click("#aidePassation")
        pg.wait_for_timeout(400)
        if "fichier 273" not in pg.inner_text("#aideRes"):
            pb.append(f"[{nom}] sans le fichier 273, pas de message clair")
        pg.evaluate("window.__ACC_SQL = true")
        pg.evaluate("accesOuvrir()")
        pg.wait_for_timeout(400)
        if "à refaire" not in pg.inner_text("#aideRes"):
            pb.append(f"[{nom}] l'enveloppe de plus d'un an n'est pas signalée « à refaire »")
        pg.click("#aideRes [data-acc] [data-acc-ok]")
        pg.wait_for_timeout(400)
        if not pg.evaluate("__ACC.comptes[0].verifie_le"):
            pb.append(f"[{nom}] « Vérifié aujourd’hui » n'est pas noté")
        pg.click("#aideRes [data-acc-env]")
        pg.wait_for_timeout(400)
        if pg.evaluate("__ACC.enveloppe.refaite_le") != pg.evaluate("TODAY"):
            pb.append(f"[{nom}] l'enveloppe refaite n'est pas notée")
        # un secret est refusé avant tout envoi
        pg.click("#aideRes [data-acc-ajout]")
        pg.wait_for_timeout(200)
        avant = pg.evaluate("window.__appels.filter(a => a.rpc === 'acces_enregistrer').length")
        pg.fill("#aideRes [data-acc-f] [name=compte]", "Gmail du Séminaire")
        pg.fill("#aideRes [data-acc-f] [name=trans]", "mot de passe : Faliarivo2026!")
        pg.click("#aideRes [data-acc-f] button[type=submit]")
        pg.wait_for_timeout(300)
        apres = pg.evaluate("window.__appels.filter(a => a.rpc === 'acces_enregistrer').length")
        if apres != avant or "mot de passe" not in pg.inner_text("#aideRes [data-acc-res]"):
            pb.append(f"[{nom}] un mot de passe n'est pas refusé avant l'envoi")
        pg.fill("#aideRes [data-acc-f] [name=trans]", "le mot de passe et la double vérification")
        pg.click("#aideRes [data-acc-f] button[type=submit]")
        pg.wait_for_timeout(400)
        if pg.evaluate("__ACC.comptes.length") != 3:
            pb.append(f"[{nom}] un compte sans secret n'est pas enregistré")

        # « À faire aujourd'hui » : l'enveloppe ancienne est rappelée
        pg.evaluate("__ACC.enveloppe.refaite_le = '2024-06-01'")
        t = pg.evaluate("""async () => { const d = document.createElement('div'); document.body.appendChild(d);
            await aFaireCarte(d, true); await new Promise(r => setTimeout(r, 400)); const t = d.innerText; d.remove(); return t; }""")
        if "Enveloppe scellée" not in t:
            pb.append(f"[{nom}] « À faire aujourd’hui » ne rappelle pas l'enveloppe ancienne")

        # dossier du mois
        pg.evaluate("dossierMois()")
        pg.wait_for_timeout(1200)
        h = pg.evaluate("window.__IMP")
        for x in ("Dossier de passation", "OVH (nom de domaine)", "Rattrapage de morale", "aucun mot de passe"):
            if x not in h:
                pb.append(f"[{nom}] le dossier du mois ne contient pas « {x} »")
        if "Faliarivo2026" in h or "onclick" in h or "<script" in h:
            pb.append(f"[{nom}] le dossier du mois contient un secret ou du code")
        for x in err:
            pb.append(f"[{nom}] erreur JavaScript : {x[:160]}")
        b.close()


try:
    essai(380, "telephone")
    essai(1280, "ordinateur")
finally:
    srv.shutdown()
lignes = ["## Passation des accès et dossier du mois (H6, J1)", ""]
lignes.append("- ✅ Préfet, Recteur et secrétariat seulement ; Recteur en lecture, secrétariat en écriture ; « vérifié » et enveloppe notés ; mot de passe refusé avant l’envoi ; rappel de l’enveloppe ; dossier du mois complet et sans secret (téléphone et ordinateur)." if not pb else f"- ❌ {len(pb)} problème(s) :")
lignes += [f"  - {x}" for x in pb]
texte = "\n".join(lignes)
print(texte)
if os.environ.get("GITHUB_STEP_SUMMARY"):
    open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8").write(texte + "\n")
sys.exit(1 if pb else 0)
