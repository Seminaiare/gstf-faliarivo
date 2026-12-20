#!/usr/bin/env python3
"""GSTF · v1062 : essai de la « Fiche d'entretien notée » (rapport de plagiat d'un TP) et du bouton
« 🔍 Vérifier mon TP avant de le déposer » (Mes travaux pratiques).

Fausse base, aucun vrai nom. On vérifie : la fiche reprend les questions préparées ; la moyenne se calcule (sur 3) ;
« Enregistrer » refuse une fiche sans note ; un entretien est écrit dans plagiat_entretiens (tp, notes, résumé, moyenne,
conclusion, remarque) et réaffiché comme « Dernier entretien » ; le bouton des TP ouvre bien le test de l'étudiant ;
le corps du travail (plagCorps) écarte page de garde, sigles et bibliographie.
Usage : python3 outils/essai_entretien_plagiat.py [dossier du dépôt]"""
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
PREFET = "{type:'enseignant',role:'prefet',id:'pf',email:'prefet@exemple.invalid',nom:'ESSAI',prenoms:'Préfet'}"


def attendre(pg, expr, timeout):
    for _ in range(max(1, timeout // 100)):
        if pg.evaluate(expr):
            return
        pg.wait_for_timeout(100)
    raise TimeoutError(f"attente dépassée ({timeout} ms) : {expr[:80]}")


def essai():
    with sync_playwright() as p:
        b = p.chromium.launch()
        ctx = b.new_context(viewport={"width": 1280, "height": 900}, service_workers="block")
        pg = ctx.new_page()
        err = []
        pg.on("pageerror", lambda e: err.append(str(e)))
        pg.add_init_script(FAUSSE)
        pg.route("**/*", lambda r: r.continue_() if r.request.url.startswith(f"http://127.0.0.1:{PORT}") else r.fulfill(status=204, body=""))
        pg.goto(f"http://127.0.0.1:{PORT}/index.html", wait_until="domcontentloaded")
        pg.wait_for_timeout(1800)
        pg.evaluate("async (p) => { state.profil = eval('(' + p + ')'); await chargerEspace(); }", PREFET)
        try:
            # 1) le corps du travail
            c = pg.evaluate("""() => { const g = 'GRAND SEMINAIRE DE THEOLOGIE\\nANNEE ACADEMIQUE 2026-2027\\nSOMMAIRE\\nINTRODUCTION 3\\nBIBLIOGRAPHIE 9\\nI SIGLES ET ABREVIATIONS\\nBJ : Bible de Jérusalem\\nINTRODUCTION\\n';
              const corps = 'alliance '.repeat(120) + '\\nI. LA TERRE\\n' + 'promesse '.repeat(200) + '\\nCONCLUSION\\n' + 'fidélité '.repeat(80);
              const r = plagCorps(g + corps + '\\nBIBLIOGRAPHIE\\nBUIS, Pierre, Josué, Paris, Cerf, 1975.');
              return {garde: /SEMINAIRE|SIGLES|Jérusalem/.test(r), biblio: /BUIS/.test(r), corps: /promesse/.test(r) && /fidélité/.test(r)}; }""")
            if c["garde"] or c["biblio"] or not c["corps"]:
                pb.append(f"plagCorps : {c}")
            else:
                vus.append("corps du travail : page de garde, sigles, sommaire et bibliographie écartés, corps gardé")
            # 2) la fiche d'entretien
            pg.evaluate("""() => { window.__DB.plagiat_entretiens = []; const d = document.createElement('div'); d.id = 'essaiEntr';
              d.innerHTML = '<div data-plag-questions><ol><li>Question une ?</li><li>Question deux ?</li><li>Question trois ?</li></ol></div><div data-plag-entr data-tp="77" data-etu="901"></div>';
              document.body.appendChild(d); plagEntretienCharger(d); }""")
            attendre(pg, "() => document.querySelectorAll('#essaiEntr [data-entr-note]').length === 3", 8000)
            vus.append("fiche d’entretien : les 3 questions préparées reprises, une note et un résumé pour chacune")
            pg.evaluate("() => document.querySelector('#essaiEntr [data-entr-ok]').click()")
            pg.wait_for_timeout(400)
            if pg.evaluate("window.__DB.plagiat_entretiens.length") != 0:
                pb.append("fiche sans aucune note enregistrée (elle doit être refusée)")
            pg.evaluate("""() => { const N = [...document.querySelectorAll('#essaiEntr [data-entr-note]')], R = [...document.querySelectorAll('#essaiEntr [data-entr-res]')];
              N[0].value = '3'; N[1].value = '1'; R[0].value = 'explique bien la thèse'; N[0].dispatchEvent(new Event('change', {bubbles: true}));
              document.querySelector('#essaiEntr [data-entr-concl]').value = 'favorable'; document.querySelector('#essaiEntr [data-entr-rem]').value = 'Livre montré';
              document.querySelector('#essaiEntr [data-entr-ok]').click(); }""")
            attendre(pg, "() => (window.__DB.plagiat_entretiens || []).length === 1", 5000)
            r = pg.evaluate("window.__DB.plagiat_entretiens[0]")
            q = r.get("questions") or []
            if (r.get("tp_id") != 77 or r.get("etudiant_id") != 901 or abs(float(r.get("total") or 0) - 2) > 0.001 or r.get("conclusion") != "favorable"
                    or r.get("remarque") != "Livre montré" or len(q) != 3 or q[0].get("note") != 3 or q[2].get("note") is not None or q[0].get("resume") != "explique bien la thèse"):
                pb.append(f"entretien enregistré : {r}")
            else:
                vus.append("entretien enregistré : notes 3 et 1 → moyenne 2/3, résumé, conclusion « favorable », remarque ; question sans note gardée vide")
            attendre(pg, "() => /Dernier entretien/.test(document.querySelector('#essaiEntr [data-plag-entr]').textContent)", 5000)
            vus.append("après l’enregistrement : « Dernier entretien » daté réaffiché")
            # 3) le bouton des TP ouvre le test de l'étudiant
            pg.evaluate("async () => { await chargerScript('m-portail.js'); }")
            o = pg.evaluate("""() => { let n = 0; const old = window.testerBrouillon; window.testerBrouillon = () => { n++; };
              const x = document.createElement('button'); x.setAttribute('data-stu-tp-test', ''); document.body.appendChild(x); x.click(); x.remove();
              window.testerBrouillon = old; return n; }""")
            if o != 1:
                pb.append(f"« Vérifier mon TP avant de le déposer » : le test s’est ouvert {o} fois (attendu 1)")
            else:
                vus.append("« 🔍 Vérifier mon TP avant de le déposer » ouvre le test de l’étudiant")
        except Exception as e:
            pb.append(f"essai interrompu : {str(e)[:300]}")
        if err:
            pb.append("erreurs JavaScript : " + " | ".join(err[:3]))
        b.close()


essai()
print("## Fiche d’entretien notée et test avant dépôt (v1062)\n")
for v in vus:
    print("- ✅ " + v)
if pb:
    print(f"- ❌ {len(pb)} problème(s) :")
    for x in pb:
        print("  - " + x)
    sys.exit(1)
print("\n**Tout est en ordre.**")
