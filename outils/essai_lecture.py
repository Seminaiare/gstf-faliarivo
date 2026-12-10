#!/usr/bin/env python3
"""GSTF · Garde-fou : lecture des photos de l’onglet « Transcription » (v955).

Des feuilles inventées (noms inventés, aucun vrai étudiant) sont dessinées dans le navigateur, puis lues par
lecture-ouvrier.js, comme une photo : tableau avec bordures, chiffres seuls, feuille couchée, liste sur deux colonnes,
nom coupé sur deux lignes, texte suivi. Chaque cas a un plancher (noms justes, numéros justes) : une version qui lit
moins bien que le plancher bloque. Les vraies photos et leur vérité (349 lignes, mesures du 10 décembre 2026) restent
hors du dépôt public, dans gstf-sauvegarde.
Il faut Internet (le moteur et les modèles se téléchargent, puis leurs empreintes sont vérifiées).
Usage : python3 outils/essai_lecture.py [dossier du dépôt]"""
import functools, http.server, json, os, re, sys, threading, unicodedata
from playwright.sync_api import sync_playwright

RACINE = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")

NOMS = ["Rabearivelo Tiana", "Andrianaivo Feno", "Razafindrabe Haja", "Ramanantsoa Mamy", "Rakotonirina Lova",
        "Randrianasolo Njaka", "Rasoanaivo Fidy", "Ravelojaona Toky", "Rajaonarison Hery", "Ratsimbazafy Ony",
        "Andriamanjato Zo", "Rakotobe Fanja", "Ramarosandratana Nirina", "Rafidison Tahina"]

CAS = {
    # nom : (dessin, attendus [(nom, numéro)], plancher noms, plancher numéros)
    "tableau": ("tableau", [(n, str(10 + 7 * i)) for i, n in enumerate(NOMS[:10])], 0.9, 0.9),
    "chiffres": ("chiffres", [(n, str(i + 1)) for i, n in enumerate(NOMS[:9])], 0.85, 0.75),
    "couchee": ("couchee", [(n, str(20 + 3 * i)) for i, n in enumerate(NOMS[:8])], 0.85, 0.85),
    "couchee_autre_sens": ("couchee2", [(n, str(50 + 3 * i)) for i, n in enumerate(NOMS[6:14])], 0.85, 0.85),
    "colonnes": ("colonnes", [(n, str(40 + i)) for i, n in enumerate(NOMS[:12])], 0.85, 0.85),
    # nom coupé sur deux lignes : avec les polices de GitHub, 4 noms sur 6 sont recollés (6 sur 6 ici) ; plancher 60 %
    "coupe": ("coupe", [(n, str(60 + i)) for i, n in enumerate(NOMS[:6])], 0.6, 0.8),
}
TEXTE = ("Le Grand Séminaire accueille cette année des étudiants venus de plusieurs diocèses. "
         "Les cours commencent le lundi matin après la prière. Chaque étudiant rend ses travaux pratiques "
         "avant la fin du semestre, et le professeur les corrige dans les quinze jours.")

DESSIN = r"""
async ([genre, rangs, texte]) => {
  const W = 1700, H = 2200, c = new OffscreenCanvas(W, H), x = c.getContext('2d');
  x.fillStyle = '#fbfaf6'; x.fillRect(0, 0, W, H); x.fillStyle = '#151515'; x.strokeStyle = '#222';
  const police = (t, g) => { x.font = (g ? 'bold ' : '') + t + 'px "DejaVu Serif", "Liberation Serif", serif'; };
  police(46, 1); x.fillText('LISTE DES TRAVAUX PRATIQUES', 330, 130);
  if (genre === 'tableau') {
    const cols = [120, 220, 900, 1200, 1560], y0 = 220, h = 92;
    police(36, 1); ['N°', 'Nom et prénom', 'Numéro', 'Classe'].forEach((t, i) => x.fillText(t, cols[i] + 18, y0 + 60));
    police(36, 0);
    rangs.forEach(([n, k], i) => { const y = y0 + h * (i + 1); x.fillText(String(i + 1), cols[0] + 18, y + 60); x.fillText(n, cols[1] + 18, y + 60); x.fillText(k, cols[2] + 18, y + 60); x.fillText('2e année', cols[3] + 18, y + 60); });
    x.lineWidth = 3;
    for (let i = 0; i <= rangs.length + 1; i++) { x.beginPath(); x.moveTo(cols[0], y0 + h * i); x.lineTo(cols[4], y0 + h * i); x.stroke(); }
    cols.forEach((cx) => { x.beginPath(); x.moveTo(cx, y0); x.lineTo(cx, y0 + h * (rangs.length + 1)); x.stroke(); });
  } else if (genre === 'chiffres') {
    police(40, 0);
    rangs.forEach(([n, k], i) => { const y = 280 + 120 * i; x.fillText(n, 200, y); police(64, 0); x.fillText(k, 1200, y + 8); police(40, 0); });
  } else if (genre.startsWith('couchee') || genre === 'colonnes' || genre === 'coupe') {
    police(38, 0);
    if (genre === 'colonnes') rangs.forEach(([n, k], i) => { const col = i < 6 ? 0 : 1, y = 300 + 110 * (i % 6); x.fillText(k + ' - ' + n, 140 + 800 * col, y); });
    else if (genre === 'coupe') rangs.forEach(([n, k], i) => { const y = 300 + 190 * i, [a, ...b] = n.split(' '); x.fillText(a, 200, y); x.fillText(b.join(' '), 200, y + 60); x.fillText('N° ' + k, 1150, y); });
    else rangs.forEach(([n, k], i) => { x.fillText(n, 200, 300 + 110 * i); x.fillText('N° ' + k, 1100, 300 + 110 * i); });
  }
  if (genre === 'texte') {
    police(40, 0); const mots = texte.split(' '); let l = '', y = 300;
    mots.forEach((m) => { if (x.measureText(l + ' ' + m).width > 1350) { x.fillText(l.trim(), 170, y); y += 70; l = ''; } l += ' ' + m; });
    x.fillText(l.trim(), 170, y);
  }
  let image = c;
  if (genre === 'couchee') { const r = new OffscreenCanvas(H, W), y = r.getContext('2d'); y.translate(H, 0); y.rotate(Math.PI / 2); y.drawImage(c, 0, 0); image = r; }
  if (genre === 'couchee2') { const r = new OffscreenCanvas(H, W), y = r.getContext('2d'); y.translate(0, W); y.rotate(-Math.PI / 2); y.drawImage(c, 0, 0); image = r; }
  const bmp = await createImageBitmap(image);
  const w = new Worker('/lecture-ouvrier.js', { type: 'module' });
  const r = await new Promise((ok, ko) => {
    w.onerror = (e) => ko(String(e.message || e));
    w.onmessage = (e) => { const m = e.data || {}; if (m.type === 'lu') ok(m); else if (m.type === 'erreur') ko(m.message); };
    w.postMessage({ type: 'lire', id: 1, image: bmp }, [bmp]);
  });
  w.terminate();
  const ligne = (l) => (l.mots || []).map((m) => m.t).join(' ');
  const rangsLus = r.tableau ? r.tableau.map((g) => g.map((cel) => cel.map(ligne).join(' ')).join(' | ')) : (r.lignes || []).map((g) => g.map(ligne).join(' | '));
  return { rangs: rangsLus, rotation: r.rotation || 0, tableau: !!r.tableau };
}
"""


