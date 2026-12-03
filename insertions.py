#!/usr/bin/env python3
"""GSTF · Contrôle des insertions de texte dans les pages (v715).

Cherche, dans le programme du site, les endroits où une donnée qui ressemble à du texte
(nom, titre, message, question…) est insérée dans du HTML par ${…} sans passer par une
fonction de protection (esc, lienAuto, encodeURIComponent…). Un tel endroit n'est pas
forcément une faille (beaucoup vont dans une question de confirmation, une notification
qui protège elle-même, ou une recherche) : il doit être RELU par une personne.

Deux listes, dans outils/ (jamais publiées) :
  insertions_relues.txt    endroits relus et jugés sûrs, chacun avec sa raison ;
  insertions_heritees.txt  endroits trouvés le 3 décembre 2026 (v714), PAS ENCORE RELUS.
Le garde-fou refuse tout endroit qui n'est dans aucune des deux listes (nouveau ou modifié).
Quand un endroit hérité est relu : enlever sa ligne de insertions_heritees.txt et l'ajouter,
avec sa raison, à insertions_relues.txt. La liste des hérités ne doit que diminuer.

Repère d'un endroit : le fichier, les 40 caractères qui précèdent ${ et l'expression.
Aucun numéro de ligne : le repère ne bouge pas d'une version à l'autre tant que le code
autour ne change pas. Si le code autour change, l'endroit redevient « nouveau » : à relire.

LIMITES (à ne pas oublier) : ce contrôle ne voit que les ${…} des modèles de texte, et
seulement les noms de champs de la liste CHAMPS. Il ne voit pas les textes assemblés avec
« + » (offline.html, restauration.html), ni une variable au nom anodin. Il aide la relecture,
il ne la remplace pas.

Usage : python3 outils/insertions.py [dépôt]            → contrôle (0 = vert, 1 = rouge)
        python3 outils/insertions.py [dépôt] --heritees → réécrit insertions_heritees.txt
                                                         (à n'utiliser qu'une fois, au départ)
"""
import collections, os, re, sys

FICHIERS = ["app.js", "espace.js", "aide.js", "restauration.js", "fiches.js", "biblio-normes.js",
            "i18n.js", "nouveautes.js", "sw.js", "text.js"]   # + tous les m-*.js
CHAMPS = re.compile(r"\.(nom|prenoms?|message|titre|question|texte|objet|email|name|commentaire|motif|remarque|"
                    r"auteur|reponse|libelle|description|intention|demande|adresse|telephone|tel|diocese|origine|"
                    r"sujet|resume|legende|fichier|nom_fichier|contenu|corps|label|lieu|raison|note_admin|ref_mvola)\b")
PROTEGE = re.compile(r"\b(esc|esc2|echap|lienAuto|encodeURIComponent|Number|fmt\w*|toLocale\w+|avatar|n2|iso|"
                     r"heureMG|dateFr|fmtWhen|nomSur|urlSure|telInt)\b|\.length\b")
AVANT = 40


def un_seul(t):
    return re.sub(r"\s+", " ", t).replace("\t", " ").strip()


def trouver(racine):
    """Liste de (fichier, avant, expression, ligne)."""
    noms = [f for f in FICHIERS if os.path.exists(os.path.join(racine, f))]
    noms += sorted(f for f in os.listdir(racine) if re.match(r"m-[\w-]+\.js$", f))
    res = []
    for f in noms:
        s = open(os.path.join(racine, f), encoding="utf-8").read()
        i = 0
        while True:
            j = s.find("${", i)
            if j < 0:
                break
            p, k = 1, j + 2
            while k < len(s) and p:
                p += s[k] == "{"
                p -= s[k] == "}"
                k += 1
            e = s[j + 2:k - 1]
            i = j + 2
            if len(e) > 300 or not CHAMPS.search(e) or PROTEGE.search(e):
                continue
            res.append((f, un_seul(s[max(0, j - AVANT):j]), un_seul(e), s.count("\n", 0, j) + 1))
    return res


