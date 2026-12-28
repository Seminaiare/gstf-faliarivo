#!/usr/bin/env python3
"""GSTF · v1137 : chaque page s'ouvre en haut (fausse base, aucune donnée réelle).

  1. Administration : chaque rubrique, touchée depuis le bas d'une page longue, s'ouvre en haut (téléphone et ordinateur) ;
  2. Études : même contrôle pour chaque sous-page ;
  3. Portail Professeur : l'en-tête ne cache pas la barre d'onglets ;
  4. Serasera : le dernier message reste visible quand une photo arrive ou quand le clavier réduit la zone ;
     qui a remonté dans la discussion n'est pas dérangé ;
  5. le défilement automatique de l'accueil marche toujours (décision du Père Préfet, 28/12/2026 : à garder).
Usage : python3 outils/essai_positions.py [dossier du dépôt]     (GSTF_CAPTURES=dossier garde des images)"""
import functools, http.server, json, os, re, shutil, sys, tempfile, threading
from playwright.sync_api import sync_playwright

R = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
ICI = os.path.dirname(os.path.abspath(__file__))
CAPT = os.environ.get("GSTF_CAPTURES")
FAUSSE = open(os.path.join(ICI, "fausse_base_essai.js"), encoding="utf-8").read()
FAUX = re.search(r'FAUX = r"""(.*?)"""', open(os.path.join(ICI, "essai_messagerie.py"), encoding="utf-8").read(), re.S).group(1)
fautes, vus = [], []


class Silence(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def servir(d):
    s = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Silence, directory=d))
    threading.Thread(target=s.serve_forever, daemon=True).start()
    return s.server_address[1]


PORT = servir(R)
PREFET = "{type:'enseignant',role:'prefet',id:1,email:'p@exemple.invalid',nom:'ESSAI',prenoms:'Préfet'}"
PROF = "{type:'enseignant',role:'enseignant',id:7,email:'q@exemple.invalid',nom:'ESSAI',prenoms:'Professeur'}"
# page rendue longue, descendue, puis bouton touché : où est-on 700 ms après ?
TOUCHER = """async ([sel, bas]) => { const b = document.querySelector(sel); if (!b) return -1;
  document.querySelectorAll('dialog[open]').forEach(d => d.close());
  document.body.style.minHeight = '6000px'; scrollTo(0, bas); await new Promise(r => setTimeout(r, 60));
  b.click(); await new Promise(r => setTimeout(r, 700)); return Math.round(scrollY); }"""


def site(b, l, h):
    pg = b.new_page(viewport={"width": l, "height": h}, service_workers="block")
    pg.add_init_script(FAUSSE)
    pg.route("**/*", lambda r: r.continue_() if r.request.url.startswith(f"http://127.0.0.1:{PORT}") else r.fulfill(status=204, body=""))
    pg.goto(f"http://127.0.0.1:{PORT}/index.html", wait_until="domcontentloaded"); pg.wait_for_timeout(1800)
    return pg


def capture(pg, nom):
    if CAPT:
        os.makedirs(CAPT, exist_ok=True); pg.screenshot(path=os.path.join(CAPT, nom + ".png"))


def pages(b, l, h, nom):
    pg = site(b, l, h)
    pg.evaluate("async () => { await chargerMorceau('membre'); state.profil = " + PREFET + "; showTab('admin'); }"); pg.wait_for_timeout(900)
    for quoi, attr in (("Administration", "adm"), ("Études", "doc")):
        if attr == "doc":
            pg.evaluate("() => showTab('documents')"); pg.wait_for_timeout(900)
        cles = pg.evaluate("a => [...new Set([...document.querySelectorAll(a === 'adm' ? '[data-adm]' : '#docNav [data-doc]')].map(x => x.dataset[a]))]", attr)
        mal = []
        for c in cles:
            y = pg.evaluate(TOUCHER, [("" if attr == "adm" else "#docNav ") + f'[data-{attr}="{c}"]', 1500])
            if y != 0: mal.append(f"{c} ({y})")
            if c == "etudiants": capture(pg, f"adm_etudiants_{nom}")
        if len(cles) < 8: fautes.append(f"{quoi} ({nom}) : {len(cles)} pages trouvées seulement")
        if mal: fautes.append(f"{quoi} ({nom}) : {len(mal)} page(s) sur {len(cles)} ouvertes trop bas : " + ", ".join(mal[:6]))
        else: vus.append(f"{quoi} ({nom}) : {len(cles)} pages s'ouvrent en haut")
    # barre du professeur
    pg.evaluate("() => { state.profil = " + PROF + "; showTab('professeur'); }"); pg.wait_for_timeout(1200)
    r = pg.evaluate("""async () => { const o = document.querySelector('#profOnglets'); if (!o || !o.getClientRects().length) return null; document.body.style.minHeight = '6000px'; const mal = [];
      for (const b of o.querySelectorAll('[data-og-btn]')) { scrollTo(0, o.getBoundingClientRect().top + scrollY + 500); await new Promise(r => setTimeout(r, 250)); b.click(); await new Promise(r => setTimeout(r, 500));
        const e = document.querySelector('header').getBoundingClientRect().bottom, t = o.getBoundingClientRect().top; if (t < e - 1) mal.push(b.dataset.ogBtn + ' ' + Math.round(e - t)); } return mal; }""")
    capture(pg, f"professeur_{nom}")
    if r is None: fautes.append(f"Portail Professeur ({nom}) : barre d'onglets introuvable")
    elif r: fautes.append(f"Portail Professeur ({nom}) : barre cachée par l'en-tête : " + ", ".join(r[:4]))
    else: vus.append(f"Portail Professeur ({nom}) : barre d'onglets visible")
    pg.close()


