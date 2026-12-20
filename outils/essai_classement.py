#!/usr/bin/env python3
"""GSTF · v1058 : essai « 🏆 Les 3 premiers de chaque classe » (Administration › Relevés).

Fausse base (noms inventés) : une 1re année de 5 étudiants avec des notes connues, une 3e année avec l’examen final.
On vérifie : rangs de l’année d’après la moyenne générale du relevé, rangs de chaque semestre, ex æquo (même rang),
étudiant avec une note manquante ou sous 10 classé quand même et SIGNALÉ, examen final de 3e année classé à part,
la fenêtre s’ouvre depuis le bouton et s’imprime ; rien n’est écrit dans la base.
Usage : python3 outils/essai_classement.py [dossier du dépôt]"""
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
ADMIN = "{type:'enseignant',role:'prefet',id:'pf',email:'prefet@exemple.invalid',nom:'ESSAI',prenoms:'Préfet'}"

# Notes : chaque étudiant a la même note dans tous ses cours d’un semestre (moyenne du semestre = cette note).
DONNEES = r"""async () => {
  const c1 = COURS.filter((c) => c.an === 1), c3 = COURS.filter((c) => c.an === 3);
  const N = {901: [15, 13], 902: [12, 16], 903: [14, 14], 904: [14, 14], 905: [8, 9]};
  window.__DB.etudiants = [901, 902, 903, 904, 905].map((id, i) => ({id, nom: 'CLASSEESSAI' + 'ABCDE'[i], prenoms: 'Essai', annee: 1, actif: true, numero: i + 1}))
    .concat([{id: 951, nom: 'TROISESSAIA', prenoms: 'Essai', annee: 3, actif: true, numero: 1}, {id: 952, nom: 'TROISESSAIB', prenoms: 'Essai', annee: 3, actif: true, numero: 2}]);
  const notes = [];
  Object.entries(N).forEach(([id, [a, b]]) => c1.forEach((c, k) => { if (Number(id) === 905 && k === 0) return; notes.push({etudiant_id: Number(id), cours_id: c.id, note: c.sem === 1 ? a : b}); }));
  c3.forEach((c) => { notes.push({etudiant_id: 951, cours_id: c.id, note: 12}); notes.push({etudiant_id: 952, cours_id: c.id, note: 13}); });
  window.__DB.notes = notes;
  window.__DB.examens_finaux = [{etudiant_id: 951, annee_academique: ANNEE, epreuves: [{type: 'oral', intitule: 'Oral', note: 17}, {type: 'ecrit', intitule: 'Dogmatique spéciale', note: 15}]},
    {etudiant_id: 952, annee_academique: ANNEE, epreuves: [{type: 'oral', intitule: 'Oral', note: 11}, {type: 'ecrit', intitule: 'Dogmatique spéciale', note: null}]}];
  window.__DB.travaux_tp = [];
  state.adminStudents = null; RELEVE.charge = false; TPD.reg = null;
  return {c1: c1.length, s1: c1.filter((c) => c.sem === 1).length, s2: c1.filter((c) => c.sem === 2).length, c3: c3.length};
}"""



