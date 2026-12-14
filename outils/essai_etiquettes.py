#!/usr/bin/env python3
"""GSTF · Garde-fou : étiquettes QR vierges de la bibliothèque (13 décembre 2026, v1020, SQL 325).

Le site est servi en local avec la FAUSSE base (titres inventés) ; rien n'est lu ni écrit dans la vraie base.

  A. Les codes : « …/#etq=E00012 », « E00012 », « e00012 » donnent E00012 ; « #livre=5 », « 5 » et du texte n'en donnent pas.
     Les anciennes étiquettes (#livre=ID) marchent toujours.
  B. Couverture lue → livre : les mots lus (les grands comptent double) désignent le bon livre du catalogue, avant ses voisins ;
     le tome lu départage deux tomes ; des mots sans rapport ne proposent rien.
  C. Un étudiant scanne : étiquette reliée → la fiche du livre s’ouvre dans la Bibliothèque ; étiquette pas encore reliée →
     « Étiquette pas encore attribuée », sans fenêtre de liaison.
  D. Le bibliothécaire scanne une étiquette pas reliée : la fenêtre s’ouvre ; la photo de la couverture (lecture simulée)
     propose le bon livre ; « ✅ C’est ce livre » relie (biblio_etiquette_relier), la photo devient la couverture si la fiche
     n’en a pas, et un titre illisible peut être remplacé par le titre lu. La recherche par le titre marche aussi.
  E. Prêt au téléphone : une étiquette vierge reliée donne le bon livre (livreDeCodeA).
  F. (v1022) Le compteur dit combien d’étiquettes vierges sont imprimées, reliées, pas encore reliées (avec leurs numéros).
     Planches vierges : « Étiquettes vierges » réserve les numéros (biblio_etiquettes_reserver) et imprime une étiquette par
     numéro, chacune avec son code QR « #etq=E… » et son numéro.
  G. (v1035) Titres illisibles (lecture ratée d’une couverture, ex. « _ _ w [ = alien A mi O ») : la fiche est « à revoir »,
     sans étiquette à titre ; les vrais titres (tomes, sigles, malgache, latin, années) ne le sont pas.
  H. (v1036) « Tracer le contour » est décoché au départ (planches prédécoupées) : pas de trait ; coché, le choix reste gardé.
Usage : python3 outils/essai_etiquettes.py [dossier du dépôt]"""
import functools, http.server, os, sys, threading
from playwright.sync_api import sync_playwright

RACINE = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
FAUSSE = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "fausse_base_essai.js"), encoding="utf-8").read()
pb, vus = [], []
# une image JPEG minuscule (1 × 1), assez pour createImageBitmap
JPEG = bytes.fromhex("ffd8ffe000104a46494600010100000100010000ffdb004300080606070605080707070909080a0c140d0c0b0b0c1912130f141d1a1f1e1d1a1c1c20242e2720222c231c1c2837292c30313434341f27393d38323c2e333432ffc0000b080001000101011100ffc4001f0000010501010101010100000000000000000102030405060708090a0bffc400b5100002010303020403050504040000017d01020300041105122131410613516107227114328191a1082342b1c11552d1f02433627282090a161718191a25262728292a3435363738393a434445464748494a535455565758595a636465666768696a737475767778797a838485868788898a92939495969798999aa2a3a4a5a6a7a8a9aab2b3b4b5b6b7b8b9bac2c3c4c5c6c7c8c9cad2d3d4d5d6d7d8d9dae1e2e3e4e5e6e7e8e9eaf1f2f3f4f5f6f7f8f9faffda0008010100003f00fbd3ffd9")


class Silence(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Silence, directory=RACINE))
PORT = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()

