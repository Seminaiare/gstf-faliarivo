#!/usr/bin/env python3
"""GSTF · v1057 : essai des options des fiches de notes (ficheMiseEnPage, espace.js).

Une fiche de 101 étudiants est mise en page avec plusieurs choix ; on vérifie :
  - automatique : plusieurs pages, l'en-tête sur chaque page, « Page i / n », signatures sur la dernière seulement ;
  - nombre de pages choisi : pages équilibrées, avertissement si les lignes deviendraient illisibles ;
  - étudiants par page sans en-tête répété : titre sur la première page seulement ;
  - colonnes : N° masqué (pas retiré), Origine ajoutée et remplie, paysage.
Usage : python3 outils/essai_fiche_options.py [dossier du dépôt]
"""
import os, sys, tempfile
from playwright.sync_api import sync_playwright

R = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
s = open(os.path.join(R, "espace.js"), encoding="utf-8").read()
i = s.index("/* v1057 : OPTIONS DES FICHES DE NOTES")
j = s.index("function cmWordDoc(")
code = s[i:j]
rows = "".join(f'<tr data-orig="Diocèse {n}"><td class="n">{n}</td><td><b>NOM{n}</b> Prénom</td><td class="nt"></td></tr>' for n in range(1, 102))
fiche = ('<div class="pa-page fp-page"><style>.tbn-f{font-family:serif;font-size:11pt}.tbn-f table{width:100%;border-collapse:collapse}'
         '.tbn-f th,.tbn-f td{border:.6pt solid #555;padding:.8mm 2mm}</style><div class="tbn-f"><div><h1>FICHE DE NOTES</h1></div>'
         '<p>Cours : Essai</p><p>Professeur : P. Essai</p><table><thead><tr><th class="n">N°</th><th>Nom et Prénoms</th>'
         f'<th class="nt">Note /20</th></tr></thead><tbody>{rows}</tbody></table><div><p>Signature du professeur : ....</p></div></div></div>')
d = tempfile.mkdtemp()
open(os.path.join(d, "fo.js"), "w", encoding="utf-8").write(code)
open(os.path.join(d, "p.html"), "w", encoding="utf-8").write(
    '<!doctype html><meta charset=utf-8><body><script>function esc(s){return String(s)}function toast(){window.__t=[...arguments]}</script><script src="fo.js"></script>')
B = dict(mode="auto", n=0, orient="garder", marges="normales", fs=0, rh=0, num=True, tete=True, cachees=[], ajout=[])
fautes = []
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(); pg.goto("file://" + os.path.join(d, "p.html"))
    def run(o):
        return pg.evaluate("""([h,o])=>{window.__t=null;const r=ficheMiseEnPage(h,o),z=document.createElement('div');z.innerHTML=r;const P=[...z.querySelectorAll('.pa-page')];
          return {r,n:P.length,rows:P.map(x=>x.querySelectorAll('tbody tr').length),h1:P.map(x=>!!x.querySelector('h1')),num:P.map(x=>(x.querySelector('.fo-num')||{}).textContent||''),
           sig:P.map(x=>x.textContent.includes('Signature du professeur')),th:[...P[0].querySelectorAll('thead th')].map(t=>t.textContent+(t.style.display==='none'?'#':'')),
           c1:P[0].querySelector('tbody tr').cells[1].textContent,orig:P[0].querySelector('tbody tr').cells[3]?P[0].querySelector('tbody tr').cells[3].textContent:'',t:window.__t}}""", [fiche, o])
    a = run(B)
    if a["n"] < 2 or sum(a["rows"]) != 101: fautes.append(f"automatique : {a['n']} page(s), {sum(a['rows'])} lignes")
    if not all(a["h1"]): fautes.append("automatique : en-tête absent d’une page")
    if a["num"] != [f"Page {i+1} / {a['n']}" for i in range(a["n"])]: fautes.append(f"numéros de page : {a['num']}")
    if a["sig"] != [False] * (a["n"] - 1) + [True]: fautes.append("signatures : pas seulement sur la dernière page")
    a = run({**B, "mode": "pages", "n": 4})
    if a["n"] != 4 or max(a["rows"]) - min(a["rows"]) > 1: fautes.append(f"4 pages demandées : {a['rows']}")
    a = run({**B, "mode": "pages", "n": 1})
    if not a["t"] or a["n"] < 2: fautes.append("1 page pour 101 étudiants : pas d’avertissement")
    a = run({**B, "mode": "lignes", "n": 25, "tete": False})
    if a["rows"][:4] != [25, 25, 25, 25] or a["h1"][1:] != [False] * (a["n"] - 1): fautes.append(f"25 par page sans en-tête répété : {a['rows']} {a['h1']}")
    a = run({**B, "cachees": ["N°"], "ajout": ["Origine"], "orient": "paysage"})
    if a["th"] != ["N°#", "Nom et Prénoms", "Note /20", "Origine"] or a["c1"].strip() != "NOM1 Prénom" or a["orig"] != "Diocèse 1" or "landscape" not in a["r"]:
        fautes.append(f"colonnes / paysage : {a['th']} {a['c1']!r} {a['orig']!r}")
    b.close()
if fautes:
    print("❌ Options des fiches de notes :"); [print("  -", f) for f in fautes]; sys.exit(1)
print("✅ Options des fiches de notes : pages, en-tête répété, « Page i / n », colonnes, Origine, paysage")
