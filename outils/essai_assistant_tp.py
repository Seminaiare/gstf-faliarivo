#!/usr/bin/env python3
"""GSTF · Garde-fou : « Déposer mon TP pas à pas » (v1015), depuis l’Aide ou « Mes travaux pratiques ».
Le site est servi en local avec la FAUSSE base ; rien n’est lu ni écrit dans la vraie base.
  A. L’Aide : « dépôt du TP » trouve la fiche, et son bouton « 🧭 Commencer » ouvre l’assistant.
  B. L’assistant : le travail est choisi par son nom entier ; le directeur, le titre, puis le PDF vont dans CETTE ligne-là
     (jamais dans une autre case) ; l’envoi et l’engagement restent ceux de la ligne.
  C. Une case dont le directeur n’est pas encore choisi : la demande part par la ligne ; une case pas encore ouverte : on le dit.
Usage : python3 outils/essai_assistant_tp.py [dossier du dépôt]"""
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
CASES = """<div id="hote"><details id="stuTpCases" open><summary>📚 Mes travaux pratiques</summary><ul>
 <li><b>TP de matière n° 1</b> · Écriture sainte (Évangiles synoptiques) · P. Cesare BUSSECHI <span class="float-right">en cours</span>
  <div data-stp="m1" data-stp-id="11"><p>Directeur : <b>P. Cesare BUSSECHI</b> · Évangiles synoptiques</p><input data-f="sujet" value=""><button type="button" data-stp-ok>Déclarer mon sujet</button><label>📤 Déposer mon TP (PDF)<input type="file" hidden data-stp-f></label></div></li>
 <li><b>TP de matière n° 2</b> <span class="float-right">à faire</span>
  <div data-stp="m2" data-stp-id=""><select data-stp-choix><option value="">Cours de mon TP…</option><option value="c7" data-prof="p1">Christologie · P. A</option></select><button type="button" data-stp-dem>Demander</button><input data-f="sujet" value=""><button type="button" data-stp-ok>Déclarer</button><label><input type="file" hidden data-stp-f></label></div></li>
 <li><b>Symposium</b> <span class="float-right">à faire</span><div data-stp="symposium" data-stp-id=""><p>Directeur désigné : <b>P. B</b></p><input data-f="sujet" value="Le synode"><button type="button" data-stp-ok>Déclarer</button><span data-stp-ferme>📭 Dépôt pas encore ouvert : la date de remise n’est pas encore fixée.</span></div></li></ul></details></div>"""