def accueil(b):
    pg = site(b, 390, 844)
    pg.evaluate("() => { document.body.style.minHeight = '6000px'; showTab('agenda'); showTab('accueil'); }")
    pg.wait_for_timeout(500); y0 = pg.evaluate("scrollY")
    for _ in range(40):
        pg.wait_for_timeout(500)
        if pg.evaluate("scrollY") > y0 + 5: vus.append("accueil : le défilement automatique part toujours"); break
    else: fautes.append("accueil : le défilement automatique ne part plus (il doit rester)")
    pg.close()


def serasera(b):
    d = tempfile.mkdtemp(); shutil.copy(os.path.join(R, "m-messagerie.js"), d); shutil.copy(os.path.join(R, "site.css"), d)
    open(d + "/faux.js", "w", encoding="utf-8").write(FAUX)
    msgs = [{"id": k, "salon_id": "s-priv", "user_id": "u-e1" if k % 2 else "moi", "texte": f"Message {k}", "supprime": False, "cree_le": f"2026-12-20T06:{k:02d}:00Z", "cle": f"c{k}",
             "fichier": {"chemin": f"s-priv/{k}.png", "nom": "photo.png", "type": "image/png", "taille": 900} if k in (36, 38, 40) else None} for k in range(1, 41)]
    dn = {"connecte": True, "moi": "moi", "prof": "u-p", "messages": msgs, "non_lus": [], "salons": [{"id": "s-priv", "cle": None, "nom": "Privé", "kind": "prive", "cree_par": "moi", "cree_le": "2026-12-02T08:00:00Z"}],
          "membres": [{"salon_id": "s-priv", "user_id": "moi"}, {"salon_id": "s-priv", "user_id": "u-e1"}],
          "annuaire": [{"user_id": "moi", "nom": "Père Essai", "role": "enseignant", "type": "enseignant"}, {"user_id": "u-e1", "nom": "Jean PREMIER", "role": "etudiant", "type": "etudiant", "annee": "1"}]}
    open(d + "/p.html", "w", encoding="utf-8").write('<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><link rel=stylesheet href=site.css><body><div id=msgApp></div><script>window.__DONNEES=' + json.dumps(dn)
        + ';window.state={profil:{type:"enseignant",nom:"Essai",role:"prefet"}};</script><script src=faux.js></script><script src=m-messagerie.js></script>')
    pg = b.new_page(viewport={"width": 390, "height": 800}); pg.set_default_timeout(8000)
    pg.goto(f"http://127.0.0.1:{servir(d)}/p.html"); pg.evaluate("MESSAGERIE.ouvrir()"); pg.wait_for_timeout(500)
    pg.click(".msg-it:has-text('Jean PREMIER') >> nth=0"); pg.wait_for_selector("#msgFlux [data-id='40']"); pg.wait_for_timeout(600)
    RESTE = "() => { const F = document.getElementById('msgFlux'); return Math.round(F.scrollHeight - F.scrollTop - F.clientHeight); }"
    r = pg.evaluate("() => { const F = document.getElementById('msgFlux'); return [F.scrollHeight, F.scrollTop, F.clientHeight, F.__colle, F.__y].join(' '); }")
    if pg.evaluate(RESTE) > 3: fautes.append(f"Serasera : la discussion ne s'ouvre pas sur le dernier message ({r})")
    # une photo haute finit d'arriver après l'ouverture (réseau lent)
    PHOTO = """async ici => { const F = document.getElementById('msgFlux'), i = new Image(), z = F.querySelector(`[data-id='${ici}']`), c = document.createElement('canvas'); c.width = 200; c.height = 320; i.style.cssText = 'display:block;width:200px;height:auto';
      z.appendChild(i); await new Promise(r => setTimeout(r, 200)); await new Promise(r => { i.onload = r; i.src = c.toDataURL(); }); await new Promise(r => setTimeout(r, 250)); }"""
    pg.evaluate(PHOTO, 40)
    r = pg.evaluate(RESTE)
    if r > 3: fautes.append(f"Serasera : une photo qui arrive cache le dernier message ({r} points)")
    pg.set_viewport_size({"width": 390, "height": 480}); pg.wait_for_timeout(400); r = pg.evaluate(RESTE)
    capture(pg, "serasera_clavier")
    if r > 3: fautes.append(f"Serasera : le clavier cache le dernier message ({r} points)")
    pg.set_viewport_size({"width": 390, "height": 800}); pg.wait_for_timeout(400)
    # la personne remonte : plus rien ne doit bouger
    pg.evaluate("() => { const F = document.getElementById('msgFlux'); F.scrollTop = F.scrollHeight / 3; }"); pg.wait_for_timeout(300)
    y = pg.evaluate("document.getElementById('msgFlux').scrollTop"); pg.evaluate(PHOTO, 40)
    pg.set_viewport_size({"width": 390, "height": 480}); pg.wait_for_timeout(400)
    if abs(pg.evaluate("document.getElementById('msgFlux').scrollTop") - y) > 3: fautes.append("Serasera : la discussion bouge toute seule pendant qu'on lit plus haut")
    if not any(x.startswith("Serasera") for x in fautes): vus.append("Serasera : dernier message visible (photo, clavier), rien ne bouge quand on a remonté")
    shutil.rmtree(d, ignore_errors=True)


with sync_playwright() as p:
    b = p.chromium.launch()
    pages(b, 390, 844, "téléphone"); pages(b, 1280, 800, "ordinateur"); accueil(b); serasera(b)
print("\n".join("✅ " + x for x in vus))
if fautes: print("ÉCHEC essai_positions :\n  - " + "\n  - ".join(fautes)); sys.exit(1)
print("essai_positions : tout est en ordre")
