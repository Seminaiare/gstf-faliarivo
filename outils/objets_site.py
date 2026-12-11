#!/usr/bin/env python3
"""v980 : la liste des tables et fonctions de la base que le site appelle (OBJETS_SITE, dans espace.js).

État du site vérifie chacune d’elles dans la base, en plus de la liste des fichiers SQL : un SQL récent oublié
dans cette liste ne peut plus passer inaperçu.

  python3 outils/objets_site.py .             réécrit OBJETS_SITE dans espace.js
  python3 outils/objets_site.py . --verifier  rouge si OBJETS_SITE n’est pas à jour (garde-fou)
"""
import glob, os, re, sys

RACINE = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 and not sys.argv[1].startswith("--") else ".")
VERIF = "--verifier" in sys.argv
DEBUT, FIN = "/*OBJETS_SITE*/", "/*FIN_OBJETS_SITE*/"
# fichiers de Grammalecte et outils hors du site : jamais d’appel à la base
IGNORES = re.compile(r"^(gc_|cregex|ibdawg|lexgraph|tokenizer|phonet|conj|mfsp|str_transform|text|textformatter|spellchecker|char_player|api|correcteur|helpers|sw)\b")


def objets():
    f, t, buckets = set(), set(), set()
    for p in sorted(glob.glob(os.path.join(RACINE, "*.js"))):
        nom = os.path.basename(p)
        if IGNORES.match(nom):
            continue
        s = open(p, encoding="utf-8").read()
        if DEBUT in s:
            s = s[:s.index(DEBUT)] + s[s.index(FIN):]
        f |= set(re.findall(r'\.rpc\("([a-z0-9_]+)"', s))
        t |= set(re.findall(r'\.from\("([a-z0-9_]+)"\)', s))
        buckets |= set(re.findall(r'storage\.from\("([a-z0-9_-]+)"', s))
    t -= buckets
    return [["f", x] for x in sorted(f)] + [["t", x] for x in sorted(t)]


def texte():
    import json
    return DEBUT + "const OBJETS_SITE=" + json.dumps(objets(), ensure_ascii=False, separators=(",", ":")) + ";" + FIN


p = os.path.join(RACINE, "espace.js")
s = open(p, encoding="utf-8").read()
if DEBUT not in s:
    print("❌ OBJETS_SITE absent de espace.js")
    sys.exit(1)
neuf = s[:s.index(DEBUT)] + texte() + s[s.index(FIN) + len(FIN):]
if VERIF:
    if neuf != s:
        print("- ❌ OBJETS_SITE n’est pas à jour : lancez python3 outils/objets_site.py . (puis numeroter.py)")
        sys.exit(1)
    print(f"- ✅ OBJETS_SITE à jour : {len(objets())} tables et fonctions de la base vérifiées par « État du site ».")
else:
    open(p, "w", encoding="utf-8").write(neuf)
    print(f"OBJETS_SITE : {len(objets())} objets écrits dans espace.js")
