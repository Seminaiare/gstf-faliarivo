#!/usr/bin/env python3
"""GSTF · Garde-fou : rapport de conformité aux normes rédactionnelles des TP (v1014, SQL 322).
Le site est servi en local avec la FAUSSE base ; rien n’est lu ni écrit dans la vraie base.
  A. Le moteur, dans le navigateur (pdf.js du site), sur deux TP d’essai (outils/normes_essai, texte inventé) :
     le TP conforme obtient 100 % ; le TP non conforme voit chaque écart relevé, avec ses pages.
  B. Directeur : « Mes étudiants de travaux pratiques » : le rapport se calcule tout seul, s’enregistre (tp_normes_enregistrer),
     « 📏 Normes : … % » apparaît ; un clic ouvre le rapport (Introduction / Développement / Conclusion, pages à revoir).
  C. Préfet : la même chose dans « TP déposés ».
  D. L’étudiant : aucune lecture du rapport dans son portail.
Usage : python3 outils/essai_normes_tp.py [dossier du dépôt]"""
import functools, http.server, os, re, sys, threading
from playwright.sync_api import sync_playwright
RACINE = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
FAUSSE = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "fausse_base_essai.js"), encoding="utf-8").read()
PDFJS_LOCAL = "/tmp/pdfjs311/node_modules/pdfjs-dist/build"  # copie locale de pdf.js 3.11.174 (sinon : le CDN, comme le site)
pb, vus = [], []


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
    m = re.search(r"pdfjs-dist@3\.11\.174/build/(pdf(?:\.worker)?\.min\.js)$", u)
    if m:
        f = os.path.join(PDFJS_LOCAL, m.group(1))
        return r.fulfill(path=f, content_type="application/javascript") if os.path.exists(f) else r.continue_()
    return r.fulfill(status=204, body="")


def moteur(pg):
    r = pg.evaluate("""async () => { await chargerEspace(); await chargerScript(LIBS_IMPORT.pdf); pdfjsLib.GlobalWorkerOptions.workerSrc = LIBS_IMPORT.pdfWorker;
      const lire = async (f) => { const b = await (await fetch('outils/normes_essai/' + f)).arrayBuffer(); return normesAnalyser(await normesExtraire(await pdfjsLib.getDocument({isEvalSupported: false, data: b}).promise)) };
      const B = await lire('tp_conforme.pdf'), M = await lire('tp_non_conforme.pdf'), g = (R) => Object.fromEntries(R.cat.flatMap((c) => c.regles.map((x) => [x.id, x])));
      return {b: B.pct, bKo: B.cat.flatMap((c) => c.regles).filter((x) => x.pct < 100).map((x) => x.titre), m: M.pct, mr: g(M), prop: M.prop} }""")
    if r["b"] != 100:
        pb.append(f"A. TP conforme : {r['b']} % ; règles en défaut : {r['bKo']}")
    else:
        vus.append("moteur : TP conforme à 100 %")
    attendus = {"mg": "marge gauche 2,5 cm", "police": "Arial", "inter": "interligne simple", "retrait": "pas de retrait", "guill": "guillemets droits", "apos": "apostrophes droites",
                "opcit": "op. cit.", "siecles": "19e siècle", "bible": "Jn 3:16", "dates": "06 février", "pnum": "numéros au centre", "titrepct": "titres finis par un point",
                "dev": "développement trop court", "i_pb": "pas de problématique", "tiret": "bibliographie sans tirets", "point": "notes sans point final"}
    manque = [f"{k} ({v})" for k, v in attendus.items() if k not in r["mr"] or r["mr"][k]["pct"] == 100]
    sans_page = [k for k in ("mg", "police", "guill", "opcit", "siecles") if k in r["mr"] and not r["mr"][k]["pages"]]
    if manque or sans_page or not (30 <= r["m"] <= 75):
        pb.append(f"A. TP non conforme ({r['m']} %) : écarts non relevés {manque}, sans pages {sans_page}")
    else:
        vus.append(f"moteur : TP non conforme à {r['m']} %, {len(attendus)} écarts relevés avec leurs pages (marges, police, interligne, guillemets, op. cit., siècles, références bibliques…)")


