#!/usr/bin/env python3
"""GSTF · Sécurité du navigateur (v816) : la règle CSP de index.html n'autorise que les codes écrits dans la page
dont l'empreinte (sha256) est listée ; « unsafe-inline » est retiré. Ce module calcule ces empreintes.
  - outils/numeroter.py les réécrit à chaque version (le code qui porte le numéro de version change à chaque fois) ;
  - outils/verifier.py refuse une page dont une empreinte ne correspond plus (le code serait refusé par le navigateur).
Usage seul : python3 outils/csp_empreintes.py [dossier du dépôt]   (affiche les empreintes et l'écart)"""
import base64, hashlib, os, re, sys

SCRIPT = re.compile(r"<script(?![^>]*\bsrc=)([^>]*)>(.*?)</script>", re.S)
DIRECTIVE = re.compile(r"(script-src 'self')((?: 'sha256-[A-Za-z0-9+/=]+')*)( 'unsafe-inline')?")


def empreintes(html):
    l = []
    for m in SCRIPT.finditer(html):
        if "application/ld+json" in m.group(1) or "application/json" in m.group(1):
            continue
        l.append("'sha256-" + base64.b64encode(hashlib.sha256(m.group(2).encode("utf-8")).digest()).decode() + "'")
    return l


def appliquer(html):
    """Remplace la liste d'empreintes de script-src (et retire 'unsafe-inline')."""
    e = " " + " ".join(dict.fromkeys(empreintes(html)))
    nouveau, n = DIRECTIVE.subn(lambda m: m.group(1) + e, html, count=1)
    if not n:
        raise SystemExit("script-src 'self' introuvable dans la règle CSP de index.html")
    return nouveau


def ecart(html):
    m = DIRECTIVE.search(html)
    if not m:
        return ["règle CSP : script-src 'self' introuvable"]
    pb = []
    if m.group(3):
        pb.append("règle CSP : 'unsafe-inline' est revenu dans script-src")
    listees = set(re.findall(r"'sha256-[A-Za-z0-9+/=]+'", m.group(2)))
    for x in empreintes(html):
        if x not in listees:
            pb.append(f"un code écrit dans index.html n'a pas son empreinte dans la règle CSP ({x[:20]}…) : le navigateur le refuserait ; lancer outils/numeroter.py")
    return pb


if __name__ == "__main__":
    R = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
    h = open(os.path.join(R, "index.html"), encoding="utf-8").read()
    print("\n".join(empreintes(h)))
    print("écarts :", ecart(h) or "aucun")