DONNEES = r"""async () => {
  await chargerMorceau('bibliotheque');
  window.__DB.livres = [
    {id: 11, titre: 'Introduction à la théologie morale', auteur: 'Servais Pinckaers', cote: '', couverture: null},
    {id: 12, titre: 'Théologie morale fondamentale', auteur: 'Jean Essai', cote: '', couverture: 'livres/12.jpg'},
    {id: 13, titre: 'Histoire de l’Église, tome 2', auteur: 'Pierre Essai', cote: ''},
    {id: 14, titre: 'Histoire de l’Église, tome 3', auteur: 'Pierre Essai', cote: ''},
    {id: 15, titre: 'Ihe Oatechism ot the CathoIic Church, 1994, ed.', auteur: '', cote: '', couverture: null}];
  window.__DB.bibliotheque_etiquettes = [{code: 'E00001', livre_id: 12}, {code: 'E00002', livre_id: null}, {code: 'E00003', livre_id: null}];
  ETQ_CAT = null;
  window.__toasts = []; const t0 = toast; toast = (a, b, c) => { window.__toasts.push([a, b || '', c || 'ok']); };
  window.__imprime = null; printPages = (h) => { window.__imprime = h; };
  chargerQr = async () => {}; qrSvg = (u) => `<svg data-u="${u}"></svg>`;
  scannerQR = async () => window.__SCAN; const sf = sb.storage.from; sb.storage.from = (b) => ({...sf(b), getPublicUrl: (x) => ({data: {publicUrl: 'https://essai.invalid/' + x}})});
  return true;
}"""


