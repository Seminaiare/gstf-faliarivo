#!/usr/bin/env python3
"""GSTF · Garde-fou : rédaction surveillée, modèle d’écriture de chaque étudiant (v1009, SQL 315).
Le site est servi en local avec la FAUSSE base ; rien n’est lu ni écrit dans la vraie base.
  A. Étudiant : la séance ouverte pour SA classe s’affiche dans « Mon espace » (sujets, temps restant, zone sans correcteur) ;
     coller est bloqué et compté ; le texte s’enregistre (redaction_ecrire) avec le nombre de collages ; rien sans séance ouverte.
  B. Professeur : « ✍️ Rédaction surveillée » ouvre une séance (classe, durée, sujets), montre qui écrit (jamais le texte), la ferme.
Usage : python3 outils/essai_redaction.py [dossier du dépôt]"""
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
    r = pg.evaluate("""async () => { const vus = []; window.__DB.redaction_seances = [{id: 7, annee: 1, annee_academique: ANNEE, sujets: ['Ce qui m’a conduit au séminaire', 'Un passage de l’Évangile'],
        duree_min: 40, ouverte_le: new Date(Date.now() - 5 * 6e4).toISOString(), fermee_le: null}];
      const rpc = sb.rpc; sb.rpc = (n, a) => { vus.push([n, a]); if (n === 'redaction_mon_texte') return Promise.resolve({data: 'Début déjà écrit.', error: null});
        if (n === 'redaction_ecrire') return Promise.resolve({data: {ok: true, nb_mots: (a.p_texte.match(/\\S+/g) || []).length}, error: null}); return rpc.call(sb, n, a) };
      state.profil = {type: 'etudiant', id: 3, annee: 1, prenoms: 'Essai', nom: 'ETUDIANT', numero: 1, email: 'e@x'};
      await chargerMorceau('portail'); await redactionEtu(); const z = document.getElementById('stuRedaction'), t = z && z.querySelector('[data-red-texte]');
      if (!t) { sb.rpc = rpc; return {vu: false} }
      const repris = t.value, attrs = [t.getAttribute('spellcheck'), t.getAttribute('autocorrect'), t.getAttribute('autocapitalize')];
      const ev = new Event('paste', {cancelable: true}); t.dispatchEvent(ev); const bloque = ev.defaultPrevented;
      t.value = repris + ' Je suis venu au séminaire pour servir le Seigneur et son peuple.'; z.querySelector('[data-red-remettre]').click();
      for (let i = 0; i < 30 && !vus.some((v) => v[0] === 'redaction_ecrire'); i++) await new Promise((r) => setTimeout(r, 100));
      await new Promise((r) => setTimeout(r, 200)); const e = vus.find((v) => v[0] === 'redaction_ecrire'), temps = z.querySelector('[data-red-temps]').textContent, etat = z.querySelector('[data-red-etat]').textContent;
      const sujets = z.textContent.includes('Un passage de l’Évangile');
      window.__DB.redaction_seances = [{id: 8, annee: 1, annee_academique: ANNEE, sujets: [], duree_min: 40, ouverte_le: new Date(Date.now() - 2 * 36e5).toISOString(), fermee_le: null}];
      RED = null; await redactionEtu(); const apres = document.getElementById('stuRedaction').innerHTML.trim();
      sb.rpc = rpc; delete window.__DB.redaction_seances; return {vu: true, repris, attrs, bloque, e: e && e[1], temps, etat, sujets, apres} }""")
    if not r["vu"]:
        return pb.append("A. la séance ouverte ne s’affiche pas dans « Mon espace »")
    if r["repris"] != "Début déjà écrit." or r["attrs"] != ["false", "off", "off"] or not r["bloque"] or not r["sujets"]:
        pb.append(f"A. séance : texte repris « {r['repris']} », attributs {r['attrs']}, coller bloqué {r['bloque']}, sujets {r['sujets']}")
    elif not r["e"] or r["e"]["p_seance"] != 7 or r["e"]["p_collages"] != 1 or "servir le Seigneur" not in r["e"]["p_texte"]:
        pb.append(f"A. enregistrement : {r['e']}")
    elif "Temps restant : 3" not in r["temps"] or "Remis" not in r["etat"]:
        pb.append(f"A. temps « {r['temps']} », état « {r['etat']} »")
    elif r["apres"]:
        pb.append("A. une séance dont l’heure est passée ne doit plus s’afficher")
    else:
        vus.append("étudiant : séance de sa classe affichée (sujets, 35 min restantes), sans correcteur, coller bloqué et compté, texte repris puis remis ; séance passée : rien")


