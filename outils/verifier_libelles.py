# GSTF · Contrôle des noms de boutons cités par l'Aide (v753 ; G2, v785 : bloquant au garde-fou, avec --strict).
# Usage : python3 outils/verifier_libelles.py .
# Cherche chaque texte entre « » dans les réponses de aide.js et vérifie qu'il existe ailleurs dans le site
# (app.js, espace.js, m-*.js, index.html). Les exceptions connues (exemples, textes de l'imprimante,
# titres d'autres réponses) se listent dans outils/libelles_exceptions.txt, une par ligne.
# Sortie : la liste des citations introuvables. Code de sortie 0 (avertit seulement) ; avec --strict : 1 s'il en reste.
import os, re, sys, glob

racine = sys.argv[1] if len(sys.argv) > 1 and not sys.argv[1].startswith("--") else "."
strict = "--strict" in sys.argv
lire = lambda f: open(f, encoding="utf-8").read()

aide = lire(os.path.join(racine, "aide.js")) + ("\n" + lire(os.path.join(racine, "m-formation.js")) if os.path.exists(os.path.join(racine, "m-formation.js")) else "")  # v883 : la formation chargée à part
code = "\n".join(lire(f) for f in [f for f in sorted(glob.glob(os.path.join(racine, "*.js")) + glob.glob(os.path.join(racine, "*.html"))) if os.path.basename(f) not in ("aide.js", "nouveautes.js", "m-formation.js")]
                 if os.path.exists(f))
def norm(x):
    x = x.replace("\u2019", "'").replace("\ufe0f", "").replace("\u00a0", " ").replace("\u202f", " ")
    return re.sub(r"\s+", " ", x).strip()
code = norm(code)
sans_emoji = lambda x: re.sub(r"^[^\wÀ-ÿ«(]+", "", x).strip()
titres = set(re.findall(r'\{q:"((?:[^"\\]|\\.)*)"', aide))

fexc = os.path.join(racine, "outils", "libelles_exceptions.txt")
exceptions = set()
if os.path.exists(fexc):
    exceptions = {l.strip() for l in lire(fexc).splitlines() if l.strip() and not l.startswith("#")}

def titre_de(pos):
    j = aide.rfind('{q:"', 0, pos)
    return aide[j + 4: aide.find('"', j + 4)] if j >= 0 else "?"

manquants = {}
for m in re.finditer(r"« ([^«»\"]{3,60}) »", aide):
    t = m.group(1).strip()
    if t in exceptions or t in titres or t.lower() in ("oui", "non", "publie"):
        continue
    if "…" in t or "..." in t or "${" in t:   # modèle ou exemple : pas un libellé exact
        continue
    if not re.match(r"^[^a-zà-ÿ]", t):          # commence par une minuscule : exemple de question, pas un bouton
        continue
    n = norm(t)
    if n in code or sans_emoji(n) in code:
        continue
    if True:
        manquants.setdefault(t, set()).add(titre_de(m.start()))

print(f"Noms cités entre « » introuvables dans le site : {len(manquants)}")
for t, qs in sorted(manquants.items()):
    print(f"- « {t} » — dans : {' | '.join(sorted(q[:60] for q in qs))}")
sys.exit(1 if strict and manquants else 0)