def essai():
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page(viewport={"width": 420, "height": 860})
        err = []
        pg.on("pageerror", lambda e: err.append(str(e)))
        pg.add_init_script(FAUSSE)
        pg.route("**/*", lambda r: r.continue_() if r.request.url.startswith(f"http://127.0.0.1:{PORT}") else r.fulfill(status=204, body=""))
        pg.goto(f"http://127.0.0.1:{PORT}/index.html", wait_until="domcontentloaded")
        pg.wait_for_timeout(1800)
        try:
            r = pg.evaluate("""async (CASES) => { await chargerMorceau('portail'); state.profil = {type: 'etudiant', id: 3, annee: 1, prenoms: 'Jhone', nom: 'ESSAI', email: 'e@x'};
              await aideCharger(); const st = window.showTab; window.showTab = () => {}; const z = document.createElement('div'); z.innerHTML = CASES; document.body.appendChild(z);
              const vus = []; z.querySelectorAll('[data-stp]').forEach((d) => { d.querySelector('[data-stp-ok]').onclick = () => vus.push(['sujet', d.dataset.stp, d.querySelector('[data-f="sujet"]').value]);
                const f = d.querySelector('[data-stp-f]'); f && (f.onchange = (ev) => vus.push(['fichier', d.dataset.stp, ev.target.files[0] && ev.target.files[0].name]));
                const m = d.querySelector('[data-stp-dem]'); m && (m.onclick = () => { vus.push(['demande', d.dataset.stp, d.querySelector('[data-stp-choix]').value]); m.remove() }) });
              const fiche = AIDE.find((x) => x.q === 'Dépôt du TP : déposer mon TP sur le site, étape par étape'), q = fiche ? (aideChercher('dépôt du TP')[0] || {}).q : null;
              aideAller(fiche.go, fiche); const D = () => [...document.querySelectorAll('dialog[open]')].pop(), att = async (f) => { for (let k = 0; k < 120 && !f(); k++) await new Promise((r) => setTimeout(r, 100)) };
              await att(() => D() && D().textContent.includes('Quel travail')); const t1 = D().textContent, choix = [...D().querySelectorAll('[data-a-k]')].map((x) => x.textContent);
              D().querySelector('[data-a-k="m1"]').click(); await att(() => D().textContent.includes('Votre directeur')); const t2 = D().textContent; D().querySelector('[data-a-ok]').click();
              await att(() => D().querySelector('[data-a-sujet]')); D().querySelector('[data-a-sujet]').value = 'Jésus et le sens de la purification du temple'; D().querySelector('[data-a-ok]').click();
              await att(() => D() && D().querySelector('[data-a-pdf]')); const t4 = D().textContent; const dt = new DataTransfer(); dt.items.add(new File(['%PDF'], 'mon_tp.pdf', {type: 'application/pdf'}));
              const i = D().querySelector('[data-a-pdf]'); i.files = dt.files; i.dispatchEvent(new Event('change')); await att(() => !D());
              tpAssistant(); await att(() => D() && D().textContent.includes('Quel travail')); D().querySelector('[data-a-k="m2"]').click(); await att(() => D().querySelector('[data-a-dir]'));
              D().querySelector('[data-a-dir]').selectedIndex = 1; D().querySelector('[data-a-ok]').click(); await att(() => D() && D().querySelector('[data-a-sujet]')); D().close();
              tpAssistant(); await att(() => D() && D().textContent.includes('Quel travail')); D().querySelector('[data-a-k="symposium"]').click(); await att(() => D().textContent.includes('Votre directeur'));
              D().querySelector('[data-a-ok]').click(); await att(() => D().querySelector('[data-a-sujet]')); D().querySelector('[data-a-ok]').click(); await att(() => D().textContent.includes('pas encore ouvert')); const tF = D().textContent; D().close();
              window.showTab = st; z.remove(); return {q, t1, choix, t2, t4, tF, vus} }""", CASES)
            if r["q"] != "Dépôt du TP : déposer mon TP sur le site, étape par étape":
                pb.append(f"A. l’Aide, « dépôt du TP » → « {r['q']} »")
            else:
                vus.append("Aide : « dépôt du TP » trouve la fiche ; son bouton ouvre l’assistant")
            ok_m1 = ["sujet", "m1", "Jésus et le sens de la purification du temple"] in r["vus"] and ["fichier", "m1", "mon_tp.pdf"] in r["vus"] and not any(v[0] == "fichier" and v[1] != "m1" for v in r["vus"])
            if not r["choix"] or "Écriture sainte" not in r["choix"][0] or "P. Cesare BUSSECHI" not in r["t2"] or "TP de matière n° 1" not in r["t4"] or not ok_m1:
                pb.append(f"B. choix {r['choix']}, étape 2 « {r['t2'][:120]} », étape 4 « {r['t4'][:160]} », lignes {r['vus']}")
            else:
                vus.append("assistant : travail choisi par son nom entier (numéro, matière, professeur), directeur montré, titre puis PDF déposés dans cette ligne-là, et nulle part ailleurs")
            if ["demande", "m2", "c7"] not in r["vus"] or "pas encore ouvert" not in r["tF"]:
                pb.append(f"C. demande de directeur {r['vus']}, case fermée « {r['tF'][:120]} »")
            else:
                vus.append("assistant : demande de directeur envoyée par la ligne ; case pas encore ouverte annoncée")
        except Exception as e:
            pb.append(f"essai interrompu : {str(e)[:300]}")
        for x in err:
            pb.append(f"erreur JavaScript : {x[:160]}")
        b.close()


try:
    essai()
finally:
    srv.shutdown()
lignes = ["## « Déposer mon TP pas à pas » (Aide et Mes travaux pratiques)", "", "- ✅ tout est en ordre" if not pb else f"- ❌ {len(pb)} problème(s) :"]
lignes += [f"  - {x}" for x in pb] + ["", "<details><summary>Cas essayés</summary>", ""] + [f"- {x}" for x in vus] + ["", "</details>"]
texte = "\n".join(lignes)
print(texte)
if os.environ.get("GITHUB_STEP_SUMMARY"):
    open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8").write(texte + "\n")
sys.exit(1 if pb else 0)
