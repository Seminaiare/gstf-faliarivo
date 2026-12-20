#!/usr/bin/env python3
"""GSTF · v1068 : espaces d’un diocèse, d’une paroisse, d’une école (SQL 348). Fausse base, noms inventés.
  A. « Mon espace » : la carte « ⛪ Paroisse, diocèse, école » n’apparaît que pour un membre ou l’administration.
  B. Membre secrétaire d’une paroisse : fidèles (liste, filtre par quartier, ajout envoyé à esp_fideles), impression par quartier.
  C. Lecteur : aucun bouton d’écriture. Administration non membre : ni fidèles ni quartiers, seulement membres et réglages.
Les droits réels (lecture réservée aux membres, rôles) sont dans le SQL 348, essayé à part sur PostgreSQL.
Usage : python3 outils/essai_espaces.py [dossier du dépôt]"""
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


def attendre(pg, js, s=10):
    for _ in range(int(s * 5)):
        if pg.evaluate(js):
            return True
        pg.wait_for_timeout(200)
    return False


PREP = """async ([role, admin]) => { await chargerMorceau('membre');
  state.profil = admin ? {type: 'enseignant', id: 9, role: 'prefet', email: 'p@x', nom: 'ESSAI', prenoms: 'Préfet'} : {type: 'inconnu', id: 8, email: 'm@x', nom: 'ESSAI', prenoms: 'Membre'};
  window.__RPC = Object.assign(window.__RPC || {}, {mes_espaces: role === 'aucun' ? [] : [{id: 1, genre: 'paroisse', nom: 'Paroisse essai', lieu: 'Lieu essai', parent_id: null, entete: null, role: role === 'admin' ? null : role}]});
  window.__DB.esp_quartiers = [{id: 1, espace_id: 1, nom: 'Quartier A'}, {id: 2, espace_id: 1, nom: 'Quartier B'}];
  window.__DB.esp_fideles = [{id: 1, espace_id: 1, nom: 'RAKOTO', prenoms: 'Essai', quartier_id: 1, actif: true, bapteme: '2001-05-06'},
    {id: 2, espace_id: 1, nom: 'RABE', prenoms: 'Essai', quartier_id: 2, actif: true}, {id: 3, espace_id: 1, nom: 'RASOA', prenoms: 'Ancienne', quartier_id: 1, actif: false}];
  window.__DB.esp_membres = [{espace_id: 1, email: 'm@x', role: 'secretaire'}];
  document.querySelectorAll('dialog').forEach((d) => d.remove());
  let z = document.getElementById('essaiEsp'); if (!z) { z = document.createElement('div'); z.id = 'essaiEsp'; document.body.appendChild(z); } z.innerHTML = '';
  await espCarte(z); return z.textContent.replace(/\\s+/g, ' ').trim(); }"""


