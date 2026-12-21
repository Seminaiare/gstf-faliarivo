#!/usr/bin/env python3
"""GSTF · v1082 : UNE commande avant chaque envoi (git push), pour ne plus envoyer une version que GitHub refusera.

Elle lance, dans l'ordre, et s'arrête à la première faute :
  1. main n'a pas bougé sur GitHub depuis le début du travail (sinon : git pull, et vérifier le numéro de version) ;
  2. les contrôles rapides que le garde-fou de GitHub lance aussi (verifier.py, objets_site.py --verifier,
     verifier_libelles.py --strict, menu_mots.py --verifier) ;
  3. les essais du garde-fou (.github/workflows/garde-fou.yml) qui touchent un fichier modifié depuis main :
     un essai est lancé s'il cite le nom d'un fichier modifié, ou si c'est lui-même qui a été modifié.
     --tout : tous les essais du garde-fou (environ 35 minutes), comme GitHub.
Usage : python3 outils/avant_envoi.py [dossier du dépôt] [--tout]
"""
import os, re, subprocess, sys, time

ARGS = [a for a in sys.argv[1:] if not a.startswith("--")]
R = os.path.abspath(ARGS[0] if ARGS else ".")
TOUT = "--tout" in sys.argv


def sh(cmd, **k):
    return subprocess.run(cmd, cwd=R, capture_output=True, text=True, **k)


def etape(titre, cmd):
    t = time.time()
    r = subprocess.run(cmd, cwd=R, capture_output=True, text=True)
    ok = r.returncode == 0
    print(f"{'✅' if ok else '❌'} {titre} ({round(time.time() - t)} s)")
    if not ok:
        print("\n".join((r.stdout + r.stderr).strip().splitlines()[-25:]))
        sys.exit(1)


# 1. main n'a pas bougé
sh(["git", "fetch", "-q", "--depth=5", "origin", "main"])
distant = sh(["git", "rev-parse", "FETCH_HEAD"]).stdout.strip()
if distant and sh(["git", "merge-base", "--is-ancestor", distant, "HEAD"]).returncode != 0:
    print(f"❌ main a bougé sur GitHub ({distant[:7]}) : une autre conversation a envoyé. Faire « git pull --rebase », "
          "vérifier le numéro de version (outils/numeroter.py), puis relancer cette commande.")
    sys.exit(1)
print(f"✅ main sur GitHub ({distant[:7] or '?'}) est contenu dans ce travail")

# 2. contrôles rapides
etape("verifier.py (versions, empreintes, syntaxe, doublons, chiffres non mesurés)", ["python3", "outils/verifier.py", "."])
etape("objets_site.py --verifier (liste des tables d'« État du site »)", ["python3", "outils/objets_site.py", ".", "--verifier"])
etape("verifier_libelles.py --strict (boutons cités par l'Aide)", ["python3", "outils/verifier_libelles.py", ".", "--strict"])
etape("menu_mots.py --verifier", ["python3", "outils/menu_mots.py", ".", "--verifier"])

# 3. essais touchés
yml = open(os.path.join(R, ".github", "workflows", "garde-fou.yml"), encoding="utf-8").read()
essais = []
for m in re.finditer(r"python3 (outils/(?:essai_\w+|relire_aide)\.py)", yml):
    if m.group(1) not in essais:
        essais.append(m.group(1))
if TOUT:
    choisis = essais
else:
    base = sh(["git", "merge-base", "HEAD", distant or "HEAD"]).stdout.strip() or "HEAD"
    modifies = set(sh(["git", "diff", "--name-only", base]).stdout.split()) | set(sh(["git", "diff", "--name-only", "--cached"]).stdout.split())
    noms = {os.path.basename(f) for f in modifies if f.endswith((".js", ".html", ".css", ".json", ".py"))}
    choisis = []
    for e in essais:
        try:
            src = open(os.path.join(R, e), encoding="utf-8").read()
        except FileNotFoundError:
            continue
        if e in modifies or any(n in src for n in noms if n not in ("index.html", "version.json")):
            choisis.append(e)
    if "nouveautes.js" in noms or "aide.js" in noms:
        for e in ("outils/essai_aide.py", "outils/essai_fini.py", "outils/essai_hors_ligne.py"):
            if e in essais and e not in choisis:
                choisis.append(e)
print(f"… {len(choisis)} essai(s) du garde-fou à lancer : {', '.join(os.path.basename(x) for x in choisis) or 'aucun'}")
for e in choisis:
    etape(os.path.basename(e), ["python3", e, "."] + (["captures"] if e.endswith("essai_page.py") else []))
print("\n✅ Tout est vert : l'envoi peut partir (puis suivre le garde-fou de GitHub jusqu'au bout).")
