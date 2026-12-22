#!/usr/bin/env python3
"""GSTF · Mises à jour par morceaux (v1100).

Fabrique, pour un fichier du site, le « correctif » qui transforme une ancienne version en la nouvelle,
ligne par ligne : une liste JSON où un nombre positif n = garder n lignes de l’ancienne version,
un nombre négatif -n = sauter n lignes, un texte = une ligne nouvelle.
Le téléphone (sw.js) applique le correctif à sa copie gardée, recalcule l’empreinte (sha-256) et ne garde
le résultat que s’il est exactement le nouveau fichier ; sinon il télécharge le fichier entier, comme avant.
"""
import difflib, hashlib, json


def emp(b):
    return hashlib.sha256(b).hexdigest()[:10]


def correctif(ancien, nouveau):
    a, b = ancien.split("\n"), nouveau.split("\n")
    ops = []
    for t, i1, i2, j1, j2 in difflib.SequenceMatcher(None, a, b, autojunk=False).get_opcodes():
        if t == "equal":
            ops.append(i2 - i1)
        else:
            if i2 > i1:
                ops.append(-(i2 - i1))
            ops.extend(b[j1:j2])
    return ops


def appliquer(ancien, ops):
    a, out, i = ancien.split("\n"), [], 0
    for o in ops:
        if isinstance(o, int):
            if o > 0:
                out.extend(a[i:i + o]); i += o
            else:
                i -= o
        else:
            out.append(o)
    return "\n".join(out)


if __name__ == "__main__":
    import sys, gzip
    x, y = open(sys.argv[1], encoding="utf-8").read(), open(sys.argv[2], encoding="utf-8").read()
    ops = correctif(x, y)
    assert appliquer(x, ops) == y
    j = json.dumps(ops, ensure_ascii=False, separators=(",", ":")).encode()
    print(len(gzip.compress(j, 9)) // 1024, "Ko compressés au lieu de", len(gzip.compress(y.encode(), 9)) // 1024)