def lire_liste(chemin, avec_raison):
    c, sans_raison = collections.Counter(), []
    if not os.path.exists(chemin):
        return c, sans_raison
    for n, l in enumerate(open(chemin, encoding="utf-8"), 1):
        l = l.rstrip("\n")
        if not l.strip() or l.startswith("#"):
            continue
        morceaux = l.split("\t")
        if len(morceaux) < 3:
            sans_raison.append(f"ligne {n} mal formée")
            continue
        if avec_raison and (len(morceaux) < 4 or not morceaux[3].strip()):
            sans_raison.append(f"ligne {n} sans raison")
        c[tuple(morceaux[:3])] += 1
    return c, sans_raison


def controler(racine):
    """Renvoie (erreurs, avertissements, bilan)."""
    o = os.path.join(racine, "outils")
    trouves = trouver(racine)
    ici = collections.Counter((f, a, e) for f, a, e, _ in trouves)
    relues, mal_r = lire_liste(os.path.join(o, "insertions_relues.txt"), True)
    herit, mal_h = lire_liste(os.path.join(o, "insertions_heritees.txt"), False)
    erreurs = [f"insertions_relues.txt : {x}" for x in mal_r] + [f"insertions_heritees.txt : {x}" for x in mal_h]
    nouveaux = []
    vus = collections.Counter()
    for f, a, e, ligne in trouves:
        vus[(f, a, e)] += 1
        if vus[(f, a, e)] > relues[(f, a, e)] + herit[(f, a, e)]:
            nouveaux.append(f"{f}, ligne {ligne} : ${{{e[:120]}}} (après « {a[-30:]} »)")
    for x in nouveaux:
        erreurs.append(f"insertion de texte non protégée et pas encore relue : {x} — protéger avec esc(…), "
                       f"ou la relire et l'ajouter à outils/insertions_relues.txt avec sa raison")
    r_ici = sum(min(relues[k], ici[k]) for k in relues)
    r_trop = sum(relues.values()) - r_ici
    reste = sum(min(herit[k], max(0, ici[k] - relues[k])) for k in herit)
    h_trop = sum(herit.values()) - reste
    avertis = []
    if h_trop:
        avertis.append(f"insertions_heritees.txt : {h_trop} ligne(s) ne correspondent plus au code (endroit corrigé, "
                       f"protégé ou supprimé) : les enlever, la liste ne fait que diminuer")
    if r_trop:
        avertis.append(f"insertions_relues.txt : {r_trop} ligne(s) ne correspondent plus au code : les enlever")
    bilan = f"insertions de texte : {r_ici} relue(s), {reste} héritée(s) pas encore relue(s), {len(nouveaux)} nouvelle(s)"
    return erreurs, avertis, bilan


if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    racine = os.path.abspath(args[0] if args else ".")
    if "--heritees" in sys.argv:
        relues, _ = lire_liste(os.path.join(racine, "outils", "insertions_relues.txt"), True)
        reste = collections.Counter()
        lignes = []
        for f, a, e, _ in trouver(racine):
            k = (f, a, e)
            reste[k] += 1
            if reste[k] > relues[k]:
                lignes.append("\t".join(k))
        entete = ("# GSTF · insertions de texte HÉRITÉES, PAS ENCORE RELUES (voir outils/insertions.py).\n"
                  "# Établie le 3 décembre 2026 sur la v714. Cette liste ne doit que DIMINUER :\n"
                  "# un endroit relu passe dans insertions_relues.txt, avec sa raison.\n"
                  "# Format : fichier <tab> 40 caractères avant ${ <tab> expression\n")
        with open(os.path.join(racine, "outils", "insertions_heritees.txt"), "w", encoding="utf-8") as fh:
            fh.write(entete + "\n".join(lignes) + "\n")
        print(f"{len(lignes)} endroit(s) écrits dans outils/insertions_heritees.txt")
        sys.exit(0)
    err, av, bilan = controler(racine)
    print(bilan)
    for x in av:
        print("⚠️", x)
    for x in err:
        print("❌", x)
    sys.exit(1 if err else 0)