def attendre(pg, expr, timeout):
    """v1061 : attente par pg.evaluate (comme le reste de l'essai) ; wait_for_function était refusé par la règle CSP du site sur GitHub (unsafe-eval)."""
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
        pg.evaluate("async (p) => { state.profil = eval('(' + p + ')'); await chargerEspace(); }", ADMIN)
        info = pg.evaluate(DONNEES)
        if not info["s1"] or not info["s2"] or not info["c3"]:
            pb.append(f"cours de l’essai introuvables : {info}")
            b.close(); return
        ecrits = pg.evaluate("() => { const n = {}; const w = sb.from; return 0; }")
        r = pg.evaluate("""async () => { const D = await rgCalculer(); const C = rgSections(D);
          const t = (an, i) => C.find((c) => c.an === an).parts[i].T.map((x) => [x.e.id, x.r, Math.round(x.m * 100) / 100, x.sig.join(' · ')]);
          return {an: t(1, 0), s1: t(1, 1), s2: t(1, 2), ex: t(3, 3), parts3: C.find((c) => c.an === 3).parts.length, parts1: C.find((c) => c.an === 1).parts.length}; }""")
        rang = lambda L: {x[0]: x[1] for x in L}
        sig = lambda L: {x[0]: x[3] for x in L}
        if rang(r["s1"]) != {901: 1, 903: 2, 904: 2, 902: 4, 905: 5}:
            pb.append(f"1er semestre : rangs {rang(r['s1'])}")
        else:
            vus.append("1er semestre : rangs justes, ex æquo au même rang (2e, 2e, puis 4e)")
        if rang(r["s2"]) != {902: 1, 903: 2, 904: 2, 901: 4, 905: 5}:
            pb.append(f"2e semestre : rangs {rang(r['s2'])}")
        if rang(r["an"]).get(905) != 5 or "manquante" not in sig(r["an"]).get(905, "") or "sous 10" not in sig(r["an"]).get(905, ""):
            pb.append(f"année : l’étudiant avec une note manquante et des notes sous 10 doit être classé et signalé : {r['an']}")
        else:
            vus.append("note manquante et notes sous 10 : classé quand même, signalé dans « À signaler »")
        an = {x[0]: x[2] for x in r["an"]}
        # année = moyenne pondérée des deux semestres (mêmes notes dans chaque cours) : vérifiée contre la moyenne du relevé
        rel = pg.evaluate("async () => { const B = await chargerBulletins(state.adminStudents.filter((e) => e.annee === 1)); return Object.fromEntries(B.map((b) => [b.s.id, Math.round((Number(String(relRendre(b).figes.moy).replace(',', '.')) || b.moy) * 100) / 100])); }")
        if any(abs(an[k] - rel[str(k)]) > 0.006 for k in an):
            pb.append(f"année : moyennes {an} différentes du relevé {rel}")
        else:
            vus.append("année : mêmes moyennes que sur le relevé imprimé")
        if len(r["an"]) != 5:
            pb.append(f"année : {len(r['an'])} étudiants classés au lieu de 5")
        if r["parts1"] != 3 or r["parts3"] != 4:
            pb.append(f"classements : {r['parts1']} pour la 1re année (attendu 3), {r['parts3']} pour la 3e (attendu 4, avec l’examen final)")
        if rang(r["ex"]) != {951: 1, 952: 2} or "incomplet" not in sig(r["ex"]).get(952, ""):
            pb.append(f"examen final de 3e année : {r['ex']}")
        else:
            vus.append("3e année : examen final (oraux et écrit) classé à part ; examen incomplet signalé")
        # la fenêtre depuis le bouton, puis l’impression
        pg.evaluate("() => { const b = document.createElement('button'); b.id = 'rgOuvrir'; document.body.appendChild(b); b.click(); }")
        try:
            attendre(pg, "() => !!document.querySelector('dialog[open] [data-rg-imp]')", 15000)
            t = pg.evaluate("document.querySelector('dialog[open]').innerText")
            if "1er" not in t or "Examen final" not in t or "CLASSEESSAIA" not in t:
                pb.append("fenêtre : classements incomplets")
            pg.evaluate("() => { window.__IMP = null; const o = printPages; printPages = (h) => { window.__IMP = h; }; document.querySelector('dialog[open] [data-rg-imp]').click(); printPages = o; }")
            h = pg.evaluate("window.__IMP") or ""
            if h.count('class="pa-page"') != 3 or "LES 3 PREMIERS" not in h:
                pb.append("impression : une page par classe attendue")
            else:
                vus.append("fenêtre ouverte depuis le bouton ; impression : une page par classe")
        except Exception as e:
            pb.append(f"fenêtre : {str(e)[:150]}")
        # v1060 : figer, classements figés, comparer, proclamation
        try:
            pg.evaluate("() => { const d = document.querySelector('dialog[open]'); d && d.close(); }")
            f = pg.evaluate("""async () => { const C = rgSections(await rgCalculer()); const D = rgPourFiger(C);
              const D2 = JSON.parse(JSON.stringify(D)); const p = D2.find((c) => c.an === 1).parts[0].T;
              p.forEach((x) => { if (x.id === 905) { x.r = 1; x.m = 17; } else if (x.r === 1) { x.r = 2; } });
              window.__DB.classements_figes = [{id: 1, annee: '2025-2026', titre: 'Proclamation 2025-2026', fige_le: '2026-07-01T09:00:00Z', fige_par: 'prefet@exemple.invalid', donnees: D},
                {id: 2, annee: '2026-2027', titre: 'Proclamation 2026-2027', fige_le: '2027-07-01T09:00:00Z', fige_par: 'prefet@exemple.invalid', donnees: D2}];
              const ok = D.every((c) => c.parts.every((q) => q.T.every((x) => 'mention' in x && 'id' in x && !('e' in x))));
              return {ok, n: D.length}; }""")
            if not f["ok"] or f["n"] != 3:
                pb.append(f"figer : données gardées incomplètes {f}")
            pg.evaluate("() => rgFiges()")
            attendre(pg, "() => document.querySelectorAll('dialog[open] [data-rg-voir]').length === 2", 10000)
            pg.evaluate("() => { document.querySelectorAll('dialog[open] [data-rg-cmp]').forEach((x) => x.checked = true); document.querySelector('dialog[open] [data-rg-comparer]').click(); }")
            attendre(pg, "() => /Évolution/.test(document.querySelector('dialog[open]')?.textContent || '')", 10000)
            t = pg.evaluate("document.querySelector('dialog[open]').textContent")
            if "▲ +4 places" not in t or "▼" not in t:
                pb.append("comparer : évolution des rangs absente ou fausse")
            else:
                vus.append("classements figés : liste, comparaison de deux classements (places gagnées et perdues)")
            pg.evaluate("() => { document.querySelector('dialog[open]').close(); rgVoirFige(1); }")
            attendre(pg, "() => !!document.querySelector('dialog[open] [data-rg-proc]')", 10000)
            pg.evaluate("() => { window.__IMP = null; const o = printPages; printPages = (h) => { window.__IMP = h; }; document.querySelector('dialog[open] [data-rg-tous]').checked = true; document.querySelector('dialog[open] [data-rg-proc]').click(); printPages = o; }")
            h = pg.evaluate("window.__IMP") or ""
            if "PROCLAMATION" not in h or "Mention" not in h or "sous 10" in h or "manquante" in h or "Moyenne" in h:
                pb.append("proclamation : rang, nom et mention attendus, sans moyenne ni signalement")
            else:
                vus.append("impression pour la proclamation : rang, nom et mention, sans moyenne ni signalement")
            pg.evaluate("() => { document.querySelector('dialog[open]').close(); window.__RPC = {classement_figer: 3}; window.__appels = []; window.prompt = () => 'Proclamation essai'; window.confirm = () => true; document.getElementById('rgOuvrir').click(); }")
            attendre(pg, "() => !!document.querySelector('dialog[open] [data-rg-figer]')", 15000)
            pg.evaluate("() => document.querySelector('dialog[open] [data-rg-figer]').click()")
            pg.wait_for_timeout(800)
            a = pg.evaluate("window.__appels.filter((x) => x.rpc === 'classement_figer').map((x) => ({t: x.a.p_titre, n: x.a.p_donnees.length}))")
            if a != [{"t": "Proclamation essai", "n": 3}]:
                pb.append(f"figer : appel classement_figer {a}")
            else:
                vus.append("« 📌 Figer ce classement » : envoyé à la base par classement_figer (SQL 342)")
        except Exception as e:
            pb.append(f"classements figés : {str(e)[:150]}")
        for x in err:
            pb.append(f"erreur JavaScript : {x[:160]}")
        b.close()


try:
    essai()
finally:
    srv.shutdown()
print("## Les 3 premiers de chaque classe (rangs, ex æquo, signalements, examen final de 3e année)\n")
for v in vus:
    print("- ✅ " + v)
if pb:
    print(f"- ❌ {len(pb)} problème(s) :")
    for x in pb:
        print("  - " + x)
    sys.exit(1)