def professeur(pg):
    r = pg.evaluate("""async () => { const vus = []; window.__DB.redaction_seances = []; window.confirm = () => true;
      const rpc = sb.rpc; sb.rpc = (n, a) => { vus.push([n, a]);
        if (n === 'redaction_ouvrir') { window.__DB.redaction_seances.push({id: 9, annee: a.p_annee, annee_academique: a.p_annee_academique, sujets: a.p_sujets, duree_min: a.p_duree, ouverte_le: new Date().toISOString(), fermee_le: null}); return Promise.resolve({data: 9, error: null}) }
        if (n === 'redaction_suivi') return Promise.resolve({data: [{etudiant_id: 1, nom: 'Rakoto', prenoms: 'Jean', numero: 1, nb_mots: 120, collages: 2, sorties: 1}, {etudiant_id: 2, nom: 'Rabe', prenoms: 'Paul', numero: 2, nb_mots: null}], error: null});
        if (n === 'redaction_fermer') { window.__DB.redaction_seances.forEach((s) => s.fermee_le = new Date().toISOString()); return Promise.resolve({data: null, error: null}) }
        return rpc.call(sb, n, a) };
      state.profil = {type: 'enseignant', role: 'enseignant', id: 'prof', prenoms: 'Essai', nom: 'PROF', email: 'p@x'}; await chargerEspace(); await redactionProf();
      const z = document.getElementById('profRedaction'); z.querySelector('[data-red-classe]').value = '2'; z.querySelector('[data-red-ouvrir]').click();
      for (let i = 0; i < 30 && !document.querySelector('#profRedaction [data-red-seance]'); i++) await new Promise((r) => setTimeout(r, 100));
      const o = vus.find((v) => v[0] === 'redaction_ouvrir'); document.querySelector('#profRedaction [data-red-suivi]').click(); await new Promise((r) => setTimeout(r, 300));
      const suivi = document.querySelector('#profRedaction [data-red-liste]').textContent; document.querySelector('#profRedaction [data-red-fermer]').click(); await new Promise((r) => setTimeout(r, 400));
      const ferme = !document.querySelector('#profRedaction [data-red-seance]'); sb.rpc = rpc; return {o: o && o[1], suivi, ferme} }""")
    if not r["o"] or r["o"]["p_annee"] != 2 or r["o"]["p_duree"] != 40 or len(r["o"]["p_sujets"]) != 2:
        pb.append(f"B. ouverture : {r['o']}")
    elif "1 sur 2 ont commencé" not in r["suivi"] or "120 mots" not in r["suivi"] or "2 collage(s) bloqué(s)" not in r["suivi"]:
        pb.append(f"B. suivi : « {r['suivi'][:200]} »")
    elif not r["ferme"]:
        pb.append("B. la séance fermée reste affichée")
    else:
        vus.append("professeur : séance ouverte (2e année, 40 min, 2 sujets), qui écrit (mots, collages, sorties ; jamais le texte), séance fermée")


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
        for f in (etudiant, professeur):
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
lignes = ["## Rédaction surveillée (modèle d’écriture de chaque étudiant)", "", "- ✅ tout est en ordre" if not pb else f"- ❌ {len(pb)} problème(s) :"]
lignes += [f"  - {x}" for x in pb] + ["", "<details><summary>Cas essayés</summary>", ""] + [f"- {x}" for x in vus] + ["", "</details>"]
texte = "\n".join(lignes)
print(texte)
if os.environ.get("GITHUB_STEP_SUMMARY"):
    open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8").write(texte + "\n")
sys.exit(1 if pb else 0)
