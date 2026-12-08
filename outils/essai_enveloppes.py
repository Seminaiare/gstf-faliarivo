#!/usr/bin/env python3
"""GSTF · Garde-fou : enveloppes au nom du destinataire (v889, partie A, SQL 278).

Le site est servi en local avec la FAUSSE base ; la table fetes_destinataires est imitée dans la page (noms inventés),
avec la même règle que la base : un numéro par fête et par année, donné dans l’ordre, jamais redonné.
Vérifie, sur téléphone et sur ordinateur :
  1. Administration › Fêtes : la liste des destinataires n’est montrée qu’au Préfet et au secrétariat
     (pas à un autre administrateur, pas à un enseignant).
  2. Le collage depuis Excel : formules abrégées comprises, ligne à la formule inconnue refusée et signalée.
  3. Les doublons sont signalés et laissés de côté si l’on refuse.
  4. Les identifiants N-2026-0001… ; un numéro retiré n’est pas redonné.
  5. L’enveloppe remplie : le nom sur la ligne « À », l’adresse dessous, l’identifiant en bas à droite,
     un nom trop long réduit, ou passé sur deux lignes, sans dépasser la ligne ; impression de toute la liste, d’un groupe, d’une seule, et l’enveloppe vierge.
  6. (v890) Les étiquettes d’adresse sur planche A4, la liste de contrôle, le nom dans la carte (option désactivée par défaut).
Usage : python3 outils/essai_enveloppes.py [dossier du dépôt]"""
import functools, http.server, os, re, sys, threading
from playwright.sync_api import sync_playwright

RACINE = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
FAUSSE = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "fausse_base_essai.js"), encoding="utf-8").read()
pb = []

# la table imitée : mêmes règles que 278_fetes_destinataires.sql (numéro donné par la base, jamais redonné)
TABLE = """() => { const T = window.__DEST = {rangs: [], cpt: {}, id: 0};
  const q = (filtre) => { const o = {f: [], eq(k, v) { o.f.push([k, v]); return o; }, order() { return o; }, select() { return o; },
      then(r, j) { const d = T.rangs.filter((x) => o.f.every(([k, v]) => x[k] === v)).sort((a, b) => a.numero - b.numero); return Promise.resolve(filtre ? filtre(o) : {data: d, error: null}).then(r, j); }}; return o; };
  const f0 = sb.from.bind(sb);
  sb.from = (t) => t !== 'fetes_destinataires' ? f0(t) : {
    select: () => q(),
    insert: (rs) => { rs.forEach((r) => { const k = r.fete + r.annee; T.cpt[k] = (T.cpt[k] || 0) + 1; const n = T.cpt[k];
        T.rangs.push({...r, id: ++T.id, numero: n, remis_le: null, identifiant: (r.fete === 'noel' ? 'N' : 'F') + '-' + r.annee + '-' + String(n).padStart(4, '0')}); });
      return Promise.resolve({data: null, error: null}); },
    delete: () => q((o) => { const [, id] = o.f.find(([k]) => k === 'id'); T.rangs = T.rangs.filter((x) => x.id !== id); return {data: null, error: null}; }),
    update: (v) => q((o) => { const [, id] = o.f.find(([k]) => k === 'id'); T.rangs.filter((x) => x.id === id).forEach((x) => Object.assign(x, v)); return {data: null, error: null}; }),
  };
  window.printPages = (h) => { window.__IMPR = (window.__IMPR || []).concat([h]); };
}"""


class Silence(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Silence, directory=RACINE))
PORT = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
PROFILS = {
    "Préfet": "{type:'enseignant',role:'prefet',id:1,email:'prefet@exemple.invalid',nom:'ESSAI',prenoms:'Préfet'}",
    "Secrétariat": "{type:'enseignant',role:'secretariat',id:4,email:'secr@exemple.invalid',nom:'ESSAI',prenoms:'Secrétaire'}",
    "Économe": "{type:'enseignant',role:'econome',id:3,email:'eco@exemple.invalid',nom:'ESSAI',prenoms:'Économe'}",
    "Enseignant": "{type:'enseignant',role:'enseignant',id:5,email:'prof@exemple.invalid',nom:'ESSAI',prenoms:'Prof'}",
}


def ouvrir(pg, profil):
    pg.evaluate("async (p) => { state.profil = eval('(' + p + ')'); await chargerMorceau('fetes'); const a = document.querySelector('#adm-fetes'); a.hidden = false; await FETES.admin(); }", profil)
    pg.wait_for_timeout(500)