def attendre(pg, f, arg=None, timeout=6000):
    """Attend qu’une fonction de la page rende vrai (l’attente de Playwright par texte est refusée par la règle CSP du site)."""
    for _ in range(timeout // 100):
        if pg.evaluate(f, arg):
            return True
        pg.wait_for_timeout(100)
    raise TimeoutError("attente trop longue : " + f[:80])


def essai_codes(pg):
    r = pg.evaluate("""() => ({a: etqDeCode('https://gstf-faliarivo.ovh/#etq=E00012'), b: etqDeCode('E00012'), c: etqDeCode(' e00012 '),
      d: etqDeCode('https://gstf-faliarivo.ovh/#livre=5'), e: etqDeCode('5'), f: etqDeCode('Bonjour'), g: etqDeCode('E000123'),
      l: livreDeCode('https://gstf-faliarivo.ovh/#livre=5'), u: etqUrl('E00012')})""")
    att = {"a": "E00012", "b": "E00012", "c": "E00012", "d": None, "e": None, "f": None, "g": None, "l": 5}
    faux = {k: r[k] for k in att if r[k] != att[k]}
    if faux or not r["u"].endswith("/#etq=E00012"):
        pb.append(f"A. codes : {faux} {r['u']}")
    else:
        vus.append("codes : #etq=E00012, E00012, e00012 → E00012 ; #livre=5 reste le livre 5 ; « 5 », du texte, E000123 → rien")


def essai_classer(pg):
    r = pg.evaluate("""() => { const cat = window.__DB.livres, w = (s, g) => s.split(' ').map((t) => ({t, g}));
      const a = etqClasser([...w('INTRODUCTION À LA THÉOLOGIE MORALE', true), ...w('Servais Pinckaers Éditions du Cerf', false)], cat).map((x) => x.l.id);
      const b = etqClasser([...w('HISTOIRE DE L’ÉGLISE', true), ...w('Tome 3', false)], cat).map((x) => x.l.id);
      const c = etqClasser(w('Recettes de cuisine malgache', true), cat).map((x) => x.l.id);
      return {a, b, c} }""")
    if not r["a"] or r["a"][0] != 11 or not r["b"] or r["b"][0] != 14 or r["c"]:
        pb.append(f"B. couverture → livre : {r}")
    else:
        vus.append(f"couverture lue → livre 11 en tête ({r['a']}), tome 3 lu → livre 14 en tête ({r['b']}), mots sans rapport → aucune proposition")


def essai_etudiant(pg):
    pg.evaluate("() => { BQ.biblio = false; window.__toasts = []; }")
    pg.evaluate("() => { location.hash = 'etq=E00002'; }")
    attendre(pg, "() => window.__toasts.length > 0")
    r = pg.evaluate("() => ({t: window.__toasts.map((x) => x[0]).join(' | '), dlg: !!document.querySelector('dialog[open] [data-etq-photo]')})")
    if "pas encore attribuée" not in r["t"] or r["dlg"]:
        pb.append(f"C. étudiant, étiquette pas reliée : {r}")
    else:
        vus.append("étudiant, étiquette pas reliée : « Étiquette pas encore attribuée », pas de fenêtre de liaison")
    pg.evaluate("() => { location.hash = 'etq=E00001'; }")
    attendre(pg, "() => (document.querySelector('#bqQ') || {}).value === 'Théologie morale fondamentale'")
    vus.append("étudiant, étiquette E00001 reliée au livre 12 : la Bibliothèque cherche « Théologie morale fondamentale »")


def essai_relier(pg):
    pg.evaluate("""() => { BQ.biblio = true; window.__appels.length = 0; document.querySelectorAll('dialog[open]').forEach((d) => d.close());
      etqIsbn = async () => null;
      etqLire = async () => [...'IHE CATECHISM OF THE CATHOLIC CHURCH'.split(' ').map((t) => ({t, g: true})), {t: 'Libreria', g: false}]; }""")
    pg.evaluate("() => { location.hash = 'etq=E00003'; }")
    attendre(pg, "() => !!document.querySelector('dialog[open] [data-etq-photo]')")
    pg.set_input_files("dialog[open] [data-etq-photo]", files=[{"name": "couv.jpg", "mimeType": "image/jpeg", "buffer": JPEG}])
    attendre(pg, "() => !!document.querySelector('dialog[open] [data-etq-ok]')")
    prem = pg.evaluate("() => document.querySelector('dialog[open] [data-etq-livre]').dataset.etqLivre")
    if prem != "15":
        pb.append(f"D. photo de la couverture : premier livre proposé {prem}, attendu 15")
        return
    pg.evaluate("() => document.querySelector('dialog[open] [data-etq-ok=\"15\"]').click()")
    attendre(pg, "() => !!document.querySelector('dialog[open] [data-etq-fait]')")
    r = pg.evaluate("""() => ({rpc: window.__appels.filter((a) => a.rpc === 'biblio_etiquette_relier').map((a) => a.a),
      couv: window.__DB.livres.find((l) => l.id === 15).couverture, titre: !!document.querySelector('dialog[open] [data-etq-titre]'),
      suiv: !document.querySelector('dialog[open] [data-etq-suiv]').hidden})""")
    if r["rpc"] != [{"p_code": "E00003", "p_livre": 15}] or not r["couv"] or not r["titre"] or not r["suiv"]:
        pb.append(f"D. relier : {r}")
        return
    pg.evaluate("() => { const d = document.querySelector('dialog[open]'); d.querySelector('[data-etq-titre]').value = 'The Catechism of the Catholic Church'; d.querySelector('[data-etq-titre-ok]').click(); }")
    attendre(pg, "() => window.__DB.livres.find((l) => l.id === 15).titre === 'The Catechism of the Catholic Church'")
    vus.append("bibliothécaire : photo → livre 15 proposé, « ✅ C’est ce livre » relie E00003, la photo devient la couverture, le titre illisible est remplacé")
    # recherche par le titre
    pg.evaluate("() => { document.querySelectorAll('dialog[open]').forEach((d) => d.close()); etqRelier('E00002'); }")
    attendre(pg, "() => !!document.querySelector('dialog[open] [data-etq-q]')")
    pg.evaluate("() => { const i = document.querySelector('dialog[open] [data-etq-q]'); i.value = 'histoire tome 2'; i.dispatchEvent(new Event('input')); }")
    attendre(pg, "() => !!document.querySelector('dialog[open] [data-etq-livre]')")
    ids = pg.evaluate("() => [...document.querySelectorAll('dialog[open] [data-etq-livre]')].map((x) => x.dataset.etqLivre)")
    if "13" not in ids:
        pb.append(f"D. recherche par le titre « histoire tome 2 » : {ids}")
    else:
        vus.append(f"recherche par le titre « histoire tome 2 » → {ids}")
    pg.evaluate("() => document.querySelectorAll('dialog[open]').forEach((d) => d.close())")


def essai_pret(pg):
    r = pg.evaluate("async () => ({a: await livreDeCodeA('https://gstf-faliarivo.ovh/#etq=E00001'), b: await livreDeCodeA('https://gstf-faliarivo.ovh/#livre=7')})")
    if r != {"a": 12, "b": 7}:
        pb.append(f"E. prêt au téléphone : {r}")
    else:
        vus.append("prêt au téléphone : #etq=E00001 → livre 12 ; ancienne étiquette #livre=7 → livre 7")


def essai_planches(pg):
    pg.evaluate("""() => { window.__RPC = {biblio_etiquettes_reserver: Array.from({length: 30}, (_, i) => 'E' + String(101 + i).padStart(5, '0'))};
      BQ.sous = 'etiquettes'; renderGestionBiblio(); }""")
    attendre(pg, "() => !!document.querySelector('#etQui option[value=vierges]')")
    attendre(pg, "() => !!document.querySelector('#etVierInfo [data-et-pasrel]')")
    c = pg.evaluate("document.querySelector('#etVierInfo').textContent")
    if "3 étiquette(s) vierge(s)" not in c or "1 reliée(s)" not in c or "2 pas encore reliée(s) : E00002, E00003" not in c:
        pb.append(f"F. compteur des étiquettes vierges : « {c} »")
    else:
        vus.append(f"compteur : « {c} »")
    pg.evaluate("() => { const s = document.querySelector('#etQui'); s.value = 'vierges'; s.dispatchEvent(new Event('change')); document.querySelector('#etNb').value = '30'; document.querySelector('#etGo').click(); }")
    attendre(pg, "() => !!window.__imprime")
    r = pg.evaluate("""() => { const d = document.createElement('div'); d.innerHTML = window.__imprime;
      return {n: d.querySelectorAll('.et[data-etq]').length, pages: d.querySelectorAll('.pa-page').length, u: d.querySelector('.et svg').dataset.u,
        num: d.querySelector('.et .et-cote').textContent, rpc: window.__appels.filter((a) => a.rpc === 'biblio_etiquettes_reserver').map((a) => a.a),
        nb: document.querySelector('#etNbL').hidden} }""")
    if r["n"] != 30 or r["pages"] != 2 or not r["u"].endswith("#etq=E00101") or r["num"] != "E00101" or r["rpc"] != [{"p_n": 30}] or r["nb"]:
        pb.append(f"F. planches vierges : {r}")
    else:
        vus.append("planches vierges : 30 numéros réservés, 30 étiquettes sur 2 planches, QR « #etq=E00101 », numéro imprimé")


def essai_illisibles(pg):
    illisibles = ["_ _ w [ = alien A mi O", "11111 BECCELELE", "es Oo} con en ee", "_L i 4 pdf ES", "— ao €",
                  "- slélélsle ls (85 sl IS [él Elle fe EE SES IS FÉES", "-1| 345353 H3 q 9 gggsgg ge"]
    bons = [": Paroles, (Deutéronome)", ": Yesha'yah, (Isaïe)", "CIC", "DH 3001-3045", "Ny Baiboly Masina", "Le Sauveur, T.II",
            "T.II, C - F", "Documents historiques de Mscar, n°1 à 8", "Le corps mystique du Christ, T.I/1ère&2è p.", "Lumen gentium", ""]
    r = pg.evaluate("([a, b]) => ({a: a.filter((t) => !bqARevoir({titre: t})), b: b.filter((t) => bqARevoir({titre: t}))})", [illisibles, bons])
    if r["a"] or r["b"]:
        pb.append(f"G. titres illisibles : pas repérés {r['a']} ; bons titres refusés {r['b']}")
    else:
        vus.append(f"titres illisibles : {len(illisibles)} repérés « à revoir », {len(bons)} vrais titres gardés")
    pg.evaluate("() => { window.__imprime = null; window.__DB.livres.push({id: 16, titre: '_ _ w [ = alien A mi O', auteur: '', cote: 'GE8', exemplaires: 1}); }")
    pg.evaluate("() => { BQ.sous = 'etiquettes'; renderGestionBiblio(); }")
    attendre(pg, "() => !!document.querySelector('#etQui option[value=tous]')")
    pg.evaluate("() => { const s = document.querySelector('#etQui'); s.value = 'tous'; s.dispatchEvent(new Event('change')); document.querySelector('#etGo').click(); }")
    attendre(pg, "() => !!window.__imprime || /revoir/.test(document.querySelector('#etN').textContent)")
    r = pg.evaluate("() => ({t: document.querySelector('#etN').textContent, p: (window.__imprime || '').includes('alien')})")
    if r["p"] or "à revoir" not in r["t"]:
        pb.append(f"G. étiquettes à titre : le titre illisible est imprimé ou pas signalé : {r}")
    else:
        vus.append(f"étiquettes à titre : le titre illisible n’est pas imprimé (« {r['t']} »)")


def essai_contour(pg):
    pg.evaluate("() => { try { localStorage.removeItem('gstf-et-cadre'); } catch {} window.__imprime = null; BQ.sous = 'etiquettes'; renderGestionBiblio(); }")
    attendre(pg, "() => !!document.querySelector('#etCadre')")
    r1 = pg.evaluate("() => document.querySelector('#etCadre').checked")
    pg.evaluate("() => { const c = document.querySelector('#etCadre'); c.checked = true; c.dispatchEvent(new Event('change')); BQ.sous = 'etiquettes'; renderGestionBiblio(); }")
    attendre(pg, "() => !!document.querySelector('#etCadre')")
    r2 = pg.evaluate("() => document.querySelector('#etCadre').checked")
    pg.evaluate("() => { const c = document.querySelector('#etCadre'); c.checked = false; c.dispatchEvent(new Event('change')); }")
    if r1 or not r2:
        pb.append(f"H. contour : décoché au départ {not r1}, choix gardé {r2}")
    else:
        vus.append("contour : décoché au départ, le choix « coché » est gardé sur l’appareil")


def essai():
    with sync_playwright() as p:
        b = p.chromium.launch()
        ctx = b.new_context(viewport={"width": 390, "height": 844}, service_workers="block")
        pg = ctx.new_page()
        err = []
        pg.on("pageerror", lambda e: err.append(str(e)))
        pg.add_init_script(FAUSSE)
        pg.route("**/*", lambda r: r.continue_() if r.request.url.startswith(f"http://127.0.0.1:{PORT}") else r.fulfill(status=204, body=""))
        pg.goto(f"http://127.0.0.1:{PORT}/index.html", wait_until="domcontentloaded")
        pg.wait_for_timeout(1800)
        pg.evaluate(DONNEES)
        for f in (essai_codes, essai_classer, essai_etudiant, essai_relier, essai_pret, essai_planches, essai_illisibles, essai_contour):
            try:
                f(pg)
            except Exception as e:
                pb.append(f"essai interrompu ({f.__name__}) : {str(e)[:200]}")
        for x in err:
            pb.append(f"erreur JavaScript : {x[:160]}")
        b.close()


try:
    essai()
finally:
    srv.shutdown()
lignes = ["## Étiquettes QR vierges de la bibliothèque (codes, couverture → livre, scan étudiant, liaison, prêt, planches)", ""]
lignes.append("- ✅ tout est en ordre" if not pb else f"- ❌ {len(pb)} problème(s) :")
lignes += [f"  - {x}" for x in pb]
lignes += ["", "<details><summary>Cas essayés</summary>", ""] + [f"- {x}" for x in vus] + ["", "</details>"]
texte = "\n".join(lignes)
print(texte)
if os.environ.get("GITHUB_STEP_SUMMARY"):
    open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8").write(texte + "\n")
sys.exit(1 if pb else 0)