def essai():
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page(viewport={"width": 1280, "height": 900}, service_workers="block")
        err = []
        pg.on("pageerror", lambda e: err.append(str(e)))
        pg.add_init_script(FAUSSE)
        pg.route("**/*", lambda r: r.continue_() if r.request.url.startswith(f"http://127.0.0.1:{PORT}") else r.fulfill(status=204, body=""))
        pg.goto(f"http://127.0.0.1:{PORT}/index.html", wait_until="domcontentloaded")
        pg.wait_for_timeout(1800)
        # A
        t = pg.evaluate(PREP, ["aucun", False])
        if t:
            pb.append(f"carte montrée à quelqu’un qui n’est membre d’aucun espace : {t}")
        else:
            vus.append("aucune carte « Paroisse, diocèse, école » pour un compte sans espace")
        # B
        t = pg.evaluate(PREP, ["secretaire", False])
        if "Paroisse essai" not in t or "Créer un espace" in t:
            pb.append(f"carte du membre : {t}")
        pg.evaluate("() => document.querySelector('[data-esp-ouvrir]').click()")
        if not attendre(pg, "() => /RAKOTO/.test(document.querySelector('dialog[open]')?.textContent || '')"):
            pb.append("liste des fidèles non affichée")
        else:
            d = pg.evaluate("document.querySelector('dialog[open]').textContent")
            if "RASOA" in d or "RABE" not in d or "2 fidèle(s)" not in d:
                pb.append("liste des fidèles : anciens montrés ou fidèle manquant")
            pg.evaluate("() => { const s = document.querySelector('dialog[open] [data-f-q]'); s.value = '2'; s.onchange(); }")
            d = pg.evaluate("document.querySelector('dialog[open] [data-f-t]').textContent")
            if "RAKOTO" in d or "RABE" not in d:
                pb.append("filtre par quartier faux")
            else:
                vus.append("secrétaire : liste des fidèles (anciens cachés), filtre par quartier")
            pg.evaluate("() => { window.__IMP = null; const o = printPages; printPages = (h) => { window.__IMP = h; }; const s = document.querySelector('dialog[open] [data-f-q]'); s.value = ''; s.onchange(); document.querySelector('dialog[open] [data-f-imp]').click(); printPages = o; }")
            h = pg.evaluate("window.__IMP") or ""
            if h.count("pa-page") != 2 or "Quartier A" not in h or "Paroisse essai" not in h:
                pb.append("impression : une page par quartier attendue")
            else:
                vus.append("impression de la liste : une page par quartier, au nom de la paroisse")
            pg.evaluate("() => document.querySelector('dialog[open] [data-f-aj]').click()")
            attendre(pg, "() => document.querySelectorAll('dialog[open]').length === 2")
            pg.evaluate("""() => { const f = [...document.querySelectorAll('dialog[open] form')].pop(); f.nom.value = 'RANDRIA'; f.prenoms.value = 'Nouveau'; f.quartier_id.value = '2'; f.bapteme.value = '2010-01-02'; f.requestSubmit(); }""")
            pg.wait_for_timeout(600)
            n = pg.evaluate("(window.__DB.esp_fideles || []).filter((f) => f.nom === 'RANDRIA' && f.espace_id === 1 && f.quartier_id === 2 && f.bapteme === '2010-01-02').length")
            if n != 1:
                pb.append("ajout d’un fidèle non enregistré dans esp_fideles")
            else:
                vus.append("ajout d’un fidèle (quartier, baptême) enregistré dans l’espace")
        # C
        pg.evaluate(PREP, ["lecteur", False])
        pg.evaluate("() => document.querySelector('[data-esp-ouvrir]').click()")
        attendre(pg, "() => /RAKOTO/.test(document.querySelector('dialog[open]')?.textContent || '')")
        x = pg.evaluate("() => ({aj: !!document.querySelector('dialog[open] [data-f-aj]'), reg: !!document.querySelector('dialog[open] [data-esp-ong=reglages]')})")
        if x["aj"] or x["reg"]:
            pb.append(f"lecteur : boutons d’écriture visibles {x}")
        else:
            vus.append("lecteur : lecture seule (ni ajout ni réglages)")
        t = pg.evaluate(PREP, ["admin", True])
        if "Créer un espace" not in t:
            pb.append("administration : bouton « Créer un espace » absent")
        pg.evaluate("() => document.querySelector('[data-esp-ouvrir]').click()")
        attendre(pg, "() => !!document.querySelector('dialog[open] [data-esp-ong]')")
        o = pg.evaluate("[...document.querySelectorAll('dialog[open] [data-esp-ong]')].map((b) => b.dataset.espOng).join(',')")
        if o != "membres,reglages":
            pb.append(f"administration non membre : onglets {o} (attendu : membres, réglages)")
        else:
            vus.append("administration non membre : seulement membres et réglages, pas les fidèles")
        pg.evaluate("() => { document.querySelectorAll('dialog').forEach((d) => d.remove()); window.__appels = []; window.__RPC.esp_creer = 5; document.querySelector('[data-esp-creer]').click(); }")
        attendre(pg, "() => !!document.querySelector('dialog[open] form')")
        pg.evaluate("() => { const f = document.querySelector('dialog[open] form'); f.genre.value = 'ecole'; f.nom.value = 'École essai'; f.resp.value = 'r@x'; f.requestSubmit(); }")
        pg.wait_for_timeout(600)
        a = pg.evaluate("window.__appels.filter((x) => x.rpc === 'esp_creer').map((x) => x.a)")
        if len(a) != 1 or a[0].get("p_genre") != "ecole" or a[0].get("p_responsable") != "r@x":
            pb.append(f"création d’un espace : appel esp_creer {a}")
        else:
            vus.append("administration : création d’un espace et de son responsable (esp_creer)")
        for x in err:
            pb.append(f"erreur JavaScript : {x[:160]}")
        b.close()


try:
    essai()
finally:
    srv.shutdown()
print("## Espaces paroisse, diocèse, école (v1068)\n")
for v in vus:
    print("- ✅ " + v)
if pb:
    print(f"- ❌ {len(pb)} problème(s) :")
    for x in pb:
        print("  - " + x)
    sys.exit(1)