def essai(largeur, nom):
    with sync_playwright() as p:
        b = p.chromium.launch()
        c = b.new_context(viewport={"width": largeur, "height": 900}, service_workers="block")
        pg = c.new_page()
        err, dialogues = [], []
        pg.on("pageerror", lambda e: err.append(str(e)))
        pg.on("dialog", lambda d: (dialogues.append(d.message), d.accept() if "Retirer" in d.message else d.dismiss()))
        pg.add_init_script(FAUSSE)
        pg.route("**/*", lambda r: r.continue_() if r.request.url.startswith(f"http://127.0.0.1:{PORT}") else r.fulfill(status=204, body=""))
        pg.goto(f"http://127.0.0.1:{PORT}/index.html", wait_until="domcontentloaded")
        pg.wait_for_timeout(1800)
        pg.evaluate(TABLE)
        for qui, attendu in (("Économe", False), ("Enseignant", False), ("Préfet", True), ("Secrétariat", True)):
            ouvrir(pg, PROFILS[qui])
            vu = pg.evaluate("!!document.querySelector('#fnDest')")
            if vu != attendu:
                pb.append(f"[{nom}] {qui} : liste des destinataires {'cachée' if attendu else 'visible'} (attendu : {'visible' if attendu else 'cachée'})")
        # Secrétariat : ouvrir la liste
        pg.evaluate("() => { const d = document.querySelector('#fnDest'); d.open = true; d.dispatchEvent(new Event('toggle')); }")
        pg.wait_for_timeout(600)
        an = pg.evaluate("document.querySelector('#fnDestAnnee').value")
        if an != "2026":
            pb.append(f"[{nom}] l’année de Noël par défaut n’est pas 2026 ({an})")
        colle = ("R.P.\tESSAI\tJean-Marie\tCuré de la paroisse d’essai\tAntsirabe\tparoisses\n"
                 "Mme\tESSAIE\tVoahangy\t\t\tbienfaiteurs\n"
                 "Docteur\tINCONNU\tX\t\t\t\n"
                 "Mgr\tESSAI-TRES-LONG-NOM-POUR-ESSAYER-LA-REDUCTION-DE-LA-LIGNE\tAlphonse-Marie-Joseph-Emmanuel\tÉvêque d’essai\t\tévêques")
        pg.evaluate("([s, v]) => { document.querySelector(s).value = v; }", ["#fnDestColle", colle])
        pg.evaluate("document.querySelector('#fnDestColler').click()")
        pg.wait_for_timeout(900)
        ids = pg.evaluate("window.__DEST.rangs.map(r => r.identifiant + ' ' + r.formule + ' ' + r.nom)")
        if len(ids) != 3 or not ids[0].startswith("N-2026-0001 Révérend Père") or "Madame" not in ids[1] or "Son Excellence Monseigneur" not in ids[2]:
            pb.append(f"[{nom}] collage depuis Excel faux : {ids}")
        if pg.evaluate("window.__DEST.rangs.some(r => r.nom === 'INCONNU')"):
            pb.append(f"[{nom}] une ligne à la formule inconnue a été ajoutée")
        # doublon refusé
        pg.evaluate("([s, v]) => { document.querySelector(s).value = v; }", ["#fnDestColle", "Madame\tEssaie\tVoahangy"])
        pg.evaluate("document.querySelector('#fnDestColler').click()")
        pg.wait_for_timeout(700)
        if not any("Doublon" in d for d in dialogues):
            pb.append(f"[{nom}] le doublon n’est pas signalé")
        if pg.evaluate("window.__DEST.rangs.length") != 3:
            pb.append(f"[{nom}] le doublon refusé a quand même été ajouté")
        # retirer la première ligne, puis ajouter : le numéro 0001 n’est pas redonné
        pg.evaluate("document.querySelector('#fnDestCorps [data-dest-retirer]').click()")
        pg.wait_for_timeout(700)
        pg.evaluate("([s, v]) => { document.querySelector(s).value = v; }", ["#fnDestNom", "NOUVEAU"])
        pg.evaluate("document.querySelector('#fnDestAjouter').click()")
        pg.wait_for_timeout(900)
        ids = pg.evaluate("window.__DEST.rangs.map(r => r.identifiant)")
        if "N-2026-0001" in ids or "N-2026-0004" not in ids:
            pb.append(f"[{nom}] numérotation fausse après un retrait : {ids}")
        # l’enveloppe remplie
        pg.evaluate("() => { const t = [...document.querySelectorAll('#fnDestCorps tr[data-dest-id]')].find(x => x.textContent.includes('LONG')); t.querySelector('[data-dest-voir]').click(); }")
        pg.wait_for_timeout(300)
        ap = pg.evaluate("(() => { const g = document.querySelector('#fnDestApercu [data-dest]'); if (!g) return null; const t = [...g.querySelectorAll('text')]; return {txt: t.map(x => x.textContent), ids: g.dataset.dest, y: t.map(x => +x.getAttribute('y')), fs: +t[0].getAttribute('font-size'), tl: t[0].getAttribute('textLength')}; })()")
        if not ap:
            pb.append(f"[{nom}] pas d’aperçu de l’enveloppe remplie")
        else:
            if not ap["txt"][0].startswith("Son Excellence Monseigneur Alphonse"):
                pb.append(f"[{nom}] ligne « À » fausse : {ap['txt'][0][:60]}")
            if "Évêque d’essai" not in ap["txt"] or "N-2026-0003" not in ap["txt"]:
                pb.append(f"[{nom}] adresse ou identifiant absents de l’enveloppe : {ap['txt']}")
            if not (ap["fs"] < 5 and len(ap["txt"]) > 1 and ap["txt"][1] == "ESSAI-TRES-LONG-NOM-POUR-ESSAYER-LA-REDUCTION-DE-LA-LIGNE"):
                pb.append(f"[{nom}] le nom trop long n’est pas réduit ni passé sur la deuxième ligne (taille {ap['fs']}, lignes {ap['txt'][:2]})")
            larg = pg.evaluate("(() => [...document.querySelectorAll('#fnDestApercu [data-dest] text')].filter(t => t.getAttribute('x') === '69').map(t => t.getComputedTextLength ? t.getComputedTextLength() : 0))()")
            if any(x > 80.5 for x in larg):
                pb.append(f"[{nom}] une ligne déborde de l’enveloppe (largeurs en mm : {[round(x, 1) for x in larg]})")
            if ap["y"][0] > 60 or ap["y"][-1] < 100:
                pb.append(f"[{nom}] place du nom ou de l’identifiant fausse : {ap['y']}")
        # impressions : toute la liste, une seule, l’enveloppe vierge
        pg.evaluate("() => { window.__IMPR = []; const z = document.querySelector('#fnDestCorps'); z.querySelector('[data-dest-tout]').click(); z.querySelector('[data-dest-un]').click(); z.querySelector('[data-dest-vierge]').click(); }")
        pg.wait_for_timeout(500)
        im = pg.evaluate("(window.__IMPR || []).map(h => (h.match(/data-dest=\"[^\"]*\"/g) || []).length)")
        if im != [3, 1, 0]:
            pb.append(f"[{nom}] impressions fausses (enveloppes au nom par impression : {im}, attendu [3, 1, 0])")
        # v890 : étiquettes, liste de contrôle, nom dans la carte (option désactivée par défaut)
        pg.evaluate("() => { window.__IMPR = []; document.querySelector('#fnEtqTout').click(); document.querySelector('#fnDestCtrl').click(); }")
        pg.wait_for_timeout(400)
        im = pg.evaluate("window.__IMPR || []")
        if len(im) != 2 or im[0].count('class="etq-p"') != 1 or im[0].count("N-2026-000") != 3 or "Madame Voahangy ESSAIE" not in im[0]:
            pb.append(f"[{nom}] planche d’étiquettes fausse")
        if len(im) == 2 and ("Remise ou envoyée" not in im[1] or im[1].count("N-2026-000") != 3):
            pb.append(f"[{nom}] liste de contrôle fausse")
        if pg.evaluate("document.querySelector('#fnDestCarte').checked || !!document.querySelector('[data-dest-carte]')"):
            pb.append(f"[{nom}] le nom dans la carte n’est pas désactivé par défaut")
        pg.evaluate("() => { const c = document.querySelector('#fnDestCarte'); c.checked = true; c.dispatchEvent(new Event('change')); }")
        pg.wait_for_timeout(700)
        pg.evaluate("() => { window.__IMPR = []; const t = [...document.querySelectorAll('#fnDestCorps tr[data-dest-id]')].find(x => x.textContent.includes('Voahangy')); t.querySelector('[data-dest-carte]').click(); }")
        pg.wait_for_timeout(500)
        im = pg.evaluate("(window.__IMPR || []).join('')")
        if not re.search(r">\s*Madame Voahangy,\s*</p>", im):
            pb.append(f"[{nom}] la carte au nom ne porte pas « Madame Voahangy, » en tête de l’intérieur")

        if err:
            pb.append(f"[{nom}] erreur JavaScript : {err[0][:200]}")
        b.close()


try:
    essai(1240, "ordinateur")
    essai(390, "telephone")
finally:
    srv.shutdown()

texte = "## Enveloppes au nom du destinataire (partie A)\n\n" + ("\n".join(f"- ❌ {x}" for x in pb) if pb else
        "- ✅ Liste vue par le Préfet et le secrétariat seulement ; collage depuis Excel (formules abrégées, ligne inconnue refusée) ; "
        "doublon signalé ; identifiants N-2026-0001… jamais redonnés ; enveloppe remplie (nom réduit, adresse, identifiant) ; "
        "impression de la liste, d’une enveloppe, et enveloppe vierge ; étiquettes A4, liste de contrôle, nom dans la carte (désactivé par défaut).")
print(texte)
if os.environ.get("GITHUB_STEP_SUMMARY"):
    with open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8") as f:
        f.write(texte + "\n")
sys.exit(1 if pb else 0)