def plat(t):
    return re.sub(r"\s+", " ", unicodedata.normalize("NFD", t).encode("ascii", "ignore").decode().lower()).strip()


class Silence(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Silence, directory=RACINE))
PORT = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
args = ["--proxy-server=" + os.environ["HTTPS_PROXY"], "--proxy-bypass-list=127.0.0.1;localhost"] if os.environ.get("HTTPS_PROXY") and not os.environ.get("CI") else []
echecs, lignes = [], []
with sync_playwright() as p:
    b = p.chromium.launch(args=args)
    pg = b.new_page()
    pg.goto(f"http://127.0.0.1:{PORT}/hors-ligne.html" if os.path.exists(os.path.join(RACINE, "hors-ligne.html")) else f"http://127.0.0.1:{PORT}/robots.txt")
    for nom, (genre, att, pn, pk) in list(CAS.items()) + [("texte", ("texte", [], 0, 0))]:
        r = None
        for essai in range(3):  # un téléchargement refusé une fois (405 vu sur GitHub le 10 décembre) : on réessaie
            try:
                r = pg.evaluate(DESSIN, [genre, att, TEXTE])
                break
            except Exception as e:  # noqa: BLE001
                err = str(e)[:160]
                if "téléchargement" not in err:
                    break
                pg.wait_for_timeout(5000 * (essai + 1))
        if r is None:
            echecs.append(f"{nom} : lecture impossible ({err})")
            continue
        tout = plat(" \n ".join(r["rangs"]))
        if nom == "texte":
            mots = [m for m in plat(TEXTE).replace(",", " ").replace(".", " ").split() if len(m) > 2]
            lus = set(re.findall(r"[a-z]+", tout))
            juste = sum(1 for m in mots if m in lus) / len(mots)
            lignes.append(f"- texte suivi : {juste:.0%} des mots (plancher 90 %)")
            if juste < 0.9:
                echecs.append(f"texte suivi : {juste:.0%} des mots justes, plancher 90 %")
            continue
        rangs = [plat(x) for x in r["rangs"]]
        n_ok = sum(1 for n, _ in att if plat(n) in tout)
        k_ok = sum(1 for n, k in att if any(re.search(rf"(?<!\d){k}(?!\d)", x) and plat(n).split()[0] in x for x in rangs)
                   or any(plat(n).split()[0] in rangs[i] and i + 1 < len(rangs) and re.search(rf"(?<!\d){k}(?!\d)", rangs[i] + " " + rangs[i + 1]) for i in range(len(rangs))))
        fn, fk = n_ok / len(att), k_ok / len(att)
        lignes.append(f"- {nom} : noms {fn:.0%} (plancher {pn:.0%}), numéros {fk:.0%} (plancher {pk:.0%})" + (f", redressée de {r['rotation']}°" if r["rotation"] else "") + (", lue en tableau" if r["tableau"] else ""))
        if fn < pn or fk < pk:
            echecs.append(f"{nom} : noms {fn:.0%} / numéros {fk:.0%}, sous le plancher ({pn:.0%} / {pk:.0%}). Lu : " + " / ".join(r["rangs"])[:400])
        if nom.startswith("couchee") and not r["rotation"]:
            echecs.append(nom + " : la feuille couchée n’a pas été redressée")
    b.close()

resume = "\n".join(lignes)
print(resume)
if os.environ.get("GITHUB_STEP_SUMMARY"):
    with open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8") as f:
        f.write("### Lecture des photos (feuilles inventées)\n" + resume + "\n")
if echecs:
    print("\n❌ " + "\n❌ ".join(echecs))
    sys.exit(1)
print("✅ Lecture des photos : tous les planchers sont tenus.")
