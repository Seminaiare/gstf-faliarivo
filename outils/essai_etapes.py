#!/usr/bin/env python3
"""GSTF · Garde-fou : dépôt en étapes (plan, brouillon, puis TP final), au choix de chaque directeur (v1012, SQL 318).
Le site est servi en local avec la FAUSSE base ; rien n’est lu ni écrit dans la vraie base.
  A. Étudiant : sous un travail dont le directeur a activé les étapes, « Mon plan » et « Mon brouillon » ; le plan déposé part dans
     son dossier (tp/<id>/etape-…) avec son empreinte (tp_etape_deposer) ; rien si le directeur ne l’a pas activé.
  B. Directeur : « Mes étudiants de travaux pratiques » : activer les étapes ; état de chaque étudiant (plan, brouillon, continuité).
Usage : python3 outils/essai_etapes.py [dossier du dépôt]"""
import functools, http.server, os, sys, threading
from playwright.sync_api import sync_playwright
RACINE = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
FAUSSE = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "fausse_base_essai.js"), encoding="utf-8").read()
pb, vus = [], []


class Silence(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Silence, directory=RACINE))
PORT = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()


def etudiant(pg):
    r = pg.evaluate("""async () => { await chargerEspace(); await chargerMorceau('portail'); state.profil = {type: 'etudiant', id: 3, annee: 1, prenoms: 'Essai', nom: 'ETUDIANT', numero: 1, email: 'e@x'};
      window.__DB.directeurs_etapes = [{directeur_id: 'dirA', actif: true}, {directeur_id: 'dirB', actif: false}]; window.__DB.tp_etapes = [{tp_id: 5, etape: 'plan', depose_le: '2026-12-10T08:00:00Z'}];
      TPD.parEtu = TPD.parEtu || {}; TPD.parEtu[3] = [{id: 5, directeur_id: 'dirA'}, {id: 6, directeur_id: 'dirB'}];
      const vus = [], rpc = sb.rpc, st = sb.storage.from; sb.rpc = (n, a) => { vus.push([n, a]); return n === 'tp_etape_deposer' ? Promise.resolve({data: null, error: null}) : rpc.call(sb, n, a) };
      sb.storage.from = (b) => ({...st(b), upload: async (ch) => { vus.push(['upload', ch]); return {data: {}, error: null} }});
      const pts = window.pdfTexteSimple; window.pdfTexteSimple = async () => 'I. Le contexte du passage. II. La structure de la bénédiction. III. Une actualisation pour nos paroisses. '.repeat(5);
      const x = document.createElement('div'); x.id = 'stuTpCases'; x.innerHTML = '<div data-stp="m1" data-stp-id="5"></div><div data-stp="m2" data-stp-id="6"></div>'; document.body.appendChild(x);
      await stuEtapes(x); const b5 = x.querySelector('[data-stp-id="5"] [data-etapes]'), b6 = x.querySelector('[data-stp-id="6"] [data-etapes]'), t5 = b5 ? b5.textContent : '';
      const i = b5 && b5.querySelector('[data-etape="brouillon"]'); if (i) { const dt = new DataTransfer(); dt.items.add(new File(['%PDF'], 'b.pdf', {type: 'application/pdf'})); i.files = dt.files; i.dispatchEvent(new Event('change')) }
      for (let k = 0; k < 30 && !vus.some((v) => v[0] === 'tp_etape_deposer'); k++) await new Promise((r) => setTimeout(r, 100));
      const d = vus.find((v) => v[0] === 'tp_etape_deposer'), up = vus.find((v) => v[0] === 'upload'); sb.rpc = rpc; sb.storage.from = st; window.pdfTexteSimple = pts; x.remove();
      return {t5, b6: !!b6, d: d && {tp: d[1].p_tp, etape: d[1].p_etape, f: d[1].p_fichier, n: d[1].p_hashes.length}, up: up && up[1]} }""")
    if "Dépôt en étapes" not in r["t5"] or "✅ Mon plan" not in r["t5"] or r["b6"]:
        pb.append(f"A. bloc des étapes : « {r['t5'][:200]} », bloc sans étapes {r['b6']}")
    elif not r["d"] or r["d"]["tp"] != 5 or r["d"]["etape"] != "brouillon" or not str(r["d"]["f"]).startswith("tp/3/etape-5-brouillon-") or r["d"]["n"] < 5 or r["up"] != r["d"]["f"]:
        pb.append(f"A. dépôt du brouillon : {r['d']}, envoi {r['up']}")
    else:
        vus.append("étudiant : étapes seulement si le directeur les a activées ; plan déjà déposé ✅ ; brouillon déposé dans son dossier avec son empreinte")