def liste(pg, qui):
    r = pg.evaluate("""async (qui) => { state.profil = qui === 'dir' ? {type: 'enseignant', role: 'enseignant', id: 'dirA', nom: 'DIR', email: 'd@x'} : {type: 'enseignant', role: 'prefet', id: 'pref', nom: 'PREF', email: 'p@x'};
      const PDF = await (await fetch('outils/normes_essai/tp_conforme.pdf')).blob(), vus = [], rpc = sb.rpc, st = sb.storage.from, garde = {};
      sb.rpc = (n, a) => { vus.push([n, a]); if (n === 'tp_normes_lire') return Promise.resolve({data: Object.values(garde).filter((g) => a.p_tps.includes(g.tp_id)).map((g) => ({...g, rapport: a.p_complet ? g.rapport : null})), error: null});
        if (n === 'tp_normes_enregistrer') { garde[a.p_tp] = {tp_id: a.p_tp, fichier: a.p_fichier, version: a.p_version, pct: a.p_pct, rapport: a.p_rapport, categories: a.p_rapport.cat.map((c) => ({nom: c.nom, pct: c.pct})), fait_le: '2026-12-13T09:00:00Z'}; return Promise.resolve({data: null, error: null}) }
        return rpc.call(sb, n, a) };
      sb.storage.from = (b) => ({...st(b), download: async (f) => { vus.push(['download', f]); return {data: PDF, error: null} }});
      const sel = qui === 'dir' ? 'data-ptp' : 'data-pf-depot', td = qui === 'dir' ? 4 : 3, z = document.createElement('div');
      z.innerHTML = `<details open><summary>x</summary><h4 id="pfPlagDepots">TP déposés</h4><table><tr ${sel}="21"><td>1</td><td>A</td><td>t</td><td>w</td></tr><tr ${sel}="22"><td>2</td><td>B</td><td>t</td><td>w</td></tr></table></details>`; document.body.appendChild(z);
      NORMES.fait = new Set; await normesAugmenter(z, [{id: 21, fichier: 'tp/1/a.pdf'}, {id: 22, fichier: null}], `[${sel}]`, td, qui === 'pf' ? '#pfPlagDepots' : null);
      for (let k = 0; k < 100 && !z.querySelector(`[${sel}="21"] [data-normes-voir]`); k++) await new Promise((r) => setTimeout(r, 100));
      const badge = (z.querySelector(`[${sel}="21"] [data-normes]`) || {}).textContent || '', rien22 = !z.querySelector(`[${sel}="22"] [data-normes]`);
      const b = z.querySelector(`[${sel}="21"] [data-normes-voir]`); b && b.click();
      for (let k = 0; k < 50 && !(document.querySelector('dialog [data-n-corps]') || {textContent: ''}).textContent.includes('Développement'); k++) await new Promise((r) => setTimeout(r, 100));
      const c = document.querySelector('[data-n-corps]'), dlg = c && c.closest('dialog'), t = c ? c.textContent : ''; dlg && dlg.close();
      sb.rpc = rpc; sb.storage.from = st; z.remove();
      return {badge, rien22, t, enr: vus.filter((v) => v[0] === 'tp_normes_enregistrer').map((v) => [v[1].p_tp, v[1].p_fichier, v[1].p_pct]), dl: vus.filter((v) => v[0] === 'download').length} }""", qui)
    nom = "directeur" if qui == "dir" else "Préfet"
    if r["enr"] != [[21, "tp/1/a.pdf", 100]] or "Normes : 100 %" not in r["badge"] or not r["rien22"]:
        pb.append(f"{nom} : enregistré {r['enr']}, badge « {r['badge']} », TP sans fichier sans badge {r['rien22']}")
    elif not all(x in r["t"] for x in ("100 %", "Introduction", "Développement", "Conclusion", "Mise en page", "Bibliographie", "Jamais montré à l’étudiant")):
        pb.append(f"{nom} : rapport ouvert « {r['t'][:300]} »")
    else:
        vus.append(f"{nom} : rapport calculé tout seul ({r['dl']} PDF lu), enregistré, « 📏 Normes : 100 % » ; un clic ouvre le rapport (parties, règles, pages)")


def etudiant():
    for f in ("m-portail.js", "m-membre.js", "app.js"):
        s = open(os.path.join(RACINE, f), encoding="utf-8").read()
        if "tp_normes_lire" in s or "normesDlg(" in s:
            pb.append(f"D. {f} lit le rapport des normes : il ne doit être lu que par le directeur et le Préfet")
            return
    vus.append("étudiant : son portail ne lit jamais le rapport (et la base le lui refuse, SQL 322)")


def essai():
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page(viewport={"width": 1280, "height": 900})
        err = []
        pg.on("pageerror", lambda e: err.append(str(e)))
        pg.add_init_script(FAUSSE)
        pg.route("**/*", route)
        pg.goto(f"http://127.0.0.1:{PORT}/index.html", wait_until="domcontentloaded")
        pg.wait_for_timeout(1800)
        for f in (moteur, lambda x: liste(x, "dir"), lambda x: liste(x, "pf")):
            try:
                f(pg)
            except Exception as e:
                pb.append(f"essai interrompu : {str(e)[:300]}")
        for x in err:
            pb.append(f"erreur JavaScript : {x[:160]}")
        b.close()
    etudiant()


try:
    essai()
finally:
    srv.shutdown()
lignes = ["## Rapport de conformité aux normes rédactionnelles des TP", "", "- ✅ tout est en ordre" if not pb else f"- ❌ {len(pb)} problème(s) :"]
lignes += [f"  - {x}" for x in pb] + ["", "<details><summary>Cas essayés</summary>", ""] + [f"- {x}" for x in vus] + ["", "</details>"]
texte = "\n".join(lignes)
print(texte)
if os.environ.get("GITHUB_STEP_SUMMARY"):
    open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8").write(texte + "\n")
sys.exit(1 if pb else 0)
