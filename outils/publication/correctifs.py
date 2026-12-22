#!/usr/bin/env python3
"""GSTF · Correctifs de mise à jour (v1100), fabriqués au moment de la publication.

Pour chaque gros fichier du site (app.js, espace.js, aide.js, site.css, m-*.js…), on reprend dans l'historique
git ses 8 dernières versions différentes, et on écrit dans le site publié :
    maj/<fichier>/<ancienne empreinte>-<nouvelle empreinte>.json
c'est-à-dire seulement les lignes qui ont changé (voir outils/maj_patch.py). Un téléphone qui a gardé l'ancienne
version télécharge ce correctif (quelques Ko) au lieu du fichier entier (jusqu'à plusieurs centaines de Ko).
Le téléphone vérifie l'empreinte du résultat : au moindre écart, il télécharge le fichier entier, comme avant.
Rien n'est écrit dans le dépôt ; un historique trop court (clone partiel) donne seulement moins de correctifs.

Usage : python3 outils/publication/correctifs.py <racine du dépôt> <dossier du site construit>
"""
import gzip, json, os, re, subprocess, sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from maj_patch import correctif, appliquer, emp  # noqa: E402

RACINE, SORTIE = os.path.abspath(sys.argv[1]), os.path.abspath(sys.argv[2])
CIBLES = re.compile(r"^(app\.js|espace\.js|aide\.js|nouveautes(-recentes)?\.js|site\.css|m-[a-z]+\.js)$")
GARDER = 8


def git(*a):
    return subprocess.run(["git", "-C", RACINE, *a], capture_output=True).stdout


total_c = total_p = n = 0
for nom in sorted(os.listdir(SORTIE)):
    if not CIBLES.match(nom):
        continue
    neuf_b = open(os.path.join(SORTIE, nom), "rb").read()
    neuf, e_neuf = neuf_b.decode("utf-8"), emp(neuf_b)
    vus = set([e_neuf])
    for h in git("log", "-n", "60", "--format=%H", "--", nom).decode().split():
        if len(vus) > GARDER:
            break
        vieux_b = git("show", f"{h}:{nom}")
        if not vieux_b:
            continue
        e_vieux = emp(vieux_b)
        if e_vieux in vus:
            continue
        vus.add(e_vieux)
        try:
            ops = correctif(vieux_b.decode("utf-8"), neuf)
        except UnicodeDecodeError:
            continue
        if appliquer(vieux_b.decode("utf-8"), ops).encode("utf-8") != neuf_b:
            continue
        j = json.dumps(ops, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
        c, p = len(gzip.compress(j, 6)), len(gzip.compress(neuf_b, 6))
        if c > p * 0.6:   # presque tout a changé : le fichier entier vaut mieux
            continue
        d = os.path.join(SORTIE, "maj", nom)
        os.makedirs(d, exist_ok=True)
        open(os.path.join(d, f"{e_vieux}-{e_neuf}.json"), "wb").write(j)
        total_c += c; total_p += p; n += 1

texte = (f"- ✅ {n} correctif(s) de mise à jour : {total_c // 1024} Ko compressés au lieu de {total_p // 1024} Ko de fichiers entiers"
         if n else "- ℹ️ aucun correctif de mise à jour (historique trop court ou premiers envois)")
print(texte)
if os.environ.get("GITHUB_STEP_SUMMARY"):
    with open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8") as f:
        f.write(texte + "\n")