def directeur(pg):
    r = pg.evaluate("""async () => { state.profil = {type: 'enseignant', role: 'enseignant', id: 'dirA', prenoms: 'Essai', nom: 'DIR', email: 'd@x'}; window.__DB.directeurs_etapes = [];
      const vus = [], rpc = sb.rpc; window.confirm = () => true;
      sb.rpc = (n, a) => { vus.push([n, a]); if (n === 'directeur_etapes') { window.__DB.directeurs_etapes = [{directeur_id: 'dirA', actif: a.p_actif}]; return Promise.resolve({data: null, error: null}) }
        if (n === 'tp_etapes_suivi') return Promise.resolve({data: [{tp_id: 11, plan_le: '2026-12-01', brouillon_le: '2026-12-05', continuite: 8}, {tp_id: 12, plan_le: '2026-12-01', brouillon_le: '2026-12-05', continuite: 74}], error: null});
        return rpc.call(sb, n, a) };
      const z = document.createElement('div'); z.innerHTML = '<details open><summary>Mes étudiants</summary><table><tr data-ptp="11"><td>1</td><td>A</td><td>s</td><td>w</td></tr><tr data-ptp="12"><td>2</td><td>B</td><td>s</td><td>w</td></tr></table></details>'; document.body.appendChild(z);
      await profEtapes(z); const avant = z.querySelector('[data-etapes-bar]').textContent; z.querySelector('[data-etapes-bascule]').click();
      for (let k = 0; k < 30 && !z.querySelector('[data-ptp="11"] [data-pf-etapes]'); k++) await new Promise((r) => setTimeout(r, 100));
      const apres = z.querySelector('[data-etapes-bar]').textContent, t11 = (z.querySelector('[data-ptp="11"] [data-pf-etapes]') || {}).textContent || '', t12 = (z.querySelector('[data-ptp="12"] [data-pf-etapes]') || {}).textContent || '';
      sb.rpc = rpc; z.remove(); return {avant, apres, t11, t12, act: (vus.find((v) => v[0] === 'directeur_etapes') || [])[1]} }""")
    if "l’activer pour mes étudiants" not in r["avant"] or not r["act"] or r["act"].get("p_actif") is not True or "activé" not in r["apres"]:
        pb.append(f"B. activer : « {r['avant']} » → « {r['apres']} », {r['act']}")
    elif "TP final sans rapport avec le brouillon : 8 %" not in r["t11"] or "74 % du TP final déjà dans le brouillon" not in r["t12"]:
        pb.append(f"B. état : « {r['t11']} » / « {r['t12']} »")
    else:
        vus.append("directeur : étapes activées d’un clic ; plan et brouillon de chaque étudiant, TP final sans rapport avec le brouillon signalé (8 %)")


def essai():
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page(viewport={"width": 1280, "height": 900})
        err = []
        pg.on("pageerror", lambda e: err.append(str(e)))
        pg.add_init_script(FAUSSE)
        pg.route("**/*", lambda r: r.continue_() if r.request.url.startswith(f"http://127.0.0.1:{PORT}") else r.fulfill(status=204, body=""))
        pg.goto(f"http://127.0.0.1:{PORT}/index.html", wait_until="domcontentloaded")
        pg.wait_for_timeout(1800)
        for f in (etudiant, directeur):
            try:
                f(pg)
            except Exception as e:
                pb.append(f"essai interrompu : {str(e)[:200]}")
        for x in err:
            pb.append(f"erreur JavaScript : {x[:160]}")
        b.close()


try:
    essai()
finally:
    srv.shutdown()
lignes = ["## Dépôt en étapes (plan, brouillon, puis TP final)", "", "- ✅ tout est en ordre" if not pb else f"- ❌ {len(pb)} problème(s) :"]
lignes += [f"  - {x}" for x in pb] + ["", "<details><summary>Cas essayés</summary>", ""] + [f"- {x}" for x in vus] + ["", "</details>"]
texte = "\n".join(lignes)
print(texte)
if os.environ.get("GITHUB_STEP_SUMMARY"):
    open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8").write(texte + "\n")
sys.exit(1 if pb else 0)
